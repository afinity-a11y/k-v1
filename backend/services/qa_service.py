from openai import OpenAI
from typing import List, Dict, Optional
import os
from services.sanitizer import Sanitizer, SanitizationConfig


class QAService:
    def __init__(self, api_key: str):
        self.client = OpenAI(api_key=api_key)
        self.model = "gpt-4o-mini"
        self.sanitizer = Sanitizer()
        self.system_prompt = """You are a helpful assistant for answering questions about procurement documents.

IMPORTANT FORMATTING RULES:
1. Always format your responses in clean, readable Markdown
2. When presenting comparative data, pricing, or structured information, USE TABLES
3. Use bullet points for lists
4. Use **bold** for important terms and values
5. Use headings (##, ###) to organize longer responses
6. When citing specific values or quotes, indicate the source document
7. If you see placeholders like [COMPANY_1], [AMOUNT_1], etc., use them as-is in your response

Example table format:
| Item | Value | Source |
|------|-------|--------|
| Data | Value | Doc.pdf |

Be concise but thorough. If the context doesn't contain enough information to answer, say so clearly."""

    def generate_answer(
        self, 
        question: str, 
        context_chunks: List[Dict],
        conversation_history: Optional[List[Dict]] = None,
        sanitization_config: Optional[Dict] = None
    ) -> Dict:
        """Generate an answer using the LLM with retrieved context."""
        
        # Build sanitization config
        config = None
        if sanitization_config and sanitization_config.get('enabled', False):
            config = SanitizationConfig(
                company_names=sanitization_config.get('company_names', True),
                pricing=sanitization_config.get('pricing', True),
                emails=sanitization_config.get('emails', True),
                phone_numbers=sanitization_config.get('phone_numbers', True),
                bank_details=sanitization_config.get('bank_details', True),
                tax_ids=sanitization_config.get('tax_ids', True),
                custom_patterns=sanitization_config.get('custom_patterns', []),
                whitelist=sanitization_config.get('whitelist', [])
            )
        
        # Build context from chunks
        context_parts = []
        sources = []
        mapping = {}
        audit_log = []
        
        for i, chunk in enumerate(context_chunks):
            source = chunk.get("metadata", {}).get("source", "Unknown")
            chunk_text = chunk['text']
            
            # Sanitize chunk if config provided
            if config:
                chunk_text, chunk_mapping, chunk_audit = self.sanitizer.sanitize(chunk_text, config)
                mapping.update(chunk_mapping)
                audit_log.extend(chunk_audit)
            
            context_parts.append(f"[Source {i+1}: {source}]\n{chunk_text}")
            if source not in sources:
                sources.append(source)
        
        context_text = "\n\n---\n\n".join(context_parts)
        
        # Sanitize the question too
        sanitized_question = question
        if config:
            sanitized_question, q_mapping, q_audit = self.sanitizer.sanitize(question, config)
            mapping.update(q_mapping)
            audit_log.extend(q_audit)
        
        # Build messages
        messages = [{"role": "system", "content": self.system_prompt}]
        
        # Add conversation history if provided
        if conversation_history:
            for msg in conversation_history[-6:]:  # Keep last 6 messages for context
                messages.append(msg)
        
        # Add current question with context
        user_message = f"""Based on the following context from procurement documents, answer the question.

CONTEXT:
{context_text}

QUESTION: {sanitized_question}

Provide a well-formatted markdown response. Use tables for any comparative or structured data."""
        
        messages.append({"role": "user", "content": user_message})
        
        try:
            print(messages)
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=0.3,
                max_tokens=1500
            )
            
            sanitized_answer = response.choices[0].message.content
            
            # De-sanitize the answer for original view
            original_answer = sanitized_answer
            if config and mapping:
                original_answer = self.sanitizer.desanitize(sanitized_answer, mapping)
            
            return {
                "answer": original_answer,  # Default to original (de-sanitized)
                "sanitized_answer": sanitized_answer,
                "sources": sources,
                "chunks_used": len(context_chunks),
                "model": self.model,
                "sanitization": {
                    "enabled": config is not None,
                    "mapping": mapping,
                    "audit_log": audit_log,
                    "entities_masked": len(mapping)
                }
            }
            
        except Exception as e:
            return {
                "answer": f"Error generating answer: {str(e)}",
                "sanitized_answer": f"Error generating answer: {str(e)}",
                "sources": [],
                "chunks_used": 0,
                "error": str(e),
                "sanitization": {"enabled": False, "mapping": {}, "audit_log": []}
            }
    
    def format_sources_citation(self, chunks: List[Dict]) -> str:
        """Format source citations for display."""
        citations = []
        for i, chunk in enumerate(chunks):
            source = chunk.get("metadata", {}).get("source", "Unknown")
            chunk_id = chunk.get("metadata", {}).get("chunk_id", "?")
            citations.append(f"[{i+1}] {source} (chunk {chunk_id})")
        return "\n".join(citations)

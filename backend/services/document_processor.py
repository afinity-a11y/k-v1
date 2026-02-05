import os
from PyPDF2 import PdfReader
from typing import List, Dict

def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from a PDF file."""
    reader = PdfReader(file_path)
    text = ""
    for page_num, page in enumerate(reader.pages):
        page_text = page.extract_text() or ""
        text += f"\n[Page {page_num + 1}]\n{page_text}"
    return text

def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> List[Dict]:
    """Split text into overlapping chunks."""
    chunks = []
    start = 0
    chunk_id = 0
    
    while start < len(text):
        end = start + chunk_size
        chunk_text = text[start:end]
        
        # Try to break at sentence boundary
        if end < len(text):
            last_period = chunk_text.rfind('.')
            last_newline = chunk_text.rfind('\n')
            break_point = max(last_period, last_newline)
            if break_point > chunk_size // 2:
                end = start + break_point + 1
                chunk_text = text[start:end]
        
        chunks.append({
            "id": chunk_id,
            "text": chunk_text.strip(),
            "start_char": start,
            "end_char": end
        })
        
        chunk_id += 1
        start = end - overlap
    
    return chunks

def process_document(file_path: str, chunk_size: int = 1000, overlap: int = 200) -> Dict:
    """Process a PDF document: extract text and create chunks."""
    filename = os.path.basename(file_path)
    
    # Extract text
    full_text = extract_text_from_pdf(file_path)
    
    # Create chunks
    chunks = chunk_text(full_text, chunk_size, overlap)
    
    # Add metadata to each chunk
    for chunk in chunks:
        chunk["source"] = filename
    
    return {
        "filename": filename,
        "total_chars": len(full_text),
        "total_chunks": len(chunks),
        "chunks": chunks
    }

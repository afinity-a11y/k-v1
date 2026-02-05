import re
from typing import Dict, List, Tuple, Optional
from dataclasses import dataclass, field
import hashlib


@dataclass
class SanitizationConfig:
    """Configuration for what entities to sanitize."""
    company_names: bool = True
    pricing: bool = True
    emails: bool = True
    phone_numbers: bool = True
    bank_details: bool = True
    tax_ids: bool = True
    # Custom patterns: [{"name": "Label", "find": "ABC", "replace": "XYZ", "is_regex": false}]
    custom_patterns: List[Dict] = field(default_factory=list)
    whitelist: List[str] = field(default_factory=list)  # Terms to never sanitize


class Sanitizer:
    """
    Detects and masks sensitive entities with reversible mapping.
    """
    
    def __init__(self):
        # Regex patterns for different entity types
        self.patterns = {
            'emails': r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b',
            'phone_numbers': r'\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}\b',
            'pricing': r'\$[\d,]+(?:\.\d{2})?(?:\s*(?:million|billion|M|B|K|k))?\b|\b\d{1,3}(?:,\d{3})*(?:\.\d{2})?\s*(?:USD|EUR|GBP|dollars?|euros?)\b|\b(?:USD|EUR|GBP)\s*\d{1,3}(?:,\d{3})*(?:\.\d{2})?\b',
            'bank_details': r'\b(?:account\s*(?:no|number|#)?:?\s*)?(?:\d{4}[-\s]?){2,4}\b|\b(?:routing|swift|iban|bic)[\s:]*[A-Z0-9]{8,34}\b',
            'tax_ids': r'\b(?:EIN|TIN|SSN|VAT|GST)[\s:#-]*\d{2}[-\s]?\d{7}\b|\b\d{2}-\d{7}\b|\b\d{3}-\d{2}-\d{4}\b',
        }
        
        # Common company suffixes for detection
        self.company_suffixes = [
            r'\b\w+(?:\s+\w+)*\s+(?:Inc\.?|LLC|Ltd\.?|Corp\.?|Corporation|Company|Co\.?|PLC|GmbH|SA|NV|BV|AG|LP|LLP|Partners?)\b',
            r'\b(?:The\s+)?\w+(?:\s+\w+)*\s+(?:Group|Industries|Solutions|Services|Technologies|Systems|Enterprises?)\b',
        ]
        
    def _generate_placeholder(self, entity_type: str, index: int) -> str:
        """Generate a placeholder for a masked entity."""
        type_map = {
            'company_names': 'COMPANY',
            'emails': 'EMAIL',
            'phone_numbers': 'PHONE',
            'pricing': 'AMOUNT',
            'bank_details': 'BANK_ACCOUNT',
            'tax_ids': 'TAX_ID',
            'custom': 'REDACTED'
        }
        prefix = type_map.get(entity_type, 'ENTITY')
        return f"[{prefix}_{index}]"
    
    def _is_whitelisted(self, text: str, whitelist: List[str]) -> bool:
        """Check if text matches any whitelist entry."""
        text_lower = text.lower()
        for term in whitelist:
            if term.lower() in text_lower or text_lower in term.lower():
                return True
        return False
    
    def _find_company_names(self, text: str) -> List[Tuple[int, int, str]]:
        """Find potential company names in text."""
        matches = []
        for pattern in self.company_suffixes:
            for match in re.finditer(pattern, text, re.IGNORECASE):
                matches.append((match.start(), match.end(), match.group()))
        
        # Remove duplicates and overlapping matches
        matches = sorted(set(matches), key=lambda x: (x[0], -x[1]))
        filtered = []
        last_end = -1
        for start, end, value in matches:
            if start >= last_end:
                filtered.append((start, end, value))
                last_end = end
        
        return filtered
    
    def sanitize(
        self, 
        text: str, 
        config: Optional[SanitizationConfig] = None
    ) -> Tuple[str, Dict[str, str], List[Dict]]:
        """
        Sanitize text by replacing sensitive entities with placeholders.
        
        Returns:
            - sanitized_text: Text with entities replaced
            - mapping: Dict mapping placeholders to original values
            - audit_log: List of what was sanitized and why
        """
        if config is None:
            config = SanitizationConfig()
        
        mapping = {}
        audit_log = []
        replacements = []  # List of (start, end, placeholder, original, entity_type)
        
        entity_counters = {}
        
        def add_replacement(start: int, end: int, original: str, entity_type: str):
            # Skip if whitelisted
            if self._is_whitelisted(original, config.whitelist):
                return
            
            # Get next index for this entity type
            if entity_type not in entity_counters:
                entity_counters[entity_type] = 1
            else:
                entity_counters[entity_type] += 1
            
            placeholder = self._generate_placeholder(entity_type, entity_counters[entity_type])
            replacements.append((start, end, placeholder, original, entity_type))
        
        # Find emails
        if config.emails:
            for match in re.finditer(self.patterns['emails'], text):
                add_replacement(match.start(), match.end(), match.group(), 'emails')
        
        # Find phone numbers
        if config.phone_numbers:
            for match in re.finditer(self.patterns['phone_numbers'], text):
                add_replacement(match.start(), match.end(), match.group(), 'phone_numbers')
        
        # Find pricing
        if config.pricing:
            for match in re.finditer(self.patterns['pricing'], text, re.IGNORECASE):
                add_replacement(match.start(), match.end(), match.group(), 'pricing')
        
        # Find bank details
        if config.bank_details:
            for match in re.finditer(self.patterns['bank_details'], text, re.IGNORECASE):
                add_replacement(match.start(), match.end(), match.group(), 'bank_details')
        
        # Find tax IDs
        if config.tax_ids:
            for match in re.finditer(self.patterns['tax_ids'], text, re.IGNORECASE):
                add_replacement(match.start(), match.end(), match.group(), 'tax_ids')
        
        # Find company names
        if config.company_names:
            for start, end, value in self._find_company_names(text):
                add_replacement(start, end, value, 'company_names')
        
        # Apply custom patterns (string or regex replacements)
        custom_replacements = []  # Separate list for custom replacements with custom replace text
        for custom in config.custom_patterns:
            find_text = custom.get('find', custom.get('pattern', ''))  # Support both 'find' and legacy 'pattern'
            replace_text = custom.get('replace', '')
            name = custom.get('name', 'custom')
            is_regex = custom.get('is_regex', False)
            
            if not find_text:
                continue
            
            try:
                if is_regex:
                    # Use regex matching
                    for match in re.finditer(find_text, text, re.IGNORECASE):
                        if replace_text:
                            # Custom replacement text
                            custom_replacements.append((match.start(), match.end(), replace_text, match.group(), name))
                        else:
                            add_replacement(match.start(), match.end(), match.group(), 'custom')
                else:
                    # Plain string matching (case-insensitive)
                    search_text = text.lower()
                    find_lower = find_text.lower()
                    start = 0
                    while True:
                        pos = search_text.find(find_lower, start)
                        if pos == -1:
                            break
                        original = text[pos:pos + len(find_text)]
                        if replace_text:
                            # Custom replacement text
                            custom_replacements.append((pos, pos + len(find_text), replace_text, original, name))
                        else:
                            add_replacement(pos, pos + len(find_text), original, 'custom')
                        start = pos + 1
            except re.error:
                continue
        
        # Combine auto-generated replacements with custom replacements
        all_replacements = replacements + custom_replacements
        
        # Sort replacements by position (reverse order for replacement)
        all_replacements.sort(key=lambda x: x[0], reverse=True)
        
        # Remove overlapping replacements (keep the first one found)
        filtered_replacements = []
        occupied_ranges = []
        
        for start, end, placeholder, original, entity_type in sorted(all_replacements, key=lambda x: x[0]):
            overlaps = False
            for occ_start, occ_end in occupied_ranges:
                if not (end <= occ_start or start >= occ_end):
                    overlaps = True
                    break
            
            if not overlaps:
                filtered_replacements.append((start, end, placeholder, original, entity_type))
                occupied_ranges.append((start, end))
        
        # Sort by position (reverse) for safe replacement
        filtered_replacements.sort(key=lambda x: x[0], reverse=True)
        
        # Apply replacements
        sanitized = text
        for start, end, placeholder, original, entity_type in filtered_replacements:
            sanitized = sanitized[:start] + placeholder + sanitized[end:]
            mapping[placeholder] = original
            audit_log.append({
                'type': entity_type if entity_type in ['emails', 'phone_numbers', 'pricing', 'bank_details', 'tax_ids', 'company_names', 'custom'] else 'custom_rule',
                'original': original,
                'placeholder': placeholder,
                'reason': f'Custom rule: {entity_type}' if entity_type not in ['emails', 'phone_numbers', 'pricing', 'bank_details', 'tax_ids', 'company_names', 'custom'] else f'Detected as {entity_type.replace("_", " ")}'
            })
        
        return sanitized, mapping, audit_log
    
    def desanitize(self, text: str, mapping: Dict[str, str]) -> str:
        """
        Restore original values from placeholders.
        """
        result = text
        for placeholder, original in mapping.items():
            result = result.replace(placeholder, original)
        return result
    
    def sanitize_chunks(
        self, 
        chunks: List[Dict], 
        config: Optional[SanitizationConfig] = None
    ) -> Tuple[List[Dict], Dict[str, str], List[Dict]]:
        """
        Sanitize multiple chunks while maintaining consistent mapping across all chunks.
        """
        all_mapping = {}
        all_audit_log = []
        sanitized_chunks = []
        
        # First pass: collect all entities across chunks
        combined_text = "\n\n".join(chunk.get('text', '') for chunk in chunks)
        _, global_mapping, _ = self.sanitize(combined_text, config)
        
        # Build reverse lookup for consistent placeholders
        value_to_placeholder = {v: k for k, v in global_mapping.items()}
        
        # Second pass: sanitize each chunk with consistent placeholders
        for chunk in chunks:
            text = chunk.get('text', '')
            sanitized_text = text
            
            # Replace all known entities with their consistent placeholders
            for original, placeholder in sorted(value_to_placeholder.items(), key=lambda x: -len(x[0])):
                if original in sanitized_text:
                    sanitized_text = sanitized_text.replace(original, placeholder)
                    all_mapping[placeholder] = original
            
            sanitized_chunk = chunk.copy()
            sanitized_chunk['text'] = sanitized_text
            sanitized_chunk['original_text'] = text
            sanitized_chunks.append(sanitized_chunk)
        
        return sanitized_chunks, all_mapping, all_audit_log


# Default sanitizer instance
default_sanitizer = Sanitizer()

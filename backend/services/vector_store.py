import chromadb
from chromadb.config import Settings
from typing import List, Dict, Optional
import hashlib

class VectorStore:
    def __init__(self, persist_dir: str):
        self.client = chromadb.PersistentClient(path=persist_dir)
        self.collection = self.client.get_or_create_collection(
            name="documents",
            metadata={"hnsw:space": "cosine"}
        )
    
    def search(self, query: str, n_results: int = 5) -> List[Dict]:
        """Search for relevant chunks based on query."""
        if self.collection.count() == 0:
            return []
        
        results = self.collection.query(
            query_texts=[query],
            n_results=min(n_results, self.collection.count()),
            include=["documents", "metadatas", "distances"]
        )
        
        chunks = []
        for i in range(len(results["ids"][0])):
            chunks.append({
                "id": results["ids"][0][i],
                "text": results["documents"][0][i],
                "metadata": results["metadatas"][0][i],
                "distance": results["distances"][0][i] if results["distances"] else None
            })
        
        return chunks
    
    def add_documents(self, chunks: List[Dict], filename: str) -> Dict:
        """Add document chunks to the vector store."""
        if not chunks:
            return {"added": 0}
        
        ids = []
        documents = []
        metadatas = []
        
        for chunk in chunks:
            # Create unique ID based on filename and chunk content
            chunk_hash = hashlib.md5(
                f"{filename}_{chunk['id']}_{chunk['text'][:100]}".encode()
            ).hexdigest()
            
            ids.append(chunk_hash)
            documents.append(chunk["text"])
            metadatas.append({
                "source": filename,
                "chunk_id": chunk["id"],
                "start_char": chunk["start_char"],
                "end_char": chunk["end_char"]
            })
        
        # Add to collection (ChromaDB handles embeddings automatically)
        self.collection.add(
            ids=ids,
            documents=documents,
            metadatas=metadatas
        )
        
        return {"added": len(ids)}
    
    def get_document_count(self) -> int:
        """Get total number of chunks in the store."""
        return self.collection.count()
    
    def list_documents(self) -> List[str]:
        """List all unique document sources."""
        results = self.collection.get(include=["metadatas"])
        sources = set()
        for metadata in results.get("metadatas", []):
            if metadata and "source" in metadata:
                sources.add(metadata["source"])
        return list(sources)
    
    def delete_document(self, filename: str) -> Dict:
        """Delete all chunks for a specific document."""
        results = self.collection.get(
            where={"source": filename},
            include=["metadatas"]
        )
        
        ids_to_delete = results.get("ids", [])
        if ids_to_delete:
            self.collection.delete(ids=ids_to_delete)
        
        return {"deleted": len(ids_to_delete)}

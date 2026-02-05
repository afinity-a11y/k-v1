import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename

from config import Config
from services.document_processor import process_document
from services.vector_store import VectorStore
from services.qa_service import QAService

app = Flask(__name__)
app.config.from_object(Config)
CORS(app)

# Initialize services
vector_store = VectorStore(Config.CHROMA_PERSIST_DIR)
qa_service = QAService(Config.OPENAI_API_KEY) if Config.OPENAI_API_KEY else None

# In-memory conversation storage (use Redis/DB in production)
conversations = {}

def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in Config.ALLOWED_EXTENSIONS


@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint."""
    return jsonify({"status": "healthy"})


@app.route('/api/documents/upload', methods=['POST'])
def upload_document():
    """Upload and ingest a PDF document."""
    if 'file' not in request.files:
        return jsonify({"error": "No file provided"}), 400
    
    file = request.files['file']
    
    if file.filename == '':
        return jsonify({"error": "No file selected"}), 400
    
    if not allowed_file(file.filename):
        return jsonify({"error": "Only PDF files are allowed"}), 400
    
    try:
        # Save file
        filename = secure_filename(file.filename)
        file_path = os.path.join(Config.UPLOAD_FOLDER, filename)
        file.save(file_path)
        
        # Process document
        result = process_document(
            file_path,
            chunk_size=Config.CHUNK_SIZE,
            overlap=Config.CHUNK_OVERLAP
        )
        
        # Add to vector store
        store_result = vector_store.add_documents(result["chunks"], filename)
        
        return jsonify({
            "message": "Document uploaded and processed successfully",
            "filename": filename,
            "total_chunks": result["total_chunks"],
            "chunks_stored": store_result["added"]
        }), 201
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/documents', methods=['GET'])
def list_documents():
    """List all ingested documents."""
    try:
        documents = vector_store.list_documents()
        total_chunks = vector_store.get_document_count()
        
        return jsonify({
            "documents": documents,
            "total_documents": len(documents),
            "total_chunks": total_chunks
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/documents/<filename>', methods=['DELETE'])
def delete_document(filename):
    """Delete a document from the vector store."""
    try:
        result = vector_store.delete_document(filename)
        
        # Also remove the file
        file_path = os.path.join(Config.UPLOAD_FOLDER, filename)
        if os.path.exists(file_path):
            os.remove(file_path)
        
        return jsonify({
            "message": f"Document '{filename}' deleted",
            "chunks_deleted": result["deleted"]
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/documents/stats', methods=['GET'])
def get_stats():
    """Get ingestion statistics."""
    try:
        documents = vector_store.list_documents()
        total_chunks = vector_store.get_document_count()
        
        return jsonify({
            "total_documents": len(documents),
            "total_chunks": total_chunks,
            "documents": documents
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/qa/ask', methods=['POST'])
def ask_question():
    """Ask a question and get an answer based on ingested documents."""
    if not qa_service:
        return jsonify({"error": "OpenAI API key not configured"}), 500
    
    data = request.get_json()
    
    if not data or 'question' not in data:
        return jsonify({"error": "Question is required"}), 400
    
    question = data['question']
    conversation_id = data.get('conversation_id')
    n_chunks = data.get('n_chunks', 5)
    sanitization_config = data.get('sanitization', None)
    
    try:
        # Search for relevant chunks
        chunks = vector_store.search(question, n_results=n_chunks)
        
        if not chunks:
            return jsonify({
                "answer": "No documents have been uploaded yet. Please upload some procurement documents first.",
                "sanitized_answer": "No documents have been uploaded yet. Please upload some procurement documents first.",
                "sources": [],
                "chunks_used": 0,
                "sanitization": {"enabled": False, "mapping": {}, "audit_log": []}
            })
        
        # Get conversation history if exists
        history = conversations.get(conversation_id, []) if conversation_id else []
        
        # Generate answer with sanitization
        result = qa_service.generate_answer(question, chunks, history, sanitization_config)
        
        # Update conversation history
        if conversation_id:
            if conversation_id not in conversations:
                conversations[conversation_id] = []
            conversations[conversation_id].append({"role": "user", "content": question})
            conversations[conversation_id].append({"role": "assistant", "content": result["answer"]})
        
        # Add source details
        result["source_chunks"] = [
            {
                "text": chunk["text"][:500] + "..." if len(chunk["text"]) > 500 else chunk["text"],
                "source": chunk["metadata"].get("source", "Unknown"),
                "chunk_id": chunk["metadata"].get("chunk_id", 0),
                "relevance": 1 - chunk.get("distance", 0) if chunk.get("distance") else None
            }
            for chunk in chunks
        ]
        
        return jsonify(result)
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/api/qa/conversations', methods=['POST'])
def create_conversation():
    """Create a new conversation session."""
    import uuid
    conversation_id = str(uuid.uuid4())
    conversations[conversation_id] = []
    return jsonify({"conversation_id": conversation_id})


@app.route('/api/qa/conversations/<conversation_id>', methods=['GET'])
def get_conversation(conversation_id):
    """Get conversation history."""
    if conversation_id not in conversations:
        return jsonify({"error": "Conversation not found"}), 404
    return jsonify({"history": conversations[conversation_id]})


@app.route('/api/qa/conversations/<conversation_id>', methods=['DELETE'])
def clear_conversation(conversation_id):
    """Clear conversation history."""
    if conversation_id in conversations:
        del conversations[conversation_id]
    return jsonify({"message": "Conversation cleared"})


if __name__ == '__main__':
    app.run(debug=True, port=5000)

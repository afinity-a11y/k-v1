#!/usr/bin/env python3
"""
Setup script to pre-initialize embedding models and verify configuration.
Usage: python setup.py
"""

import os
import sys


def check_env():
    """Check environment variables."""
    print("\n🔑 Checking environment...")
    
    from dotenv import load_dotenv
    load_dotenv()
    
    api_key = os.getenv('OPENAI_API_KEY')
    
    if not api_key:
        print("❌ OPENAI_API_KEY not set")
        print("   Create a .env file with: OPENAI_API_KEY=your_key_here")
        return False
    
    if api_key.startswith('sk-') and len(api_key) > 20:
        print(f"✅ OpenAI API key configured ({api_key[:8]}...)")
    else:
        print("⚠️  OpenAI API key format looks unusual")
    
    return True


def setup_directories():
    """Create necessary directories."""
    print("\n📁 Setting up directories...")
    
    from config import Config
    
    os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)
    print(f"✅ Upload folder: {Config.UPLOAD_FOLDER}")
    
    os.makedirs(Config.CHROMA_PERSIST_DIR, exist_ok=True)
    print(f"✅ ChromaDB folder: {Config.CHROMA_PERSIST_DIR}")
    
    return True


def setup_embedding_model():
    """Pre-download and initialize the embedding model."""
    print("\n🧠 Initializing embedding model...")
    print("   (This may take a moment on first run)")
    
    try:
        import chromadb
        from chromadb.config import Settings
        from config import Config
        
        # Initialize ChromaDB client (this triggers model download)
        client = chromadb.PersistentClient(path=Config.CHROMA_PERSIST_DIR)
        
        # Create or get collection (this initializes the embedding function)
        collection = client.get_or_create_collection(
            name="documents",
            metadata={"hnsw:space": "cosine"}
        )
        
        # Test embedding with a sample text
        print("   Testing embedding function...")
        test_result = collection.add(
            ids=["__test__"],
            documents=["This is a test document for embedding initialization."]
        )
        
        # Clean up test
        collection.delete(ids=["__test__"])
        
        print("✅ Embedding model ready (default: all-MiniLM-L6-v2)")
        return True
        
    except Exception as e:
        print(f"❌ Failed to initialize embedding model: {e}")
        return False


def test_openai_connection():
    """Test OpenAI API connection."""
    print("\n🤖 Testing OpenAI connection...")
    
    try:
        from openai import OpenAI
        from config import Config
        
        if not Config.OPENAI_API_KEY:
            print("⚠️  Skipping OpenAI test (no API key)")
            return True
        
        client = OpenAI(api_key=Config.OPENAI_API_KEY)
        
        # Quick test with minimal tokens
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": "Say 'OK'"}],
            max_tokens=5
        )
        
        if response.choices[0].message.content:
            print("✅ OpenAI API connection successful")
            return True
        
    except Exception as e:
        print(f"❌ OpenAI connection failed: {e}")
        return False


def print_summary(results):
    """Print setup summary."""
    print("\n" + "=" * 50)
    print("📋 SETUP SUMMARY")
    print("=" * 50)
    
    all_passed = all(results.values())
    
    for step, passed in results.items():
        status = "✅" if passed else "❌"
        print(f"   {status} {step}")
    
    print("=" * 50)
    
    if all_passed:
        print("\n🎉 Setup complete! Ready to run:")
        print("   python app.py")
    else:
        print("\n⚠️  Some checks failed. Please fix the issues above.")
        sys.exit(1)


def main():
    print("🚀 Procurement Q&A - Setup\n")
    print("=" * 50)
    
    results = {}
    
    # Run all checks
    results["Environment"] = check_env()
    results["Directories"] = setup_directories()
    results["Embedding Model"] = setup_embedding_model()
    
    # Only test OpenAI if env is set up
    if results["Environment"]:
        results["OpenAI Connection"] = test_openai_connection()
    
    print_summary(results)


if __name__ == "__main__":
    main()

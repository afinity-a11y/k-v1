#!/usr/bin/env python3
"""
Reset script to clear uploads and ChromaDB for a fresh start.
Usage: python reset.py
"""

import os
import shutil
from config import Config


def reset():
    print("🗑️  Resetting application data...\n")
    
    # Clear uploads folder
    if os.path.exists(Config.UPLOAD_FOLDER):
        file_count = len([f for f in os.listdir(Config.UPLOAD_FOLDER) if not f.startswith('.')])
        shutil.rmtree(Config.UPLOAD_FOLDER)
        os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)
        print(f"✅ Cleared uploads folder ({file_count} files removed)")
    else:
        os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)
        print("✅ Created uploads folder")
    
    # Clear ChromaDB
    if os.path.exists(Config.CHROMA_PERSIST_DIR):
        shutil.rmtree(Config.CHROMA_PERSIST_DIR)
        os.makedirs(Config.CHROMA_PERSIST_DIR, exist_ok=True)
        print("✅ Cleared ChromaDB vector store")
    else:
        os.makedirs(Config.CHROMA_PERSIST_DIR, exist_ok=True)
        print("✅ Created ChromaDB directory")
    
    print("\n🎉 Reset complete! Ready for fresh start.")


if __name__ == "__main__":
    confirm = input("⚠️  This will delete all uploaded documents and embeddings. Continue? (y/N): ")
    if confirm.lower() == 'y':
        reset()
    else:
        print("Cancelled.")

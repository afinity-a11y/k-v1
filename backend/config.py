import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'uploads')
    CHROMA_PERSIST_DIR = os.path.join(os.path.dirname(__file__), 'chroma_db')
    OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')
    CHUNK_SIZE = 1000
    CHUNK_OVERLAP = 200
    ALLOWED_EXTENSIONS = {'pdf'}

# Create directories if they don't exist
os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)
os.makedirs(Config.CHROMA_PERSIST_DIR, exist_ok=True)

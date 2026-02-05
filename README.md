# Procurement Q&A System

## Prerequisites

- Python 3.9+
- Node.js 18+
- OpenAI API Key

## Setup

### 1. Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
# add .env file
# Edit .env and add your OpenAI API key:
# OPENAI_API_KEY=sk-your-key-here

# Initialize (downloads embedding model)
python setup.py

# Run server
python app.py
```

### 2. Frontend (New Terminal)

```bash
cd frontend

# Install dependencies
npm install

# Run development server
npm start
```

App runs at `http://localhost:3000` (Frontend) and `http://127.0.0.1:5000` (API)

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/documents/upload` | Upload PDF document |
| GET | `/api/documents` | List all documents |
| DELETE | `/api/documents/<filename>` | Delete document |
| GET | `/api/documents/stats` | Get ingestion stats |
| POST | `/api/qa/ask` | Ask a question |
| POST | `/api/qa/conversations` | Create conversation |
| DELETE | `/api/qa/conversations/<id>` | Clear conversation |

## Utility Scripts

```bash
# Initialize embedding model and test OpenAI connection
python setup.py

# Clear all uploads and vector database
python reset.py
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | Your OpenAI API key |


## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, Tailwind CSS, Axios |
| Backend | Python, Flask, Flask-CORS |
| Vector DB | ChromaDB |
| LLM | OpenAI GPT-4o-mini |
| PDF Processing | PyPDF2 |
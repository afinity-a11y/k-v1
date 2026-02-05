import React, { useState, useEffect } from 'react';
import FileUpload from './components/FileUpload';
import DocumentList from './components/DocumentList';
import Stats from './components/Stats';
import ChatInterface from './components/ChatInterface';
import SanitizationSettings from './components/SanitizationSettings';
import { 
  uploadDocument, 
  listDocuments, 
  deleteDocument, 
  askQuestion,
  createConversation,
  clearConversation 
} from './api/documents';

// Default sanitization config
const defaultSanitizationConfig = {
  enabled: true,
  company_names: true,
  pricing: true,
  emails: true,
  phone_numbers: true,
  bank_details: true,
  tax_ids: true,
  custom_patterns: [],
  whitelist: []
};

function App() {
  const [documents, setDocuments] = useState([]);
  const [totalChunks, setTotalChunks] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [activeTab, setActiveTab] = useState('documents');
  
  // Chat state
  const [messages, setMessages] = useState([]);
  const [isAsking, setIsAsking] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  
  // Sanitization config
  const [sanitizationConfig, setSanitizationConfig] = useState(defaultSanitizationConfig);

  const fetchDocuments = async () => {
    try {
      const data = await listDocuments();
      setDocuments(data.documents || []);
      setTotalChunks(data.total_chunks || 0);
    } catch (err) {
      setError('Failed to fetch documents. Is the backend running?');
    }
  };

  useEffect(() => {
    fetchDocuments();
    initConversation();
  }, []);

  const initConversation = async () => {
    try {
      const data = await createConversation();
      setConversationId(data.conversation_id);
    } catch (err) {
      console.error('Failed to create conversation:', err);
    }
  };

  const handleUpload = async (file) => {
    setIsUploading(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await uploadDocument(file);
      setSuccess(`Uploaded "${result.filename}" - ${result.total_chunks} chunks created`);
      await fetchDocuments();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to upload document');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (filename) => {
    setIsDeleting(filename);
    setError(null);
    setSuccess(null);

    try {
      await deleteDocument(filename);
      setSuccess(`Deleted "${filename}"`);
      await fetchDocuments();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete document');
    } finally {
      setIsDeleting(null);
    }
  };

  const handleAsk = async (question) => {
    setIsAsking(true);
    setError(null);
    
    // Add user message immediately
    setMessages(prev => [...prev, { role: 'user', content: question }]);

    try {
      const result = await askQuestion(question, conversationId, 5, sanitizationConfig);
      
      // Add assistant message with both original and sanitized content
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: result.answer,
        sanitized_content: result.sanitized_answer,
        sources: result.sources,
        source_chunks: result.source_chunks,
        sanitization: result.sanitization
      }]);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to get answer');
      // Remove the user message if there was an error
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setIsAsking(false);
    }
  };

  const handleClearChat = async () => {
    if (conversationId) {
      try {
        await clearConversation(conversationId);
      } catch (err) {
        console.error('Failed to clear conversation:', err);
      }
    }
    setMessages([]);
    await initConversation();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Procurement Q&A</h1>
          <p className="text-gray-500 mt-1">Upload procurement documents and ask questions</p>
        </div>

        {/* Stats */}
        <div className="mb-8">
          <Stats totalDocuments={documents.length} totalChunks={totalChunks} />
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <svg className="w-5 h-5 text-red-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <span className="text-red-700">{error}</span>
            <button onClick={() => setError(null)} className="ml-auto text-red-500 hover:text-red-700">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
            <svg className="w-5 h-5 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span className="text-green-700">{success}</span>
            <button onClick={() => setSuccess(null)} className="ml-auto text-green-500 hover:text-green-700">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="mb-6 border-b border-gray-200">
          <nav className="flex gap-4">
            <button
              onClick={() => setActiveTab('documents')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'documents'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Documents
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'chat'
                  ? 'border-purple-500 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Ask Questions
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'documents' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Upload Section */}
            <div>
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Upload Document</h2>
              <FileUpload onUpload={handleUpload} isUploading={isUploading} />
            </div>

            {/* Documents List */}
            <div>
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Uploaded Documents</h2>
              <DocumentList 
                documents={documents} 
                onDelete={handleDelete} 
                isDeleting={isDeleting} 
              />
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Sanitization Settings */}
            <SanitizationSettings 
              config={sanitizationConfig} 
              onChange={setSanitizationConfig} 
            />
            
            {/* Chat Interface */}
            <ChatInterface 
              onAsk={handleAsk}
              isLoading={isAsking}
              messages={messages}
              onClear={handleClearChat}
              sanitizationEnabled={sanitizationConfig.enabled}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;

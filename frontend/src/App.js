import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import FileUpload from './components/FileUpload';
import DocumentList from './components/DocumentList';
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
  const [activeTab, setActiveTab] = useState('chat');
  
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

  // Auto-dismiss alerts
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        stats={{ documents: documents.length, chunks: totalChunks }}
      />

      {/* Main Content */}
      <main className="ml-64 min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-200">
          <div className="px-8 py-4 flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-900">
                {activeTab === 'chat' && 'Ask Questions'}
                {activeTab === 'documents' && 'Document Management'}
                {activeTab === 'settings' && 'Sanitization Settings'}
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">
                {activeTab === 'chat' && 'Query your procurement documents with AI'}
                {activeTab === 'documents' && 'Upload and manage your document library'}
                {activeTab === 'settings' && 'Configure data protection rules'}
              </p>
            </div>
            
            {/* Status indicator */}
            <div className="flex items-center gap-4">
              {sanitizationConfig.enabled && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-full">
                  <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="text-xs font-medium text-green-700">Protected</span>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Alerts */}
        <div className="px-8 pt-4">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 animate-in slide-in-from-top-2">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-red-800">Error</p>
                <p className="text-sm text-red-600">{error}</p>
              </div>
              <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600 p-1">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          )}

          {success && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center gap-3 animate-in slide-in-from-top-2">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-green-800">Success</p>
                <p className="text-sm text-green-600">{success}</p>
              </div>
              <button onClick={() => setSuccess(null)} className="text-green-400 hover:text-green-600 p-1">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          )}
        </div>

        {/* Page Content */}
        <div className="px-8 pb-8">
          {/* Chat Tab */}
          {activeTab === 'chat' && (
            <div className="max-w-4xl">
              <ChatInterface 
                onAsk={handleAsk}
                isLoading={isAsking}
                messages={messages}
                onClear={handleClearChat}
                sanitizationEnabled={sanitizationConfig.enabled}
              />
            </div>
          )}

          {/* Documents Tab */}
          {activeTab === 'documents' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {/* Upload Section */}
              <div className="bg-white rounded-2xl border border-gray-200 p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">Upload Documents</h2>
                    <p className="text-sm text-gray-500">Add procurement PDFs to your knowledge base</p>
                  </div>
                </div>
                <FileUpload onUpload={handleUpload} isUploading={isUploading} />
              </div>

              {/* Documents List */}
              <div className="bg-white rounded-2xl border border-gray-200 p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">Document Library</h2>
                    <p className="text-sm text-gray-500">{documents.length} documents indexed</p>
                  </div>
                </div>
                <DocumentList 
                  documents={documents} 
                  onDelete={handleDelete} 
                  isDeleting={isDeleting} 
                />
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="max-w-3xl">
              <SanitizationSettings 
                config={sanitizationConfig} 
                onChange={setSanitizationConfig} 
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;

import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const ChatInterface = ({ onAsk, isLoading, messages, onClear, sanitizationEnabled }) => {
  const [input, setInput] = useState('');
  const [showSanitized, setShowSanitized] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onAsk(input.trim());
      setInput('');
    }
  };

  return (
    <div className="flex flex-col h-[600px] bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gray-50">
        <h3 className="font-semibold text-gray-800">Ask Questions</h3>
        <div className="flex items-center gap-4">
          {/* Sanitized/Original Toggle */}
          {sanitizationEnabled && (
            <div className="flex items-center gap-2 text-sm">
              <span className={showSanitized ? 'text-gray-400' : 'text-gray-700 font-medium'}>Original</span>
              <button
                onClick={() => setShowSanitized(!showSanitized)}
                className={`relative w-10 h-5 rounded-full transition-colors ${
                  showSanitized ? 'bg-amber-500' : 'bg-gray-300'
                }`}
              >
                <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                  showSanitized ? 'translate-x-5' : 'translate-x-0.5'
                }`} />
              </button>
              <span className={showSanitized ? 'text-amber-600 font-medium' : 'text-gray-400'}>Sanitized</span>
            </div>
          )}
          
          {messages.length > 0 && (
            <button
              onClick={onClear}
              className="text-sm text-gray-500 hover:text-red-500 transition-colors"
            >
              Clear Chat
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <svg className="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p className="text-center">Ask questions about your procurement documents</p>
            <p className="text-sm mt-2">Try: "What are the payment terms?" or "Compare supplier pricing"</p>
          </div>
        ) : (
          messages.map((msg, index) => (
            <ChatMessage key={index} message={msg} showSanitized={showSanitized} />
          ))
        )}
        
        {isLoading && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
            </div>
            <div className="bg-gray-100 rounded-lg p-3 max-w-[80%]">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about your documents..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
};

const ChatMessage = ({ message, showSanitized }) => {
  const isUser = message.role === 'user';
  const [showSources, setShowSources] = useState(false);
  const [showAuditLog, setShowAuditLog] = useState(false);

  // Determine which content to show
  const content = isUser 
    ? message.content 
    : (showSanitized ? message.sanitized_content : message.content);

  const hasSanitization = message.sanitization?.enabled && message.sanitization?.entities_masked > 0;

  return (
    <div className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
        isUser ? 'bg-blue-100' : 'bg-purple-100'
      }`}>
        {isUser ? (
          <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
        ) : (
          <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
          </svg>
        )}
      </div>

      {/* Message Content */}
      <div className={`max-w-[80%] ${isUser ? 'text-right' : ''}`}>
        <div className={`rounded-lg p-3 ${
          isUser ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-800'
        }`}>
          {isUser ? (
            <p>{content}</p>
          ) : (
            <div className="prose prose-sm max-w-none prose-table:border-collapse prose-th:border prose-th:border-gray-300 prose-th:p-2 prose-th:bg-gray-200 prose-td:border prose-td:border-gray-300 prose-td:p-2">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {content || message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Metadata row */}
        {!isUser && (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {/* Sanitization badge */}
            {hasSanitization && (
              <button
                onClick={() => setShowAuditLog(!showAuditLog)}
                className="inline-flex items-center gap-1 text-xs text-amber-600 hover:text-amber-800"
              >
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                {message.sanitization.entities_masked} entities masked
              </button>
            )}

            {/* Sources */}
            {message.sources && message.sources.length > 0 && (
              <button
                onClick={() => setShowSources(!showSources)}
                className="text-xs text-purple-600 hover:text-purple-800 flex items-center gap-1"
              >
                <svg className={`w-3 h-3 transition-transform ${showSources ? 'rotate-90' : ''}`} fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z"/>
                </svg>
                {message.sources.length} source{message.sources.length > 1 ? 's' : ''}
              </button>
            )}
          </div>
        )}

        {/* Audit Log */}
        {!isUser && showAuditLog && hasSanitization && (
          <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <h4 className="text-xs font-semibold text-amber-800 mb-2">Sanitization Audit Log</h4>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {message.sanitization.audit_log?.map((entry, idx) => (
                <div key={idx} className="text-xs flex items-center gap-2">
                  <span className="px-1.5 py-0.5 bg-amber-200 text-amber-800 rounded font-mono">
                    {entry.placeholder}
                  </span>
                  <span className="text-gray-500">←</span>
                  <span className="text-gray-700 truncate" title={entry.original}>
                    {entry.original.length > 30 ? entry.original.slice(0, 30) + '...' : entry.original}
                  </span>
                  <span className="text-gray-400 text-xs">({entry.type.replace('_', ' ')})</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sources */}
        {!isUser && showSources && message.source_chunks && (
          <div className="mt-2 space-y-2">
            {message.source_chunks?.map((chunk, idx) => (
              <div key={idx} className="text-xs bg-gray-50 border border-gray-200 rounded p-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-gray-700">{chunk.source}</span>
                  {chunk.relevance && (
                    <span className="text-gray-500">
                      {Math.round(chunk.relevance * 100)}% relevant
                    </span>
                  )}
                </div>
                <p className="text-gray-600 line-clamp-3">{chunk.text}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatInterface;

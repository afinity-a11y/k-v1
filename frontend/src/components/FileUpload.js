import React, { useState, useRef } from 'react';

const FileUpload = ({ onUpload, isUploading }) => {
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type === 'application/pdf') {
        onUpload(file);
      } else {
        alert('Please upload a PDF file');
      }
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      onUpload(e.target.files[0]);
    }
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  return (
    <div
      className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200
        ${dragActive 
          ? 'border-purple-500 bg-purple-50 scale-[1.02]' 
          : 'border-gray-200 hover:border-purple-300 hover:bg-gray-50'}
        ${isUploading ? 'opacity-60 pointer-events-none' : ''}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={handleClick}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf"
        onChange={handleChange}
        className="hidden"
      />
      
      <div className="flex flex-col items-center gap-4">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-colors ${
          dragActive 
            ? 'bg-purple-100' 
            : 'bg-gradient-to-br from-gray-100 to-gray-50'
        }`}>
          {isUploading ? (
            <div className="w-8 h-8 border-3 border-purple-500 border-t-transparent rounded-full animate-spin" />
          ) : (
            <svg
              className={`w-8 h-8 ${dragActive ? 'text-purple-500' : 'text-gray-400'}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
          )}
        </div>
        
        {isUploading ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-purple-600">Uploading document...</p>
            <p className="text-xs text-gray-400">Processing and indexing</p>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-gray-600">
              <span className="font-semibold text-purple-600 hover:text-purple-700">Click to browse</span>
              {' '}or drag and drop
            </p>
            <p className="text-xs text-gray-400">PDF files only, max 50MB</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUpload;

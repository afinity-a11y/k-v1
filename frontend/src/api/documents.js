import axios from "axios";

const API_BASE_URL = "http://127.0.0.1:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
});

export const uploadDocument = async (file) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post("/documents/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const listDocuments = async () => {
  const response = await api.get("/documents");
  return response.data;
};

export const deleteDocument = async (filename) => {
  const response = await api.delete(
    `/documents/${encodeURIComponent(filename)}`,
  );
  return response.data;
};

export const getStats = async () => {
  const response = await api.get("/documents/stats");
  return response.data;
};

export const healthCheck = async () => {
  const response = await api.get("/health");
  return response.data;
};

// Q&A APIs
export const askQuestion = async (question, conversationId = null, nChunks = 5, sanitizationConfig = null) => {
  const response = await api.post("/qa/ask", {
    question,
    conversation_id: conversationId,
    n_chunks: nChunks,
    sanitization: sanitizationConfig,
  });
  return response.data;
};

export const createConversation = async () => {
  const response = await api.post("/qa/conversations");
  return response.data;
};

export const getConversation = async (conversationId) => {
  const response = await api.get(`/qa/conversations/${conversationId}`);
  return response.data;
};

export const clearConversation = async (conversationId) => {
  const response = await api.delete(`/qa/conversations/${conversationId}`);
  return response.data;
};

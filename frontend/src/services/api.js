import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("rfq_auth_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractApiError(error, fallback = "Something went wrong. Please try again.") {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => item?.msg?.replace(/^Value error,\s*/i, "") || "Invalid input")
      .join(" ");
  }
  if (error?.message === "Network Error") {
    return "Cannot reach the API server. Make sure the FastAPI backend is running.";
  }
  return fallback;
}

export const authApi = {
  register: (payload) => apiClient.post("/auth/register", payload),
  login: (payload) => apiClient.post("/auth/login", payload),
  me: () => apiClient.get("/auth/me"),
};

export const rfqApi = {
  list: (params) => apiClient.get("/rfqs", { params }),
  get: (rfqId) => apiClient.get(`/rfqs/${rfqId}`),
  create: (payload) => apiClient.post("/rfqs", payload),
  getLeaderboard: (rfqId) => apiClient.get(`/rfqs/${rfqId}/leaderboard`),
  getBids: (rfqId) => apiClient.get(`/rfqs/${rfqId}/bids`),
  getActivity: (rfqId) => apiClient.get(`/rfqs/${rfqId}/activity`),
  submitBid: (rfqId, payload) => apiClient.post(`/rfqs/${rfqId}/bids`, payload),
};

export const dashboardApi = {
  summary: () => apiClient.get("/dashboard/summary"),
};

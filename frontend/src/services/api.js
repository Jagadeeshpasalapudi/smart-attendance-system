
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "https://smart-attendance-system-97k8.onrender.com/api",
  timeout: 120000,
});

export default api;

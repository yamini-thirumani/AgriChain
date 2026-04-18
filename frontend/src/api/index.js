import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

/** Origin for static files (e.g. /uploads) — VITE_API_URL ends with /api */
export const apiAssetOrigin = String(import.meta.env.VITE_API_URL || "").replace(/\/api\/?$/, "");

export const toAssetUrl = (path) => {
  if (!path) return "";
  if (String(path).startsWith("http")) return path;
  const origin = apiAssetOrigin || "";
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${origin}${normalized}`;
};

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("agrichain_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;


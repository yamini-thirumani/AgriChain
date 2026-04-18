import api from "./index";

export const createCrop = (data) =>
  api.post("/crops", data, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const getCrops = (params) => api.get("/crops", { params });
export const getMyCrops = () => api.get("/crops/my");
export const updateCropStatus = (id, status) => api.patch(`/crops/${id}/status`, { status });
export const getMandiPrice = (cropType) => api.get(`/mandi/${cropType}`);


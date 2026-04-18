import api from "./index";

export const getShipment = (id) => api.get(`/shipments/${id}`);
export const getMyShipments = () => api.get("/shipments/my");
export const getAvailableShipments = () => api.get("/shipments/available");
export const acceptShipment = (id) => api.patch(`/shipments/${id}/accept`);
/** Pass `FormData` — axios sets multipart boundaries automatically */
export const addCheckpoint = (id, formData) => api.post(`/shipments/${id}/checkpoint`, formData);
export const confirmDelivery = (id) => api.patch(`/shipments/${id}/confirm`);


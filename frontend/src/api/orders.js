import api from "./index";

export const placeOrder = (data) => api.post("/orders", data);
export const getMyOrders = () => api.get("/orders/my");
export const acceptOrder = (id) => api.patch(`/orders/${id}/accept`);
export const rejectOrder = (id, reason) => api.patch(`/orders/${id}/reject`, { reason });
export const rateFarmer = (id, data) => api.post(`/orders/${id}/rate`, data);
export const raiseDispute = (id, note) => api.post(`/orders/${id}/dispute`, { note });


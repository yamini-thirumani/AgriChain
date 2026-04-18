import api from "./index";

export const getTrace = (qrId) => api.get(`/trace/${qrId}`);


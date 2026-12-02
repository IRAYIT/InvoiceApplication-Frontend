import { api } from "./authClient";

const API_BASE_URL = "/api/v1/time-reports";

const TimeReportService = {
  getReportsByClientId: (clientId) => api.get(`${API_BASE_URL}/client/${clientId}`),
  createReport: (clientId, payload) => api.post(`${API_BASE_URL}/client/${clientId}`, payload),
  updateReport: (reportId, payload) => api.put(`${API_BASE_URL}/${reportId}`, payload),
  toggleInvoiced: (reportId, invoiced) => api.patch(`${API_BASE_URL}/${reportId}/invoiced`, { invoiced }),
  deleteReport: (reportId) => api.delete(`${API_BASE_URL}/${reportId}`),
};

export default TimeReportService;
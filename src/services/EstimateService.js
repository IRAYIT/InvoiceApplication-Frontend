import { api } from "./authClient";

// Matches EstimateController exactly:
//   POST   /api/v1/estimates
//   GET    /api/v1/estimates
//   GET    /api/v1/estimates/{id}
//   PUT    /api/v1/estimates/{id}
//   DELETE /api/v1/estimates/{id}
const API_BASE = "https://invoice-app-iray-gvctcjhfe6gzf0cc.centralindia-01.azurewebsites.net/api/v1/estimates";

const EstimateService = {
  createEstimate: (payload) => api.post(API_BASE, payload),
  getAllEstimates: () => api.get(API_BASE),
  getEstimateById: (id) => api.get(`${API_BASE}/${id}`),
  getEstimatesByClientId: (clientId) => api.get(`${API_BASE}/client/${clientId}`),
  updateEstimate: (id, payload) => api.put(`${API_BASE}/${id}`, payload),
  deleteEstimate: (id) => api.delete(`${API_BASE}/${id}`),
  sendEstimate: (id) => api.patch(`${API_BASE}/${id}/send`),
  approveEstimate: (id) => api.patch(`${API_BASE}/${id}/approve`),
  rejectEstimate: (id) => api.patch(`${API_BASE}/${id}/reject`),
  convertToInvoice: (id) => api.post(`${API_BASE}/${id}/convert-to-invoice`),
  updateCurrency: (id, currency) =>
    api.patch(`${API_BASE}/${id}/currency`, null, { params: { currency } }),
};

export default EstimateService;
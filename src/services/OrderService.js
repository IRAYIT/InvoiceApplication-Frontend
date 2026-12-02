import { api } from "./authClient";

const API_BASE_URL = "/api/v1/orders";

const OrderService = {
  createOrder: (payload) => api.post(API_BASE_URL, payload),

  updateOrder: (id, payload) => api.put(`${API_BASE_URL}/${id}`, payload),

  updateOrderStatus: (id, status) =>
    api.patch(`${API_BASE_URL}/${id}/status`, { status }),

  getOrderById: (id) => api.get(`${API_BASE_URL}/${id}`),

  getAllOrders: (params = {}) => api.get(API_BASE_URL, { params }),

  getOrdersByClient: (clientId) => api.get(`${API_BASE_URL}/client/${clientId}`),

  deleteOrder: (id) => api.delete(`${API_BASE_URL}/${id}`),
};

export default OrderService;
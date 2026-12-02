import { api } from "./authClient";

const API_URL = "/api/v1/client-contacts";

const ClientContactService = {

  getContactsByClientId: (clientId) =>
    api.get(`${API_URL}/client/${clientId}`),

  createContact: (clientId, data) =>
    api.post(`${API_URL}/client/${clientId}`, data),

  updateContact: (contactId, data) =>
    api.put(`${API_URL}/${contactId}`, data),

  deleteContact: (contactId) =>
    api.delete(`${API_URL}/${contactId}`),
};

export default ClientContactService;
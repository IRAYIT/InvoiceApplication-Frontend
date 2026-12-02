import { api } from "./authClient";

const API_BASE_URL = "https://invoice-app-iray-gvctcjhfe6gzf0cc.centralindia-01.azurewebsites.net/api/invoices";

const InvoiceService = {
  // Get all invoices
  getAllInvoices() {
    return api.get(API_BASE_URL);
  },

  getInvoicesByClientId(clientId) {
    return api.get(`${API_BASE_URL}/client/${clientId}`);
  },

  // Get invoice by id
  getInvoiceById(id) {
    return api.get(`${API_BASE_URL}/${id}`);
  },

  // Create invoice
  createInvoice(invoice) {
    return api.post(API_BASE_URL, invoice);
  },

  // Update invoice
  updateInvoice(id, invoice) {
    return api.put(`${API_BASE_URL}/${id}`, invoice);
  },

  // Delete invoice
  deleteInvoice(id) {
    return api.delete(`${API_BASE_URL}/${id}`);
  },

  // Search invoices
  searchInvoices(keyword) {
    return api.get(`${API_BASE_URL}/search`, { params: { keyword } });
  },

  // Get payment history + summary for an invoice
  getPayments(invoiceId) {
    return api.get(`${API_BASE_URL}/${invoiceId}/payments`);
  },

  // Record a new payment against an invoice
  addPayment(invoiceId, payload) {
    return api.post(`${API_BASE_URL}/${invoiceId}/payments`, payload);
  },

  // Send invoice by e-mail (optionally with message + attachment)
  sendInvoiceByEmail(id, formData) {
    return api.post(`${API_BASE_URL}/${id}/send/email`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  // Send invoice email with generated PDF and optional additional attachment
  sendPaidInvoiceEmail(
    id,
    recipientEmail,
    personalMessage = "",
    attachment = null
  ) {
    const formData = new FormData();

    formData.append("recipientEmail", recipientEmail);
    formData.append("personalMessage", personalMessage);

    if (attachment) {
      formData.append("attachment", attachment);
    }

    return api.post(
      `${API_BASE_URL}/${id}/send-email`,
      formData
    );
  },
  // Send invoice by postal mail
  sendInvoiceByPost(id, payload) {
    return api.post(`${API_BASE_URL}/${id}/send/post`, payload);
  },

  // Send invoice by e-invoice
  sendInvoiceByEInvoice(id, payload) {
    return api.post(`${API_BASE_URL}/${id}/send/e-invoice`, payload);
  },

  // Download/view the generated invoice PDF
  downloadInvoicePdf(id) {
    return api.get(`${API_BASE_URL}/${id}/pdf`, { responseType: "blob" });
  },

  // Toggle the plain Sent checkbox — distinct from the send-by-email/post/
  // e-invoice endpoints, so history reads "Marked as sent"/"unsent"
  markInvoiceSent(id) {
    return api.put(`${API_BASE_URL}/${id}/mark-sent`);
  },

  markInvoiceUnsent(id) {
    return api.put(`${API_BASE_URL}/${id}/mark-unsent`);
  },
};

export default InvoiceService;
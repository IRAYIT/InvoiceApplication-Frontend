import { api } from "./authClient";

const PRODUCTS_URL = "https://invoice-app-iray-gvctcjhfe6gzf0cc.centralindia-01.azurewebsites.net/api/v1/products";
const PRODUCT_GROUPS_URL = "https://invoice-app-iray-gvctcjhfe6gzf0cc.centralindia-01.azurewebsites.net/api/v1/product-groups";

const ProductService = {
  // Products
  getAllProducts: () => api.get(PRODUCTS_URL),
  getProductById: (id) => api.get(`${PRODUCTS_URL}/${id}`),
  createProduct: (payload) => api.post(PRODUCTS_URL, payload),
  updateProduct: (id, payload) => api.put(`${PRODUCTS_URL}/${id}`, payload),
  deleteProduct: (id) => api.delete(`${PRODUCTS_URL}/${id}`),

  // Product groups
  getAllProductGroups: () => api.get(PRODUCT_GROUPS_URL),
  createProductGroup: (payload) => api.post(PRODUCT_GROUPS_URL, payload),
  updateProductGroup: (id, payload) => api.put(`${PRODUCT_GROUPS_URL}/${id}`, payload),
  deleteProductGroup: (id) => api.delete(`${PRODUCT_GROUPS_URL}/${id}`),
};

export default ProductService;
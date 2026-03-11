import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8080/api',
    headers: {
        'Content-Type': 'application/json'
    }
});

export const dashboardService = {
    getSalesToday: () => api.get('/dashboard/sales-today'),
    getTopProducts: () => api.get('/dashboard/top-products'),
    getLowStock: () => api.get('/dashboard/low-stock')
};

export const productService = {
    getAll: () => api.get('/products'),
    create: (data) => api.post('/products', data),
    update: (id, data) => api.put(`/products/${id}`, data),
    delete: (id) => api.delete(`/products/${id}`),
    deleteVariant: (variantId) => api.delete(`/products/variants/${variantId}`),
    getVariants: () => api.get('/variants'),
    searchVariants: (query) => api.get(`/variants/search?q=${encodeURIComponent(query)}`),
    createVariant: (data) => api.post('/variants', data)
};

export const inventoryService = {
    getAll: () => api.get('/inventory'),
    update: (variantId, data) => api.patch(`/inventory/${variantId}`, data)
};

export const posService = {
    scanBarcode: (barcode) => api.get(`/barcode/${barcode}`),
    createInvoice: (data) => api.post('/invoices', data)
};

export const invoiceService = {
    getAll: (page = 0, size = 10) => api.get(`/invoices?page=${page}&size=${size}`),
    print: (id) => api.get(`/invoices/${id}/print`)
};

export default api;

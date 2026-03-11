import { useState, useEffect } from 'react';
import { productService, inventoryService } from '../services/api';
import { Plus, Minus, ChevronDown, ChevronRight, Package, Edit2, Trash2, X } from 'lucide-react';
import './Products.css';

const SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'Free Size'];

const emptyProduct = {
    name: '', category: '', description: '', basePrice: '',
    variants: [{ size: 'M', color: 'Default', quantity: '' }]
};

const Products = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedProduct, setExpandedProduct] = useState(null);

    const [showModal, setShowModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [formData, setFormData] = useState({ ...emptyProduct });

    const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);

    useEffect(() => { fetchProducts(); }, []);

    const fetchProducts = async () => {
        try {
            const response = await productService.getAll();
            setProducts(response.data);
        } catch (error) {
            console.error("Failed to fetch products:", error);
        } finally {
            setLoading(false);
        }
    };

    // --- Modal helpers ---
    const openCreateModal = () => {
        setEditingProduct(null);
        setFormData({ ...emptyProduct, variants: [{ size: 'M', color: 'Default', quantity: '' }] });
        setShowModal(true);
    };

    const openEditModal = (product) => {
        setEditingProduct(product);
        setFormData({
            name: product.name,
            category: product.category,
            description: product.description || '',
            basePrice: product.basePrice?.toString() || '',
            variants: [] // variants are not editable here, only in the expanded row
        });
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingProduct(null);
        setFormData({ ...emptyProduct });
    };

    // --- Variant rows for create ---
    const addVariantRow = () => {
        setFormData({
            ...formData,
            variants: [...formData.variants, { size: 'L', color: 'Default', quantity: '' }]
        });
    };

    const removeVariantRow = (idx) => {
        if (formData.variants.length <= 1) return;
        setFormData({
            ...formData,
            variants: formData.variants.filter((_, i) => i !== idx)
        });
    };

    const updateVariant = (idx, field, value) => {
        const updated = [...formData.variants];
        updated[idx] = { ...updated[idx], [field]: value };
        setFormData({ ...formData, variants: updated });
    };

    // --- CRUD ---
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingProduct) {
                await productService.update(editingProduct.id, {
                    name: formData.name,
                    category: formData.category,
                    description: formData.description,
                    basePrice: parseFloat(formData.basePrice)
                });
            } else {
                await productService.create({
                    name: formData.name,
                    category: formData.category,
                    description: formData.description,
                    basePrice: parseFloat(formData.basePrice),
                    variants: formData.variants.map(v => ({
                        size: v.size,
                        color: v.color,
                        quantity: parseInt(v.quantity) || 0
                    }))
                });
            }
            closeModal();
            fetchProducts();
        } catch (error) {
            alert("Failed to save product: " + (error.response?.data?.error || error.message));
        }
    };

    const handleDeleteProduct = async (id) => {
        try {
            await productService.delete(id);
            setShowDeleteConfirm(null);
            if (expandedProduct === id) setExpandedProduct(null);
            fetchProducts();
        } catch (error) {
            alert("Failed to delete product: " + (error.response?.data?.error || error.message));
        }
    };

    const handleDeleteVariant = async (variantId) => {
        try {
            await productService.deleteVariant(variantId);
            fetchProducts();
        } catch (error) {
            alert("Failed to delete variant: " + (error.response?.data?.error || error.message));
        }
    };

    const handleInventoryChange = async (variantId, currentQty, delta) => {
        const newQty = Math.max(0, currentQty + delta);
        try {
            await inventoryService.update(variantId, { quantity: newQty });
            fetchProducts();
        } catch (error) {
            alert("Failed to update inventory");
        }
    };

    const toggleExpand = (id) => {
        setExpandedProduct(expandedProduct === id ? null : id);
    };

    const getTotalStock = (product) => {
        if (!product.variants) return 0;
        return product.variants.reduce((sum, v) => sum + (v.inventoryQuantity || 0), 0);
    };

    if (loading) return <div className="loading">Loading products...</div>;

    return (
        <div className="page-container fade-in">
            <div className="page-header">
                <h1><Package size={22} style={{ verticalAlign: 'middle', marginRight: '8px' }} />Inventory Management</h1>
                <button className="btn btn-primary" onClick={openCreateModal}>
                    <Plus size={16} /> Add Product
                </button>
            </div>

            <div className="card full-width-card">
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th style={{ width: '30px' }}></th>
                                <th>Product</th>
                                <th>Category</th>
                                <th>Price</th>
                                <th>Total Stock</th>
                                <th>Variants</th>
                                <th style={{ width: '80px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.length === 0 ? (
                                <tr><td colSpan="7" className="text-center">No products found. Add your first product above.</td></tr>
                            ) : (
                                products.map(product => (
                                    <tbody key={product.id}>
                                        <tr onClick={() => toggleExpand(product.id)} style={{ cursor: 'pointer' }}>
                                            <td>
                                                {expandedProduct === product.id
                                                    ? <ChevronDown size={14} />
                                                    : <ChevronRight size={14} />}
                                            </td>
                                            <td>
                                                <strong>{product.name}</strong>
                                                {product.description && <><br /><span className="text-secondary" style={{ fontSize: '0.75rem' }}>{product.description}</span></>}
                                            </td>
                                            <td><span className="badge badge-primary">{product.category}</span></td>
                                            <td>₹{product.basePrice?.toFixed(2)}</td>
                                            <td>
                                                <span className={`badge ${getTotalStock(product) > 0 ? 'badge-success' : 'badge-danger'}`}>
                                                    {getTotalStock(product)} units
                                                </span>
                                            </td>
                                            <td>{product.variants?.length || 0}</td>
                                            <td>
                                                <div className="action-group" onClick={e => e.stopPropagation()}>
                                                    <button className="btn-icon" title="Edit" onClick={() => openEditModal(product)}>
                                                        <Edit2 size={14} />
                                                    </button>
                                                    <button className="btn-icon text-danger" title="Delete" onClick={() => setShowDeleteConfirm(product.id)}>
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>

                                        {expandedProduct === product.id && product.variants?.map(v => (
                                            <tr key={`v-${v.id}`} className="variant-row">
                                                <td></td>
                                                <td style={{ paddingLeft: '2rem' }}>
                                                    <span className="badge badge-warning" style={{ marginRight: '0.5rem' }}>{v.size}</span>
                                                    {v.color !== 'Default' && <span className="text-secondary">{v.color}</span>}
                                                </td>
                                                <td><span className="text-secondary" style={{ fontSize: '0.7rem' }}>{v.sku}</span></td>
                                                <td>₹{v.price?.toFixed(2) || product.basePrice?.toFixed(2)}</td>
                                                <td>
                                                    <div className="qty-controls">
                                                        <button className="btn-icon" onClick={() => handleInventoryChange(v.id, v.inventoryQuantity || 0, -1)}>
                                                            <Minus size={14} />
                                                        </button>
                                                        <span className="qty-display">{v.inventoryQuantity || 0}</span>
                                                        <button className="btn-icon" onClick={() => handleInventoryChange(v.id, v.inventoryQuantity || 0, 1)}>
                                                            <Plus size={14} />
                                                        </button>
                                                    </div>
                                                </td>
                                                <td></td>
                                                <td>
                                                    <button className="btn-icon text-danger" title="Delete variant" onClick={() => handleDeleteVariant(v.id)}>
                                                        <Trash2 size={12} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Create / Edit Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal-content card" onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h2>{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
                            <button className="btn-icon" onClick={closeModal}><X size={18} /></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Product Name *</label>
                                    <input required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Classic T-Shirt" />
                                </div>
                                <div className="form-group">
                                    <label>Category *</label>
                                    <input required value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} placeholder="e.g. Apparel" />
                                </div>
                                <div className="form-group">
                                    <label>Base Price (₹) *</label>
                                    <input required type="number" step="0.01" min="0.01" value={formData.basePrice} onChange={e => setFormData({ ...formData, basePrice: e.target.value })} placeholder="299.00" />
                                </div>
                                <div className="form-group">
                                    <label>Description</label>
                                    <input value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="Optional" />
                                </div>
                            </div>

                            {/* Only show variant rows for new products */}
                            {!editingProduct && (
                                <div className="variants-section mt-2">
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                                        <label style={{ margin: 0, fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>Size Variants & Stock</label>
                                        <button type="button" className="btn btn-ghost btn-sm" onClick={addVariantRow}>
                                            <Plus size={14} /> Add Size
                                        </button>
                                    </div>

                                    {formData.variants.map((v, idx) => (
                                        <div key={idx} className="variant-input-row">
                                            <select value={v.size} onChange={e => updateVariant(idx, 'size', e.target.value)} style={{ flex: 1 }}>
                                                {SIZES.map(s => <option key={s} value={s}>{s}</option>)}
                                            </select>
                                            <input
                                                type="number"
                                                min="0"
                                                placeholder="Qty"
                                                value={v.quantity}
                                                onChange={e => updateVariant(idx, 'quantity', e.target.value)}
                                                style={{ flex: 1, maxWidth: '100px' }}
                                            />
                                            {formData.variants.length > 1 && (
                                                <button type="button" className="btn-icon text-danger" onClick={() => removeVariantRow(idx)}>
                                                    <Minus size={14} />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="modal-actions">
                                <button type="button" className="btn btn-ghost" onClick={closeModal}>Cancel</button>
                                <button type="submit" className="btn btn-primary">
                                    {editingProduct ? 'Save Changes' : 'Create Product'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation */}
            {showDeleteConfirm && (
                <div className="modal-overlay" onClick={() => setShowDeleteConfirm(null)}>
                    <div className="modal-content card delete-confirm-card" onClick={e => e.stopPropagation()}>
                        <h2>Delete Product</h2>
                        <p className="text-secondary" style={{ margin: '0.5rem 0 1rem' }}>
                            This will permanently delete this product, all its variants, and associated inventory. This action cannot be undone.
                        </p>
                        <div className="modal-actions">
                            <button className="btn btn-ghost" onClick={() => setShowDeleteConfirm(null)}>Cancel</button>
                            <button className="btn btn-danger" onClick={() => handleDeleteProduct(showDeleteConfirm)}>
                                <Trash2 size={14} /> Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Products;

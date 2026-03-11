import { useState } from 'react';
import { posService, productService } from '../services/api';
import { Search, Plus, Minus, Trash2, CreditCard, Banknote, Receipt, User, Smartphone, ShoppingCart } from 'lucide-react';
import './POS.css';

const POS = () => {
    const [barcode, setBarcode] = useState('');
    const [cart, setCart] = useState([]);
    const [error, setError] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('CASH');
    const [isProcessing, setIsProcessing] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    const [customerName, setCustomerName] = useState('');
    const [customerContact, setCustomerContact] = useState('');
    const [discountPercentage, setDiscountPercentage] = useState(0);
    const [cgstPercentage, setCgstPercentage] = useState(0);
    const [sgstPercentage, setSgstPercentage] = useState(0);

    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);

    const handleSearch = async (e) => {
        const query = e.target.value;
        setSearchQuery(query);
        if (query.length >= 1) {
            try {
                const res = await productService.searchVariants(query);
                setSearchResults(res.data || []);
            } catch (err) {
                setSearchResults([]);
            }
        } else {
            setSearchResults([]);
        }
    };

    const addToCart = (variant) => {
        if (!variant || !variant.id) {
            setError('Invalid product data');
            return;
        }

        const existingItem = cart.find(item => item.productVariantId === variant.id);
        const stock = variant.inventoryQuantity || 0;

        if (existingItem) {
            if (existingItem.quantity + 1 > stock) {
                setError(`Insufficient stock for ${variant.productName} (${variant.size}). Available: ${stock}`);
                return;
            }
            setCart(cart.map(item =>
                item.productVariantId === variant.id
                    ? { ...item, quantity: item.quantity + 1 }
                    : item
            ));
        } else {
            if (stock < 1) {
                setError(`${variant.productName} (${variant.size}) is out of stock`);
                return;
            }
            setCart([...cart, {
                productVariantId: variant.id,
                productName: variant.productName || 'Unknown',
                size: variant.size || '-',
                color: variant.color || '-',
                price: variant.price || 0,
                barcode: variant.barcode,
                inventoryQuantity: stock,
                quantity: 1
            }]);
        }
        setSearchQuery('');
        setSearchResults([]);
        setError('');
    };

    const updateCartQty = (index, delta) => {
        const newCart = [...cart];
        const item = newCart[index];
        const newQty = item.quantity + delta;
        if (newQty < 1) return;
        if (newQty > item.inventoryQuantity) {
            setError(`Max stock: ${item.inventoryQuantity}`);
            return;
        }
        newCart[index] = { ...item, quantity: newQty };
        setCart(newCart);
        setError('');
    };

    const handleScan = async (e) => {
        e.preventDefault();
        if (!barcode.trim()) return;
        try {
            const searchRes = await productService.searchVariants(barcode);
            const fullVariant = searchRes.data?.find(v => v.barcode === barcode);
            if (fullVariant) {
                addToCart(fullVariant);
                setBarcode('');
            } else {
                setError('Product not found for this barcode.');
            }
        } catch (err) {
            setError('Error scanning barcode.');
        }
    };

    const removeFromCart = (index) => {
        setCart(cart.filter((_, i) => i !== index));
    };

    const calculateTotals = () => {
        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const discountAmount = subtotal * (discountPercentage / 100);
        const taxableAmount = subtotal - discountAmount;
        const cgst = taxableAmount * (cgstPercentage / 100);
        const sgst = taxableAmount * (sgstPercentage / 100);
        const total = taxableAmount + cgst + sgst;

        return {
            subtotal: subtotal.toFixed(2),
            discount: discountAmount.toFixed(2),
            cgst: cgst.toFixed(2),
            sgst: sgst.toFixed(2),
            total: total.toFixed(2)
        };
    };

    const handleCheckout = async () => {
        if (cart.length === 0) return;
        setIsProcessing(true);
        setError('');

        try {
            const payload = {
                paymentMethod,
                customerName,
                customerContact,
                discountPercentage,
                cgstPercentage,
                sgstPercentage,
                igstPercentage: 0,
                items: cart.map(item => ({
                    productVariantId: item.productVariantId,
                    quantity: item.quantity
                }))
            };

            await posService.createInvoice(payload);
            setSuccessMessage('Invoice created successfully!');
            setCart([]);
            setCustomerName('');
            setCustomerContact('');
            setDiscountPercentage(0);
            setCgstPercentage(0);
            setSgstPercentage(0);
            setTimeout(() => setSuccessMessage(''), 3000);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to process invoice.');
        } finally {
            setIsProcessing(false);
        }
    };

    const totals = calculateTotals();
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

    return (
        <div className="pos-page fade-in">
            <div className="pos-grid">
                {/* Left: Products */}
                <div className="scanner-section card">
                    <h2><ShoppingCart size={18} style={{ marginRight: '6px', verticalAlign: 'middle' }} /> Bill Items</h2>

                    {error && <div className="alert-error">{error}</div>}
                    {successMessage && <div className="alert-success">{successMessage}</div>}

                    <div className="search-bar-wrapper" style={{ marginBottom: '1rem' }}>
                        <Search size={16} className="search-icon-abs" />
                        <input
                            type="text"
                            placeholder="Search product name, SKU, or barcode..."
                            value={searchQuery}
                            onChange={handleSearch}
                            className="search-input-main"
                            autoFocus
                        />
                        {searchResults.length > 0 && (
                            <ul className="search-dropdown-menu">
                                {searchResults.map(res => (
                                    <li key={res.id} onClick={() => addToCart(res)}>
                                        <div className="search-item-info">
                                            <span className="item-name">{res.productName}</span>
                                            <span className="item-meta">
                                                <span className="badge badge-warning" style={{ marginRight: '4px' }}>{res.size}</span>
                                                {res.sku}
                                            </span>
                                        </div>
                                        <div className="search-item-price">
                                            <span className="item-stock">Stock: {res.inventoryQuantity || 0}</span>
                                            <span className="item-price-tag">₹{(res.price || 0).toFixed(2)}</span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="table-container pos-table">
                        <table>
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Item</th>
                                    <th>Size</th>
                                    <th>Rate</th>
                                    <th>Qty</th>
                                    <th>Amount</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {cart.length === 0 ? (
                                    <tr><td colSpan="7" className="text-center">Search and add products above</td></tr>
                                ) : (
                                    cart.map((item, index) => (
                                        <tr key={index}>
                                            <td className="text-secondary">{index + 1}</td>
                                            <td><strong>{item.productName}</strong></td>
                                            <td><span className="badge badge-warning">{item.size}</span></td>
                                            <td>₹{item.price.toFixed(2)}</td>
                                            <td>
                                                <div className="qty-controls">
                                                    <button className="btn-icon" onClick={() => updateCartQty(index, -1)}>
                                                        <Minus size={12} />
                                                    </button>
                                                    <span className="qty-display">{item.quantity}</span>
                                                    <button className="btn-icon" onClick={() => updateCartQty(index, 1)}>
                                                        <Plus size={12} />
                                                    </button>
                                                </div>
                                            </td>
                                            <td className="font-bold">₹{(item.price * item.quantity).toFixed(2)}</td>
                                            <td>
                                                <button className="btn-icon text-danger" onClick={() => removeFromCart(index)}>
                                                    <Trash2 size={14} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {cart.length > 0 && (
                        <div className="cart-footer">
                            <span className="text-secondary">{itemCount} item(s)</span>
                            <span className="font-bold">Subtotal: ₹{totals.subtotal}</span>
                        </div>
                    )}
                </div>

                {/* Right: Checkout */}
                <div className="checkout-section card">
                    <h2><Receipt size={18} style={{ marginRight: '6px', verticalAlign: 'middle' }} /> Checkout</h2>

                    <div className="checkout-form">
                        <div className="form-row-inline">
                            <div className="form-group" style={{ flex: 1 }}>
                                <label>Customer Name</label>
                                <input value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="Walk-in" />
                            </div>
                            <div className="form-group" style={{ flex: 1 }}>
                                <label>Phone</label>
                                <input value={customerContact} onChange={e => setCustomerContact(e.target.value)} placeholder="Optional" />
                            </div>
                        </div>

                        <div className="form-row-inline mt-1">
                            <div className="form-group" style={{ flex: 1 }}>
                                <label>Discount %</label>
                                <input type="number" min="0" max="100" value={discountPercentage} onChange={e => setDiscountPercentage(parseFloat(e.target.value) || 0)} />
                            </div>
                            <div className="form-group" style={{ flex: 1 }}>
                                <label>GST %</label>
                                <input type="number" min="0" max="100" value={cgstPercentage * 2} onChange={e => {
                                    const val = parseFloat(e.target.value) || 0;
                                    setCgstPercentage(val / 2);
                                    setSgstPercentage(val / 2);
                                }} />
                            </div>
                        </div>
                    </div>

                    <div className="summary-details mt-2">
                        <div className="summary-row">
                            <span>Subtotal</span>
                            <span>₹{totals.subtotal}</span>
                        </div>
                        {parseFloat(totals.discount) > 0 && (
                            <div className="summary-row">
                                <span>Discount ({discountPercentage}%)</span>
                                <span className="text-danger">-₹{totals.discount}</span>
                            </div>
                        )}
                        {(parseFloat(totals.cgst) + parseFloat(totals.sgst)) > 0 && (
                            <div className="summary-row">
                                <span>GST (CGST+SGST)</span>
                                <span>+₹{(parseFloat(totals.cgst) + parseFloat(totals.sgst)).toFixed(2)}</span>
                            </div>
                        )}
                        <div className="divider"></div>
                        <div className="summary-total">
                            <span>Total</span>
                            <span className="text-success">₹{totals.total}</span>
                        </div>
                    </div>

                    <div className="payment-methods mt-1">
                        <label>Payment</label>
                        <div className="method-buttons">
                            {['CASH', 'CARD', 'UPI'].map(method => (
                                <button key={method}
                                    className={`method-btn ${paymentMethod === method ? 'active' : ''}`}
                                    onClick={() => setPaymentMethod(method)}
                                >
                                    {method === 'CASH' && <Banknote size={16} />}
                                    {method === 'CARD' && <CreditCard size={16} />}
                                    {method === 'UPI' && <Smartphone size={16} />}
                                    {method}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button
                        className="btn btn-success checkout-btn mt-2"
                        onClick={handleCheckout}
                        disabled={cart.length === 0 || isProcessing}
                    >
                        {isProcessing ? 'Processing...' : `Generate Bill — ₹${totals.total}`}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default POS;

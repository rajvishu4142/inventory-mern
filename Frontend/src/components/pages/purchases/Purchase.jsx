import { useEffect, useCallback, useState } from 'react';
import '../../styles/AdminAction.css';
import Header from '../../includes/Header';
import Footer from '../../includes/Footer';
import { apiFetch } from '../../../apiFetch';

// Define the API endpoints for Purchases, Suppliers, and Products
const API_URL = 'https://inventory-mern-i29q.onrender.com/api/purchases';
const SUPPLIER_API_URL = 'https://inventory-mern-i29q.onrender.com/api/suppliers';
const PRODUCT_API_URL = 'https://inventory-mern-i29q.onrender.com/api/products';

function Purchase() {
    // Sidebar toggle state
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    // States for holding database records fetched from APIs
    const [purchases, setPurchases] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [products, setProducts] = useState([]);

    // UI Loading and Modal visibility states
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    // Form submission and error states
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    // --- 3-STEP FORM STATES ---
    // Controls which step (1, 2, or 3) is currently visible in the modal
    const [currentStep, setCurrentStep] = useState(1);

    // Step 1: Basic Info
    const [purchaseId, setPurchaseId] = useState(null); // Used to identify if we are updating an existing record
    const [invoiceNumber, setInvoiceNumber] = useState('');
    const [supplier, setSupplier] = useState('');
    // Initialize purchase date to today's date (YYYY-MM-DD)
    const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);

    // Step 2: Items Array
    const [items, setItems] = useState([]);
    // Temporary states for the single item being added before it goes into the items array
    const [selectedProduct, setSelectedProduct] = useState('');
    const [itemQuantity, setItemQuantity] = useState(1);
    const [itemPurchasePrice, setItemPurchasePrice] = useState('');

    // Step 3: Payment Info
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [paidAmount, setPaidAmount] = useState('');
    const [deleteId, setDeleteId] = useState(null);

    // Auto-calculate Total Amount dynamically from the items array
    const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.purchasePrice), 0);
    // Auto-calculate Due Amount dynamically (Total minus Paid)
    const dueAmount = totalAmount - (parseFloat(paidAmount) || 0);

    const getPurchaseProductName = (item) => {
        if (item.product?.productname) return item.product.productname;

        const productId = typeof item.product === 'object' ? item.product?._id : item.product;
        return products.find(product => product._id === productId)?.productname;
    };
    const supplierProducts = products.filter(product => {
        const productSupplierId = typeof product.supplier === 'object'
            ? product.supplier?._id
            : product.supplier;
        return String(productSupplierId || '') === String(supplier);
    });
    // Some suppliers have no products linked yet, so let staff select from the full catalog in that case.
    const availablePurchaseProducts = supplierProducts.length ? supplierProducts : products;

    // Fetch Purchases, Suppliers, and Products concurrently
    const loadInitialData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [purRes, supRes, prodRes] = await Promise.all([
                apiFetch(API_URL).then(res => res.json()),
                apiFetch(SUPPLIER_API_URL).then(res => res.json()),
                apiFetch(PRODUCT_API_URL).then(res => res.json())
            ]);

            // Extract the arrays from the responses, handling potential nesting
            setPurchases(Array.isArray(purRes) ? purRes : purRes.purchases || []);
            setSuppliers(Array.isArray(supRes) ? supRes : supRes.suppliers || []);
            setProducts(Array.isArray(prodRes) ? prodRes : prodRes.products || []);
            setError('');
        } catch (err) {
            console.error(err);
            setError('Unable to connect to the server to load data.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Trigger data fetch when component mounts
    useEffect(() => {
        loadInitialData();
    }, [loadInitialData]);

    // Resets all form fields and states back to their default values
    const resetForm = () => {
        setPurchaseId(null);
        setCurrentStep(1);
        setInvoiceNumber('');
        setSupplier('');
        setPurchaseDate(new Date().toISOString().split('T')[0]);
        setItems([]);
        setSelectedProduct('');
        setItemQuantity(1);
        setItemPurchasePrice('');
        setPaymentMethod('cash');
        setPaidAmount('');
        setError('');
        setSuccessMessage('');
    };

    // Prepares the modal for a new purchase entry
    const openAddModal = () => {
        resetForm();
        setIsModalOpen(true);
    };

    // Prepares the modal for editing an existing purchase entry
    const openEditModal = (purchase) => {
        resetForm();
        setPurchaseId(purchase._id);
        setInvoiceNumber(purchase.invoiceNumber || '');
        // Extract supplier ID if populated, otherwise use the raw string
        setSupplier(purchase.supplier?._id || purchase.supplier || '');
        setPurchaseDate(purchase.purchaseDate ? purchase.purchaseDate.substring(0, 10) : '');

        // Reconstruct the items array for the edit view
        if (purchase.items && Array.isArray(purchase.items)) {
            setItems(purchase.items.map(i => ({
                product: i.product?._id || i.product,
                productName: getPurchaseProductName(i) || 'Unknown Product',
                quantity: i.quantity,
                purchasePrice: i.purchasePrice
            })));
        }

        setPaymentMethod(purchase.paymentMethod || 'cash');
        setPaidAmount(purchase.paidAmount || 0);
        setIsModalOpen(true);
    };

    // Validates inputs for Step 1 before allowing progression to Step 2
    const handleNextStep1 = () => {
        if (!invoiceNumber.trim()) return setError('Invoice Number is required.');
        if (!supplier) return setError('Please select a supplier.');
        if (!purchaseDate) return setError('Purchase date is required.');
        setError('');
        setCurrentStep(2);

    };

    // Validates that at least one item exists in Step 2 before moving to Step 3
    const handleNextStep2 = () => {
        if (items.length === 0) return setError('Please add at least one item to the purchase.');
        setError('');
        // Automatically default the paid amount to the total amount when entering Step 3
        if (!paidAmount && paidAmount !== 0) setPaidAmount(totalAmount);
        setCurrentStep(3);
    };

    // Validates and adds a single product item into the main items array
    const handleAddItem = () => {
        if (!selectedProduct) return setError('Please select a product.');
        if (itemQuantity < 1) return setError('Quantity must be at least 1.');
        if (parseFloat(itemPurchasePrice) <= 0 || !itemPurchasePrice) return setError('Enter a valid purchase price.');

        // Find the actual product name from the loaded products list to display in the UI table
        const prodDetails = products.find(p => p._id === selectedProduct);

        const newItem = {
            product: selectedProduct,
            productName: prodDetails ? prodDetails.productname : 'Unknown',
            quantity: parseInt(itemQuantity),
            purchasePrice: parseFloat(itemPurchasePrice)
        };

        // Append the new item to the existing items array
        setItems([...items, newItem]);

        // Reset the individual item inputs for the next entry
        setSelectedProduct('');
        setItemQuantity(1);
        setItemPurchasePrice('');
        setError('');
    };

    // Removes a specific item from the items array based on its index
    const handleRemoveItem = (indexToRemove) => {
        setItems(items.filter((_, index) => index !== indexToRemove));
    };

    // Handles the final form submission to create or update the purchase
    const handleSubmit = async (e) => {
        e.preventDefault();

        // Final validation checks for payment amounts
        if (parseFloat(paidAmount) < 0) return setError('Paid amount cannot be negative.');
        if (parseFloat(paidAmount) > totalAmount) return setError('Paid amount cannot exceed total amount.');

        setIsSubmitting(true);
        setError('');
        setSuccessMessage('');

        const isEditing = Boolean(purchaseId);
        // Determine whether to hit the add endpoint or the update endpoint
        const targetUrl = isEditing ? `${API_URL}/${purchaseId}` : `${API_URL}/add`;

        try {
            const response = await apiFetch(targetUrl, {
                method: isEditing ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    supplier,
                    invoiceNumber,
                    purchaseDate,
                    // Map items to send only the data the backend expects (excluding productName)
                    items: items.map(i => ({ product: i.product, quantity: i.quantity, purchasePrice: i.purchasePrice })),
                    paymentMethod,
                    paidAmount: parseFloat(paidAmount),
                    ...(!isEditing && { createdBy: sessionStorage.getItem('name') || '' }),
                })
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.error || data.message || 'Failed to save purchase.');

            setSuccessMessage(data.message || 'Purchase saved successfully!');
            await loadInitialData();

            // Automatically close the modal after a short delay on success
            setTimeout(() => {
                setIsModalOpen(false);
                resetForm();
            }, 1000);

        } catch (err) {
            setError(err.message || 'Something went wrong.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Handles deleting a purchase record
    const handleDelete = async (e) => {
        e.preventDefault();
        if (!deleteId) return;
        setIsSubmitting(true);
        setError('');

        try {
            const response = await apiFetch(`${API_URL}/${deleteId}`, { method: 'DELETE' });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.message || 'Failed to delete.');

            setIsDeleteModalOpen(false);
            setDeleteId(null);
            await loadInitialData();
        } catch (err) {
            setError(err.message || 'Unable to delete purchase.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div>
            <Header isSidebarOpen={isSidebarOpen} toggleSidebar={() => setIsSidebarOpen((isOpen) => !isOpen)} />
            <main id="main" style={{ marginLeft: isSidebarOpen ? '220px' : '0', transition: 'margin-left 0.3s ease ' }}>
                <div className="container-header">
                    <div className="page-header">
                        <div className="page-title">
                            <h3><i className="fa-solid fa-cart-shopping" style={{ color: '#2563eb' }}></i> Purchase Management</h3>
                            <p>Organize and manage inventory product purchases</p>
                        </div>
                        {/* Opens the modal starting at Step 1 */}
                        <button type="button" className="btn btn-primary" onClick={openAddModal}>
                            <i className="fa-solid fa-plus"></i> Add Purchase
                        </button>
                    </div>

                    {error && !isModalOpen && !isDeleteModalOpen && (
                        <div role="alert" className="alert alert-danger" style={{ marginBottom: '15px', color: 'red' }}>
                            {error}
                            <button type="button" className='btn btn-sm btn-outline-danger' onClick={loadInitialData}>Retry</button>
                        </div>
                    )}

                    <div className="card">
                        <div className="table-responsive">
                            <table>
                                <thead>
                                    <tr>
                                        <th> Invoice No </th>
                                        <th> Supplier Name </th>
                                        <th> Product Name </th>
                                        <th> Date </th>
                                        <th> Total Amount </th>
                                        <th> Paid Amount </th>
                                        <th> Due Amount </th>
                                        <th> Method </th>
                                        <th> Status </th>
                                        <th className="text-right"> Actions </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {isLoading ? (
                                        <tr><td colSpan="9" style={{ textAlign: 'center', padding: '20px' }}>Loading...</td></tr>
                                    ) : purchases.length === 0 ? (
                                        <tr><td colSpan="9" style={{ textAlign: 'center', padding: '20px' }}>No purchases found.</td></tr>
                                    ) : (
                                        purchases.map((pur) => (
                                            <tr key={pur._id}>
                                                <td className="fw-bold" style={{ color: '#1e293b' }}>{pur.invoiceNumber || '-'}</td>
                                                <td>{pur.supplier?.supplierName || 'Unknown Supplier'}</td>
                                                <td>{pur.items?.map(getPurchaseProductName).filter(Boolean).join(', ') || pur.product?.productName || 'Unknown Product'}</td>
                                                <td className="text-muted">{pur.purchaseDate ? new Date(pur.purchaseDate).toLocaleDateString() : '-'}</td>
                                                <td className="text-muted">₹{pur.totalAmount?.toFixed(2) || '0.00'}</td>
                                                <td style={{ color: '#166534', fontWeight: '500' }}>₹{pur.paidAmount?.toFixed(2) || '0.00'}</td>
                                                <td style={{ color: '#991b1b', fontWeight: '500' }}>₹{pur.dueAmount?.toFixed(2) || '0.00'}</td>
                                                <td>
                                                    <span className="badge" style={{ background: '#e2e8f0', color: '#334155' }}>
                                                        {pur.paymentMethod?.toUpperCase()}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className="badge" style={{
                                                        background: pur.paymentStatus === 'paid' ? '#dcfce3' : pur.paymentStatus === 'partial' ? '#fef08a' : '#fee2e2',
                                                        color: pur.paymentStatus === 'paid' ? '#166534' : pur.paymentStatus === 'partial' ? '#854d0e' : '#991b1b'
                                                    }}>
                                                        {pur.paymentStatus?.toUpperCase()}
                                                    </span>
                                                </td>
                                                <td className="text-right">
                                                    <button type="button" className="btn btn-outline-primary btn-icon" onClick={() => openEditModal(pur)} title="Edit">
                                                        <i className="fa-solid fa-pen-to-square"></i>
                                                    </button>{' '}
                                                    <button type="button" className="btn btn-outline-danger btn-icon" onClick={() => { setDeleteId(pur._id); setIsDeleteModalOpen(true); }} title="Delete">
                                                        <i className="fa-solid fa-trash"></i>
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* --- 3-STEP MODAL START --- */}
                {isModalOpen && (
                    <div className="modal-overlay open" id="purchaseModal">
                        <div className="modal-container" style={{ maxWidth: '800px' }}>
                            <div className="modal-header">
                                <h4>{purchaseId ? 'Edit Purchase' : 'Add New Purchase'} - Step {currentStep} of 3</h4>
                                <button type="button" className="modal-close-btn" onClick={() => setIsModalOpen(false)}>&times;</button>
                            </div>

                            <div className="modal-body">
                                {error && <div className="alert alert-danger" style={{ color: 'red', marginBottom: '10px' }}>{error}</div>}
                                {successMessage && <div className="alert alert-success" style={{ color: 'green', marginBottom: '10px' }}>{successMessage}</div>}

                                {/* --- STEP 1 VIEW --- */}
                                {currentStep === 1 && (
                                    <div>
                                        <div className="form-group">
                                            <label className="form-label">Invoice Number <span>*</span></label>
                                            <input type="text" className="form-control" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} placeholder="Enter Invoice Number" required />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Supplier <span>*</span></label>
                                            <select className="form-select" value={supplier} onChange={(e) => setSupplier(e.target.value)} required>
                                                <option value="">Select Supplier</option>
                                                {suppliers.map(sup => (
                                                    <option key={sup._id} value={sup._id}>"{sup.supplierName}" --- {sup.companyName}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label">Purchase Date <span>*</span></label>
                                            <input type="date" className="form-control" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} required />
                                        </div>
                                        <button className="btn btn-primary" onClick={handleNextStep1}>Next: Add Items &rarr;</button>
                                    </div>
                                )}

                                {/* --- STEP 2 VIEW --- */}
                                {currentStep === 2 && (
                                    <div>
                                        <div style={{ display: 'flex', gap: '40px', marginBottom: '15px' }}>
                                            <div style={{ flex: 2 }}>
                                                <label className="form-label">Product</label>
                                                <select className="form-select" value={selectedProduct} onChange={(e) => setSelectedProduct(e.target.value)}>
                                                    <option value="">
                                                        {supplierProducts.length
                                                            ? 'Select Product'
                                                            : products.length
                                                                ? 'No products linked to supplier; select '
                                                                : 'No products available'}
                                                    </option>
                                                    {availablePurchaseProducts.map(product => (
                                                        <option key={product._id} value={product._id}>{product.productname}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <label className="form-label">Quantity</label>
                                                <input type="number" className="form-control" min="1" value={itemQuantity} onChange={(e) => setItemQuantity(e.target.value)} />
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <label className="form-label">Purchase Price</label>
                                                <input type="number" className="form-control" min="0.01" step="0.01" value={itemPurchasePrice} onChange={(e) => setItemPurchasePrice(e.target.value)} />
                                            </div>
                                            <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end' }}>
                                                <button type="button" className="btn btn-primary" onClick={handleAddItem} style={{ width: '100%' }}>Add</button>
                                            </div>
                                        </div>

                                        <table style={{ width: '100%', marginBottom: '20px', borderCollapse: 'collapse' }}>
                                            <thead style={{ background: '#f8fafc' }}>
                                                <tr>
                                                    <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Product</th>
                                                    <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Qty</th>
                                                    <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Price</th>
                                                    <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Subtotal</th>
                                                    <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Action</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {items.length === 0 ? (
                                                    <tr><td colSpan="5" style={{ textAlign: 'center', padding: '10px' }}>No items added yet.</td></tr>
                                                ) : (
                                                    items.map((item, index) => (
                                                        <tr key={index}>
                                                            <td style={{ padding: '8px', borderBottom: '1px solid #eee' }}>{item.productName}</td>
                                                            <td style={{ padding: '8px', borderBottom: '1px solid #eee' }}>{item.quantity}</td>
                                                            <td style={{ padding: '8px', borderBottom: '1px solid #eee' }}>₹{item.purchasePrice}</td>
                                                            <td style={{ padding: '8px', borderBottom: '1px solid #eee' }}>₹{(item.quantity * item.purchasePrice).toFixed(2)}</td>
                                                            <td style={{ padding: '8px', borderBottom: '1px solid #eee' }}>
                                                                <button type="button" className="btn btn-outline-danger btn-icon" onClick={() => handleRemoveItem(index)}><i className="fa-solid fa-trash"></i></button>
                                                            </td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>

                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <button className="btn btn-secondary" onClick={() => setCurrentStep(1)}>&larr; Back</button>
                                            <button className="btn btn-primary" onClick={handleNextStep2}>Next: Payment &rarr;</button>
                                        </div>
                                    </div>
                                )}

                                {/* --- STEP 3 VIEW --- */}
                                {currentStep === 3 && (
                                    <form onSubmit={handleSubmit}>
                                        <div style={{ background: '#f0fdf4', padding: '15px', borderRadius: '5px', marginBottom: '15px' }}>
                                            <h4 style={{ margin: 0, color: '#166534' }}>Total Amount: ₹{totalAmount.toFixed(2)}</h4>
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label">Payment Method <span>*</span></label>
                                            <select className="form-select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                                                <option value="cash">Cash</option>
                                                <option value="upi">UPI</option>
                                                <option value="card">Card / Bank Transfer</option>
                                            </select>
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label">Paid Amount <span>*</span></label>
                                            <input type="number" className="form-control" min="0" max={totalAmount} step="0.01" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} required />
                                        </div>

                                        <div className="form-group">
                                            <label className="form-label">Due Amount (Auto-Calculated)</label>
                                            <input type="text" className="form-control" value={`₹${dueAmount.toFixed(2)}`} disabled style={{ background: '#f1f5f9', fontWeight: 'bold' }} />
                                        </div>

                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px' }}>
                                            <button type="button" className="btn btn-secondary" onClick={() => setCurrentStep(2)} disabled={isSubmitting}>&larr; Back</button>
                                            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                                                {isSubmitting ? 'Saving...' : 'Save Complete Purchase'}
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ======= DELETE MODAL ========= */}
                {isDeleteModalOpen && (
                    <div className="modal-overlay open" id="deleteModal">
                        <div className="modal-container modal-container-sm">
                            <div className="delete-body">
                                <div className="delete-icon">
                                    <i className="fa-solid fa-triangle-exclamation"></i>
                                </div>
                                <h4>Delete Purchase?</h4>
                                <p>This action cannot be undone. It may also affect your product stock.</p>
                                {error && <div className="alert alert-danger" style={{ color: 'red' }}>{error}</div>}

                                <form onSubmit={handleDelete}>
                                    <div className="delete-actions">
                                        <button type="button" className="btn btn-secondary" onClick={() => setIsDeleteModalOpen(false)} disabled={isSubmitting}> Cancel </button>
                                        <button type="submit" className="btn btn-danger" disabled={isSubmitting}> {isSubmitting ? 'Deleting...' : 'Delete'} </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                )}
            </main>
            <Footer isSidebarOpen={isSidebarOpen} />
        </div>
    );
}

export default Purchase;
import { useCallback, useEffect, useState } from 'react';
import '../../styles/AdminAction.css';
import Header from '../../includes/Header';
import Footer from '../../includes/Footer';
import { apiFetch } from '../../../apiFetch';

const API_URL = 'https://inventory-mern-i29q.onrender.com/api/sales';
const CUSTOMER_API_URL = 'https://inventory-mern-i29q.onrender.com/api/customers';
const PRODUCT_API_URL = 'https://inventory-mern-i29q.onrender.com/api/products';

const today = () => new Date().toISOString().slice(0, 10);

function Sale() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [sales, setSales] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [saleId, setSaleId] = useState(null);
    const [deleteId, setDeleteId] = useState(null);
    const [currentStep, setCurrentStep] = useState(1);
    const [customerId, setCustomerId] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [customerQuery, setCustomerQuery] = useState('');
    const [customerMatches, setCustomerMatches] = useState([]);
    const [isSearchingCustomers, setIsSearchingCustomers] = useState(false);
    const [customerSearchError, setCustomerSearchError] = useState('');
    const [saleDate, setSaleDate] = useState(today());
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [items, setItems] = useState([]);
    const [selectedProduct, setSelectedProduct] = useState('');
    const [itemQuantity, setItemQuantity] = useState('1');
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const totalAmount = items.reduce((total, item) => total + item.quantity * item.sellingprice, 0);
    const selectedCustomer = customers.find(customer => customer._id === customerId);
    const selectedProductDetails = products.find(product => product._id === selectedProduct);

    useEffect(() => {
        const search = customerQuery.trim();
        if (!search || customerId) return undefined;

        const controller = new AbortController();
        const timeoutId = setTimeout(async () => {
            setIsSearchingCustomers(true);
            setCustomerSearchError('');
            try {
                const response = await apiFetch(
                    `${CUSTOMER_API_URL}?search=${encodeURIComponent(search)}`,
                    { signal: controller.signal }
                );
                const data = await response.json();
                if (!response.ok) throw new Error(data.message || 'Unable to search customers.');
                setCustomerMatches(Array.isArray(data) ? data : data.customers || []);
            } catch (searchError) {
                if (searchError.name !== 'AbortError') {
                    setCustomerSearchError(searchError.message || 'Unable to search customers.');
                }
            } finally {
                if (!controller.signal.aborted) setIsSearchingCustomers(false);
            }
        }, 250);

        return () => {
            clearTimeout(timeoutId);
            controller.abort();
        };
    }, [customerQuery, customerId]);

    const loadInitialData = useCallback(async () => {
        setIsLoading(true);
        try {
            const responses = await Promise.all([
                apiFetch(API_URL),
                apiFetch(CUSTOMER_API_URL),
                apiFetch(PRODUCT_API_URL),
            ]);
            const [salesData, customersData, productsData] = await Promise.all(
                responses.map(async response => {
                    const data = await response.json();
                    if (!response.ok) throw new Error(data.message || 'Unable to load sales data.');
                    return data;
                })
            );

            setSales(Array.isArray(salesData) ? salesData : salesData.sales || []);
            setCustomers(Array.isArray(customersData) ? customersData : customersData.customers || []);
            setProducts(Array.isArray(productsData) ? productsData : productsData.products || []);
            setError('');
        } catch (loadError) {
            console.error('Unable to load sales data:', loadError);
            setError('Unable to connect to the server.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            loadInitialData();
        }, 0);
        return () => window.clearTimeout(timeoutId);
    }, [loadInitialData]);

    const resetForm = () => {
        setSaleId(null);
        setCurrentStep(1);
        setCustomerId('');
        setCustomerName('');
        setCustomerPhone('');
        setCustomerQuery('');
        setCustomerMatches([]);
        setCustomerSearchError('');
        setIsSearchingCustomers(false);
        setSaleDate(today());
        setPaymentMethod('cash');
        setItems([]);
        setSelectedProduct('');
        setItemQuantity('1');
        setError('');
        setSuccessMessage('');
    };

    const openAddModal = () => {
        resetForm();
        setIsModalOpen(true);
    };

    const openEditModal = (sale) => {
        resetForm();
        setSaleId(sale._id);
        const currentCustomer = sale.customer && typeof sale.customer === 'object'
            ? sale.customer
            : customers.find(customer => customer._id === sale.customer);
        setCustomerId(currentCustomer?._id || sale.customer || '');
        setCustomerName(currentCustomer?.customerName || '');
        setCustomerPhone(currentCustomer?.phone || '');
        setSaleDate(sale.saleDate ? sale.saleDate.slice(0, 10) : today());
        setPaymentMethod(sale.paymentMethod || 'cash');
        setItems((sale.items || []).map(item => {
            const productId = item.product?._id || item.product;
            const product = products.find(entry => entry._id === productId);
            return {
                product: productId,
                productName: item.product?.productname || product?.productname || 'Unknown Product',
                quantity: item.quantity,
                sellingprice: item.sellingPrice ?? item.sellingprice,
            };
        }));
        setIsModalOpen(true);
    };

    const selectCustomer = (customer) => {
        setCustomers(current => current.some(entry => entry._id === customer._id)
            ? current
            : [customer, ...current]);
        setCustomerId(customer._id);
        setCustomerName(customer.customerName);
        setCustomerPhone(customer.phone || '');
        setCustomerQuery('');
        setCustomerMatches([]);
        setCustomerSearchError('');
        setIsSearchingCustomers(false);
        setError('');
    };

    const updateCustomerSearch = (field, value) => {
        setCustomerId('');
        setCustomerMatches([]);
        setCustomerSearchError('');
        setIsSearchingCustomers(false);
        const match = customerMatches.find(customer => field === 'name'
            ? customer.customerName.toLowerCase() === value.trim().toLowerCase()
            : customer.phone?.trim() === value.trim());
        if (match) {
            selectCustomer(match);
            return;
        }
        if (field === 'name') {
            setCustomerName(value);
        } else {
            setCustomerPhone(value);
        }
        setCustomerQuery(value);
    };

    const resolveCustomer = async () => {
        if (customerId) return customerId;

        const name = customerName.trim();
        const phone = customerPhone.trim();
        if (!name || !phone) throw new Error('Enter both customer name and mobile number.');

        const searchResponse = await apiFetch(`${CUSTOMER_API_URL}?search=${encodeURIComponent(phone)}`);
        const searchData = await searchResponse.json();
        if (!searchResponse.ok) throw new Error(searchData.message || 'Unable to find customer.');

        const existingCustomer = (Array.isArray(searchData) ? searchData : searchData.customers || [])
            .find(customer => customer.phone?.trim() === phone);
        if (existingCustomer) {
            if (existingCustomer.customerName.trim().toLowerCase() !== name.toLowerCase()) {
                throw new Error('This mobile number belongs to a different customer. Select the saved customer or use another number.');
            }
            selectCustomer(existingCustomer);
            return existingCustomer._id;
        }

        const createResponse = await apiFetch(`${CUSTOMER_API_URL}/sale`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                customerName: name,
                phone,
                createdBy: sessionStorage.getItem('name') || '',
            }),
        });
        const createData = await createResponse.json();
        if (!createResponse.ok) throw new Error(createData.message || 'Unable to add customer.');

        selectCustomer(createData.customer);
        return createData.customer._id;
    };

    const availableQuantity = (productId) => {
        const product = products.find(entry => entry._id === productId);
        const existingQuantity = saleId
            ? (sales.find(sale => sale._id === saleId)?.items || [])
                .filter(item => (item.product?._id || item.product) === productId)
                .reduce((sum, item) => sum + item.quantity, 0)
            : 0;
        return (product?.quantity || 0) + existingQuantity;
    };

    const handleAddItem = () => {
        const quantity = Number(itemQuantity);
        if (!selectedProductDetails) return setError('Select a product.');
        if (!Number.isInteger(quantity) || quantity < 1) return setError('Quantity must be at least 1.');

        const currentQuantity = items
            .filter(item => item.product === selectedProduct)
            .reduce((sum, item) => sum + item.quantity, 0);
        if (currentQuantity + quantity > availableQuantity(selectedProduct)) {
            return setError(`Only ${availableQuantity(selectedProduct) - currentQuantity} unit(s) are available.`);
        }
        if (selectedProductDetails.sellingprice <= 0) return setError('This product has no valid selling price.');

        setItems(current => {
            const existingIndex = current.findIndex(item => item.product === selectedProduct);
            if (existingIndex < 0) {
                return [...current, {
                    product: selectedProduct,
                    productName: selectedProductDetails.productname,
                    quantity,
                    sellingprice: selectedProductDetails.sellingprice,
                }];
            }
            return current.map((item, index) => index === existingIndex
                ? { ...item, quantity: item.quantity + quantity }
                : item);
        });
        setSelectedProduct('');
        setItemQuantity('1');
        setError('');
    };

    const handleNextStep = () => {
        if (currentStep === 1 && !customerName.trim()) return setError('Enter the customer name.');
        if (currentStep === 1 && !customerPhone.trim()) return setError('Enter the customer mobile number.');
        if (currentStep === 1 && !/^(?:\+?91|0)?[6-9]\d{9}$/.test(customerPhone.trim())) {
            return setError('Enter a valid 10-digit mobile number.');
        }
        if (currentStep === 1 && !saleDate) return setError('Sale date is required.');
        if (currentStep === 2 && items.length === 0) return setError('Add at least one product.');
        setError('');
        setCurrentStep(step => Math.min(step + 1, 3));
    };

    const handleSubmit = async () => {
        setIsSaving(true);
        setError('');
        try {
            const resolvedCustomerId = await resolveCustomer();
            const response = await apiFetch(saleId ? `${API_URL}/${saleId}` : API_URL, {
                method: saleId ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customer: resolvedCustomerId,
                    saleDate,
                    paymentMethod,
                    items: items.map(item => ({ product: item.product, quantity: item.quantity })),
                    ...(!saleId && { createdBy: sessionStorage.getItem('name') || '' }),
                }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Unable to save sale.');

            setSuccessMessage(data.message || 'Sale saved successfully.');
            await loadInitialData();
            setIsModalOpen(false);
            resetForm();
        } catch (saveError) {
            setError(saveError.message || 'Unable to save sale.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteId) return;
        setIsSaving(true);
        setError('');
        try {
            const response = await apiFetch(`${API_URL}/${deleteId}`, { method: 'DELETE' });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Unable to delete sale.');
            setIsDeleteModalOpen(false);
            setDeleteId(null);
            await loadInitialData();
        } catch (deleteError) {
            setError(deleteError.message || 'Unable to delete sale.');
        } finally {
            setIsSaving(false);
        }
    };

    const getCustomer = (sale) => {
        if (sale.customer && typeof sale.customer === 'object') return sale.customer;
        return customers.find(customer => customer._id === sale.customer);
    };

    const getItemProductName = (item) => {
        if (item.product?.productname) return item.product.productname;
        const productId = typeof item.product === 'object' ? item.product?._id : item.product;
        return products.find(product => product._id === productId)?.productname || 'Unknown Product';
    };

    return (
        <div>
            <Header isSidebarOpen={isSidebarOpen} toggleSidebar={() => setIsSidebarOpen(open => !open)} />
            <main id="main" style={{ marginLeft: isSidebarOpen ? '220px' : '0', transition: 'margin-left 0.3s ease' }}>
                <div className="container-header">
                    <div className="page-header">
                        <div className="page-title">
                            <h3><i className="fa-solid fa-file-invoice-dollar" style={{ color: '#2563eb' }}></i>{' '}Sale Management</h3>
                            <p>Manage product sales and customer invoices</p>
                        </div>
                        <button type="button" className="btn btn-primary" onClick={openAddModal}>
                            <i className="fa-solid fa-plus"></i> Add Sale
                        </button>
                    </div>

                    {error && !isModalOpen && !isDeleteModalOpen && (
                        <div role="alert" className="alert alert-danger">
                            {error}{' '}
                            <button type="button" className='btn btn-sm btn-outline-danger' onClick={loadInitialData}>Retry</button>
                        </div>
                    )}

                    <div className="card">
                        <div className="table-responsive">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Invoice No</th>
                                        <th>Customer Name</th>
                                        <th>Phone</th>
                                        <th>Products</th>
                                        <th>Sale Date</th>
                                        <th>Total Amount</th>
                                        <th>Payment Method</th>
                                        <th className="text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {isLoading ? (
                                        <tr><td colSpan="8" style={{ textAlign: 'center', padding: '20px' }}>Loading sales...</td></tr>
                                    ) : sales.length === 0 ? (
                                        <tr><td colSpan="8" style={{ textAlign: 'center', padding: '20px' }}>No sales found.</td></tr>
                                    ) : sales.map(sale => {
                                        const customer = getCustomer(sale);
                                        return (
                                            <tr key={sale._id}>
                                                <td className="fw-bold" style={{ color: '#1e293b' }}>{sale.invoiceNumber}</td>
                                                <td>{customer?.customerName || 'Unknown Customer'}</td>
                                                <td>{customer?.phone || '-'}</td>
                                                <td>{sale.items?.map(getItemProductName).join(', ') || '-'}</td>
                                                <td>{sale.saleDate ? new Date(sale.saleDate).toLocaleDateString() : '-'}</td>
                                                <td style={{ color: '#229405', fontWeight: '500' }}>₹{Number(sale.totalAmount || 0).toFixed(2)}</td>
                                                <td><span className="badge" style={{ background: '#e2e8f0', color: '#334155' }}>{sale.paymentMethod?.toUpperCase()}</span></td>
                                                <td className="text-right">
                                                    <button type="button" className="btn btn-outline-primary btn-icon" onClick={() => openEditModal(sale)} title="Edit">
                                                        <i className="fa-solid fa-pen-to-square"></i>
                                                    </button>{' '}
                                                    <button type="button" className="btn btn-outline-danger btn-icon" onClick={() => { setDeleteId(sale._id); setIsDeleteModalOpen(true); setError(''); }} title="Delete">
                                                        <i className="fa-solid fa-trash"></i>
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {isModalOpen && (
                    <div className="modal-overlay open" id="saleModal">
                        <div className="modal-container" style={{ maxWidth: '850px' }}>
                            <div className="modal-header">
                                <h4>{saleId ? 'Edit Sale' : 'Add Sale'} - Step {currentStep} of 3</h4>
                                <button type="button" className="modal-close-btn" onClick={() => { setIsModalOpen(false); resetForm(); }}>&times;</button>
                            </div>
                            <div className="modal-body">
                                {error && <div role="alert" className="alert alert-danger">{error}</div>}
                                {successMessage && <div className="alert alert-success">{successMessage}</div>}

                                {currentStep === 1 && (
                                    <div>
                                        <div className="form-group">
                                            <label htmlFor="customerName" className="form-label">Customer Name <span>*</span></label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                id="customerName"
                                                name="customerName"
                                                placeholder="Type a name to search or add a customer"
                                                list="customerNameList"
                                                value={customerName}
                                                onChange={event => updateCustomerSearch('name', event.target.value)}
                                                required
                                                autoComplete="off"
                                            />
                                            <datalist id="customerNameList">
                                                {customerMatches.map(customer => (
                                                    <option key={customer._id} value={customer.customerName} label={customer.phone || ''} />
                                                ))}
                                            </datalist>
                                        </div>
                                        <div className="form-group">
                                            <label htmlFor="customerphone" className="form-label">Customer Phone <span>*</span></label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                id="customerphone"
                                                name="customerphone"
                                                placeholder="Type a mobile number to search or add"
                                                list="customerPhoneList"
                                                value={customerPhone}
                                                onChange={event => updateCustomerSearch('phone', event.target.value)}
                                                autoComplete="off"
                                                pattern="^(?:\+91|91|0)?[6-9]\d{9}$"
                                                title="Please enter a valid 10-digit Mobile number"
                                                required
                                            />
                                            <datalist id="customerPhoneList">
                                                {customerMatches.map(customer => (
                                                    <option key={customer._id} value={customer.phone || ''} label={customer.customerName} />
                                                ))}
                                            </datalist>
                                        </div>
                                        {customerQuery.trim() && !customerId && (
                                            <small>
                                                {isSearchingCustomers
                                                    ? 'Searching saved customers...'
                                                    : customerSearchError || (customerMatches.length
                                                        ? 'Select a saved customer from the suggestions.'
                                                        : 'No saved match. Enter the customer name and mobile; they will be saved with the sale.')}
                                            </small>
                                        )}
                                        <div className="form-group" style={{ marginTop: '15px' }}>
                                            <label className="form-label" htmlFor="saleDate">Sale Date <span>*</span></label>
                                            <input id="saleDate" type="date" className="form-control" value={saleDate} onChange={event => setSaleDate(event.target.value)} required />
                                        </div>
                                        <div className="form-group">
                                            <label className="form-label" htmlFor="salePaymentMethod">Payment Method</label>
                                            <select id="salePaymentMethod" className="form-select" value={paymentMethod} onChange={event => setPaymentMethod(event.target.value)}>
                                                <option value="cash">Cash</option>
                                                <option value="upi">UPI</option>
                                                <option value="card">Card</option>
                                            </select>
                                        </div>
                                    </div>
                                )}

                                {currentStep === 2 && (
                                    <div>
                                        <div className="form-row" style={{ display: 'flex', gap: '50px', alignItems: 'flex-end' }}>
                                            <div className="form-group" style={{ flex: 5 }}>
                                                <label className="form-label" htmlFor="saleProduct">Product</label>
                                                <select id="saleProduct" className="form-select" value={selectedProduct} onChange={event => setSelectedProduct(event.target.value)}>
                                                    <option value="">Select product</option>
                                                    {products.filter(product => product.status === 'active' && product.sellingprice > 0 && availableQuantity(product._id) > 0).map(product => (
                                                        <option key={product._id} value={product._id}>
                                                            {product.productname}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="form-group" style={{ flex: 1 }}>
                                                <label className="form-label" htmlFor="saleQuantity">Quantity</label>
                                                <input id="saleQuantity" type="number" className="form-control" min="1" value={itemQuantity} onChange={event => setItemQuantity(event.target.value)} />
                                            </div>
                                            <div className="form-group" style={{ flex: 1 }}>
                                                <label className="form-label">Selling Price</label>
                                                <input className="form-control" value={selectedProductDetails ? `₹${selectedProductDetails.sellingprice}` : ''} disabled placeholder='eg. 900' />
                                            </div>
                                        </div>
                                        <button type="button" className="btn btn-primary" onClick={handleAddItem} style={{ marginBlock: '30px 20px' }}>Add</button>

                                        <div className="table-responsive">
                                            <table>
                                                <thead><tr><th>Product</th><th>Qty</th><th>Selling Price</th><th>Subtotal</th><th>Action</th></tr></thead>
                                                <tbody>
                                                    {items.length === 0 ? (
                                                        <tr><td colSpan="5" style={{ textAlign: 'center', padding: '12px' }}>No products added.</td></tr>
                                                    ) : items.map(item => (
                                                        <tr key={item.product}>
                                                            <td>{item.productName}</td>
                                                            <td>{item.quantity}</td>
                                                            <td>₹{Number(item.sellingprice).toFixed(2)}</td>
                                                            <td>₹{(item.quantity * item.sellingprice).toFixed(2)}</td>
                                                            <td><button type="button" className="btn btn-outline-danger btn-icon" onClick={() => setItems(current => current.filter(entry => entry.product !== item.product))}><i className="fa-solid fa-trash"></i></button></td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                        <div style={{ width: '15vw', float: 'inline-end', justifyItems: 'flex-start', padding: '10px', textAlign: 'center', fontWeight: 'bold', marginTop: '12px', backgroundColor: 'var(--border-color)', }}>Total: ₹{totalAmount.toFixed(2)}</div>
                                    </div>
                                )}

                                {currentStep === 3 && (
                                    <div>
                                        <h3>Sale's Record of Customer</h3>
                                        <p><strong>Customer Name:</strong> {selectedCustomer?.customerName || customerName}</p>
                                        <p><strong>Customer Phone Number:</strong> {selectedCustomer?.phone || customerPhone}</p>
                                        <p><strong>Date:</strong> {saleDate}</p>
                                        <p><strong>Payment:</strong> {paymentMethod.toUpperCase()}</p>
                                        <div className="table-responsive">
                                            <table>
                                                <thead><tr><th>Product</th><th>Qty</th><th>Selling Price</th><th>Subtotal</th></tr></thead>
                                                <tbody>{items.map(item => (
                                                    <tr key={item.product}>
                                                        <td>{item.productName}</td>
                                                        <td>{item.quantity}</td>
                                                        <td>₹{Number(item.sellingprice).toFixed(2)}</td>
                                                        <td>₹{(item.quantity * item.sellingprice).toFixed(2)}</td>
                                                    </tr>
                                                ))}</tbody>
                                            </table>
                                        </div>
                                        <div style={{ textAlign: 'right', fontWeight: 'bold', marginTop: '12px' }}>Total: ₹{totalAmount.toFixed(2)}</div>
                                        <small>Invoice number will be generated when this sale is saved.</small>
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer">
                                {currentStep > 1 && <button type="button" className="btn btn-secondary" onClick={() => { setError(''); setCurrentStep(step => step - 1); }} disabled={isSaving}>Back</button>}
                                <button type="button" className="btn btn-secondary" onClick={() => { setIsModalOpen(false); resetForm(); }} disabled={isSaving}>Cancel</button>
                                {currentStep < 3 ? (
                                    <button type="button" className="btn btn-primary" onClick={handleNextStep}>Next</button>
                                ) : (
                                    <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={isSaving}>
                                        {isSaving ? 'Saving...' : saleId ? 'Update Sale' : 'Save Sale'}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {isDeleteModalOpen && (
                    <div className="modal-overlay open" id="deleteSaleModal">
                        <div className="modal-container modal-container-sm">
                            <div className="delete-body">
                                <div className="delete-icon"><i className="fa-solid fa-triangle-exclamation"></i></div>
                                <h4>Delete Sale?</h4>
                                <p>This will return sold quantities to product inventory.</p>
                                {error && <div role="alert" className="alert alert-danger">{error}</div>}
                                <div className="delete-actions">
                                    <button type="button" className="btn btn-secondary" onClick={() => { setIsDeleteModalOpen(false); setError(''); }} disabled={isSaving}>Cancel</button>
                                    <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={isSaving}>{isSaving ? 'Deleting...' : 'Delete'}</button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>
            <Footer isSidebarOpen={isSidebarOpen} />
        </div>
    );
}

export default Sale;

import { useCallback, useEffect, useState } from 'react';
import Header from '../../includes/Header';
import Footer from '../../includes/Footer';
import { apiFetch } from '../../../apiFetch';

const PRODUCT_API_URL = 'https://inventory-mern-i29q.onrender.com/api/products';
const MOVEMENT_API_URL = 'https://inventory-mern-i29q.onrender.com/api/stock-movements';

const EMPTY_FORM = {
    product: '',
    type: 'decrease',
    quantity: '1',
    reason: 'damaged',
    notes: '',
};

const reasonLabels = {
    damaged: 'Damaged product',
    incorrect_count: 'Stock count correction',
    found: 'Found stock',
    lost: 'Lost stock',
    other: 'Other',
};

const readResponse = async (response, fallbackMessage) => {
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || fallbackMessage);
    return data;
};

function Stock() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [products, setProducts] = useState([]);
    const [movements, setMovements] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const loadStockData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [productsResponse, movementsResponse] = await Promise.all([
                apiFetch(PRODUCT_API_URL),
                apiFetch(MOVEMENT_API_URL),
            ]);
            const [productData, movementData] = await Promise.all([
                readResponse(productsResponse, 'Unable to load products.'),
                readResponse(movementsResponse, 'Unable to load stock movements.'),
            ]);
            setProducts(Array.isArray(productData) ? productData : productData.products || []);
            setMovements(Array.isArray(movementData) ? movementData : movementData.movements || []);
            setError('');
        } catch (loadError) {
            console.error('Unable to load stock data:', loadError);
            setError(loadError.message || 'Unable to load stock data.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const timeoutId = window.setTimeout(loadStockData, 0);
        return () => window.clearTimeout(timeoutId);
    }, [loadStockData]);

    const totalStock = products.filter(product => product.status === 'active')
        .reduce((total, product) => total + (Number(product.quantity) || 0), 0);

    const closeModal = () => {
        setIsModalOpen(false);
        setFormData(EMPTY_FORM);
        setError('');
    };

    const openModal = () => {
        setFormData(EMPTY_FORM);
        setError('');
        setSuccessMessage('');
        setIsModalOpen(true);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSaving(true);
        setError('');
        setSuccessMessage('');

        try {
            const response = await apiFetch(MOVEMENT_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    quantity: Number(formData.quantity),
                    createdBy: sessionStorage.getItem('id'),
                }),
            });
            const data = await readResponse(response, 'Unable to adjust stock.');

            setSuccessMessage(data.message || 'Stock adjusted successfully.');
            setProducts(current => current.map(product => (
                product._id === data.product._id ? data.product : product
            )));
            setMovements(current => [data.movement, ...current]);
            closeModal();
        } catch (submitError) {
            setError(submitError.message || 'Unable to adjust stock.');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div>
            <Header isSidebarOpen={isSidebarOpen} toggleSidebar={() => setIsSidebarOpen(open => !open)} />
            <main id="main">
                <div className="container-header">
                    <div className="page-header">
                        <div className="page-title">
                            <h3><i className="fa-solid fa-arrows-left-right" style={{ color: '#2563eb' }}></i>{' '}Stock Movements &amp; Summary</h3>
                            <p>Correct inventory counts and record damaged, missing, or found products.</p>
                        </div>
                        <button type="button" className="btn btn-primary" onClick={openModal}>
                            <i className="fa-solid fa-plus"></i> Add Stock Adjustment
                        </button>
                    </div>

                    {error && !isModalOpen && (
                        <div role="alert" className="alert alert-danger">
                            {error}{' '}
                            <button type="button" onClick={loadStockData}>Retry</button>
                        </div>
                    )}
                    {successMessage && !isModalOpen && (
                        <div role="status" className="alert alert-success">{successMessage}</div>
                    )}

                    <div className="card" style={{ marginBottom: '20px', padding: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <h4 style={{ margin: 0, color: '#1e293b' }}>
                                <i className="fa-solid fa-boxes-stacked" style={{ color: '#2563eb' }}></i>{' '}Total Available Inventory Stock
                            </h4>
                            <p style={{ margin: '5px 0 0', color: '#64748b', fontSize: '14px' }}>
                                Combined quantity of all active products
                            </p>
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#2563eb' }}>
                            {isLoading ? 'Loading...' : `${totalStock.toLocaleString()} Units is Active.`}
                        </div>
                    </div>

                    <div className="card">
                        <div className="table-responsive">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Movement ID</th>
                                        <th>Product Name</th>
                                        <th>Type</th>
                                        <th>Quantity</th>
                                        <th>Reason</th>
                                        <th>Notes</th>
                                        <th>Date &amp; Time</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {isLoading ? (
                                        <tr><td colSpan="7" style={{ textAlign: 'center', padding: '20px' }}>Loading movements...</td></tr>
                                    ) : movements.length === 0 ? (
                                        <tr><td colSpan="7" style={{ textAlign: 'center', padding: '20px' }}>No stock adjustments recorded.</td></tr>
                                    ) : movements.map(movement => (
                                        <tr key={movement._id}>
                                            <td className="fw-bold text-muted">{movement.movementNumber || '—'}</td>
                                            <td className="fw-bold text-dark">{movement.product?.productname || 'Unknown Product'}</td>
                                            <td>
                                                <span className="badge" style={{
                                                    background: movement.type === 'increase' ? '#dcfce3' : '#fee2e2',
                                                    color: movement.type === 'increase' ? '#166534' : '#991b1b',
                                                }}>
                                                    {movement.type === 'increase' ? 'Increase' : 'Decrease'}
                                                </span>
                                            </td>
                                            <td style={{ color: movement.type === 'increase' ? '#166534' : '#991b1b', fontWeight: '500' }}>
                                                {movement.type === 'increase' ? '+' : '-'}{movement.quantity}
                                            </td>
                                            <td>{reasonLabels[movement.reason] || movement.reason}</td>
                                            <td>{movement.notes || '-'}</td>
                                            <td>{movement.createdAt ? new Date(movement.createdAt).toLocaleString() : '-'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {isModalOpen && (
                    <div className="modal-overlay open" id="stockAdjustmentModal">
                        <form className="modal-container" onSubmit={handleSubmit}>
                            <div className="modal-header">
                                <h4>Manual Stock Adjustment</h4>
                                <button type="button" className="modal-close-btn" onClick={closeModal} disabled={isSaving}>&times;</button>
                            </div>
                            <div className="modal-body">
                                {error && <div role="alert" className="alert alert-danger">{error}</div>}
                                <div className="form-group">
                                    <label htmlFor="adjustmentProduct" className="form-label">Product <span>*</span></label>
                                    <select
                                        id="adjustmentProduct"
                                        className="form-select"
                                        value={formData.product}
                                        onChange={event => setFormData(current => ({ ...current, product: event.target.value }))}
                                        required
                                    >
                                        <option value="">Select product</option>
                                        {products.map(product => (
                                            <option key={product._id} value={product._id}>
                                                {product.productname} (Current: {product.quantity} {product.unit || 'pcs'})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label htmlFor="adjustmentType" className="form-label">Adjustment <span>*</span></label>
                                    <select
                                        id="adjustmentType"
                                        className="form-select"
                                        value={formData.type}
                                        onChange={event => setFormData(current => ({ ...current, type: event.target.value }))}
                                        required
                                    >
                                        <option value="decrease">Decrease stock (damaged, lost, or count correction)</option>
                                        <option value="increase">Increase stock (found or count correction)</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label htmlFor="adjustmentQuantity" className="form-label">Quantity <span>*</span></label>
                                    <input
                                        id="adjustmentQuantity"
                                        type="number"
                                        className="form-control"
                                        min="1"
                                        step="1"
                                        value={formData.quantity}
                                        onChange={event => setFormData(current => ({ ...current, quantity: event.target.value }))}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="adjustmentReason" className="form-label">Reason <span>*</span></label>
                                    <select
                                        id="adjustmentReason"
                                        className="form-select"
                                        value={formData.reason}
                                        onChange={event => setFormData(current => ({ ...current, reason: event.target.value }))}
                                        required
                                    >
                                        <option value="damaged">Damaged product</option>
                                        <option value="incorrect_count">Stock count correction</option>
                                        <option value="found">Found stock</option>
                                        <option value="lost">Lost stock</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label htmlFor="adjustmentNotes" className="form-label">Notes</label>
                                    <textarea
                                        id="adjustmentNotes"
                                        className="form-control"
                                        value={formData.notes}
                                        onChange={event => setFormData(current => ({ ...current, notes: event.target.value }))}
                                        maxLength="500"
                                        rows="3"
                                    />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={closeModal} disabled={isSaving}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={isSaving}>
                                    {isSaving ? 'Saving...' : 'Save Adjustment'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </main>
            <Footer isSidebarOpen={isSidebarOpen} />
        </div>
    );
}
// The Product got damaged due to overstocking.
export default Stock;

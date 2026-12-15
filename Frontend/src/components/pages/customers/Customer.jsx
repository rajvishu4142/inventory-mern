import { useCallback, useEffect, useState } from 'react';
import '../../styles/AdminAction.css';
import Header from '../../includes/Header';
import Footer from '../../includes/Footer';
import { apiFetch } from '../../../apiFetch';

const API_URL = 'https://inventory-mern-i29q.onrender.com/api/customers';

const EMPTY_FORM = {
    _id: null,
    customerName: '',
    email: '',
    phone: '',
    address: '',
    status: 'active',
};

const requestCustomers = async () => {
    const response = await apiFetch(API_URL);
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || 'Unable to load customers.');
    }
    const results = Array.isArray(data) ? data : data.customers;
    return Array.isArray(results) ? results : [];
};

function Customer() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [customers, setCustomers] = useState([]);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [deleteId, setDeleteId] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState('');

    const fetchCustomers = useCallback(async () => {
        try {
            setCustomers(await requestCustomers());
            setError('');
        } catch (fetchError) {
            console.error('Error fetching customers:', fetchError);
            setError(fetchError.message || 'Unable to connect to the Server.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;

        const loadCustomers = async () => {
            try {
                const results = await requestCustomers();
                if (isMounted) {
                    setCustomers(results);
                    setError('');
                }
            } catch (fetchError) {
                if (isMounted) {
                    console.error('Error fetching customers:', fetchError);
                    setError('Unable to connect to the server.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadCustomers();
        return () => {
            isMounted = false;
        }
    }, []);

    const closeModal = () => {
        setIsModalOpen(false);
        setFormData(EMPTY_FORM);
    };

    const closeDeleteModal = () => {
        setIsDeleteModalOpen(false);
        setDeleteId(null);
    };

    const openAddModal = () => {
        setError('');
        setFormData(EMPTY_FORM);
        setIsModalOpen(true);
    };

    const openEditModal = (customer) => {
        setError('');
        setFormData({
            _id: customer._id,
            customerName: customer.customerName || '',
            email: customer.email || '',
            phone: customer.phone || '',
            address: customer.address || '',
            status: customer.status || 'active',
        });
        setIsModalOpen(true);
    };

    const handleInputChange = (event) => {
        const { name, value } = event.target;
        setFormData((current) => ({ ...current, [name]: value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSaving(true);
        setError('');

        const isEditing = Boolean(formData._id);
        try {
            const response = await apiFetch(
                isEditing ? `${API_URL}/${encodeURIComponent(formData._id)}` : API_URL,
                {
                    method: isEditing ? 'PUT' : 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ // FIXED: json.stringify -> JSON.stringify
                        customerName: formData.customerName.trim(),
                        email: formData.email.trim(),
                        phone: formData.phone.trim(),
                        address: formData.address.trim(),
                        status: formData.status,
                        ...(!isEditing && { createdBy: sessionStorage.getItem('name') || '' }),
                    }),
                }
            );
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.message || 'Failed to save customers.');
            }

            closeModal();
            setIsLoading(true);
            await fetchCustomers();
        } catch (saveError) {
            console.error('Error saving customer:', saveError);
            setError(saveError.message || 'Unable to save customer');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (event) => {
        event.preventDefault();
        if (!deleteId) return;

        setIsDeleting(true);
        setError('');

        try {
            const response = await apiFetch(`${API_URL}/${encodeURIComponent(deleteId)}`, {
                method: 'DELETE',
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.message || 'Failed to delete customers.');
            }
            closeDeleteModal();
            setIsLoading(true);
            await fetchCustomers();
        } catch (deleteError) {
            console.error('Error deleting customer:', deleteError);
            setError(deleteError.message || 'Unable to delete customer.');
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <div>
            <Header isSidebarOpen={isSidebarOpen} toggleSidebar={() => setIsSidebarOpen((isOpen) => !isOpen)} />
            <main id="main" style={{ marginLeft: isSidebarOpen ? '220px' : '0', transition: 'margin-left 0.3s ease ' }}>
                <div className="container-header">
                    <div className="page-header">
                        <div className="page-title">
                            <h3><i className="fa-solid fa-layer-group" style={{ color: '#2563eb' }}></i>Customer Management</h3>
                            <p>Organize and manage inventory product customer</p>
                        </div>
                        <button type="button" className="btn btn-primary" onClick={openAddModal} >
                            <i className="fa-solid fa-plus"></i>Add Customer
                        </button>
                    </div>

                    {error && !isModalOpen && !isDeleteModalOpen && (
                        <div role='alert' className="alert alert-danger">
                            {error}{' '}
                            <button type="button" className='btn btn-sm btn-outline-danger' onClick={() => {
                                setIsLoading(true);
                                setError('');
                                fetchCustomers();
                            }}>Retry</button>
                        </div>
                    )}

                    <div className="card">
                        <div className="table-responsive">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Customer Name</th>
                                        <th>Email</th>
                                        <th>Phone</th>
                                        <th>Address</th>
                                        <th>Status</th>
                                        <th className="text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {isLoading ? (
                                        <tr><td colSpan='7' style={{ textAlign: 'center' }} > Loading Customers.. </td></tr>
                                    ) : customers.length === 0 ? (
                                        <tr><td colSpan="7" style={{ textAlign: 'center' }}>No customers found.</td></tr>
                                    ) : customers.map((customer) => (
                                        <tr key={customer._id}>
                                            <td className="fw-bold" style={{ color: '#1e293b' }}>{customer.customerName}</td>
                                            <td className="text-muted">{customer.email || '—'}</td>
                                            <td className="text-muted">{customer.phone || '—'}</td>
                                            <td className="text-muted">{customer.address || '—'}</td>
                                            <td>
                                                {customer.status === 'active' ? (
                                                    <span className="badge badge-active">Active</span>
                                                ) : (
                                                    <span className="badge badge-inactive">Inactive</span>
                                                )}
                                            </td>
                                            <td className="text-right">
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-primary btn-icon"
                                                    onClick={() => openEditModal(customer)}
                                                    title="Edit"
                                                    aria-label={`Edit ${customer.customerName}`}
                                                >
                                                    <i className="fa-solid fa-pen-to-square"></i>
                                                </button>{' '}
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-danger btn-icon"
                                                    onClick={() => { setDeleteId(customer._id); setIsDeleteModalOpen(true); setError(''); }}
                                                    title="Delete"
                                                    aria-label={`Delete ${customer.customerName}`}
                                                >
                                                    <i className="fa-solid fa-trash"></i>
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {isModalOpen && (
                    <div className="modal-overlay open" id="customerModal"> {/* FIXED: added "open" class */}
                        <form className="modal-container" onSubmit={handleSubmit} >
                            <div className="modal-header">
                                <h4 >{formData._id ? 'Edit Customer' : 'Add New Customer'}</h4>
                                <button type="button" className="modal-close-btn"
                                    onClick={closeModal} aria-label='Close'>&times;
                                </button>
                            </div>

                            <div className="modal-body">
                                {error && <div role="alert" className="text-danger">{error}</div>}
                                <div className="form-group">
                                    <label htmlFor="customerName" className="form-label">Customer Name<span>*</span></label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        id="customerName"
                                        name="customerName" // FIXED: Added name
                                        value={formData.customerName}
                                        onChange={handleInputChange}
                                        placeholder="e.g. Bhavesh Bhai"
                                        minLength={3} maxLength={150}
                                        pattern="[A-Za-z\s.]+" title="Customer name should only contain letters and spaces."
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="email" className="form-label">Email<span>*</span></label>
                                    <input
                                        type="email"
                                        className="form-control"
                                        id="email"
                                        name="email" // FIXED: Added name
                                        value={formData.email}
                                        onChange={handleInputChange}
                                        placeholder="e.g. bhavesh420@gmail.com"
                                        pattern="[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}"
                                        title="Please enter a valid email address."
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="phone" className="form-label">Phone<span>*</span></label>
                                    <input
                                        type="tel"
                                        className="form-control"
                                        id="phone"
                                        name="phone" // FIXED: Added name
                                        value={formData.phone}
                                        onChange={handleInputChange}
                                        placeholder="e.g. 7488957847 or +917488957847"
                                        pattern="^(?:\+91|91|0)?[6-9]\d{9}$"
                                        title="Please enter a valid 10-digit mobile number."
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="address" className="form-label">Address</label>
                                    <textarea
                                        className="form-control"
                                        id="address"
                                        name="address" // FIXED: Added name
                                        value={formData.address}
                                        onChange={handleInputChange}
                                        rows={3}
                                        maxLength={500}
                                        placeholder="Enter customer address ...">
                                    </textarea>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="status" className="form-label"> Status </label>
                                    <select
                                        className="form-select"
                                        id="status"
                                        value={formData.status}
                                        onChange={handleInputChange}
                                    >
                                        <option value="active"> Active </option>
                                        <option value="inactive"> Inactive </option>
                                    </select>
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={closeModal} disabled={isSaving}> Cancel </button>
                                <button type="submit" className="btn btn-primary" disabled={isSaving} >
                                    {isSaving ? 'Saving...' : 'Save Customers'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}


                {isDeleteModalOpen && (
                    <div className="modal-overlay open" id="deleteModal"> {/* FIXED: added "open" class */}
                        <div className="modal-container modal-container-sm">
                            <div className="delete-body">
                                <div className="delete-icon">
                                    <i className="fa-solid fa-triangle-exclamation"></i>
                                </div>
                                <h4>Delete Customer?</h4>
                                <p>
                                    This action cannot be undone.
                                    Products linked to this customer may lose
                                    their reference.
                                </p>
                                {error && <div role='alert' className="text-danger">{error}</div>}
                                <form onSubmit={handleDelete}>
                                    <div className="delete-actions">
                                        <button type="button" className="btn btn-secondary" onClick={closeDeleteModal} disabled={isDeleting}> Cancel </button>
                                        <button type="submit" name="confirm_delete" className="btn btn-danger" disabled={isDeleting}>
                                            {isDeleting ? 'Deleting...' : 'Delete'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                )}
            </main>
            <Footer isSidebarOpen={isSidebarOpen} />
        </div>
    )
}

export default Customer;
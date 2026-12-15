import { useCallback, useEffect, useState } from 'react';
import '../../styles/AdminAction.css';
import Header from '../../includes/Header';
import Footer from '../../includes/Footer';
import { apiFetch } from '../../../apiFetch';

const API_URL = 'https://inventory-mern-i29q.onrender.com/api/suppliers';

const EMPTY_FORM = {
    _id: null,
    supplierName: '',
    companyName: '',
    email: '',
    phone: '',
    address: '',
    status: 'active',
};

const requestSuppliers = async () => {
    const response = await apiFetch(API_URL);
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || 'Unable to load suppliers.');
    }
    const results = Array.isArray(data) ? data : data.suppliers;
    return Array.isArray(results) ? results : [];
};

function Supplier() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [suppliers, setSuppliers] = useState([]);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [deleteId, setDeleteId] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState('');

    const fetchSuppliers = useCallback(async () => {
        try {
            setSuppliers(await requestSuppliers());
            setError('');
        } catch (fetchError) {
            console.error('Error fetching suppliers:', fetchError);
            setError('Unable to connect to the Server.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;

        const loadSuppliers = async () => {
            try {
                const results = await requestSuppliers();
                if (isMounted) {
                    setSuppliers(results);
                    setError('');
                }
            } catch (fetchError) {
                if (isMounted) {
                    console.error('Error fetching suppliers:', fetchError);
                    setError(fetchError.message || 'Unable to connect to the server.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadSuppliers();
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

    const openEditModal = (supplier) => {
        setError('');
        setFormData({
            _id: supplier._id,
            supplierName: supplier.supplierName || '',
            companyName: supplier.companyName || '',
            email: supplier.email || '',
            phone: supplier.phone || '',
            address: supplier.address || '',
            status: supplier.status || 'active',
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
                        supplierName: formData.supplierName.trim(),
                        companyName: formData.companyName.trim(),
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
                throw new Error(data.message || 'Failed to save suppliers.');
            }

            closeModal();
            setIsLoading(true);
            await fetchSuppliers();
        } catch (saveError) {
            console.error('Error saving supplier:', saveError);
            setError(saveError.message || 'Unable to save supplier');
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
                throw new Error(data.message || 'Failed to delete suppliers.');
            }
            closeDeleteModal();
            setIsLoading(true);
            await fetchSuppliers();
        } catch (deleteError) {
            console.error('Error deleting supplier:', deleteError);
            setError(deleteError.message || 'Unable to delete supplier.');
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
                            <h3><i className="fa-solid fa-layer-group" style={{ color: '#2563eb' }}></i> Supplier Management</h3>
                            <p>Organize and manage inventory product suppliers</p>
                        </div>
                        <button type="button" className="btn btn-primary" onClick={openAddModal}>
                            <i className="fa-solid fa-plus"></i> Add Supplier
                        </button>
                    </div>

                    {error && !isModalOpen && !isDeleteModalOpen && (
                        <div role='alert' className="alert alert-danger">
                            {error}{''} 
                            <button type="button" className='btn btn-sm btn-outline-danger' onClick={() => {
                                setIsLoading(true);
                                setError('');
                                fetchSuppliers();
                            }}> Retry</button>
                        </div>
                    )}

                    {/* ================ SUPPLIERS TABLE ================= */}
                    <div className="card">
                        <div className="table-responsive">
                            <table>
                                <thead>
                                    <tr>
                                        <th> Supplier Name </th>
                                        <th> Company Name </th>
                                        <th> Email </th>
                                        <th> Phone </th>
                                        <th> Address </th>
                                        <th> Status </th>
                                        <th className="text-right"> Actions </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {isLoading ? (
                                        <tr><td colSpan='7' style={{ textAlign: 'center' }} > Loading Suppliers... </td></tr>
                                    ) : suppliers.length === 0 ? (
                                        <tr><td colSpan='7' style={{ textAlign: 'center' }} > No suppliers found. </td></tr>
                                    ) : suppliers.map((supplier) => (
                                        <tr key={supplier._id}>
                                            <td className="fw-bold" style={{ color: '#1e293b' }}>{supplier.supplierName}</td>
                                            <td className="text-muted">{supplier.companyName || '—'}</td>
                                            <td className="text-muted">{supplier.email || '—'}</td>
                                            <td className="text-muted">{supplier.phone || '—'}</td>
                                            <td className="text-muted">{supplier.address || '—'}</td>
                                            <td>
                                                {supplier.status === 'active' ? (
                                                    <span className="badge badge-active">Active</span>
                                                ) : (
                                                    <span className="badge badge-inactive">Inactive</span>
                                                )}
                                            </td>
                                            <td className="text-right">
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-primary btn-icon"
                                                    onClick={() => openEditModal(supplier)}
                                                    title="Edit"
                                                    aria-label={`Edit ${supplier.supplierName}`}
                                                >
                                                    <i className="fa-solid fa-pen-to-square"></i>
                                                </button>{' '}
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-danger btn-icon"
                                                    onClick={() => { setDeleteId(supplier._id); setIsDeleteModalOpen(true); setError(''); }}
                                                    title="Delete"
                                                    aria-label={`Delete ${supplier.supplierName}`}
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

                {/* ==================   ADD / EDIT SUPPLIER MODAL =================== */}
                {isModalOpen && (
                    <div className="modal-overlay open" id="supplierModal">
                        <form className="modal-container" onSubmit={handleSubmit}>
                            <div className="modal-header">
                                <h4>{formData._id ? 'Edit Supplier' : 'Add New Supplier'}</h4>
                                <button type="button" className="modal-close-btn" onClick={closeModal} aria-label='Close'>&times;</button>
                            </div>

                            <div className="modal-body">
                                {error && <div role="alert" className="text-danger">{error}</div>}
                                <div className="form-group">
                                    <label htmlFor="supplierName" className="form-label"> Supplier Name<span>*</span> </label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        id="supplierName"
                                        name="supplierName"
                                        value={formData.supplierName}
                                        onChange={handleInputChange}
                                        placeholder="e.g. Hitesh"
                                        maxLength="100"
                                        title="Supplier name is required." required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="companyName" className="form-label"> Company Name<span>*</span> </label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        id="companyName"
                                        name="companyName"
                                        value={formData.companyName}
                                        onChange={handleInputChange}
                                        placeholder="e.g. Evergreen Pvt Ltd"
                                        maxLength="100" required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="email" className="form-label"> Email<span>*</span> </label>
                                    <input
                                        type="email"
                                        className="form-control"
                                        id="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleInputChange}
                                        placeholder="e.g. mahesh204@gmail.com"
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="phone" className="form-label">Phone<span>*</span> </label>
                                    <input
                                        type="tel"
                                        className="form-control"
                                        id="phone"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleInputChange}
                                        placeholder="e.g. 7488957847 or +917488957847"
                                        pattern="^(?:\+91|91|0)?[6-9]\d{9}$"
                                        title="Please enter a valid 10-digit mobile number (e.g., 7488957847)" required
                                    />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="address" className="form-label"> Address </label>
                                    <textarea
                                        className="form-control"
                                        id="address"
                                        name="address"
                                        value={formData.address}
                                        onChange={handleInputChange}
                                        rows='3'
                                        maxLength="500"
                                        placeholder="Enter supplier address..."
                                    >
                                    </textarea>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="status" className="form-label"> Status </label>
                                    <select
                                        className="form-select"
                                        id="status"
                                        name="status"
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
                                <button type="submit" className="btn btn-primary" disabled={isSaving}>
                                    {isSaving ? 'Saving...' : 'Save Supplier'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* ================== DELETE CONFIRMATION MODAL   ================= */}
                {isDeleteModalOpen && (
                    <div className="modal-overlay open" id="deleteModal">
                        <div className="modal-container modal-container-sm">
                            <div className="delete-body">
                                <div className="delete-icon">
                                    <i className="fa-solid fa-triangle-exclamation"></i>
                                </div>

                                <h4>Delete Supplier?</h4>
                                <p>This action cannot be undone.
                                    Products or purchases linked to this supplier may lose their reference.
                                </p>
                                {error && <div role='alert' className="text-danger">{error}</div>}
                                <form onSubmit={handleDelete}>
                                    <div className="delete-actions">
                                        <button type="button" className="btn btn-secondary" onClick={closeDeleteModal} disabled={isDeleting}> Cancel </button>
                                        <button type="submit" className="btn btn-danger" disabled={isDeleting}>
                                            {isDeleting ? 'Deleting...' : 'Delete'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                )}
            </main >
            <Footer isSidebarOpen={isSidebarOpen} />
        </div >
    )
}
export default Supplier
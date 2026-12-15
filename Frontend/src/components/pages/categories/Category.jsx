import { useCallback, useEffect, useState } from 'react';
import '../../styles/AdminAction.css';
import Header from '../../includes/Header';
import Footer from '../../includes/Footer';
import { apiFetch } from '../../../apiFetch';

const API_URL = 'https://inventory-mern-i29q.onrender.com/api/categories';

const EMPTY_FORM = {
	_id: null,
	categoryName: '',
	description: '',
	status: 'active',
};

const requestCategories = async () => {
	const response = await apiFetch(API_URL);
	const data = await response.json();
	if (!response.ok) {
		throw new Error(data.message || 'Unable to load categories.');
	}
	const results = Array.isArray(data) ? data : data.categories;
	return Array.isArray(results) ? results : [];
};

function Category() {
	const [isSidebarOpen, setIsSidebarOpen] = useState(false);
	const [categories, setCategories] = useState([]);
	const [formData, setFormData] = useState(EMPTY_FORM);
	const [deleteId, setDeleteId] = useState(null);
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);
	const [error, setError] = useState('');

	const fetchCategories = useCallback(async () => {
		try {
			setCategories(await requestCategories());
			setError('');
		} catch (fetchError) {
			console.error('Error fetching categories:', fetchError);
			setError(fetchError.message || 'Unable to connect to the server.');
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		let isMounted = true;

		const loadCategories = async () => {
			try {
				const results = await requestCategories();
				if (isMounted) {
					setCategories(results);
					setError('');
				}
			} catch (fetchError) {
				if (isMounted) {
					console.error('Error fetching categories:', fetchError);
					setError('Unable to connect to the server.');
				}
			} finally {
				if (isMounted) {
					setIsLoading(false);
				}
			}
		};

		loadCategories();
		return () => {
			isMounted = false;
		};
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

	const openEditModal = (category) => {
		setError('');
		setFormData({
			_id: category._id,
			categoryName: category.categoryName || '',
			description: category.description || '',
			status: category.status || 'active',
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
					body: JSON.stringify({
						categoryName: formData.categoryName.trim(),
						description: formData.description.trim(),
						status: formData.status,
						...(!isEditing && { createdBy: sessionStorage.getItem('name') || '' }),
					}),
				}
			);
			const data = await response.json().catch(() => ({}));
			if (!response.ok) {
				throw new Error(data.message || 'Failed to save category.');
			}

			closeModal();
			setIsLoading(true);
			await fetchCategories();
		} catch (saveError) {
			console.error('Error saving category:', saveError);
			setError(saveError.message || 'Unable to save category.');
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
				throw new Error(data.message || 'Failed to delete category.');
			}

			closeDeleteModal();
			setIsLoading(true);
			await fetchCategories();
		} catch (deleteError) {
			console.error('Error deleting category:', deleteError);
			setError(deleteError.message || 'Unable to delete category.');
		} finally {
			setIsDeleting(false);
		}
	};

	return (
		<div>
			<Header
				isSidebarOpen={isSidebarOpen}
				toggleSidebar={() => setIsSidebarOpen((isOpen) => !isOpen)}
			/>
			<main id="main" style={{ marginLeft: isSidebarOpen ? '200px' : '0', transition: 'margin-left 0.3s ease' }}>
				<div className="container-header">
					<div className="page-header">
						<div className="page-title">
							<h3>
								<i className="fa-solid fa-layer-group" style={{ color: '#2563eb' }}></i>{' '}
								Category Management
							</h3>
							<p>Organize and manage inventory product categories</p>
						</div>
						<button type="button" className="btn btn-primary" onClick={openAddModal}>
							<i className="fa-solid fa-plus"></i> Add Category
						</button>
					</div>

					{error && !isModalOpen && !isDeleteModalOpen && (
						<div role="alert" className="alert alert-danger">
							{error}{' '}
							<button type="button" className='btn btn-sm btn-outline-danger' onClick={() => {
								setIsLoading(true);
								setError('');
								fetchCategories().finally(() => setIsLoading(false));
							}}
							>Retry</button>
						</div>
					)}

					<div className="card">
						<div className="table-responsive">
							<table>
								<thead>
									<tr>
										<th>Category Name</th>
										<th>Description</th>
										<th>Status</th>
										<th className="text-right">Actions</th>
									</tr>
								</thead>
								<tbody>
									{isLoading ? (
										<tr><td colSpan="4" style={{ textAlign: 'center' }}>Loading categories...</td></tr>
									) : categories.length === 0 ? (
										<tr><td colSpan="4" style={{ textAlign: 'center' }}>No categories found.</td></tr>
									) : categories.map((category) => (
										<tr key={category._id}>
											<td className="fw-bold" style={{ color: '#1e293b' }}>{category.categoryName}</td>
											<td className="text-muted">{category.description || '—'}</td>
											<td>
												{category.status === 'active' ? (
													<span className="badge badge-active">Active</span>
												) : (
													<span className="badge badge-inactive">Inactive</span>
												)}
											</td>
											<td className="text-right">
												<button
													type="button"
													className="btn btn-outline-primary btn-icon"
													onClick={() => openEditModal(category)}
													title="Edit"
													aria-label={`Edit ${category.categoryName}`}
												>
													<i className="fa-solid fa-pen-to-square"></i>
												</button>{' '}
												<button
													type="button"
													className="btn btn-outline-danger btn-icon"
													onClick={() => { setDeleteId(category._id); setIsDeleteModalOpen(true); setError(''); }}
													title="Delete"
													aria-label={`Delete ${category.categoryName}`}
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
					<div className="modal-overlay open" id="categoryModal">
						<form className="modal-container" onSubmit={handleSubmit}>
							<div className="modal-header">
								<h4>{formData._id ? 'Edit Category' : 'Add New Category'}</h4>
								<button type="button" className="modal-close-btn" onClick={closeModal} aria-label="Close">
									&times;
								</button>
							</div>
							<div className="modal-body">
								{error && <div role="alert" className="text-danger">{error}</div>}
								<div className="form-group">
									<label htmlFor="categoryName" className="form-label">Category Name<span>*</span></label>
									<input
										type="text"
										className="form-control"
										id="categoryName"
										name="categoryName"
										value={formData.categoryName}
										onChange={handleInputChange}
										placeholder="e.g. Electronics"
										maxLength={100}
										required
									/>
								</div>
								<div className="form-group">
									<label htmlFor="description" className="form-label">Description</label>
									<textarea
										className="form-control"
										id="description"
										name="description"
										value={formData.description}
										onChange={handleInputChange}
										rows={3}
										maxLength={500}
										placeholder="Brief category summary..."
									/>
								</div>
								<div className="form-group">
									<label htmlFor="status" className="form-label">Status</label>
									<select
										className="form-select"
										id="status"
										name="status"
										value={formData.status}
										onChange={handleInputChange}
									>
										<option value="active">Active</option>
										<option value="inactive">Inactive</option>
									</select>
								</div>
							</div>
							<div className="modal-footer">
								<button type="button" className="btn btn-secondary" onClick={closeModal} disabled={isSaving}>Cancel</button>
								<button type="submit" className="btn btn-primary" disabled={isSaving}>
									{isSaving ? 'Saving...' : 'Save Category'}
								</button>
							</div>
						</form>
					</div>
				)}

				{isDeleteModalOpen && (
					<div className="modal-overlay open" id="deleteModal">
						<div className="modal-container modal-container-sm">
							<div className="delete-body">
								<div className="delete-icon"><i className="fa-solid fa-triangle-exclamation"></i></div>
								<h4>Delete Category?</h4>
								<p>This action cannot be undone. Products linked to this category may lose their reference.</p>
								{error && <div role="alert" className="text-danger">{error}</div>}
								<form onSubmit={handleDelete}>
									<div className="delete-actions">
										<button type="button" className="btn btn-secondary" onClick={closeDeleteModal} disabled={isDeleting}>Cancel</button>
										<button type="submit" className="btn btn-danger" disabled={isDeleting}>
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
		</div >
	);
}

export default Category;
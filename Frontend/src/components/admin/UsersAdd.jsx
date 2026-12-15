import { useState } from 'react';
// import axios from 'axios';
// import { Link } from 'react-router-dom';

import '../styles/UsersAdd.css';
import { validateEmail, validatePassword } from '../utils/validation';
import Header from '../includes/Header';
import Footer from '../includes/Footer';
import { apiFetch } from '../../apiFetch';

function UsersAdd() {
    const [name, setName] = useState('');
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('staff');
    const [status, setStatus] = useState('active');

    const [successMessage, setSuccessMessage] = useState('');
    const [errors, setErrors] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSuccessMessage('');
        setErrors([]);

        if (!name.trim()) {
            setErrors(['Please enter the user name.']);
            return;
        }

        if (username.trim().length < 3) {
            setErrors(['Username must be at least 3 characters long.']);
            return;
        }

        if (!validateEmail(email)) {
            setErrors(['Please enter a valid email address.']);
            return;
        }

        if (!validatePassword(password)) {
            setErrors(['Password must be at least 8 characters long and include uppercase, lowercase, number, and special character.']);
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await apiFetch('https://inventory-mern-i29q.onrender.com/api/users/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: name.trim(),
                    username: username.trim(),
                    email: email.trim(),
                    password,
                    role,
                    status
                })
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Registration failed. Please try again.');
            }

            setSuccessMessage(data.message || 'User registered successfully!');
            setName('');
            setUsername('');
            setEmail('');
            setPassword('');
            setRole('staff');
            setStatus('active');
        } catch (err) {
            const errorMsg = err instanceof Error
                ? err.message
                : 'Unable to connect to the backend. Please try again.';
            setErrors([errorMsg]);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div>

            <Header isSidebarOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />
            <div id="main" style={{ marginLeft: isSidebarOpen ? '200px' : '0', transition: 'margin-left 0.3s ease' }}>
                <div className="User-container">
                    <div className="card-container">
                        <div className="card-header">
                            <h1><i className="fa-solid fa-user-plus me-2"></i> Register New User</h1>
                            {/* <Link to="/dashboard" className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', textDecoration: 'none' }}>
                        <i className="fa-solid fa-arrow-left"></i> Dashboard
                    </Link> */}
                        </div>
                        <div className="card-body">

                            {/* Success Alert */}
                            {successMessage && (
                                <div className="alert alert-success">
                                    <i className="fa-solid fa-circle-check"></i> {successMessage}
                                </div>
                            )}

                            {/* Error Alerts */}
                            {errors.length > 0 && (
                                <div className="alert alert-danger">
                                    <strong><i className="fa-solid fa-triangle-exclamation"></i> Please fix the following errors:</strong>
                                    <ul>
                                        {errors.map((error, index) => (
                                            <li key={index}>{error}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            <form onSubmit={handleSubmit} noValidate>
                                {/* Name */}
                                <div className="form-group-box">
                                    <label htmlFor="name" className="form-label">Name <span>*</span></label>
                                    <input
                                        type="text"
                                        id="name"
                                        name="name"
                                        className="form-control"
                                        placeholder="e.g. Raj Sharma"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        required
                                    />
                                </div>

                                {/* Username */}
                                <div className="form-group-box">
                                    <label htmlFor="user_name" className="form-label">Username <span>*</span></label>
                                    <input
                                        type="text"
                                        id="user_name"
                                        name="username"
                                        className="form-control"
                                        placeholder="e.g. rajsharma"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        required
                                    />
                                </div>

                                {/* Email Address */}
                                <div className="form-group-box">
                                    <label htmlFor="email" className="form-label">Email Address <span>*</span></label>
                                    <input
                                        type="email"
                                        id="email"
                                        name="email"
                                        className="form-control"
                                        placeholder="e.g. raj202@gmail.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                    />
                                </div>

                                {/* Password */}
                                <div className="form-group-box password-wrapper" style={{ position: 'relative' }}>
                                    <label htmlFor="password" className="form-label">Password <span>*</span></label>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        id="password"
                                        name="password"
                                        className="form-control"
                                        placeholder="Enter a Password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                    />
                                    <i
                                        className={`fa-solid ${showPassword ? "fa-eye-slash" : "fa-eye"} toggle-password`}
                                        id="togglePassword"
                                        title="Show/Hide Password"
                                        onClick={() => setShowPassword(!showPassword)}
                                        style={{ cursor: 'pointer', position: 'absolute', right: '15px', top: '42px' }}
                                    ></i>
                                    <div className="form-hint">
                                        At least 8 characters with uppercase, lowercase, number & special character.
                                    </div>
                                </div>

                                {/* Role and Status Options */}
                                <div className="form-row">
                                    <div className="form-group-box">
                                        <label htmlFor="role" className="form-label">Role <span>*</span></label>
                                        <select
                                            id="role"
                                            name="role"
                                            className="form-select"
                                            value={role}
                                            onChange={(e) => setRole(e.target.value)}
                                        >
                                            <option value="staff" className='form-option'>Staff</option>
                                            <option value="admin" className='form-option'>Admin</option>
                                        </select>
                                    </div>

                                    <div className="form-group-box">
                                        <label htmlFor="status" className="form-label">Account Status <span>*</span></label>
                                        <select
                                            id="status"
                                            name="status"
                                            className="form-select"
                                            value={status}
                                            onChange={(e) => setStatus(e.target.value)}>
                                            <option value="active" className='form-option'>Active</option>
                                            <option value="inactive" className='form-option'>Inactive</option>
                                        </select>
                                    </div>
                                </div>

                                <button type="submit" name="register_btn" className="btn btn-primary" disabled={isSubmitting}>
                                    <i className="fa-solid fa-user-check"></i> {isSubmitting ? "Registering..." : "Register User"}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
            <Footer isSidebarOpen={isSidebarOpen} />
        </div>
    );
}

export default UsersAdd;
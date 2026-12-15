import { useState } from 'react';
import '../styles/LoginPage.css';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../../apiFetch';

function LoginPage() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const navigate = useNavigate();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setIsSubmitting(true);

        try {
            const response = await apiFetch("https://inventory-mern-i29q.onrender.com/api/users/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username: username.trim(),
                    password,
                }),
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to log in. Please check your credentials.");
            }

            // Save user details AND token to sessionStorage
            sessionStorage.setItem("token", data.token); // IMPORTANT: Token save karna zaroori hai aage ki API requests ke liye
            sessionStorage.setItem("id", data.user.id);
            sessionStorage.setItem("username", data.user.username);
            sessionStorage.setItem("name", data.user.name);
            sessionStorage.setItem("role", data.user.role);

            setSuccess(`Login successful! Welcome, ${data.user.username.charAt(0).toUpperCase() + data.user.username.slice(1)}.`);

            // Redirect based on role (Admin vs Staff)
            setTimeout(() => {
                if (data.user.role === 'admin') {
                    navigate("/RJInventory/admin/dashboard");
                } else {
                    navigate("/RJInventory/staff/dashboard");
                }
            }, 1000);

        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to connect to the backend. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="login-page-container">
            <div className="login-card">
                <div className="login-header">
                    <h1 className="login-title">Welcome Back</h1>
                    <p className="login-subtitle">Please login to your inventory dashboard</p>
                </div>
                <form className="login-form" onSubmit={handleSubmit}>
                    <div className="login-field-group">
                        <label htmlFor="unm">Username</label>
                        <div className="login-input-wrapper">
                            <i className="fa-regular fa-user login-input-icon" aria-hidden="true"></i>
                            <input
                                type="text"
                                id="unm"
                                className="login-input login-input-with-icon"
                                autoComplete="username"
                                placeholder="Enter Username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="login-field-group">
                        <label htmlFor="psw">Password</label>
                        <div className="login-password-wrapper">
                            <i className="fa-solid fa-lock login-input-icon" aria-hidden="true"></i>
                            <input
                                type={showPassword ? "text" : "password"}
                                id="psw"
                                className="login-input login-input-with-icon"
                                autoComplete="current-password"
                                placeholder="Enter Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                className="login-password-toggle"
                                onClick={() => setShowPassword((visible) => !visible)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                aria-pressed={showPassword}
                            >
                                <i
                                    className={`fa-solid ${showPassword ? "fa-eye-slash" : "fa-eye"}`}
                                    style={{ color: 'rgb(0, 0, 0)' }}
                                    aria-hidden="true"
                                ></i>
                            </button>
                        </div>
                    </div>

                    {error && <p className="login-error-text" role="alert">{error}</p>}
                    {success && <p className="login-success-text" role="status">{success}</p>}

                    <button
                        type="submit"
                        className="login-submit-btn"
                        disabled={isSubmitting}>
                        {isSubmitting ? "Logging in..." : "Login"}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default LoginPage;
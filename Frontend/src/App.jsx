import './App.css';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import LoginPage from './components/auth/LoginPage';
import Logout from './components/auth/Logout';
import AdminDashboard from './components/admin/Index';
import StaffDashboard from './components/staff/Index';
import UsersAdd from './components/admin/UsersAdd';
import Category from './components/pages/categories/Category';
import Supplier from './components/pages/suppliers/Supplier';
import Purchase from './components/pages/purchases/Purchase';
import Stock from './components/pages/stocks/Stock';

import Customer from './components/pages/customers/Customer';
import Product from './components/pages/products/Product';
import Sale from './components/pages/sales/Sale';
import TodaySale from './components/pages/TodaySale';
import LowStock from './components/pages/LowStock';
import MyRecentEntry from './components/pages/MyRecentEntry';
import MyPerformance from './components/pages/MyPerformance';
import Report from './components/pages/reports/Report';

// 1. Protected Route Guard (Checks Session Token, Role & Dynamic URL :role param)
const ProtectedRoute = ({ allowedRoles, children }) => {
	const token = sessionStorage.getItem('token');
	const sessionRole = sessionStorage.getItem('role'); // 'admin' or 'staff'
	const { role: urlRole } = useParams(); // URL se :role nikalega (agar dynamic route hai)

	// Agar login nahi hai toh seedha login page par bhejo
	if (!token || !sessionRole) {
		return <Navigate to="/RJInventory/login" replace />;
	}

	// Agar Staff user URL mein manually '/admin/' likh de, toh wapas uske sahi role URL par redirect karo
	if (urlRole && urlRole !== sessionRole) {
		return <Navigate to={`/RJInventory/${sessionRole}/dashboard`} replace />;
	}

	// Agar Admin-only route hai aur user 'staff' hai, toh staff dashboard par wapas bhejo
	if (allowedRoles && !allowedRoles.includes(sessionRole)) {
		return <Navigate to={`/RJInventory/${sessionRole}/dashboard`} replace />;
	}

	return children;
};

// 2. FIXED: Admin ko <Index /> aur Staff ko <StaffDashboard /> dikhayega
// (Agar dono ke liye same <Index /> use karna hai, toh yahan dono jagah <Index /> rakh sakte ho)
const RoleDashboard = () => {
	const role = sessionStorage.getItem('role'); // 'admin' ya 'staff'
	return role === 'admin' ? <AdminDashboard /> : <StaffDashboard />;
};

// 3. Root ("/") Redirect Helper
const RootRedirect = () => {
	const token = sessionStorage.getItem('token');
	const roleFolder = sessionStorage.getItem('role');

	if (!token || !roleFolder) {
		return <Navigate to="/RJInventory/login" replace />;
	}
	return <Navigate to={`/RJInventory/${roleFolder}/dashboard`} replace />;
};

function App() {
	return (
		<BrowserRouter>
			<Routes>
				<Route path="/" element={<RootRedirect />} />
				<Route path="/RJInventory/login" element={<LoginPage />} />
				<Route path="/RJInventory/logout" element={<Logout />} />

				{/* Shared Routes for Both Admin & Staff */}
				{/* FIXED: Used <RoleDashboard /> here instead of hardcoded <Index /> */}
				<Route path="/RJInventory/:role/dashboard" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><RoleDashboard /></ProtectedRoute>} />
				<Route path="/RJInventory/:role/customers" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><Customer /></ProtectedRoute>} />
				<Route path="/RJInventory/:role/products" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><Product /></ProtectedRoute>} />
				<Route path="/RJInventory/:role/sales" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><Sale /></ProtectedRoute>} />
				<Route path="/RJInventory/:role/todaysale" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><TodaySale /></ProtectedRoute>} />
				<Route path="/RJInventory/:role/lowstock" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><LowStock /></ProtectedRoute>} />
				<Route path="/RJInventory/:role/MyPerformance" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><MyPerformance /></ProtectedRoute>} />
				<Route path="/RJInventory/:role/MyRecentEntry" element={<ProtectedRoute allowedRoles={['admin', 'staff']}><MyRecentEntry /></ProtectedRoute>} />

				{/* Admin-Only Routes */}
				<Route path="/RJInventory/admin/categories" element={<ProtectedRoute allowedRoles={['admin']}><Category /></ProtectedRoute>} />
				<Route path="/RJInventory/admin/suppliers" element={<ProtectedRoute allowedRoles={['admin']}><Supplier /></ProtectedRoute>} />
				<Route path="/RJInventory/admin/purchases" element={<ProtectedRoute allowedRoles={['admin']}><Purchase /></ProtectedRoute>} />
				<Route path="/RJInventory/admin/stocks" element={<ProtectedRoute allowedRoles={['admin']}><Stock /></ProtectedRoute>} />
				<Route path="/RJInventory/admin/reports" element={<ProtectedRoute allowedRoles={['admin']}><Report /></ProtectedRoute>} />
				<Route path="/RJInventory/admin/usersadd" element={<ProtectedRoute allowedRoles={['admin']}><UsersAdd /></ProtectedRoute>} />

				<Route path="*" element={<RootRedirect />} />
			</Routes>
		</BrowserRouter>
	);
}

export default App;
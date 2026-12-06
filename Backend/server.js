require('dotenv').config({ path: require('path').resolve(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const connectDB = require('./src/config/db');
const User = require('./src/models/User');
const { authenticate, requireAdmin } = require('./src/middleware/auth');

// 1. IMPORT ROUTES (Renamed variables to avoid conflicts)
const userRoutes = require('./src/routes/userRoutes');
const categoryRoutes = require('./src/routes/categoryRoutes');
const customerRoutes = require('./src/routes/customerRoutes');
const supplierRoutes = require('./src/routes/supplierRoutes');
const productRoutes = require('./src/routes/productRoutes');
const purchaseRoutes = require('./src/routes/purchaseRoutes');
const saleRoutes = require('./src/routes/saleRoutes');
const stockMovementRoutes = require('./src/routes/stockMovementRoutes');
const authRoutes = require('./src/routes/authRoutes');

const app = express();
const PORT = Number(process.env.PORT || 5000);
const HOST = process.env.HOST || '127.0.0.1';
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
    throw new Error('PORT must be a valid TCP port number.');
}
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim());

// Middleware
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to a random value of at least 32 characters.');
}
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// 2. MOUNT ROUTES
// We mount to '/api/users' to match your React frontend URL
app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/categories", authenticate, requireAdmin, categoryRoutes);
app.use("/api/customers", authenticate, customerRoutes);
app.use("/api/suppliers", authenticate, requireAdmin, supplierRoutes);
app.use("/api/products", authenticate, productRoutes);
app.use("/api/purchases", authenticate, requireAdmin, purchaseRoutes);
app.use("/api/sales", authenticate, saleRoutes);
app.use("/api/stock-movements", authenticate, requireAdmin, stockMovementRoutes);

// Keep the plain URLs used by the purchase screen while preserving the /api routes.
app.use("/suppliers", authenticate, requireAdmin, supplierRoutes);
app.use("/products", authenticate, productRoutes);
app.use("/purchases", authenticate, requireAdmin, purchaseRoutes);
app.use("/sales", authenticate, saleRoutes);

// Connect DB and Start Server
connectDB()
    .then(() => {
        return User.init();
    })
    .then(() => {
        app.listen(PORT, HOST, () => {
            console.log(`Server running at http://${HOST}:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('Server failed to start due to database connection error:', err);
    });
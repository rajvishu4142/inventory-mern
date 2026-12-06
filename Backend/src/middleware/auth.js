const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authenticate = async (req, res, next) => {
    const authorization = req.get('authorization') || '';
    const [scheme, token] = authorization.split(' ');
    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ message: 'Authentication required.' });
    }

    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
            return res.status(401).json({ message: 'Invalid or expired authentication token.' });
        }
        return next(error);
    }

    const user = await User.findById(payload.sub).select('_id name username email role status');
    if (!user || user.status !== 'active') {
        return res.status(401).json({ message: 'Account is unavailable.' });
    }

    req.user = user;
    return next();
};

const requireAdmin = (req, res, next) => {
    if (req.user?.role !== 'admin') {
        return res.status(403).json({ message: 'Administrator access required.' });
    }
    return next();
};

const bootstrapOrAdmin = async (req, res, next) => {
    if (await User.estimatedDocumentCount() === 0) {
        req.isInitialAdmin = true;
        return next();
    }

    return authenticate(req, res, () => requireAdmin(req, res, next));
};

module.exports = { authenticate, requireAdmin, bootstrapOrAdmin };

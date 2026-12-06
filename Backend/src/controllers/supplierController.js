const mongoose = require('mongoose');
const Supplier = require('../models/Supplier');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Parses and sanitizes supplier data
const parseSupplier = (body, userFullName = '') => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { error: 'Supplier details are required.' };
    }

    const supplierName = typeof body.supplierName === 'string' ? body.supplierName.trim() : '';
    const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const address = body.address === undefined || body.address === null ? '' : String(body.address).trim();
    const status = body.status === undefined ? 'active' : body.status;

    if (!supplierName) {
        return { error: 'Supplier name is required.' };
    }
    if (supplierName.length > 100) {
        return { error: 'Supplier name cannot exceed 100 characters.' };
    }
    if (!companyName) {
        return { error: 'Company name is required.' };
    }
    if (address.length > 500) {
        return { error: 'Address must be 500 characters or fewer.' };
    }
    if (!['active', 'inactive'].includes(status)) {
        return { error: 'Status must be active or inactive.' };
    }

    const createdBy = typeof userFullName === 'string' ? userFullName.trim() : '';

    return {
        value: {
            supplierName,
            companyName,
            email,
            phone,
            address,
            status,
            ...(createdBy && { createdBy })
        },
    };
};

// Checks if a supplier already exists by Email or Phone
const findExistingSupplier = (email, phone, excludedId) => {
    const query = { $or: [] };

    if (email) query.$or.push({ email: { $regex: `^${escapeRegex(email)}$`, $options: 'i' } });
    if (phone) query.$or.push({ phone: phone });

    if (query.$or.length === 0) return null;

    if (excludedId) {
        query._id = { $ne: excludedId };
    }

    return Supplier.findOne(query);
};

const handleSupplierError = (res, error) => {
    if (error.code === 11000) {
        const field = Object.keys(error.keyValue)[0];
        return res.status(409).json({ message: `Supplier with this ${field} already exists.` });
    }
    if (error.name === 'ValidationError' || error.name === 'CastError') {
        return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: 'Server error', error: error.message });
};

const addSupplier = async (req, res) => {
    const userName = req.user?.name || req.body?.createdBy || req.body?.name || '';

    const parsed = parseSupplier(req.body, userName);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    if (!parsed.value.createdBy) return res.status(400).json({ message: 'Creator name is required.' });

    try {
        const existingSupplier = await findExistingSupplier(parsed.value.email, parsed.value.phone);
        if (existingSupplier) {
            const conflictField = parsed.value.email && existingSupplier.email === parsed.value.email ? 'email' : 'phone';
            return res.status(409).json({ message: `Supplier with this ${conflictField} already exists.` });
        }

        const supplier = await Supplier.create(parsed.value);
        return res.status(201).json({ message: 'Supplier added successfully!', supplier });
    } catch (error) {
        return handleSupplierError(res, error);
    }
};

const getSuppliers = async (req, res) => {
    try {
        const suppliers = await Supplier.find().sort({ createdAt: -1 });
        return res.status(200).json(suppliers);
    } catch (error) {
        return handleSupplierError(res, error);
    }
};

const updateSupplier = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid supplier ID.' });

    // Update karte waqt `createdBy` change nahi karna chahiye, isliye userName blank rakha hai
    const parsed = parseSupplier(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    try {
        const existingSupplier = await findExistingSupplier(parsed.value.email, parsed.value.phone, id);
        if (existingSupplier) {
            const conflictField = existingSupplier.email === parsed.value.email ? 'email' : 'phone';
            return res.status(409).json({ message: `This ${conflictField} is already in use by another supplier.` });
        }

        const supplier = await Supplier.findByIdAndUpdate(id, parsed.value, {
            returnDocument: 'after', runValidators: true,
        });

        if (!supplier) return res.status(404).json({ message: 'Supplier not found.' });

        return res.status(200).json({ message: 'Supplier updated successfully!', supplier });
    } catch (error) {
        return handleSupplierError(res, error);
    }
};

const deleteSupplier = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid supplier ID.' });

    try {
        const supplier = await Supplier.findByIdAndDelete(id);
        if (!supplier) return res.status(404).json({ message: 'Supplier not found.' });

        return res.status(200).json({ message: 'Supplier deleted successfully!' });
    } catch (error) {
        return handleSupplierError(res, error);
    }
};

module.exports = { addSupplier, getSuppliers, updateSupplier, deleteSupplier };
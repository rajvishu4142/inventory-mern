const mongoose = require('mongoose');
const Customer = require('../models/Customer');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Parses and sanitizes customer data
// LOGIC ADDED: 'createdBy' ke liye userFullName parameter add kiya
const parseCustomer = (body, userFullName) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { error: 'Customer details are required.' };
    }

    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const address = body.address === undefined || body.address === null ? '' : String(body.address).trim();
    const status = body.status === undefined ? 'active' : body.status;

    if (!customerName) {
        return { error: 'Customer name is required.' };
    }
    if (customerName.length > 100) {
        return { error: 'Customer name cannot exceed 100 characters.' };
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
            customerName,
            email: email || undefined,
            phone,
            address,
            status,
            ...(createdBy && { createdBy }),
        },
    };
};

// Checks if a customer already exists by Email or Phone
const findExistingCustomer = (email, phone, excludedId) => {
    const query = { $or: [] };

    if (email) query.$or.push({ email: { $regex: `^${escapeRegex(email)}$`, $options: 'i' } });
    if (phone) query.$or.push({ phone: phone });

    if (query.$or.length === 0) return null;

    if (excludedId) {
        query._id = { $ne: excludedId };
    }

    return Customer.findOne(query);
};

const handleCustomerError = (res, error) => {
    if (error.code === 11000) {
        const field = Object.keys(error.keyValue)[0];
        return res.status(409).json({ message: `Customer with this ${field} already exists.` });
    }
    if (error.name === 'ValidationError' || error.name === 'CastError') {
        return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: 'Server error', error: error.message });
};

const addCustomer = async (req, res) => {
    // LOGIC ADDED: req.user.name (ya req.body.name) fetch kiya
    const userName = req.user?.name || req.body?.createdBy || req.body?.name || '';

    const parsed = parseCustomer(req.body, userName);
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    try {
        const existingCustomer = await findExistingCustomer(parsed.value.email, parsed.value.phone);
        if (existingCustomer) {
            const conflictField = parsed.value.email && existingCustomer.email === parsed.value.email ? 'email' : 'phone';
            return res.status(409).json({ message: `Customer with this ${conflictField} already exists.` });
        }

        const customer = await Customer.create(parsed.value);
        return res.status(201).json({ message: 'Customer added successfully!', customer });
    } catch (error) {
        return handleCustomerError(res, error);
    }
};

const addSaleCustomer = async (req, res) => {
    const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';

    if (!customerName) return res.status(400).json({ message: 'Customer name is required.' });
    if (customerName.length > 100) return res.status(400).json({ message: 'Customer name cannot exceed 100 characters.' });
    if (!/^(?:\+?91|0)?[6-9]\d{9}$/.test(phone)) {
        return res.status(400).json({ message: 'Enter a valid 10-digit mobile number.' });
    }

    const createdBy = String(req.user?.name || req.body?.createdBy || req.body?.name || '').trim();
    if (!createdBy) return res.status(400).json({ message: 'Creator name is required.' });

    try {
        const existingCustomer = await Customer.findOne({ phone });
        if (existingCustomer) {
            if (existingCustomer.customerName.trim().toLowerCase() !== customerName.toLowerCase()) {
                return res.status(409).json({ message: 'This mobile number belongs to another customer.' });
            }
            return res.status(200).json({ message: 'Customer already exists.', customer: existingCustomer });
        }

        const customerData = { customerName, phone, createdBy };
        const customer = await Customer.create(customerData);
        return res.status(201).json({ message: 'Customer added successfully!', customer });
    } catch (error) {
        return handleCustomerError(res, error);
    }
};

const getCustomers = async (req, res) => {
    try {
        const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
        const filter = search
            ? {
                $or: [
                    { customerName: { $regex: escapeRegex(search), $options: 'i' } },
                    { phone: { $regex: escapeRegex(search), $options: 'i' } },
                ],
            }
            : {};
        const customerQuery = Customer.find(filter).sort({ createdAt: -1 }).limit(search ? 20 : 0);
        if (search) customerQuery.select('customerName phone');
        const customers = await customerQuery;
        return res.status(200).json(customers);
    } catch (error) {
        return handleCustomerError(res, error);
    }
};

const updateCustomer = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid customer ID.' });

    // Update mein 'createdBy' change nahi hota, isliye userName pass nahi kiya
    const parsed = parseCustomer(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    try {
        const existingCustomer = await findExistingCustomer(parsed.value.email, parsed.value.phone, id);
        if (existingCustomer) {
            const conflictField = existingCustomer.email === parsed.value.email ? 'email' : 'phone';
            return res.status(409).json({ message: `This ${conflictField} is already in use by another customer.` });
        }

        const customer = await Customer.findByIdAndUpdate(id, parsed.value, {
            returnDocument: 'after', runValidators: true,
        });

        if (!customer) return res.status(404).json({ message: 'Customer not found.' });

        return res.status(200).json({ message: 'Customer updated successfully!', customer });
    } catch (error) {
        return handleCustomerError(res, error);
    }
};

const deleteCustomer = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid customer ID.' });

    try {
        const customer = await Customer.findByIdAndDelete(id);
        if (!customer) return res.status(404).json({ message: 'Customer not found.' });

        return res.status(200).json({ message: 'Customer deleted successfully!' });
    } catch (error) {
        return handleCustomerError(res, error);
    }
};

module.exports = { addCustomer, addSaleCustomer, getCustomers, updateCustomer, deleteCustomer };
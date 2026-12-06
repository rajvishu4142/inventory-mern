const mongoose = require('mongoose');
const Category = require('../models/Category');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// LOGIC ADDED: 'createdBy' parameter parseCategory mein add kiya
const parseCategory = (body, userFullName) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { error: 'Category details are required.' };
    }

    const categoryName = typeof body.categoryName === 'string' ? body.categoryName.trim() : '';
    const description = body.description === undefined ? '' : body.description;
    const status = body.status === undefined ? 'active' : body.status;

    if (!categoryName) {
        return { error: 'Category name is required.' };
    }
    if (categoryName.length > 100) {
        return { error: 'Category name cannot exceed 100 characters.' };
    }
    if (typeof description !== 'string' || description.trim().length > 500) {
        return { error: 'Description must be a string of 500 characters or fewer.' };
    }
    if (!['active', 'inactive'].includes(status)) {
        return { error: 'Status must be active or inactive.' };
    }

    const createdBy = typeof userFullName === 'string' ? userFullName.trim() : '';

    return {
        value: {
            categoryName,
            description: description.trim(),
            status,
            ...(createdBy && { createdBy })
        },
    };
};

const findCategoryByName = (categoryName, excludedId) => {
    const query = {
        categoryName: { $regex: `^${escapeRegex(categoryName)}$`, $options: 'i' },
    };
    if (excludedId) {
        query._id = { $ne: excludedId };
    }
    return Category.findOne(query);
};

const handleCategoryError = (res, error) => {
    if (error.code === 11000) {
        return res.status(409).json({ message: 'Category name already exists.' });
    }
    if (error.name === 'ValidationError' || error.name === 'CastError') {
        return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: 'Server error', error: error.message });
};

const addCategory = async (req, res) => {
    // LOGIC ADDED: req.user.name (ya jahan se bhi aapka naam aa raha hai) pass karein
    // *Dhyan rahe: Agar aapka auth middleware naam ko req.body.name mein bhejta hai, toh use yahan pass karein
    const userName = req.user?.name || req.body?.createdBy || req.body?.name || '';

    const parsed = parseCategory(req.body, userName);
    if (parsed.error) {
        return res.status(400).json({ message: parsed.error });
    }

    try {
        const existingCategory = await findCategoryByName(parsed.value.categoryName);
        if (existingCategory) {
            return res.status(409).json({ message: 'Category name already exists.' });
        }

        const category = await Category.create(parsed.value);
        return res.status(201).json({
            message: 'Category added successfully!',
            category,
        });
    } catch (error) {
        return handleCategoryError(res, error);
    }
};

const getCategories = async (req, res) => {
    try {
        const categories = await Category.find().sort({ createdAt: -1 });
        return res.status(200).json(categories);
    } catch (error) {
        return handleCategoryError(res, error);
    }
};

const updateCategory = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: 'Invalid category ID.' });
    }

    // UPDATE logic mein hum normally createdBy change nahi karte, isliye parseCategory mein naam pass nahi kiya
    const parsed = parseCategory(req.body);
    if (parsed.error) {
        return res.status(400).json({ message: parsed.error });
    }

    try {
        const existingCategory = await findCategoryByName(parsed.value.categoryName, id);
        if (existingCategory) {
            return res.status(409).json({ message: 'Category name already in use by another category.' });
        }

        const category = await Category.findByIdAndUpdate(id, parsed.value, {
            returnDocument: 'after',
            runValidators: true,
        });

        if (!category) {
            return res.status(404).json({ message: 'Category not found.' });
        }

        return res.status(200).json({
            message: 'Category updated successfully!',
            category,
        });
    } catch (error) {
        return handleCategoryError(res, error);
    }
};

const deleteCategory = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: 'Invalid category ID.' });
    }

    try {
        const category = await Category.findByIdAndDelete(id);
        if (!category) {
            return res.status(404).json({ message: 'Category not found.' });
        }
        return res.status(200).json({ message: 'Category deleted successfully!' });
    } catch (error) {
        return handleCategoryError(res, error);
    }
};

module.exports = { addCategory, getCategories, updateCategory, deleteCategory };
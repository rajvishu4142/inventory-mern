const mongoose = require('mongoose');
const Counter = require('../models/Counter');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const User = require('../models/User');

const validReasons = ['damaged', 'incorrect_count', 'found', 'lost', 'other'];

const generateMovementNumber = async () => {
    while (true) {
        let counter;
        try {
            counter = await Counter.findByIdAndUpdate(
                'stock-movement',
                { $inc: { sequence: 1 } },
                { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
            );
        } catch (error) {
            if (error.code === 11000) continue;
            throw error;
        }

        const movementNumber = `MOV-P${String(counter.sequence).padStart(3, '0')}`;
        if (!(await StockMovement.exists({ movementNumber }))) return movementNumber;
    }
};

const getStockMovements = async (req, res) => {
    try {
        const movements = await StockMovement.find()
            // Dhyan rakhein agar Product model mein 'productname' camelCase (productName) ho gaya hai toh yahan bhi update karein
            .populate('product', 'productname productName sku unit')
            .sort({ createdAt: -1 });
        return res.json(movements);
    } catch (error) {
        return res.status(500).json({ message: 'Unable to load stock movements.', error: error.message });
    }
};

const addStockMovement = async (req, res) => {
    const { product: productId, type, reason } = req.body;
    const quantity = Number(req.body.quantity);
    const notes = typeof req.body.notes === 'string' ? req.body.notes.trim() : '';
    const createdBy = req.user?.id || req.body?.createdBy;

    if (!mongoose.isValidObjectId(productId)) {
        return res.status(400).json({ message: 'Select a valid product.' });
    }
    if (!mongoose.isValidObjectId(createdBy)) {
        return res.status(401).json({ message: 'A valid user is required to record a stock adjustment. Please log in again.' });
    }
    if (!['increase', 'decrease'].includes(type)) {
        return res.status(400).json({ message: 'Adjustment must increase or decrease stock.' });
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({ message: 'Adjustment quantity must be a positive whole number.' });
    }
    if (!validReasons.includes(reason)) {
        return res.status(400).json({ message: 'Select a valid adjustment reason.' });
    }
    if (notes.length > 500) {
        return res.status(400).json({ message: 'Notes cannot exceed 500 characters.' });
    }

    try {
        if (!(await User.exists({ _id: createdBy }))) {
            return res.status(401).json({ message: 'The logged-in user was not found. Please log in again.' });
        }

        const movement = new StockMovement({
            movementNumber: await generateMovementNumber(),
            product: productId,
            type,
            quantity,
            reason,
            notes,
            createdBy,
        });
        await movement.save();

        const stockChange = type === 'increase' ? quantity : -quantity;
        const filter = { _id: productId };
        if (stockChange < 0) filter.quantity = { $gte: quantity };

        let product;
        try {
            product = await Product.findOneAndUpdate(
                filter,
                { $inc: { quantity: stockChange } },
                { returnDocument: 'after' }
                // LOGIC FIX: categoryName aur supplierName added for compatibility
            ).populate('category', 'categoryName').populate('supplier', 'supplierName');

            if (!product) {
                const exists = await Product.exists({ _id: productId });
                throw new Error(exists
                    ? 'Adjustment would reduce stock below zero.'
                    : 'Product not found.');
            }
        } catch (error) {
            await movement.deleteOne();
            if (error.message === 'Adjustment would reduce stock below zero.' || error.message === 'Product not found.') {
                return res.status(400).json({ message: error.message });
            }
            throw error;
        }

        // LOGIC FIX: productname aur productName compatibility
        await movement.populate('product', 'productname productName sku unit');

        return res.status(201).json({
            message: 'Stock adjusted successfully.',
            movement,
            product,
        });
    } catch (error) {
        return res.status(500).json({ message: 'Unable to adjust stock.', error: error.message });
    }
};

module.exports = { getStockMovements, addStockMovement };
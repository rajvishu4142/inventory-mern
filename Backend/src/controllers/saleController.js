const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Counter = require('../models/Counter');
const Product = require('../models/Product');
const Sale = require('../models/Sale');

const buildSaleItems = async (items) => {
    if (!Array.isArray(items) || items.length === 0) {
        return { error: 'Add at least one product to the sale.' };
    }

    const saleItems = [];
    for (const item of items) {
        const quantity = Number(item.quantity);
        if (!mongoose.isValidObjectId(item.product) || !Number.isInteger(quantity) || quantity < 1) {
            return { error: 'Each sale item must have a valid product and quantity.' };
        }

        const product = await Product.findById(item.product);
        if (!product) return { error: 'A selected product could not be found.' };
        if (product.sellingprice <= 0) {
            // Note: Agar Product model me sellingPrice camelCase hai, toh usey yahan update kar lena
            return { error: `${product.productname} does not have a valid selling price.` };
        }

        saleItems.push({
            product: product._id,
            quantity,
            sellingPrice: product.sellingprice,
            subtotal: Number((quantity * product.sellingprice).toFixed(2)),
        });
    }

    return {
        items: saleItems,
        totalAmount: Number(saleItems.reduce((total, item) => total + item.subtotal, 0).toFixed(2)),
    };
};

const applyInventoryChanges = async (changes) => {
    const applied = [];

    try {
        for (const [productId, delta] of changes) {
            if (delta === 0) continue;

            const filter = { _id: productId };
            if (delta < 0) filter.quantity = { $gte: -delta };

            const product = await Product.findOneAndUpdate(
                filter,
                { $inc: { quantity: delta } },
                { returnDocument: 'after' }
            );
            if (!product) {
                throw new Error(delta < 0
                    ? 'Insufficient stock for one or more products.'
                    : 'A product in this sale could not be found.');
            }

            applied.push([productId, delta]);
        }
    } catch (error) {
        for (const [productId, delta] of applied.reverse()) {
            await Product.updateOne({ _id: productId }, { $inc: { quantity: -delta } });
        }
        throw error;
    }
};

const inventoryChangesForSale = (oldItems = [], newItems = []) => {
    const changes = new Map();
    for (const item of oldItems) {
        const productId = String(item.product?._id || item.product);
        changes.set(productId, (changes.get(productId) || 0) + item.quantity);
    }
    for (const item of newItems) {
        const productId = String(item.product?._id || item.product);
        changes.set(productId, (changes.get(productId) || 0) - item.quantity);
    }
    return changes;
};

const generateInvoiceNumber = async () => {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const counterId = `sale-invoice-${date}`;

    while (true) {
        let counter;
        try {
            counter = await Counter.findByIdAndUpdate(
                counterId,
                { $inc: { sequence: 1 } },
                { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
            );
        } catch (error) {
            if (error.code === 11000) continue;
            throw error;
        }
        const sequence = String(counter.sequence).padStart(3, '0');
        const invoiceNumber = `RJ-${date}-CUST${sequence}`;

        if (!(await Sale.exists({ invoiceNumber }))) return invoiceNumber;
    }
};


const getSale = async (req, res) => {
    try {
        if (req.params.id) {
            const sale = await Sale.findById(req.params.id)
                .populate('customer')
                .populate('items.product');
            if (!sale) return res.status(404).json({ message: 'Sale not found.' });
            return res.json(sale);
        }

        const sales = await Sale.find()
            .populate('customer')
            .populate('items.product')
            .sort({ createdAt: -1 });
        return res.json(sales);
    } catch (error) {
        return res.status(500).json({ message: 'Unable to load sales.', error: error.message });
    }
};

const addSale = async (req, res) => {
    try {
        const { customer, saleDate, items, paymentMethod } = req.body;

        if (!mongoose.isValidObjectId(customer) || !(await Customer.exists({ _id: customer }))) {
            return res.status(400).json({ message: 'Select a valid customer.' });
        }

        const calculated = await buildSaleItems(items);
        if (calculated.error) return res.status(400).json({ message: calculated.error });

        const createdBy = String(req.user?.name || req.body?.createdBy || req.body?.name || '').trim();
        if (!createdBy) return res.status(400).json({ message: 'Creator name is required.' });

        const sale = new Sale({
            customer,
            invoiceNumber: await generateInvoiceNumber(),
            saleDate: saleDate || Date.now(),
            items: calculated.items,
            totalAmount: calculated.totalAmount,
            paymentMethod: ['cash', 'upi', 'card'].includes(paymentMethod) ? paymentMethod : 'cash',
            createdBy,
        });

        await sale.save();
        try {
            await applyInventoryChanges(inventoryChangesForSale([], calculated.items));
        } catch (error) {
            await sale.deleteOne();
            throw error;
        }

        return res.status(201).json({ message: 'Sale added successfully!', sale });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'Unable to generate a unique invoice number. Please retry.' });
        }
        return res.status(400).json({ message: error.message || 'Sale could not be saved.' });
    }
};

const updateSale = async (req, res) => {
    try {
        const sale = await Sale.findById(req.params.id);
        if (!sale) return res.status(404).json({ message: 'Sale not found.' });

        const { customer, saleDate, items, paymentMethod } = req.body;
        if (!mongoose.isValidObjectId(customer) || !(await Customer.exists({ _id: customer }))) {
            return res.status(400).json({ message: 'Select a valid customer.' });
        }

        const calculated = await buildSaleItems(items);
        if (calculated.error) return res.status(400).json({ message: calculated.error });

        const changes = inventoryChangesForSale(sale.items, calculated.items);
        await applyInventoryChanges(changes);

        // Note: updateSale me hum usually 'createdBy' update nahi karte
        try {
            sale.customer = customer;
            sale.saleDate = saleDate || sale.saleDate;
            sale.items = calculated.items;
            sale.totalAmount = calculated.totalAmount;
            sale.paymentMethod = ['cash', 'upi', 'card'].includes(paymentMethod) ? paymentMethod : 'cash';
            await sale.save();
        } catch (error) {
            await applyInventoryChanges(new Map([...changes].map(([id, delta]) => [id, -delta])));
            throw error;
        }

        return res.json({ message: 'Sale updated successfully!', sale });
    } catch (error) {
        return res.status(400).json({ message: error.message || 'Sale could not be updated.' });
    }
};

const deleteSale = async (req, res) => {
    try {
        const sale = await Sale.findById(req.params.id);
        if (!sale) return res.status(404).json({ message: 'Sale not found.' });

        await applyInventoryChanges(inventoryChangesForSale(sale.items, []));
        try {
            await sale.deleteOne();
        } catch (error) {
            await applyInventoryChanges(inventoryChangesForSale([], sale.items));
            throw error;
        }

        return res.json({ message: 'Sale deleted successfully!' });
    } catch (error) {
        return res.status(400).json({ message: error.message || 'Sale could not be deleted.' });
    }
};

module.exports = { addSale, getSale, updateSale, deleteSale };
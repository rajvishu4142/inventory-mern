const Purchase = require('../models/Purchase');
const Product = require('../models/Product');

// ---------- Helper 1: subtotal, total, due aur status backend nikalta hai ----------
const calculatePurchase = (items, paidAmount) => {
    if (!Array.isArray(items) || items.length === 0) {
        return { error: 'Please add Product one or more than ' };
    }

    let totalAmount = 0;
    const cleanItems = [];

    for (const item of items) {
        const quantity = Number(item.quantity);
        const purchasePrice = Number(item.purchasePrice);

        if (!item.product || !(quantity >= 1) || !(purchasePrice > 0)) {
            return { error: 'All items in product must have, quantity (+1) and price (more than 0) .' };
        }

        const subtotal = quantity * purchasePrice;
        totalAmount += subtotal;
        cleanItems.push({ product: item.product, quantity, purchasePrice, subtotal });
    }

    const paid = Number(paidAmount) || 0;
    if (paid < 0 || paid > totalAmount) {
        return { error: 'Paid amount is 0 or not more than total.' };
    }

    const dueAmount = totalAmount - paid;
    let paymentStatus = 'partial';
    if (dueAmount === 0) paymentStatus = 'paid';
    else if (paid === 0) paymentStatus = 'due';

    return { items: cleanItems, totalAmount, paidAmount: paid, dueAmount, paymentStatus };
};

// ---------- Helper 2: purchase quantities ko product inventory mein sync karta hai ----------
const changeStock = async (items, direction) => {
    const operations = items.map((item) => ({
        updateOne: {
            filter: { _id: item.product },
            update: { $inc: { quantity: direction * item.quantity } },
        },
    }));
    await Product.bulkWrite(operations);
};

// ---------- Helper 3: purchase hatane se stock minus mein toh nahi jayega? ----------
const canReverseStock = async (items) => {
    for (const item of items) {
        const product = await Product.findById(item.product);
        if (!product || product.quantity < item.quantity) return false;
    }
    return true;
};

const syncProductPurchasePrices = async (items) => {
    const productIds = [...new Set(items.map(item => String(item.product)))];
    if (productIds.length === 0) return;

    const purchases = await Purchase.find({ 'items.product': { $in: productIds } })
        .sort({ createdAt: -1 })
        .select('items');
    const latestPrices = new Map();

    for (const purchase of purchases) {
        for (const item of purchase.items) {
            const productId = String(item.product);
            if (productIds.includes(productId) && !latestPrices.has(productId)) {
                latestPrices.set(productId, item.purchasePrice);
            }
        }
    }

    const products = await Product.find({ _id: { $in: productIds } });
    const operations = products.map(product => {
        const purchaseprice = latestPrices.get(String(product._id)) || 0;
        const margin = product.margin ?? 20;
        const sellingprice = purchaseprice > 0
            ? Number((purchaseprice * (1 + margin / 100)).toFixed(2))
            : 0;

        return {
            updateOne: {
                filter: { _id: product._id },
                update: { $set: { purchaseprice, sellingprice } },
            },
        };
    });

    if (operations.length > 0) await Product.bulkWrite(operations);
};

// ================= 1. ADD PURCHASE =================
const addPurchase = async (req, res) => {
    try {
        const { supplier, invoiceNumber, purchaseDate, items, paymentMethod, paidAmount, notes } = req.body;

        if (!supplier || !invoiceNumber || !invoiceNumber.trim()) {
            return res.status(400).json({ message: 'Supplier & invoice number is important' });
        }

        const calc = calculatePurchase(items, paidAmount);
        if (calc.error) return res.status(400).json({ message: calc.error });

        // Purchase routes have no auth middleware, so the client supplies the logged-in staff name.
        const createdBy = String(req.user?.name || req.body?.createdBy || req.body?.name || '').trim();
        if (!createdBy) return res.status(400).json({ message: 'UserName is required.' });

        const purchase = new Purchase({
            supplier,
            invoiceNumber,
            purchaseDate: purchaseDate || Date.now(),
            items: calc.items,
            totalAmount: calc.totalAmount,
            paidAmount: calc.paidAmount,
            dueAmount: calc.dueAmount,
            paymentStatus: calc.paymentStatus,
            paymentMethod,
            notes,
            createdBy,
        });

        await purchase.save();
        await changeStock(calc.items, 1);
        await syncProductPurchasePrices(calc.items);

        res.status(201).json({ message: 'Purchase added successfully!', purchase });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'This invoice number already exists for the selected supplier.' });
        }
        console.error('Purchase creation failed:', error);
        const isValidationError = error.name === 'ValidationError' || error.name === 'CastError';
        res.status(isValidationError ? 400 : 500).json({
            message: isValidationError ? error.message : 'Purchase could not be saved.',
            error: error.message,
        });
    }
};

// ================= 2. GET PURCHASE =================
const getPurchase = async (req, res) => {
    try {
        if (req.params.id) {
            const purchase = await Purchase.findById(req.params.id)
                .populate('supplier')
                .populate('items.product');
            if (!purchase) return res.status(404).json({ message: 'Purchase not found.' });
            return res.json(purchase);
        }

        const purchases = await Purchase.find()
            .populate('supplier')
            .populate('items.product')
            .sort({ createdAt: -1 });

        res.json(purchases);
    } catch (error) {
        res.status(500).json({ message: 'Purchase is not fetching', error: error.message });
    }
};

// ================= 3. UPDATE PURCHASE =================
const updatePurchase = async (req, res) => {
    try {
        const purchase = await Purchase.findById(req.params.id);
        if (!purchase) return res.status(404).json({ message: 'Purchase not founding.' });

        const { supplier, invoiceNumber, purchaseDate, items, paymentMethod, paidAmount, notes } = req.body;

        const calc = calculatePurchase(items, paidAmount);
        if (calc.error) return res.status(400).json({ message: calc.error });

        const previousItems = purchase.items;

        if (!(await canReverseStock(purchase.items))) {
            return res.status(400).json({ message: 'Purchase of some stock had sold , edit not possible.' });
        }

        await changeStock(purchase.items, -1);

        purchase.supplier = supplier || purchase.supplier;
        purchase.invoiceNumber = invoiceNumber || purchase.invoiceNumber;
        purchase.purchaseDate = purchaseDate || purchase.purchaseDate;
        purchase.items = calc.items;
        purchase.totalAmount = calc.totalAmount;
        purchase.paidAmount = calc.paidAmount;
        purchase.dueAmount = calc.dueAmount;
        purchase.paymentStatus = calc.paymentStatus;
        purchase.paymentMethod = paymentMethod || purchase.paymentMethod;
        purchase.notes = notes;

        await purchase.save();
        await changeStock(calc.items, 1);
        await syncProductPurchasePrices([...previousItems, ...calc.items]);

        res.json({ message: 'Purchase updated successfully!', purchase });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: 'Supplier Name of invoice number is ready exists. ' });
        }
        res.status(500).json({ message: 'Purchase not updated', error: error.message });
    }
};

// ================= 4. DELETE PURCHASE =================
const deletePurchase = async (req, res) => {
    try {
        const purchase = await Purchase.findById(req.params.id);
        if (!purchase) return res.status(404).json({ message: 'Purchase not found.' });

        if (!(await canReverseStock(purchase.items))) {
            return res.status(400).json({ message: 'Purchase of stock had sold, not possible to delete .' });
        }

        await changeStock(purchase.items, -1);
        await purchase.deleteOne();
        await syncProductPurchasePrices(purchase.items);

        res.json({ message: 'Purchase deleted successfully!' });
    } catch (error) {
        res.status(500).json({ message: 'Purchase not deleted .', error: error.message });
    }
};

module.exports = { addPurchase, getPurchase, updatePurchase, deletePurchase };
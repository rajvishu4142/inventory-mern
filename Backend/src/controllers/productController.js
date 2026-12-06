const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Supplier = require('../models/Supplier');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// LOGIC ADDED: parseProduct ab userFullName (e.g., req.user.name) accept karega
const parseProduct = (body, existingProduct = null, userFullName = '') => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { error: 'Product details are required.' };
    }

    const productname = typeof body.productname === 'string' ? body.productname.trim() : '';
    const category = body.category;
    const supplier = body.supplier;
    const purchaseprice = existingProduct?.purchaseprice || 0;
    const existingMargin = existingProduct?.margin
        ?? (existingProduct?.purchaseprice > 0
            ? ((existingProduct.sellingprice / existingProduct.purchaseprice) - 1) * 100
            : 20);
    const margin = body.margin === undefined ? existingMargin : parseFloat(body.margin);
    const quantity = existingProduct?.quantity || 0;
    const minstock = body.minstock === undefined
        ? (existingProduct?.minstock ?? 5)
        : parseInt(body.minstock, 10);
    const unit = typeof body.unit === 'string' ? body.unit.trim() : 'pcs';
    const status = body.status === 'inactive' ? 'inactive' : 'active';

    if (!productname) return { error: 'Product name is required.' };
    if (!mongoose.isValidObjectId(category)) return { error: 'A valid Category selection is required.' };
    if (!mongoose.isValidObjectId(supplier)) return { error: 'A valid Supplier selection is required.' };
    if (isNaN(margin) || margin < 0) return { error: 'Margin percentage cannot be negative.' };
    if (isNaN(minstock) || minstock < 0) return { error: 'Minimum stock must be zero or greater.' };

    const sellingprice = purchaseprice > 0
        ? parseFloat((purchaseprice * (1 + margin / 100)).toFixed(2))
        : 0;

    const createdBy = typeof userFullName === 'string' ? userFullName.trim() : '';

    return {
        value: {
            productname,
            category,
            supplier,
            purchaseprice,
            sellingprice,
            margin,
            quantity,
            minstock,
            unit,
            status,
            ...(createdBy && { createdBy })
        },
    };
};

const handleProductError = (res, error) => {
    console.error('Product operation failed:', error);
    if (error.code === 11000) {
        const field = Object.keys(error.keyValue)[0];
        return res.status(409).json({ message: `A product with this ${field} already exists.` });
    }
    if (error.name === 'ValidationError' || error.name === 'CastError') {
        return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: 'Server error', error: error.message });
};

const addProduct = async (req, res) => {
    // LOGIC ADDED: Request se user ka naam lena
    const userName = req.user?.name || req.body?.createdBy || req.body?.name || '';

    // LOGIC CHANGED: parseProduct ko userName paas karna
    const parsed = parseProduct(req.body, null, userName);
    if (parsed.error) return res.status(400).json({ message: parsed.error });

    try {
        const existingProduct = await Product.findOne({
            productname: { $regex: new RegExp(`^${escapeRegex(parsed.value.productname)}$`, 'i') }
        });

        if (existingProduct) {
            return res.status(409).json({ message: 'A product with this exact name already exists.' });
        }

        const categoryDoc = await Category.findById(parsed.value.category);
        const supplierDoc = await Supplier.findById(parsed.value.supplier);

        if (!categoryDoc) return res.status(404).json({ message: 'Selected Category not found.' });
        if (!supplierDoc) return res.status(404).json({ message: 'Selected Supplier not found.' });

        // SKU Generation
        const pPrefix = parsed.value.productname.substring(0, 3).toUpperCase().padEnd(3, 'X');
        const categoryName = categoryDoc.categoryName;
        const supplierName = supplierDoc.supplierName;
        if (typeof categoryName !== 'string' || !categoryName.trim()) {
            return res.status(400).json({ message: 'Selected Category has no name.' });
        }
        if (typeof supplierName !== 'string' || !supplierName.trim()) {
            return res.status(400).json({ message: 'Selected Supplier has no name.' });
        }
        const cPrefix = categoryName.trim().substring(0, 3).toUpperCase().padEnd(3, 'X');
        const sPrefix = supplierName.trim().substring(0, 3).toUpperCase().padEnd(3, 'X');

        let pCount = await Product.countDocuments({ productname: { $regex: `^${pPrefix}`, $options: 'i' } }) + 1;
        const cCount = await Product.countDocuments({ category: parsed.value.category }) + 1;
        const sCount = await Product.countDocuments({ supplier: parsed.value.supplier }) + 1;

        const cNum = String(cCount).padStart(4, '0');
        const sNum = String(sCount).padStart(4, '0');

        let isUnique = false;
        let finalSKU = '';

        while (!isUnique) {
            const pNum = String(pCount).padStart(4, '0');
            finalSKU = `${pPrefix}${pNum}-${cPrefix}${cNum}-${sPrefix}${sNum}`;

            const existingSKU = await Product.findOne({ sku: finalSKU });
            if (existingSKU) {
                pCount++;
            } else {
                isUnique = true;
            }
        }

        parsed.value.sku = finalSKU;

        const product = await Product.create(parsed.value);
        return res.status(201).json({ message: 'Product added successfully!', product });
    } catch (error) {
        return handleProductError(res, error);
    }
};

const getProducts = async (req, res) => {
    try {
        const products = await Product.find()
            .populate('category', 'categoryName')
            .populate('supplier', 'supplierName companyName')
            .sort({ createdAt: -1 });

        return res.status(200).json(products);
    } catch (error) {
        return handleProductError(res, error);
    }
};

const updateProduct = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid product ID.' });

    try {
        const currentProduct = await Product.findById(id);
        if (!currentProduct) return res.status(404).json({ message: 'Product not found.' });

        // Update ke time par hum normally 'createdBy' ko overwrite nahi karte hain
        const parsed = parseProduct(req.body, currentProduct);
        if (parsed.error) return res.status(400).json({ message: parsed.error });

        const existingProduct = await Product.findOne({
            productname: { $regex: new RegExp(`^${escapeRegex(parsed.value.productname)}$`, 'i') },
            _id: { $ne: id }
        });

        if (existingProduct) {
            return res.status(409).json({ message: 'Another product with this name already exists.' });
        }

        const product = await Product.findByIdAndUpdate(id, parsed.value, {
            returnDocument: 'after',
            runValidators: true,
        }).populate('category', 'categoryName')
            .populate('supplier', 'supplierName companyName');

        return res.status(200).json({ message: 'Product updated successfully!', product });
    } catch (error) {
        return handleProductError(res, error);
    }
};

const deleteProduct = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid product ID.' });

    try {
        const product = await Product.findByIdAndDelete(id);
        if (!product) return res.status(404).json({ message: 'Product not found.' });

        return res.status(200).json({ message: 'Product deleted successfully!' });
    } catch (error) {
        return handleProductError(res, error);
    }
};

module.exports = { addProduct, getProducts, updateProduct, deleteProduct };
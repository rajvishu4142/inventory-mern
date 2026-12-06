const express = require('express');
const router = express.Router();
const { validateSupplierInput } = require('../middleware/validator');
const { addSupplier, getSuppliers, updateSupplier, deleteSupplier } = require('../controllers/supplierController');

router.post('/', validateSupplierInput, addSupplier);
router.get('/', getSuppliers); // FIXED: Changed to getSuppliers
router.put('/:id', validateSupplierInput, updateSupplier);
router.delete('/:id', deleteSupplier);

module.exports = router;
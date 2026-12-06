const express = require('express');
const router = express.Router();
const { validateProductInput } = require('../middleware/productValidator');
const { addProduct, getProducts, updateProduct, deleteProduct } = require('../controllers/productController');

router.post('/', validateProductInput, addProduct);
router.get('/', getProducts);
router.put('/:id', validateProductInput, updateProduct);
router.delete('/:id', deleteProduct);

module.exports = router;
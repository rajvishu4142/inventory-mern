const express = require('express');
const router = express.Router();
const { addSale, getSale, updateSale, deleteSale } = require('../controllers/saleController');

router.post('/', addSale);
router.post('/add', addSale);
router.get('/', getSale);
router.get('/:id', getSale);
router.put('/:id', updateSale);
router.delete('/:id', deleteSale);

module.exports = router;
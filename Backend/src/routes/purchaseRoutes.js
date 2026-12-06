const express = require('express');
const router = express.Router();
const { addPurchase, getPurchase, updatePurchase, deletePurchase } = require('../controllers/purchaseController');

router.post('/', addPurchase);
router.post('/add', addPurchase);
router.get('/', getPurchase);
router.get('/:id', getPurchase);
router.put('/:id', updatePurchase);
router.delete('/:id', deletePurchase);

module.exports = router;
const express = require('express');
const router = express.Router();
const { addStockMovement, getStockMovements } = require('../controllers/stockMovementController');

router.get('/', getStockMovements);
router.post('/', addStockMovement);

module.exports = router;

const express = require('express');
const router = express.Router();
const { validateCustomerInput } = require('../middleware/validator');
const { addCustomer, addSaleCustomer, getCustomers, updateCustomer, deleteCustomer } = require('../controllers/customerController');

router.post('/sale', addSaleCustomer);
router.post('/', validateCustomerInput, addCustomer);
router.get('/', getCustomers);
router.put('/:id', validateCustomerInput, updateCustomer);
router.delete('/:id', deleteCustomer);

module.exports = router;
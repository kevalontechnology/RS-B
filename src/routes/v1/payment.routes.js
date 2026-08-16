const express = require('express');
const router = express.Router();
const paymentController = require('../../controllers/payment.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/role');
const { validate } = require('../../middleware/validation');
const { ROLES } = require('../../constants/roles');
const { createPaymentSchema } = require('../../validators/payment.validator');

router.use(authenticate);

router.post('/', authorize(ROLES.ADMIN, ROLES.SALESMAN), validate(createPaymentSchema), paymentController.createPayment);
router.get('/', authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER), paymentController.getPayments);
router.get('/:id', authorize(ROLES.ADMIN, ROLES.SALESMAN, ROLES.SHOPKEEPER), paymentController.getPaymentById);

module.exports = router;

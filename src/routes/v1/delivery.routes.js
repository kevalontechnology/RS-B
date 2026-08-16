const express = require('express');
const router = express.Router();
const deliveryController = require('../../controllers/delivery.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/role');
const { validate } = require('../../middleware/validation');
const { ROLES } = require('../../constants/roles');
const { startDeliverySchema, completeDeliverySchema } = require('../../validators/delivery.validator');

router.use(authenticate);
router.use(authorize(ROLES.ADMIN));

router.get('/today', deliveryController.getTodayDeliveries);
router.get('/', deliveryController.getDeliveries);
router.get('/:id', deliveryController.getDeliveryById);
router.post('/:orderId/start', validate(startDeliverySchema), deliveryController.startDelivery);
router.post('/:orderId/complete', validate(completeDeliverySchema), deliveryController.completeDelivery);

module.exports = router;

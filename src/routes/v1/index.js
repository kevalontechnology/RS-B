const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const customerRoutes = require('./customer.routes');
const salesmanRoutes = require('./salesman.routes');
const routeRoutes = require('./route.routes');
const categoryRoutes = require('./category.routes');
const productRoutes = require('./product.routes');
const visitRoutes = require('./visit.routes');
const orderRoutes = require('./order.routes');
const deliveryRoutes = require('./delivery.routes');
const paymentRoutes = require('./payment.routes');
const notificationRoutes = require('./notification.routes');
const reportRoutes = require('./report.routes');
const auditLogRoutes = require('./auditLog.routes');
const ledgerRoutes = require('./ledger.routes');

router.use('/auth', authRoutes);
router.use('/customers', customerRoutes);
router.use('/salesmen', salesmanRoutes);
router.use('/routes', routeRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/visits', visitRoutes);
router.use('/orders', orderRoutes);
router.use('/deliveries', deliveryRoutes);
router.use('/delivery', deliveryRoutes);
router.use('/payments', paymentRoutes);
router.use('/ledger', ledgerRoutes);
router.use('/notifications', notificationRoutes);
router.use('/reports', reportRoutes);
router.use('/audit-logs', auditLogRoutes);

module.exports = router;

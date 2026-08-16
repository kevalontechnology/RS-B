const express = require('express');
const router = express.Router();
const reportController = require('../../controllers/report.controller');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/role');
const { ROLES } = require('../../constants/roles');

router.use(authenticate);
router.use(authorize(ROLES.ADMIN));

router.get('/dashboard', reportController.getDashboardStats);
router.get('/sales', reportController.getSalesReport);
router.get('/sales/daily', reportController.getDailySalesReport);
router.get('/sales/monthly', reportController.getMonthlySalesReport);
router.get('/sales/by-salesman', reportController.getSalesBySalesmanReport);
router.get('/sales/by-route', reportController.getSalesByRouteReport);
router.get('/sales/by-product', reportController.getSalesByProductReport);
router.get('/orders', reportController.getOrdersReport);
router.get('/payments', reportController.getPaymentsReport);

module.exports = router;

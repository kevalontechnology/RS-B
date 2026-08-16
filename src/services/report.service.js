const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Salesman = require('../models/Salesman');
const Route = require('../models/Route');
const Product = require('../models/Product');
const { ORDER_STATUS, PAYMENT_STATUS } = require('../constants/statuses');

const getSalesReport = async (startDate, endDate) => {
  const matchFilter = { orderStatus: { $ne: ORDER_STATUS.CANCELLED } };
  if (startDate || endDate) {
    matchFilter.createdAt = {};
    if (startDate) matchFilter.createdAt.$gte = new Date(startDate);
    if (endDate) matchFilter.createdAt.$lte = new Date(endDate);
  }

  const result = await Order.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalRevenue: { $sum: '$grandTotal' },
        totalSubtotal: { $sum: '$subtotal' },
        totalDiscount: { $sum: '$discount' },
        totalTax: { $sum: '$tax' }
      }
    }
  ]);

  return result.length > 0
    ? result[0]
    : { totalOrders: 0, totalRevenue: 0, totalSubtotal: 0, totalDiscount: 0, totalTax: 0 };
};

const getDailySalesReport = async (startDate, endDate) => {
  const matchFilter = { orderStatus: { $ne: ORDER_STATUS.CANCELLED } };
  if (startDate || endDate) {
    matchFilter.createdAt = {};
    if (startDate) matchFilter.createdAt.$gte = new Date(startDate);
    if (endDate) matchFilter.createdAt.$lte = new Date(endDate);
  }

  return await Order.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        totalOrders: { $sum: 1 },
        totalRevenue: { $sum: '$grandTotal' }
      }
    },
    { $sort: { _id: -1 } }
  ]);
};

const getMonthlySalesReport = async (year = new Date().getFullYear()) => {
  const startOfYear = new Date(`${year}-01-01T00:00:00.000Z`);
  const endOfYear = new Date(`${year}-12-31T23:59:59.999Z`);

  return await Order.aggregate([
    {
      $match: {
        orderStatus: { $ne: ORDER_STATUS.CANCELLED },
        createdAt: { $gte: startOfYear, $lte: endOfYear }
      }
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
        totalOrders: { $sum: 1 },
        totalRevenue: { $sum: '$grandTotal' }
      }
    },
    { $sort: { _id: 1 } }
  ]);
};

const getSalesBySalesmanReport = async (startDate, endDate) => {
  const matchFilter = { orderStatus: { $ne: ORDER_STATUS.CANCELLED }, salesmanId: { $ne: null } };
  if (startDate || endDate) {
    matchFilter.createdAt = {};
    if (startDate) matchFilter.createdAt.$gte = new Date(startDate);
    if (endDate) matchFilter.createdAt.$lte = new Date(endDate);
  }

  return await Order.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: '$salesmanId',
        totalOrders: { $sum: 1 },
        totalRevenue: { $sum: '$grandTotal' }
      }
    },
    {
      $lookup: {
        from: 'salesmen',
        localField: '_id',
        foreignField: '_id',
        as: 'salesman'
      }
    },
    { $unwind: '$salesman' },
    {
      $project: {
        _id: 1,
        salesmanName: '$salesman.name',
        employeeId: '$salesman.employeeId',
        totalOrders: 1,
        totalRevenue: 1
      }
    },
    { $sort: { totalRevenue: -1 } }
  ]);
};

const getSalesByRouteReport = async (startDate, endDate) => {
  const matchFilter = { orderStatus: { $ne: ORDER_STATUS.CANCELLED }, routeId: { $ne: null } };
  if (startDate || endDate) {
    matchFilter.createdAt = {};
    if (startDate) matchFilter.createdAt.$gte = new Date(startDate);
    if (endDate) matchFilter.createdAt.$lte = new Date(endDate);
  }

  return await Order.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: '$routeId',
        totalOrders: { $sum: 1 },
        totalRevenue: { $sum: '$grandTotal' }
      }
    },
    {
      $lookup: {
        from: 'routes',
        localField: '_id',
        foreignField: '_id',
        as: 'route'
      }
    },
    { $unwind: '$route' },
    {
      $project: {
        _id: 1,
        routeName: '$route.name',
        routeCode: '$route.code',
        totalOrders: 1,
        totalRevenue: 1
      }
    },
    { $sort: { totalRevenue: -1 } }
  ]);
};

const getSalesByProductReport = async (startDate, endDate) => {
  const matchFilter = { orderStatus: { $ne: ORDER_STATUS.CANCELLED } };
  if (startDate || endDate) {
    matchFilter.createdAt = {};
    if (startDate) matchFilter.createdAt.$gte = new Date(startDate);
    if (endDate) matchFilter.createdAt.$lte = new Date(endDate);
  }

  return await Order.aggregate([
    { $match: matchFilter },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.productId',
        productName: { $first: '$items.productNameSnapshot' },
        sku: { $first: '$items.skuSnapshot' },
        totalQuantitySold: { $sum: '$items.quantity' },
        totalRevenue: { $sum: '$items.total' }
      }
    },
    { $sort: { totalQuantitySold: -1 } }
  ]);
};

const getOrdersReport = async (startDate, endDate) => {
  const matchFilter = {};
  if (startDate || endDate) {
    matchFilter.createdAt = {};
    if (startDate) matchFilter.createdAt.$gte = new Date(startDate);
    if (endDate) matchFilter.createdAt.$lte = new Date(endDate);
  }

  return await Order.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: '$orderStatus',
        count: { $sum: 1 },
        totalAmount: { $sum: '$grandTotal' }
      }
    }
  ]);
};

const getPaymentsReport = async (startDate, endDate) => {
  const matchFilter = { status: PAYMENT_STATUS.PAID };
  if (startDate || endDate) {
    matchFilter.createdAt = {};
    if (startDate) matchFilter.createdAt.$gte = new Date(startDate);
    if (endDate) matchFilter.createdAt.$lte = new Date(endDate);
  }

  return await Payment.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: '$method',
        count: { $sum: 1 },
        totalAmount: { $sum: '$amount' }
      }
    }
  ]);
};

const getDashboardStats = async () => {
  const totalOrders = await Order.countDocuments();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const todayOrders = await Order.find({ createdAt: { $gte: startOfToday } });
  const todayOrdersCount = todayOrders.length;
  const todaySales = todayOrders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);

  const pendingOrders = await Order.countDocuments({
    orderStatus: { $in: ['PLACED', 'CONFIRMED', 'PROCESSING', 'READY_FOR_DELIVERY', 'OUT_FOR_DELIVERY'] }
  });
  const deliveredOrders = await Order.countDocuments({
    orderStatus: { $in: ['DELIVERED', 'COMPLETED'] }
  });

  const unpaidOrders = await Order.find({ paymentStatus: { $ne: 'PAID' } });
  const pendingPayments = unpaidOrders.reduce((sum, o) => sum + ((o.grandTotal || 0) - (o.paidAmount || 0)), 0);

  const Customer = require('../models/Customer');
  const Salesman = require('../models/Salesman');
  const totalCustomers = await Customer.countDocuments();
  const totalSalesmen = await Salesman.countDocuments();

  return {
    totalOrders,
    todayOrdersCount,
    todaySales,
    pendingOrders,
    deliveredOrders,
    pendingPayments,
    totalCustomers,
    totalSalesmen
  };
};

module.exports = {
  getSalesReport,
  getDailySalesReport,
  getMonthlySalesReport,
  getSalesBySalesmanReport,
  getSalesByRouteReport,
  getSalesByProductReport,
  getOrdersReport,
  getPaymentsReport,
  getDashboardStats
};

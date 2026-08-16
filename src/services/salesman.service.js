const Salesman = require('../models/Salesman');
const User = require('../models/User');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Visit = require('../models/Visit');
const ApiError = require('../utils/apiError');
const { ROLES } = require('../constants/roles');
const { USER_STATUS, ORDER_STATUS } = require('../constants/statuses');

const createSalesman = async (data) => {
  const existingEmployee = await Salesman.findOne({ employeeId: data.employeeId.toUpperCase() });
  if (existingEmployee) {
    throw ApiError.conflict('Salesman with this Employee ID already exists', 'EMPLOYEE_ID_EXISTS');
  }

  // Create User account with role SALESMAN
  const user = await User.create({
    name: data.name,
    email: data.email,
    mobile: data.mobile,
    password: data.password,
    role: ROLES.SALESMAN
  });

  const salesman = await Salesman.create({
    userId: user._id,
    employeeId: data.employeeId,
    name: data.name,
    mobile: data.mobile,
    joiningDate: data.joiningDate || new Date(),
    assignedRoutes: data.assignedRoutes || []
  });

  return salesman;
};

const getSalesmen = async (query = {}, page = 1, limit = 20, search = '') => {
  const filter = { ...query };
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { employeeId: { $regex: search, $options: 'i' } },
      { mobile: { $regex: search, $options: 'i' } }
    ];
  }

  const skip = (page - 1) * limit;
  const salesmen = await Salesman.find(filter)
    .populate('userId', 'email role status profileImage')
    .populate('assignedRoutes', 'name code areas')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Salesman.countDocuments(filter);
  return { salesmen, total };
};

const getSalesmanById = async (id, currentUser) => {
  let salesman;
  if (id === 'me') {
    salesman = await Salesman.findOne({ userId: currentUser._id })
      .populate('userId', 'email role status profileImage')
      .populate('assignedRoutes', 'name code areas');
  } else {
    salesman = await Salesman.findById(id)
      .populate('userId', 'email role status profileImage')
      .populate('assignedRoutes', 'name code areas');
  }

  if (!salesman) {
    throw ApiError.notFound('Salesman not found');
  }

  if (currentUser.role === ROLES.SALESMAN && String(salesman.userId._id || salesman.userId) !== String(currentUser._id)) {
    throw ApiError.forbidden('You can only access your own salesman profile');
  }

  return salesman;
};

const updateSalesman = async (id, updateData) => {
  const salesman = await Salesman.findById(id);
  if (!salesman) {
    throw ApiError.notFound('Salesman not found');
  }

  if (updateData.name || updateData.mobile) {
    await User.findByIdAndUpdate(salesman.userId, {
      ...(updateData.name && { name: updateData.name }),
      ...(updateData.mobile && { mobile: updateData.mobile })
    });
  }

  Object.assign(salesman, updateData);
  await salesman.save();
  return salesman;
};

const updateSalesmanStatus = async (id, status) => {
  const salesman = await Salesman.findById(id);
  if (!salesman) {
    throw ApiError.notFound('Salesman not found');
  }

  salesman.status = status;
  await salesman.save();

  await User.findByIdAndUpdate(salesman.userId, { status });
  return salesman;
};

const getSalesmanOrders = async (salesmanId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const orders = await Order.find({ salesmanId })
    .populate('customerId', 'shopName ownerName mobile area')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Order.countDocuments({ salesmanId });
  return { orders, total };
};

const getSalesmanCollections = async (salesmanId, page = 1, limit = 20) => {
  const salesman = await Salesman.findById(salesmanId);
  if (!salesman) throw ApiError.notFound('Salesman not found');

  const skip = (page - 1) * limit;
  const collections = await Payment.find({ collectedBy: salesman.userId })
    .populate('customerId', 'shopName ownerName mobile area')
    .populate('orderId', 'orderNumber grandTotal')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Payment.countDocuments({ collectedBy: salesman.userId });
  return { collections, total };
};

const getSalesmanPerformance = async (salesmanId, startDate, endDate) => {
  const salesman = await Salesman.findById(salesmanId);
  if (!salesman) throw ApiError.notFound('Salesman not found');

  const matchFilter = { salesmanId: salesman._id };
  if (startDate || endDate) {
    matchFilter.createdAt = {};
    if (startDate) matchFilter.createdAt.$gte = new Date(startDate);
    if (endDate) matchFilter.createdAt.$lte = new Date(endDate);
  }

  const ordersAgg = await Order.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: '$orderStatus',
        count: { $sum: 1 },
        totalAmount: { $sum: '$grandTotal' }
      }
    }
  ]);

  const collectionsAgg = await Payment.aggregate([
    {
      $match: {
        collectedBy: salesman.userId,
        ...(startDate || endDate
          ? {
              createdAt: {
                ...(startDate && { $gte: new Date(startDate) }),
                ...(endDate && { $lte: new Date(endDate) })
              }
            }
          : {})
      }
    },
    {
      $group: {
        _id: null,
        totalCollected: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    }
  ]);

  const visitsAgg = await Visit.aggregate([
    {
      $match: {
        salesmanId: salesman._id,
        ...(startDate || endDate
          ? {
              createdAt: {
                ...(startDate && { $gte: new Date(startDate) }),
                ...(endDate && { $lte: new Date(endDate) })
              }
            }
          : {})
      }
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  return {
    salesman: {
      id: salesman._id,
      name: salesman.name,
      employeeId: salesman.employeeId
    },
    orderStats: ordersAgg,
    collections: collectionsAgg.length > 0 ? collectionsAgg[0] : { totalCollected: 0, count: 0 },
    visitStats: visitsAgg
  };
};

module.exports = {
  createSalesman,
  getSalesmen,
  getSalesmanById,
  updateSalesman,
  updateSalesmanStatus,
  getSalesmanOrders,
  getSalesmanCollections,
  getSalesmanPerformance
};

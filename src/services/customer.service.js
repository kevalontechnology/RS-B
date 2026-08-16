const Customer = require('../models/Customer');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Ledger = require('../models/Ledger');
const Salesman = require('../models/Salesman');
const Route = require('../models/Route');
const ApiError = require('../utils/apiError');
const { ROLES } = require('../constants/roles');

const createCustomer = async (data) => {
  const existingMobile = await Customer.findOne({ mobile: data.mobile });
  if (existingMobile) {
    throw ApiError.conflict('Customer with this mobile number already exists', 'MOBILE_EXISTS');
  }

  const customer = await Customer.create(data);

  // If assigned route or salesman specified, update references
  if (data.assignedRoute) {
    await Route.findByIdAndUpdate(data.assignedRoute, {
      $addToSet: { customerIds: customer._id }
    });
  }

  return customer;
};

const getCustomers = async (filter = {}, user, page = 1, limit = 20, search = '') => {
  const query = { ...filter };

  if (search) {
    query.$or = [
      { shopName: { $regex: search, $options: 'i' } },
      { ownerName: { $regex: search, $options: 'i' } },
      { mobile: { $regex: search, $options: 'i' } },
      { area: { $regex: search, $options: 'i' } }
    ];
  }

  // RBAC scope for Salesman & Shopkeeper
  if (user.role === ROLES.SALESMAN) {
    const salesman = await Salesman.findOne({ userId: user._id });
    if (!salesman) {
      return { customers: [], total: 0 };
    }
    query.$or = [
      { assignedSalesman: salesman._id },
      { assignedRoute: { $in: salesman.assignedRoutes || [] } }
    ];
  } else if (user.role === ROLES.SHOPKEEPER) {
    query.userId = user._id;
  }

  const skip = (page - 1) * limit;
  const customers = await Customer.find(query)
    .populate('assignedSalesman', 'name employeeId mobile')
    .populate('assignedRoute', 'name code')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Customer.countDocuments(query);
  return { customers, total };
};

const getCustomerById = async (id, user) => {
  const customer = await Customer.findById(id)
    .populate('assignedSalesman', 'name employeeId mobile')
    .populate('assignedRoute', 'name code');

  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  // RBAC check
  if (user.role === ROLES.SHOPKEEPER && String(customer.userId) !== String(user._id)) {
    throw ApiError.forbidden('You can only access your own customer profile');
  }

  if (user.role === ROLES.SALESMAN) {
    const salesman = await Salesman.findOne({ userId: user._id });
    if (!salesman) {
      throw ApiError.forbidden('Salesman profile not found');
    }
    const isAssigned =
      (customer.assignedSalesman && String(customer.assignedSalesman._id) === String(salesman._id)) ||
      (customer.assignedRoute && salesman.assignedRoutes.some((r) => String(r) === String(customer.assignedRoute._id)));

    if (!isAssigned) {
      throw ApiError.forbidden('You do not have access to this customer');
    }
  }

  return customer;
};

const updateCustomer = async (id, updateData) => {
  const customer = await Customer.findById(id);
  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  if (updateData.mobile && updateData.mobile !== customer.mobile) {
    const existing = await Customer.findOne({ mobile: updateData.mobile, _id: { $ne: id } });
    if (existing) {
      throw ApiError.conflict('Mobile number already in use by another customer');
    }
  }

  Object.assign(customer, updateData);
  await customer.save();
  return customer;
};

const updateCustomerStatus = async (id, status) => {
  const customer = await Customer.findByIdAndUpdate(id, { status }, { new: true });
  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }
  return customer;
};

const assignSalesman = async (id, salesmanId) => {
  const customer = await Customer.findById(id);
  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  if (salesmanId) {
    const salesman = await Salesman.findById(salesmanId);
    if (!salesman) {
      throw ApiError.notFound('Salesman not found');
    }
  }

  customer.assignedSalesman = salesmanId || null;
  await customer.save();
  return customer;
};

const assignRoute = async (id, routeId) => {
  const customer = await Customer.findById(id);
  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  const oldRouteId = customer.assignedRoute;

  if (routeId) {
    const route = await Route.findById(routeId);
    if (!route) {
      throw ApiError.notFound('Route not found');
    }
    await Route.findByIdAndUpdate(routeId, { $addToSet: { customerIds: customer._id } });
  }

  if (oldRouteId && String(oldRouteId) !== String(routeId)) {
    await Route.findByIdAndUpdate(oldRouteId, { $pull: { customerIds: customer._id } });
  }

  customer.assignedRoute = routeId || null;
  await customer.save();
  return customer;
};

const getCustomerOrders = async (customerId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const orders = await Order.find({ customerId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Order.countDocuments({ customerId });
  return { orders, total };
};

const getCustomerPayments = async (customerId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const payments = await Payment.find({ customerId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Payment.countDocuments({ customerId });
  return { payments, total };
};

const getCustomerLedger = async (customerId, page = 1, limit = 50) => {
  const skip = (page - 1) * limit;
  const ledgerEntries = await Ledger.find({ customerId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Ledger.countDocuments({ customerId });
  const customer = await Customer.findById(customerId).select('shopName ownerName creditLimit outstandingAmount availableCredit');

  return { customer, ledgerEntries, total };
};

const deleteCustomer = async (id) => {
  const hasOrders = await Order.exists({ customerId: id });
  if (hasOrders) {
    throw ApiError.badRequest('Cannot delete customer with existing orders. Deactivate customer instead.');
  }

  const customer = await Customer.findByIdAndDelete(id);
  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  if (customer.assignedRoute) {
    await Route.findByIdAndUpdate(customer.assignedRoute, { $pull: { customerIds: customer._id } });
  }

  return customer;
};

module.exports = {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  updateCustomerStatus,
  assignSalesman,
  assignRoute,
  getCustomerOrders,
  getCustomerPayments,
  getCustomerLedger,
  deleteCustomer
};

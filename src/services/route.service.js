const Route = require('../models/Route');
const Salesman = require('../models/Salesman');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const ApiError = require('../utils/apiError');
const { ROLES } = require('../constants/roles');

const createRoute = async (data) => {
  const existingCode = await Route.findOne({ code: data.code.toUpperCase() });
  if (existingCode) {
    throw ApiError.conflict('Route code already exists', 'ROUTE_CODE_EXISTS');
  }

  const route = await Route.create(data);

  if (data.assignedSalesman) {
    await Salesman.findByIdAndUpdate(data.assignedSalesman, {
      $addToSet: { assignedRoutes: route._id }
    });
  }

  if (data.customerIds && data.customerIds.length > 0) {
    await Customer.updateMany(
      { _id: { $in: data.customerIds } },
      { assignedRoute: route._id }
    );
  }

  return route;
};

const getRoutes = async (filter = {}, user, page = 1, limit = 20, search = '') => {
  const query = { ...filter };
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
      { areas: { $regex: search, $options: 'i' } }
    ];
  }

  if (user.role === ROLES.SALESMAN) {
    const salesman = await Salesman.findOne({ userId: user._id });
    if (!salesman) {
      return { routes: [], total: 0 };
    }
    query._id = { $in: salesman.assignedRoutes || [] };
  }

  const skip = (page - 1) * limit;
  const routes = await Route.find(query)
    .populate('assignedSalesman', 'name employeeId mobile')
    .populate('customerIds', 'shopName ownerName mobile area status')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Route.countDocuments(query);
  return { routes, total };
};

const getRouteById = async (id, user) => {
  const route = await Route.findById(id)
    .populate('assignedSalesman', 'name employeeId mobile')
    .populate('customerIds', 'shopName ownerName mobile area address creditLimit outstandingAmount status');

  if (!route) {
    throw ApiError.notFound('Route not found');
  }

  if (user.role === ROLES.SALESMAN) {
    const salesman = await Salesman.findOne({ userId: user._id });
    if (!salesman || !salesman.assignedRoutes.some((r) => String(r) === String(route._id))) {
      throw ApiError.forbidden('You are not assigned to this route');
    }
  }

  return route;
};

const updateRoute = async (id, updateData) => {
  const route = await Route.findById(id);
  if (!route) {
    throw ApiError.notFound('Route not found');
  }

  if (updateData.code && updateData.code.toUpperCase() !== route.code) {
    const existing = await Route.findOne({ code: updateData.code.toUpperCase(), _id: { $ne: id } });
    if (existing) {
      throw ApiError.conflict('Route code already exists');
    }
  }

  const oldSalesman = route.assignedSalesman;

  Object.assign(route, updateData);
  await route.save();

  if (updateData.assignedSalesman && String(oldSalesman) !== String(updateData.assignedSalesman)) {
    if (oldSalesman) {
      await Salesman.findByIdAndUpdate(oldSalesman, { $pull: { assignedRoutes: id } });
    }
    await Salesman.findByIdAndUpdate(updateData.assignedSalesman, { $addToSet: { assignedRoutes: id } });
  }

  return route;
};

const assignRouteSalesman = async (id, salesmanId) => {
  const route = await Route.findById(id);
  if (!route) throw ApiError.notFound('Route not found');

  const oldSalesman = route.assignedSalesman;

  if (salesmanId) {
    const salesman = await Salesman.findById(salesmanId);
    if (!salesman) throw ApiError.notFound('Salesman not found');
  }

  route.assignedSalesman = salesmanId || null;
  await route.save();

  if (oldSalesman && String(oldSalesman) !== String(salesmanId)) {
    await Salesman.findByIdAndUpdate(oldSalesman, { $pull: { assignedRoutes: id } });
  }
  if (salesmanId) {
    await Salesman.findByIdAndUpdate(salesmanId, { $addToSet: { assignedRoutes: id } });
  }

  return route;
};

const updateRouteCustomers = async (id, customerIds) => {
  const route = await Route.findById(id);
  if (!route) throw ApiError.notFound('Route not found');

  // Remove route from old customers
  await Customer.updateMany({ assignedRoute: id }, { $unset: { assignedRoute: 1 } });

  // Add route to new customer list
  if (customerIds && customerIds.length > 0) {
    await Customer.updateMany({ _id: { $in: customerIds } }, { assignedRoute: id });
  }

  route.customerIds = customerIds || [];
  await route.save();
  return route;
};

const getRoutePerformance = async (id, startDate, endDate) => {
  const route = await Route.findById(id);
  if (!route) throw ApiError.notFound('Route not found');

  const match = { routeId: route._id };
  if (startDate || endDate) {
    match.createdAt = {};
    if (startDate) match.createdAt.$gte = new Date(startDate);
    if (endDate) match.createdAt.$lte = new Date(endDate);
  }

  const orderStats = await Order.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$orderStatus',
        count: { $sum: 1 },
        totalRevenue: { $sum: '$grandTotal' }
      }
    }
  ]);

  const customerCount = await Customer.countDocuments({ assignedRoute: id });

  return {
    route: {
      id: route._id,
      name: route.name,
      code: route.code,
      customerCount
    },
    orderStats
  };
};

const deleteRoute = async (id) => {
  const customerCount = await Customer.countDocuments({ assignedRoute: id });
  if (customerCount > 0) {
    throw ApiError.badRequest(`Cannot delete route. ${customerCount} customer(s) are still assigned to this route.`);
  }

  const route = await Route.findByIdAndDelete(id);
  if (!route) throw ApiError.notFound('Route not found');

  if (route.assignedSalesman) {
    await Salesman.findByIdAndUpdate(route.assignedSalesman, { $pull: { assignedRoutes: id } });
  }

  return route;
};

module.exports = {
  createRoute,
  getRoutes,
  getRouteById,
  updateRoute,
  assignRouteSalesman,
  updateRouteCustomers,
  getRoutePerformance,
  deleteRoute
};

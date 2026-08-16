const Visit = require('../models/Visit');
const Customer = require('../models/Customer');
const Salesman = require('../models/Salesman');
const ApiError = require('../utils/apiError');
const { VISIT_STATUS } = require('../constants/statuses');
const { ROLES } = require('../constants/roles');

const startVisit = async (visitData, user) => {
  const salesman = await Salesman.findOne({ userId: user._id });
  if (!salesman) {
    throw ApiError.forbidden('Only an active salesman can start a visit');
  }

  const customer = await Customer.findById(visitData.customerId);
  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  // Verify salesman assignment
  const isDirectlyAssigned = customer.assignedSalesman && String(customer.assignedSalesman) === String(salesman._id);
  const isRouteAssigned =
    customer.assignedRoute && salesman.assignedRoutes.some((r) => String(r) === String(customer.assignedRoute));

  if (!isDirectlyAssigned && !isRouteAssigned && user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('Salesman is not assigned to visit this customer');
  }

  // Check if there is an active incomplete visit for this salesman and customer
  const activeVisit = await Visit.findOne({
    salesmanId: salesman._id,
    customerId: customer._id,
    status: VISIT_STATUS.STARTED
  });

  if (activeVisit) {
    return activeVisit;
  }

  const visit = await Visit.create({
    salesmanId: salesman._id,
    customerId: customer._id,
    routeId: visitData.routeId || customer.assignedRoute,
    startedAt: new Date(),
    startLocation: {
      latitude: visitData.startLatitude || 0,
      longitude: visitData.startLongitude || 0
    },
    notes: visitData.notes || '',
    status: VISIT_STATUS.STARTED
  });

  return visit;
};

const completeVisit = async (visitId, updateData, user) => {
  const visit = await Visit.findById(visitId);
  if (!visit) {
    throw ApiError.notFound('Visit record not found');
  }

  if (user.role === ROLES.SALESMAN) {
    const salesman = await Salesman.findOne({ userId: user._id });
    if (!salesman || String(visit.salesmanId) !== String(salesman._id)) {
      throw ApiError.forbidden('You can only complete your own visits');
    }
  }

  visit.status = updateData.status || VISIT_STATUS.COMPLETED;
  visit.completedAt = new Date();
  if (updateData.endLatitude || updateData.endLongitude) {
    visit.endLocation = {
      latitude: updateData.endLatitude || visit.startLocation.latitude,
      longitude: updateData.endLongitude || visit.startLocation.longitude
    };
  }
  if (updateData.notes) {
    visit.notes = `${visit.notes} | ${updateData.notes}`.trim();
  }

  await visit.save();
  return visit;
};

const getTodayVisits = async (user, page = 1, limit = 20) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const filter = {
    createdAt: { $gte: startOfDay, $lte: endOfDay }
  };

  if (user.role === ROLES.SALESMAN) {
    const salesman = await Salesman.findOne({ userId: user._id });
    if (!salesman) return { visits: [], total: 0 };
    filter.salesmanId = salesman._id;
  }

  const skip = (page - 1) * limit;
  const visits = await Visit.find(filter)
    .populate('salesmanId', 'name employeeId mobile')
    .populate('customerId', 'shopName ownerName mobile area address')
    .populate('routeId', 'name code')
    .populate('orderCreated', 'orderNumber grandTotal orderStatus')
    .populate('paymentCollected', 'paymentNumber amount method status')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Visit.countDocuments(filter);
  return { visits, total };
};

const getVisitHistory = async (query = {}, user, page = 1, limit = 20) => {
  const filter = { ...query };

  if (user.role === ROLES.SALESMAN) {
    const salesman = await Salesman.findOne({ userId: user._id });
    if (!salesman) return { visits: [], total: 0 };
    filter.salesmanId = salesman._id;
  }

  const skip = (page - 1) * limit;
  const visits = await Visit.find(filter)
    .populate('salesmanId', 'name employeeId mobile')
    .populate('customerId', 'shopName ownerName mobile area address')
    .populate('routeId', 'name code')
    .populate('orderCreated', 'orderNumber grandTotal orderStatus')
    .populate('paymentCollected', 'paymentNumber amount method status')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Visit.countDocuments(filter);
  return { visits, total };
};

module.exports = {
  startVisit,
  completeVisit,
  getTodayVisits,
  getVisitHistory
};

const Delivery = require('../models/Delivery');
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const notificationService = require('./notification.service');
const ApiError = require('../utils/apiError');
const { DELIVERY_STATUS, ORDER_STATUS } = require('../constants/statuses');

const startDelivery = async (orderId, adminUser, deliveryNotes = '') => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  const customer = await Customer.findById(order.customerId);
  if (!customer) {
    throw ApiError.notFound('Customer not found');
  }

  let delivery = await Delivery.findOne({ orderId: order._id });

  if (!delivery) {
    delivery = await Delivery.create({
      orderId: order._id,
      customerId: order.customerId,
      adminId: adminUser._id,
      address: `${customer.shopName}, ${customer.address}, ${customer.area}, ${customer.city}`,
      status: DELIVERY_STATUS.OUT_FOR_DELIVERY,
      startedAt: new Date(),
      deliveryNotes
    });
  } else {
    delivery.status = DELIVERY_STATUS.OUT_FOR_DELIVERY;
    delivery.adminId = adminUser._id;
    delivery.startedAt = new Date();
    if (deliveryNotes) delivery.deliveryNotes = deliveryNotes;
    await delivery.save();
  }

  order.deliveryStatus = DELIVERY_STATUS.OUT_FOR_DELIVERY;
  order.orderStatus = ORDER_STATUS.OUT_FOR_DELIVERY;
  await order.save();

  await notificationService.createNotification({
    userId: order.createdBy,
    title: 'Order Out For Delivery',
    message: `Order #${order.orderNumber} is out for delivery.`,
    type: 'OUT_FOR_DELIVERY',
    referenceId: order._id
  });

  return delivery;
};

const completeDelivery = async (orderId, adminUser, deliveryNotes = '', customerConfirmation = '') => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  let delivery = await Delivery.findOne({ orderId: order._id });
  if (!delivery) {
    throw ApiError.notFound('Delivery record not found for this order. Start delivery first.');
  }

  delivery.status = DELIVERY_STATUS.DELIVERED;
  delivery.deliveredAt = new Date();
  if (deliveryNotes) delivery.deliveryNotes = deliveryNotes;
  if (customerConfirmation) delivery.customerConfirmation = customerConfirmation;
  await delivery.save();

  order.deliveryStatus = DELIVERY_STATUS.DELIVERED;
  order.orderStatus = ORDER_STATUS.DELIVERED;
  order.deliveredBy = adminUser._id;
  order.deliveredAt = new Date();
  await order.save();

  await notificationService.createNotification({
    userId: order.createdBy,
    title: 'Order Delivered',
    message: `Order #${order.orderNumber} has been delivered successfully.`,
    type: 'ORDER_DELIVERED',
    referenceId: order._id
  });

  return delivery;
};

const getDeliveries = async (query = {}, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const deliveries = await Delivery.find(query)
    .populate('orderId', 'orderNumber grandTotal orderStatus deliveryStatus paymentStatus')
    .populate('customerId', 'shopName ownerName mobile area address')
    .populate('adminId', 'name email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Delivery.countDocuments(query);
  return { deliveries, total };
};

const getTodayDeliveries = async (page = 1, limit = 20) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  return await getDeliveries(
    { createdAt: { $gte: startOfDay, $lte: endOfDay } },
    page,
    limit
  );
};

const getDeliveryById = async (id) => {
  const delivery = await Delivery.findById(id)
    .populate('orderId')
    .populate('customerId')
    .populate('adminId', 'name email');

  if (!delivery) {
    throw ApiError.notFound('Delivery not found');
  }
  return delivery;
};

module.exports = {
  startDelivery,
  completeDelivery,
  getDeliveries,
  getTodayDeliveries,
  getDeliveryById
};

const Payment = require('../models/Payment');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const Ledger = require('../models/Ledger');
const Salesman = require('../models/Salesman');
const Visit = require('../models/Visit');
const { runTransaction } = require('../utils/transaction');
const notificationService = require('./notification.service');
const ApiError = require('../utils/apiError');
const { ROLES } = require('../constants/roles');
const { PAYMENT_STATUS, ORDER_STATUS, LEDGER_TYPE } = require('../constants/statuses');

const generatePaymentNumber = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomHex = Math.floor(1000 + Math.random() * 9000);
  return `PAY-${dateStr}-${randomHex}`;
};

const createPayment = async (paymentData, user) => {
  return await runTransaction(async (session) => {
    const sessionOpt = session ? { session } : {};

    const customer = await Customer.findById(paymentData.customerId, null, sessionOpt);
    if (!customer) {
      throw ApiError.notFound('Customer not found');
    }

    let order = null;
    if (paymentData.orderId) {
      order = await Order.findById(paymentData.orderId, null, sessionOpt);
      if (!order) {
        throw ApiError.notFound('Order not found');
      }
      if (String(order.customerId) !== String(customer._id)) {
        throw ApiError.badRequest('Order does not belong to this customer');
      }
    }

    const paymentNumber = generatePaymentNumber();

    const paymentPayload = {
      paymentNumber,
      customerId: customer._id,
      orderId: order ? order._id : null,
      amount: paymentData.amount,
      method: paymentData.method,
      transactionReference: paymentData.transactionReference || '',
      collectedBy: user._id,
      status: PAYMENT_STATUS.PAID,
      paymentDate: new Date(),
      notes: paymentData.notes || ''
    };

    const payment = session
      ? (await Payment.create([paymentPayload], sessionOpt))[0]
      : await Payment.create(paymentPayload);

    const previousOutstanding = customer.outstandingAmount || 0;
    const newOutstanding = Math.max(0, previousOutstanding - paymentData.amount);
    customer.outstandingAmount = newOutstanding;
    await customer.save(sessionOpt);

    const ledgerPayload = {
      customerId: customer._id,
      type: LEDGER_TYPE.PAYMENT,
      referenceId: payment._id,
      debit: 0,
      credit: paymentData.amount,
      balance: newOutstanding,
      description: `Payment received #${payment.paymentNumber} (${paymentData.method})`,
      createdBy: user._id
    };

    if (session) {
      await Ledger.create([ledgerPayload], sessionOpt);
    } else {
      await Ledger.create(ledgerPayload);
    }

    if (order) {
      const orderPayments = await Payment.aggregate([
        { $match: { orderId: order._id, status: PAYMENT_STATUS.PAID } },
        { $group: { _id: null, totalPaid: { $sum: '$amount' } } }
      ]).session(session || undefined);

      const totalPaid = orderPayments.length > 0 ? orderPayments[0].totalPaid : paymentData.amount;

      if (totalPaid >= order.grandTotal) {
        order.paymentStatus = PAYMENT_STATUS.PAID;
        if (order.orderStatus === ORDER_STATUS.DELIVERED) {
          order.orderStatus = ORDER_STATUS.COMPLETED;
        }
      } else if (totalPaid > 0) {
        order.paymentStatus = PAYMENT_STATUS.PARTIAL;
      }
      await order.save(sessionOpt);
    }

    if (user.role === ROLES.SALESMAN) {
      const salesman = await Salesman.findOne({ userId: user._id }, null, sessionOpt);
      if (salesman) {
        await Visit.findOneAndUpdate(
          { salesmanId: salesman._id, customerId: customer._id, status: 'STARTED' },
          { paymentCollected: payment._id },
          sessionOpt
        );
      }
    }

    await notificationService.createNotification({
      userId: user._id,
      title: 'Payment Received',
      message: `Payment #${payment.paymentNumber} of ₹${payment.amount} recorded for ${customer.shopName}`,
      type: 'PAYMENT_RECEIVED',
      referenceId: payment._id
    });

    return payment;
  });
};

const getPayments = async (query = {}, user, page = 1, limit = 20) => {
  const filter = { ...query };

  if (user.role === ROLES.SHOPKEEPER) {
    const customer = await Customer.findOne({ userId: user._id });
    if (!customer) return { payments: [], total: 0 };
    filter.customerId = customer._id;
  } else if (user.role === ROLES.SALESMAN) {
    filter.collectedBy = user._id;
  }

  const skip = (page - 1) * limit;
  const payments = await Payment.find(filter)
    .populate('customerId', 'shopName ownerName mobile area')
    .populate('orderId', 'orderNumber grandTotal orderStatus')
    .populate('collectedBy', 'name email role')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Payment.countDocuments(filter);
  return { payments, total };
};

const getPaymentById = async (id, user) => {
  const payment = await Payment.findById(id)
    .populate('customerId')
    .populate('orderId')
    .populate('collectedBy', 'name email role');

  if (!payment) {
    throw ApiError.notFound('Payment not found');
  }

  if (user.role === ROLES.SHOPKEEPER) {
    const customer = await Customer.findOne({ userId: user._id });
    if (!customer || String(payment.customerId._id) !== String(customer._id)) {
      throw ApiError.forbidden('You can only view your own payments');
    }
  }

  return payment;
};

module.exports = {
  createPayment,
  getPayments,
  getPaymentById
};

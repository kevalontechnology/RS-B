const Order = require('../models/Order');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const Salesman = require('../models/Salesman');
const Visit = require('../models/Visit');
const Ledger = require('../models/Ledger');
const { runTransaction } = require('../utils/transaction');
const { adjustStock } = require('./stock.service');
const notificationService = require('./notification.service');
const ApiError = require('../utils/apiError');
const { ROLES } = require('../constants/roles');
const {
  ORDER_STATUS,
  ALLOWED_ORDER_LIFECYCLE,
  CUSTOMER_STATUS,
  STOCK_TRANSACTION_TYPE,
  LEDGER_TYPE
} = require('../constants/statuses');

const generateOrderNumber = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomHex = Math.floor(1000 + Math.random() * 9000);
  return `ORD-${dateStr}-${randomHex}`;
};

const createOrder = async (orderData, user) => {
  return await runTransaction(async (session) => {
    const sessionOpt = session ? { session } : {};

    const customer = await Customer.findById(orderData.customerId, null, sessionOpt);
    if (!customer) {
      throw ApiError.notFound('Customer not found');
    }

    if (customer.status !== CUSTOMER_STATUS.ACTIVE) {
      throw ApiError.badRequest('Cannot place order for an inactive or blocked customer', 'CUSTOMER_INACTIVE');
    }

    let salesmanId = null;
    let routeId = orderData.routeId || customer.assignedRoute;

    if (user.role === ROLES.SHOPKEEPER) {
      if (customer.userId && String(customer.userId) !== String(user._id)) {
        throw ApiError.forbidden('You can only place orders for your own shop');
      }
    } else if (user.role === ROLES.SALESMAN) {
      const salesman = await Salesman.findOne({ userId: user._id }, null, sessionOpt);
      if (!salesman) {
        throw ApiError.forbidden('Salesman profile not found');
      }
      salesmanId = salesman._id;
    }

    const validatedItems = [];
    let calculatedSubtotal = 0;

    for (const item of orderData.items) {
      const product = await Product.findById(item.productId, null, sessionOpt);
      if (!product || product.status !== 'ACTIVE') {
        throw ApiError.badRequest(`Product '${item.productId}' not found or inactive`);
      }

      if (item.quantity < product.minimumOrderQuantity) {
        throw ApiError.badRequest(
          `Minimum order quantity for '${product.name}' is ${product.minimumOrderQuantity}`
        );
      }

      if (product.stock < item.quantity) {
        throw ApiError.badRequest(
          `Insufficient stock for '${product.name}'. Available: ${product.stock}, Requested: ${item.quantity}`,
          'INSUFFICIENT_STOCK'
        );
      }

      const unitPrice = product.sellingPrice;
      const itemSubtotal = unitPrice * item.quantity;
      calculatedSubtotal += itemSubtotal;

      validatedItems.push({
        productId: product._id,
        productNameSnapshot: product.name,
        skuSnapshot: product.sku,
        quantity: item.quantity,
        unit: product.unit,
        unitPrice,
        discount: 0,
        tax: 0,
        total: itemSubtotal
      });
    }

    const discount = Number(orderData.discount) || 0;
    const tax = Number(orderData.tax) || 0;
    const calculatedGrandTotal = Math.max(0, calculatedSubtotal - discount + tax);

    // Credit Limit Check
    const futureOutstanding = (customer.outstandingAmount || 0) + calculatedGrandTotal;
    if (customer.creditLimit > 0 && futureOutstanding > customer.creditLimit) {
      throw ApiError.badRequest(
        `Credit limit exceeded. Customer credit limit is ₹${customer.creditLimit}, current outstanding is ₹${customer.outstandingAmount}, order total is ₹${calculatedGrandTotal}. Max allowed is ₹${customer.creditLimit}`,
        'CREDIT_LIMIT_EXCEEDED'
      );
    }

    const orderNumber = generateOrderNumber();

    const orderPayload = {
      orderNumber,
      customerId: customer._id,
      salesmanId,
      routeId,
      items: validatedItems,
      subtotal: calculatedSubtotal,
      discount,
      tax,
      grandTotal: calculatedGrandTotal,
      orderStatus: ORDER_STATUS.PLACED,
      notes: orderData.notes || '',
      createdBy: user._id
    };

    const order = session
      ? (await Order.create([orderPayload], sessionOpt))[0]
      : await Order.create(orderPayload);

    for (const item of validatedItems) {
      await adjustStock({
        productId: item.productId,
        type: STOCK_TRANSACTION_TYPE.RESERVED,
        quantity: item.quantity,
        referenceType: 'ORDER',
        referenceId: order._id,
        userId: user._id,
        session
      });
    }

    if (salesmanId) {
      await Visit.findOneAndUpdate(
        { salesmanId, customerId: customer._id, status: 'STARTED' },
        { orderCreated: order._id },
        sessionOpt
      );
    }

    await notificationService.createNotification({
      userId: user._id,
      title: 'Order Placed',
      message: `Order #${order.orderNumber} placed successfully for amount ₹${order.grandTotal}`,
      type: 'ORDER_CREATED',
      referenceId: order._id
    });

    return order;
  });
};

const updateOrderStatus = async (orderId, newStatus, user, notes = '') => {
  return await runTransaction(async (session) => {
    const sessionOpt = session ? { session } : {};

    const order = await Order.findById(orderId, null, sessionOpt);
    if (!order) {
      throw ApiError.notFound('Order not found');
    }

    const currentStatus = order.orderStatus;
    const allowedTransitions = ALLOWED_ORDER_LIFECYCLE[currentStatus] || [];

    if (!allowedTransitions.includes(newStatus)) {
      throw ApiError.badRequest(
        `Invalid status transition from '${currentStatus}' to '${newStatus}'. Allowed transitions: [${allowedTransitions.join(
          ', '
        )}]`,
        'INVALID_STATUS_TRANSITION'
      );
    }

    order.orderStatus = newStatus;
    if (notes) {
      order.notes = `${order.notes || ''} | [${newStatus}]: ${notes}`.trim();
    }

    if (newStatus === ORDER_STATUS.CONFIRMED) {
      order.confirmedBy = user._id;
      order.confirmedAt = new Date();

      const customer = await Customer.findById(order.customerId, null, sessionOpt);
      const newBalance = (customer.outstandingAmount || 0) + order.grandTotal;
      customer.outstandingAmount = newBalance;
      await customer.save(sessionOpt);

      const ledgerPayload = {
        customerId: customer._id,
        type: LEDGER_TYPE.ORDER,
        referenceId: order._id,
        debit: order.grandTotal,
        credit: 0,
        balance: newBalance,
        description: `Invoice for Order #${order.orderNumber}`,
        createdBy: user._id
      };

      if (session) {
        await Ledger.create([ledgerPayload], sessionOpt);
      } else {
        await Ledger.create(ledgerPayload);
      }
    }

    if (newStatus === ORDER_STATUS.CANCELLED) {
      for (const item of order.items) {
        await adjustStock({
          productId: item.productId,
          type: STOCK_TRANSACTION_TYPE.RELEASED,
          quantity: item.quantity,
          referenceType: 'ORDER',
          referenceId: order._id,
          userId: user._id,
          session
        });
      }

      if (order.confirmedAt) {
        const customer = await Customer.findById(order.customerId, null, sessionOpt);
        const newBalance = Math.max(0, (customer.outstandingAmount || 0) - order.grandTotal);
        customer.outstandingAmount = newBalance;
        await customer.save(sessionOpt);

        const ledgerPayload = {
          customerId: customer._id,
          type: LEDGER_TYPE.ADJUSTMENT,
          referenceId: order._id,
          debit: 0,
          credit: order.grandTotal,
          balance: newBalance,
          description: `Cancellation adjustment for Order #${order.orderNumber}`,
          createdBy: user._id
        };

        if (session) {
          await Ledger.create([ledgerPayload], sessionOpt);
        } else {
          await Ledger.create(ledgerPayload);
        }
      }
    }

    await order.save(sessionOpt);

    await notificationService.createNotification({
      userId: order.createdBy,
      title: `Order Status: ${newStatus}`,
      message: `Order #${order.orderNumber} status changed to ${newStatus}`,
      type: `ORDER_${newStatus}`,
      referenceId: order._id
    });

    return order;
  });
};

const getOrders = async (query = {}, user, page = 1, limit = 20, search = '') => {
  const filter = { ...query };

  if (search) {
    filter.orderNumber = { $regex: search, $options: 'i' };
  }

  if (user.role === ROLES.SHOPKEEPER) {
    const customer = await Customer.findOne({ userId: user._id });
    if (!customer) return { orders: [], total: 0 };
    filter.customerId = customer._id;
  } else if (user.role === ROLES.SALESMAN) {
    const salesman = await Salesman.findOne({ userId: user._id });
    if (!salesman) return { orders: [], total: 0 };
    filter.salesmanId = salesman._id;
  }

  const skip = (page - 1) * limit;
  const orders = await Order.find(filter)
    .populate('customerId', 'shopName ownerName mobile area')
    .populate('salesmanId', 'name employeeId mobile')
    .populate('routeId', 'name code')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Order.countDocuments(filter);
  return { orders, total };
};

const getOrderById = async (id, user) => {
  const order = await Order.findById(id)
    .populate('customerId', 'shopName ownerName mobile area address creditLimit outstandingAmount')
    .populate('salesmanId', 'name employeeId mobile')
    .populate('routeId', 'name code')
    .populate('createdBy', 'name email role');

  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  if (user.role === ROLES.SHOPKEEPER) {
    const customer = await Customer.findOne({ userId: user._id });
    if (!customer || String(order.customerId._id) !== String(customer._id)) {
      throw ApiError.forbidden('You can only view your own orders');
    }
  } else if (user.role === ROLES.SALESMAN) {
    const salesman = await Salesman.findOne({ userId: user._id });
    if (!salesman || String(order.salesmanId?._id) !== String(salesman._id)) {
      throw ApiError.forbidden('You can only view orders associated with your salesman account');
    }
  }

  return order;
};

module.exports = {
  createOrder,
  updateOrderStatus,
  getOrders,
  getOrderById
};

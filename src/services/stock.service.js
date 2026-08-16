const Product = require('../models/Product');
const StockTransaction = require('../models/StockTransaction');
const notificationService = require('./notification.service');
const ApiError = require('../utils/apiError');
const { STOCK_TRANSACTION_TYPE } = require('../constants/statuses');

const adjustStock = async ({
  productId,
  type,
  quantity,
  referenceType = 'MANUAL_ADJUSTMENT',
  referenceId = null,
  userId = null,
  session = null
}) => {
  const sessionOpt = session ? { session } : {};

  const product = await Product.findById(productId, null, sessionOpt);
  if (!product) {
    throw ApiError.notFound('Product not found for stock adjustment');
  }

  const previousStock = product.stock;
  let newStock = previousStock;

  if (type === STOCK_TRANSACTION_TYPE.STOCK_IN || type === STOCK_TRANSACTION_TYPE.RELEASED) {
    newStock = previousStock + Number(quantity);
  } else if (type === STOCK_TRANSACTION_TYPE.RESERVED || type === STOCK_TRANSACTION_TYPE.SOLD) {
    if (previousStock < Number(quantity)) {
      throw ApiError.badRequest(
        `Insufficient stock for product '${product.name}' (SKU: ${product.sku}). Available: ${previousStock}, Requested: ${quantity}`,
        'INSUFFICIENT_STOCK'
      );
    }
    newStock = previousStock - Number(quantity);
  } else if (type === STOCK_TRANSACTION_TYPE.ADJUSTMENT) {
    newStock = Number(quantity);
  }

  product.stock = newStock;
  await product.save(sessionOpt);

  const transactionData = {
    productId,
    type,
    quantity,
    referenceType,
    referenceId,
    previousStock,
    newStock,
    createdBy: userId
  };

  const transaction = session
    ? await StockTransaction.create([transactionData], sessionOpt)
    : [await StockTransaction.create(transactionData)];

  if (newStock <= product.lowStockThreshold && userId) {
    await notificationService.createNotification({
      userId,
      title: 'Low Stock Alert',
      message: `Product '${product.name}' is low on stock (${newStock} ${product.unit} remaining).`,
      type: 'LOW_STOCK',
      referenceId: product._id
    });
  }

  return { product, transaction: transaction[0] };
};

module.exports = {
  adjustStock
};

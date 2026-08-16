const Product = require('../models/Product');
const Category = require('../models/Category');
const Order = require('../models/Order');
const ApiError = require('../utils/apiError');
const { adjustStock } = require('./stock.service');

const createProduct = async (data, userId) => {
  const existingSku = await Product.findOne({ sku: data.sku.toUpperCase() });
  if (existingSku) {
    throw ApiError.conflict('Product SKU already exists', 'SKU_EXISTS');
  }

  const category = await Category.findById(data.category);
  if (!category) {
    throw ApiError.notFound('Associated Category not found');
  }

  const product = await Product.create(data);

  // Log initial stock transaction if initial stock > 0
  if (data.stock > 0) {
    await adjustStock({
      productId: product._id,
      type: 'STOCK_IN',
      quantity: data.stock,
      referenceType: 'INITIAL_STOCK',
      userId
    });
  }

  return product;
};

const getProducts = async (filter = {}, page = 1, limit = 20, search = '') => {
  const query = { ...filter };
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { sku: { $regex: search, $options: 'i' } }
    ];
  }

  const skip = (page - 1) * limit;
  const products = await Product.find(query)
    .populate('category', 'name status')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Product.countDocuments(query);
  return { products, total };
};

const getProductById = async (id) => {
  const product = await Product.findById(id).populate('category', 'name status');
  if (!product) {
    throw ApiError.notFound('Product not found');
  }
  return product;
};

const updateProduct = async (id, updateData) => {
  const product = await Product.findById(id);
  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  if (updateData.sku && updateData.sku.toUpperCase() !== product.sku) {
    const existing = await Product.findOne({ sku: updateData.sku.toUpperCase(), _id: { $ne: id } });
    if (existing) {
      throw ApiError.conflict('Product SKU already exists');
    }
  }

  if (updateData.category) {
    const category = await Category.findById(updateData.category);
    if (!category) throw ApiError.notFound('Category not found');
  }

  Object.assign(product, updateData);
  await product.save();
  return product;
};

const updateStock = async (id, type, quantity, userId) => {
  return await adjustStock({
    productId: id,
    type,
    quantity,
    referenceType: 'MANUAL_ADJUSTMENT',
    userId
  });
};

const deleteProduct = async (id) => {
  const hasOrders = await Order.exists({ 'items.productId': id });
  if (hasOrders) {
    throw ApiError.badRequest('Cannot delete product referenced in existing orders. Mark product as INACTIVE instead.');
  }

  const product = await Product.findByIdAndDelete(id);
  if (!product) {
    throw ApiError.notFound('Product not found');
  }
  return product;
};

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  updateStock,
  deleteProduct
};

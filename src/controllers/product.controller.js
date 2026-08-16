const asyncWrapper = require('../utils/asyncWrapper');
const { successResponse, paginatedResponse } = require('../utils/responseHandler');
const productService = require('../services/product.service');
const auditLogService = require('../services/auditLog.service');

const createProduct = asyncWrapper(async (req, res) => {
  const product = await productService.createProduct(req.body, req.user._id);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'PRODUCT_CREATED',
    module: 'PRODUCT',
    entityId: product._id,
    newValue: product
  });
  return successResponse(res, 201, 'Product created successfully', product);
});

const getProducts = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 20, search = '', category, status } = req.query;
  const filter = {};
  if (category) filter.category = category;
  if (status) filter.status = status;

  const { products, total } = await productService.getProducts(filter, page, limit, search);
  return paginatedResponse(res, 200, 'Products retrieved successfully', products, page, limit, total);
});

const getProductById = asyncWrapper(async (req, res) => {
  const product = await productService.getProductById(req.params.id);
  return successResponse(res, 200, 'Product details retrieved', product);
});

const updateProduct = asyncWrapper(async (req, res) => {
  const oldProduct = await productService.getProductById(req.params.id);
  const updatedProduct = await productService.updateProduct(req.params.id, req.body);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'PRODUCT_UPDATED',
    module: 'PRODUCT',
    entityId: updatedProduct._id,
    oldValue: oldProduct,
    newValue: updatedProduct
  });
  return successResponse(res, 200, 'Product updated successfully', updatedProduct);
});

const updateStock = asyncWrapper(async (req, res) => {
  const { type, quantity } = req.body;
  const result = await productService.updateStock(req.params.id, type, quantity, req.user._id);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'PRODUCT_STOCK_UPDATED',
    module: 'PRODUCT',
    entityId: result.product._id,
    newValue: { newStock: result.product.stock, type, quantity }
  });
  return successResponse(res, 200, 'Product stock updated successfully', result);
});

const deleteProduct = asyncWrapper(async (req, res) => {
  const product = await productService.deleteProduct(req.params.id);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'PRODUCT_DELETED',
    module: 'PRODUCT',
    entityId: product._id
  });
  return successResponse(res, 200, 'Product deleted successfully');
});

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  updateStock,
  deleteProduct
};

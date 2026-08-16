const asyncWrapper = require('../utils/asyncWrapper');
const { successResponse, paginatedResponse } = require('../utils/responseHandler');
const categoryService = require('../services/category.service');
const auditLogService = require('../services/auditLog.service');

const createCategory = asyncWrapper(async (req, res) => {
  const category = await categoryService.createCategory(req.body);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'CATEGORY_CREATED',
    module: 'CATEGORY',
    entityId: category._id,
    newValue: category
  });
  return successResponse(res, 201, 'Category created successfully', category);
});

const getCategories = asyncWrapper(async (req, res) => {
  const { page = 1, limit = 50, search = '', status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const { categories, total } = await categoryService.getCategories(filter, page, limit, search);
  return paginatedResponse(res, 200, 'Categories retrieved successfully', categories, page, limit, total);
});

const getCategoryById = asyncWrapper(async (req, res) => {
  const category = await categoryService.getCategoryById(req.params.id);
  return successResponse(res, 200, 'Category details retrieved', category);
});

const updateCategory = asyncWrapper(async (req, res) => {
  const oldCategory = await categoryService.getCategoryById(req.params.id);
  const updatedCategory = await categoryService.updateCategory(req.params.id, req.body);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'CATEGORY_UPDATED',
    module: 'CATEGORY',
    entityId: updatedCategory._id,
    oldValue: oldCategory,
    newValue: updatedCategory
  });
  return successResponse(res, 200, 'Category updated successfully', updatedCategory);
});

const deleteCategory = asyncWrapper(async (req, res) => {
  const category = await categoryService.deleteCategory(req.params.id);
  await auditLogService.createAuditLog({
    userId: req.user._id,
    role: req.user.role,
    action: 'CATEGORY_DELETED',
    module: 'CATEGORY',
    entityId: category._id
  });
  return successResponse(res, 200, 'Category deleted successfully');
});

module.exports = {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory
};

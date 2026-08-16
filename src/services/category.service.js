const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiError = require('../utils/apiError');

const createCategory = async (data) => {
  const existing = await Category.findOne({ name: { $regex: new RegExp(`^${data.name}$`, 'i') } });
  if (existing) {
    throw ApiError.conflict('Category name already exists', 'CATEGORY_EXISTS');
  }
  return await Category.create(data);
};

const getCategories = async (filter = {}, page = 1, limit = 50, search = '') => {
  const query = { ...filter };
  if (search) {
    query.name = { $regex: search, $options: 'i' };
  }

  const skip = (page - 1) * limit;
  const categories = await Category.find(query)
    .sort({ name: 1 })
    .skip(skip)
    .limit(limit);

  const total = await Category.countDocuments(query);
  return { categories, total };
};

const getCategoryById = async (id) => {
  const category = await Category.findById(id);
  if (!category) {
    throw ApiError.notFound('Category not found');
  }
  return category;
};

const updateCategory = async (id, updateData) => {
  const category = await Category.findById(id);
  if (!category) {
    throw ApiError.notFound('Category not found');
  }

  if (updateData.name && updateData.name.toLowerCase() !== category.name.toLowerCase()) {
    const existing = await Category.findOne({
      name: { $regex: new RegExp(`^${updateData.name}$`, 'i') },
      _id: { $ne: id }
    });
    if (existing) {
      throw ApiError.conflict('Category name already exists');
    }
  }

  Object.assign(category, updateData);
  await category.save();
  return category;
};

const deleteCategory = async (id) => {
  const productCount = await Product.countDocuments({ category: id });
  if (productCount > 0) {
    throw ApiError.badRequest(
      `Cannot delete category. There are ${productCount} active product(s) associated with this category.`
    );
  }

  const category = await Category.findByIdAndDelete(id);
  if (!category) {
    throw ApiError.notFound('Category not found');
  }
  return category;
};

module.exports = {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory
};

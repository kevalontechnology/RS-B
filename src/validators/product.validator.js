const Joi = require('joi');

const createProductSchema = Joi.object({
  name: Joi.string().required(),
  sku: Joi.string().required(),
  category: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required(),
  description: Joi.string().allow('').optional(),
  image: Joi.string().allow('').optional(),
  unit: Joi.string().optional(),
  purchasePrice: Joi.number().min(0).required(),
  sellingPrice: Joi.number().min(0).required(),
  mrp: Joi.number().min(0).required(),
  minimumOrderQuantity: Joi.number().min(1).optional(),
  stock: Joi.number().min(0).required(),
  lowStockThreshold: Joi.number().min(0).optional(),
  status: Joi.string().valid('ACTIVE', 'INACTIVE').optional()
});

const updateProductSchema = createProductSchema.fork(
  ['name', 'sku', 'category', 'purchasePrice', 'sellingPrice', 'mrp', 'stock'],
  (schema) => schema.optional()
);

const updateProductStockSchema = Joi.object({
  type: Joi.string().valid('STOCK_IN', 'ADJUSTMENT').required(),
  quantity: Joi.number().required(),
  notes: Joi.string().allow('').optional()
});

module.exports = {
  createProductSchema,
  updateProductSchema,
  updateProductStockSchema
};

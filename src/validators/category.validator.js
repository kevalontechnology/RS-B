const Joi = require('joi');

const createCategorySchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().allow('').optional(),
  status: Joi.string().valid('ACTIVE', 'INACTIVE').optional()
});

const updateCategorySchema = Joi.object({
  name: Joi.string().optional(),
  description: Joi.string().allow('').optional(),
  status: Joi.string().valid('ACTIVE', 'INACTIVE').optional()
});

module.exports = {
  createCategorySchema,
  updateCategorySchema
};

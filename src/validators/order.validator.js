const Joi = require('joi');
const { ORDER_STATUS } = require('../constants/statuses');

const createOrderSchema = Joi.object({
  customerId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required(),
  routeId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  items: Joi.array()
    .items(
      Joi.object({
        productId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required(),
        quantity: Joi.number().integer().min(1).required()
      })
    )
    .min(1)
    .required(),
  discount: Joi.number().min(0).optional(),
  tax: Joi.number().min(0).optional(),
  notes: Joi.string().allow('').optional()
});

const updateOrderStatusSchema = Joi.object({
  status: Joi.string().valid(...Object.values(ORDER_STATUS)).required(),
  notes: Joi.string().allow('').optional()
});

module.exports = {
  createOrderSchema,
  updateOrderStatusSchema
};

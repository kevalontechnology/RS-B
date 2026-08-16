const Joi = require('joi');
const { PAYMENT_METHOD } = require('../constants/statuses');

const createPaymentSchema = Joi.object({
  customerId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required(),
  orderId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).allow(null).optional(),
  amount: Joi.number().greater(0).required(),
  method: Joi.string().valid(...Object.values(PAYMENT_METHOD)).required(),
  transactionReference: Joi.string().allow('').optional(),
  notes: Joi.string().allow('').optional()
});

module.exports = {
  createPaymentSchema
};

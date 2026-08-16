const Joi = require('joi');

const createRouteSchema = Joi.object({
  name: Joi.string().required(),
  code: Joi.string().required(),
  description: Joi.string().allow('').optional(),
  areas: Joi.array().items(Joi.string()).optional(),
  assignedSalesman: Joi.string().regex(/^[0-9a-fA-F]{24}$/).allow(null).optional(),
  customerIds: Joi.array().items(Joi.string().regex(/^[0-9a-fA-F]{24}$/)).optional()
});

const updateRouteSchema = Joi.object({
  name: Joi.string().optional(),
  code: Joi.string().optional(),
  description: Joi.string().allow('').optional(),
  areas: Joi.array().items(Joi.string()).optional(),
  assignedSalesman: Joi.string().regex(/^[0-9a-fA-F]{24}$/).allow(null).optional(),
  customerIds: Joi.array().items(Joi.string().regex(/^[0-9a-fA-F]{24}$/)).optional(),
  status: Joi.string().valid('ACTIVE', 'INACTIVE').optional()
});

const assignRouteSalesmanSchema = Joi.object({
  salesmanId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).allow(null).required()
});

const updateRouteCustomersSchema = Joi.object({
  customerIds: Joi.array().items(Joi.string().regex(/^[0-9a-fA-F]{24}$/)).required()
});

module.exports = {
  createRouteSchema,
  updateRouteSchema,
  assignRouteSalesmanSchema,
  updateRouteCustomersSchema
};

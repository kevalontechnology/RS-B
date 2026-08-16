const Joi = require('joi');
const { CUSTOMER_STATUS } = require('../constants/statuses');

const createCustomerSchema = Joi.object({
  shopName: Joi.string().required(),
  ownerName: Joi.string().required(),
  mobile: Joi.string().pattern(/^[0-9]{10,15}$/).required(),
  email: Joi.string().email().allow('').optional(),
  businessType: Joi.string().optional(),
  gstNumber: Joi.string().allow('').optional(),
  address: Joi.string().required(),
  area: Joi.string().required(),
  city: Joi.string().required(),
  state: Joi.string().required(),
  pincode: Joi.string().required(),
  latitude: Joi.number().optional(),
  longitude: Joi.number().optional(),
  assignedSalesman: Joi.string().regex(/^[0-9a-fA-F]{24}$/).allow(null).optional(),
  assignedRoute: Joi.string().regex(/^[0-9a-fA-F]{24}$/).allow(null).optional(),
  creditLimit: Joi.number().min(0).optional()
});

const updateCustomerSchema = createCustomerSchema.fork(
  ['shopName', 'ownerName', 'mobile', 'address', 'area', 'city', 'state', 'pincode'],
  (schema) => schema.optional()
);

const updateCustomerStatusSchema = Joi.object({
  status: Joi.string().valid(...Object.values(CUSTOMER_STATUS)).required()
});

const assignSalesmanSchema = Joi.object({
  salesmanId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).allow(null).required()
});

const assignRouteSchema = Joi.object({
  routeId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).allow(null).required()
});

module.exports = {
  createCustomerSchema,
  updateCustomerSchema,
  updateCustomerStatusSchema,
  assignSalesmanSchema,
  assignRouteSchema
};

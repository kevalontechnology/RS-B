const Joi = require('joi');
const { USER_STATUS } = require('../constants/statuses');

const createSalesmanSchema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  mobile: Joi.string().pattern(/^[0-9]{10,15}$/).required(),
  password: Joi.string().min(6).required(),
  employeeId: Joi.string().required(),
  joiningDate: Joi.date().optional(),
  assignedRoutes: Joi.array().items(Joi.string().regex(/^[0-9a-fA-F]{24}$/)).optional()
});

const updateSalesmanSchema = Joi.object({
  name: Joi.string().optional(),
  mobile: Joi.string().pattern(/^[0-9]{10,15}$/).optional(),
  joiningDate: Joi.date().optional(),
  assignedRoutes: Joi.array().items(Joi.string().regex(/^[0-9a-fA-F]{24}$/)).optional()
});

const updateSalesmanStatusSchema = Joi.object({
  status: Joi.string().valid(...Object.values(USER_STATUS)).required()
});

module.exports = {
  createSalesmanSchema,
  updateSalesmanSchema,
  updateSalesmanStatusSchema
};

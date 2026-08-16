const Joi = require('joi');

const reportDateRangeSchema = Joi.object({
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  salesmanId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  routeId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  productId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).optional()
});

module.exports = {
  reportDateRangeSchema
};

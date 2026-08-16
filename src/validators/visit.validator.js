const Joi = require('joi');

const startVisitSchema = Joi.object({
  customerId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required(),
  routeId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  startLatitude: Joi.number().optional(),
  startLongitude: Joi.number().optional(),
  notes: Joi.string().allow('').optional()
});

const completeVisitSchema = Joi.object({
  endLatitude: Joi.number().optional(),
  endLongitude: Joi.number().optional(),
  notes: Joi.string().allow('').optional(),
  status: Joi.string().valid('COMPLETED', 'SKIPPED', 'CANCELLED').optional()
});

module.exports = {
  startVisitSchema,
  completeVisitSchema
};

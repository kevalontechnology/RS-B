const Joi = require('joi');

const startDeliverySchema = Joi.object({
  deliveryNotes: Joi.string().allow('').optional()
});

const completeDeliverySchema = Joi.object({
  deliveryNotes: Joi.string().allow('').optional(),
  customerConfirmation: Joi.string().allow('').optional()
});

module.exports = {
  startDeliverySchema,
  completeDeliverySchema
};

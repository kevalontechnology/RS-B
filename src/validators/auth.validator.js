const Joi = require('joi');
const { ROLES } = require('../constants/roles');

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  mobile: Joi.string().pattern(/^[0-9]{10,15}$/).required().messages({
    'string.pattern.base': 'Mobile number must contain 10 to 15 digits'
  }),
  password: Joi.string().min(6).required(),
  role: Joi.string().valid(...Object.values(ROLES)).optional(),
  profileImage: Joi.string().uri().allow('').optional()
});

const loginSchema = Joi.object({
  emailOrMobile: Joi.string().optional(),
  email: Joi.string().optional(),
  mobile: Joi.string().optional(),
  password: Joi.string().required()
}).or('emailOrMobile', 'email', 'mobile');

const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required()
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required()
});

const resetPasswordSchema = Joi.object({
  resetToken: Joi.string().required(),
  newPassword: Joi.string().min(6).required()
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(6).required()
});

module.exports = {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema
};

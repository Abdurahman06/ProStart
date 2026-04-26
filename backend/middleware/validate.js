const Joi = require('joi');

function validate(schema, source = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });
    if (error) {
      return res.status(400).json({ error: error.details.map(d => d.message).join('; ') });
    }
    req[source] = value;
    next();
  };
}

const schemas = {
  register: Joi.object({
    name: Joi.string().trim().min(2).max(200).required()
      .messages({ 'string.min': 'Имя слишком короткое.', 'any.required': 'Укажите имя.' }),
    email: Joi.string().trim().lowercase().email({ minDomainSegments: 2 }).max(100).required()
      .messages({ 'string.email': 'Некорректный email.', 'any.required': 'Укажите email.' }),
    password: Joi.string().min(8).max(128).required()
      .messages({ 'string.min': 'Пароль должен быть минимум 8 символов.' }),
    role: Joi.string().valid('student', 'mentor', 'company').required()
      .messages({ 'any.only': 'Неверная роль.' }),
    institution: Joi.string().trim().max(200).allow('', null).optional(),
  }),

  login: Joi.object({
    email: Joi.string().trim().lowercase().email().max(100).required(),
    password: Joi.string().min(1).max(128).required(),
  }),

  adminChangeRole: Joi.object({
    role: Joi.string().valid('student', 'mentor', 'company', 'admin').required(),
  }),
};

module.exports = { validate, schemas };

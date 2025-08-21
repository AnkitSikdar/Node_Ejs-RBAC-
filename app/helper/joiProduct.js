const Joi = require("joi");

const productValidation = Joi.object({
  name: Joi.string()
    .min(3)
    .max(30)
    .required()
    .messages({
      "string.base": "Name must be a string",
      "string.empty": "Name is required",
      "string.min": "Name must be at least 3 characters",
      "string.max": "Name must be at most 30 characters"
    }),

  size: Joi.string()
    .required()
    .messages({
      "string.empty": "Size is required"
    }),

  color: Joi.string()
    .required()
    .messages({
      "string.empty": "Color is required"
    }),

  price: Joi.string()
    .required()
    .messages({
      "string.empty": "Price is required",
      "string.pattern.base": "Price must be a valid number string"
    }),

  brand: Joi.string()
    .min(3)
    .max(30)
    .required()
    .messages({
      "string.empty": "Brand is required",
      "string.min": "Brand must be at least 3 characters"
    }),

  image: Joi.array()
    .items(Joi.string())
    .optional()
});
module.exports={productValidation}

/**
 * middleware/validate.js — express-validator error collector
 *
 * Place this AFTER a chain of check() / body() validators.
 * It reads the validation result and short-circuits with 422
 * if any field failed, returning all errors at once so the
 * client can display them in one go.
 */

const { validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: 'Validation failed.',
      errors : errors.array().map((e) => ({
        field  : e.path,
        message: e.msg,
      })),
    });
  }

  next();
};

module.exports = validate;

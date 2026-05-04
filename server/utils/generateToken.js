/**
 * utils/generateToken.js — JWT factory
 *
 * Signs a JWT with the user's ID as payload.
 * Expiry is controlled by JWT_EXPIRES_IN env variable.
 */

const jwt = require('jsonwebtoken');

/**
 * @param {string} userId — MongoDB ObjectId string
 * @returns {string} Signed JWT
 */
const generateToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

module.exports = generateToken;

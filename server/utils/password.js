/**
 * utils/password.js — bcrypt helpers
 *
 * Previously these lived as methods on the Mongoose User model
 * (pre-save hook for hashing, comparePassword instance method).
 * Since Prisma has no model lifecycle hooks, we extract them here
 * and call them explicitly in the auth controller.
 */

const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 12;

/**
 * Hash a plain-text password.
 * @param {string} plain
 * @returns {Promise<string>} bcrypt hash
 */
const hashPassword = (plain) => bcrypt.hash(plain, SALT_ROUNDS);

/**
 * Compare a plain-text password against a stored hash.
 * @param {string} plain
 * @param {string} hashed
 * @returns {Promise<boolean>}
 */
const comparePassword = (plain, hashed) => bcrypt.compare(plain, hashed);

module.exports = { hashPassword, comparePassword };

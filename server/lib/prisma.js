/**
 * lib/prisma.js — Prisma Client singleton
 *
 * Why a singleton?  In development, nodemon reloads modules on every
 * file change, which would create a new PrismaClient instance each time
 * and exhaust SQLite connections.  Caching on `global` prevents that.
 *
 * This file replaces the old config/db.js (Mongoose connection).
 * Import it anywhere you need database access:
 *   const prisma = require('../lib/prisma');
 */

const { PrismaClient } = require('@prisma/client');

const prisma =
  global.__prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development'
      ? ['error', 'warn']   // add 'query' here to see every SQL statement
      : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  global.__prisma = prisma;
}

module.exports = prisma;

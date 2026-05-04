/**
 * middleware/errorHandler.js — Centralised error handler (Prisma version)
 *
 * Changes from Mongoose version:
 *   • Removed Mongoose-specific error handlers (CastError, ValidationError, code 11000)
 *   • Added Prisma-specific error handlers (P2002 unique, P2025 not found)
 *   • Kept JWT and generic handlers unchanged
 */

const { Prisma } = require('@prisma/client');

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message    = err.message    || 'Internal Server Error';

  // ── Prisma: Record not found ──────────────────────────────────────────────
  // Thrown by update/delete when the `where` clause matches nothing
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    statusCode = 404;
    message    = 'Resource not found.';
  }

  // ── Prisma: Unique constraint violation (e.g. duplicate email) ───────────
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    statusCode = 409;
    const field = err.meta?.target?.[0] || 'field';
    message    = `A record with that ${field} already exists.`;
  }

  // ── Prisma: Validation error (bad data type, etc.) ────────────────────────
  if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 422;
    message    = 'Invalid data provided.';
  }

  // ── JWT ───────────────────────────────────────────────────────────────────
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message    = 'Invalid token.';
  }

  // Log full error in development
  if (process.env.NODE_ENV === 'development') {
    console.error(`[ERROR] ${statusCode} — ${message}`, err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;

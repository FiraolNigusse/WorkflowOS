/**
 * utils/serialize.js — Prisma → API response shape
 *
 * Prisma returns plain JS objects that differ from Mongoose documents in
 * two ways relevant to this project:
 *
 *   1. Primary key field is `id`, not `_id`.
 *      The frontend was built against `_id`, so we add an alias.
 *
 *   2. `tags` is stored as a JSON string in SQLite (no array type).
 *      We parse it back to a real array before sending to the client.
 *
 * These helpers are called at the end of each controller, keeping
 * controllers focused on business logic.
 */

/**
 * Serialise a User record for API responses.
 * Strips the password field and adds the _id alias.
 */
const serializeUser = (user) => {
  if (!user) return null;
  const { password, ...rest } = user; // never expose the hash
  return { ...rest, _id: user.id };
};

/**
 * Serialise a Request record (with optional nested relations).
 * Parses the tags JSON string back into an array.
 */
const serializeRequest = (req) => {
  if (!req) return null;
  return {
    ...req,
    _id     : req.id,
    tags    : parseTags(req.tags),
    createdBy       : req.createdBy        ? serializeUser(req.createdBy)        : undefined,
    assignedReviewer: req.assignedReviewer ? serializeUser(req.assignedReviewer) : undefined,
    assignedApprover: req.assignedApprover ? serializeUser(req.assignedApprover) : undefined,
    history : req.history
      ? req.history.map((h) => ({
          ...h,
          _id  : h.id,
          actor: h.actor ? serializeUser(h.actor) : undefined,
        }))
      : undefined,
  };
};

/** Safely parse the tags JSON string. Falls back to [] on any error. */
const parseTags = (raw) => {
  try { return JSON.parse(raw || '[]'); }
  catch { return []; }
};

/** Stringify a tags array for storage. */
const stringifyTags = (tags) => JSON.stringify(Array.isArray(tags) ? tags : []);

module.exports = { serializeUser, serializeRequest, stringifyTags };

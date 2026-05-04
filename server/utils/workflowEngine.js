/**
 * utils/workflowEngine.js — Transition rules
 *
 * Encapsulates all legal status-to-status transitions.
 * Controllers call canTransition() before mutating a Request,
 * keeping business logic out of route handlers.
 *
 * Legal state machine:
 *   Pending → In Review → Approved → Archived
 *                       ↘ Rejected → Archived
 */

const { STATUS, STAGES } = require('../constants/workflow');

// Map each current status to the set of statuses it may move to
const TRANSITIONS = {
  [STATUS.PENDING]  : [STATUS.IN_REVIEW],
  [STATUS.IN_REVIEW]: [STATUS.APPROVED, STATUS.REJECTED],
  [STATUS.APPROVED] : [STATUS.ARCHIVED],
  [STATUS.REJECTED] : [STATUS.ARCHIVED],
  [STATUS.ARCHIVED] : [],   // Terminal state
};

// Map a status to its corresponding workflow stage label
const STATUS_TO_STAGE = {
  [STATUS.PENDING]  : STAGES.REQUEST,
  [STATUS.IN_REVIEW]: STAGES.REVIEW,
  [STATUS.APPROVED] : STAGES.APPROVE,
  [STATUS.REJECTED] : STAGES.APPROVE,
  [STATUS.ARCHIVED] : STAGES.ARCHIVE,
};

/**
 * Checks whether a transition from currentStatus → nextStatus is legal.
 * @returns {{ allowed: boolean, reason?: string }}
 */
const canTransition = (currentStatus, nextStatus) => {
  const allowed = TRANSITIONS[currentStatus] || [];

  if (!allowed.includes(nextStatus)) {
    return {
      allowed: false,
      reason : `Cannot move from '${currentStatus}' to '${nextStatus}'.`,
    };
  }

  return { allowed: true };
};

/**
 * Returns the workflow stage that corresponds to a given status.
 * @param {string} status
 * @returns {string} stage label
 */
const getStageForStatus = (status) => STATUS_TO_STAGE[status] || STAGES.REQUEST;

module.exports = { canTransition, getStageForStatus };

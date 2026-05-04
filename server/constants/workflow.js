/**
 * constants/workflow.js — Shared workflow enumerations
 *
 * Single source of truth for roles and status values used
 * across models, controllers, and middleware. Changing a
 * value here propagates everywhere automatically.
 */

// Workflow pipeline stages (ordered)
const STAGES = Object.freeze({
  REQUEST : 'Request',
  REVIEW  : 'Review',
  APPROVE : 'Approve',
  ARCHIVE : 'Archive',
});

// Granular status within each stage
const STATUS = Object.freeze({
  PENDING  : 'Pending',   // Just created
  IN_REVIEW: 'In Review', // Picked up by a reviewer
  APPROVED : 'Approved',  // Approver accepted
  REJECTED : 'Rejected',  // Approver rejected
  ARCHIVED : 'Archived',  // Moved to archive
});

// User roles (RBAC)
const ROLES = Object.freeze({
  REQUESTER: 'Requester',
  REVIEWER : 'Reviewer',
  APPROVER : 'Approver',
  ADMIN    : 'Admin',
});

// Which roles can advance a request to a given status
const TRANSITION_PERMISSIONS = Object.freeze({
  [STATUS.IN_REVIEW]: [ROLES.REVIEWER, ROLES.ADMIN],
  [STATUS.APPROVED] : [ROLES.APPROVER, ROLES.ADMIN],
  [STATUS.REJECTED] : [ROLES.APPROVER, ROLES.ADMIN],
  [STATUS.ARCHIVED] : [ROLES.ADMIN],
});

module.exports = { STAGES, STATUS, ROLES, TRANSITION_PERMISSIONS };

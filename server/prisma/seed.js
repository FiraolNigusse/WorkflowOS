/**
 * prisma/seed.js — Demo data seeder
 *
 * Creates one user per role plus sample requests at various
 * workflow stages so you can explore the app immediately.
 *
 * Run:  node prisma/seed.js   (from the server/ directory)
 *   or: npm run db:seed
 *
 * Safe to re-run — clears existing data first via deleteMany().
 */

require('dotenv').config();                         // loads .env from server/
const { PrismaClient } = require('@prisma/client');
const bcrypt           = require('bcryptjs');

const prisma = new PrismaClient();

// ─── Demo users ────────────────────────────────────────────────────────────
const USERS = [
  { name: 'Alice Admin',     email: 'admin@demo.com',     role: 'Admin',     password: 'password123' },
  { name: 'Rita Requester',  email: 'requester@demo.com', role: 'Requester', password: 'password123' },
  { name: 'Ryan Reviewer',   email: 'reviewer@demo.com',  role: 'Reviewer',  password: 'password123' },
  { name: 'Amy Approver',    email: 'approver@demo.com',  role: 'Approver',  password: 'password123' },
];

// ─── Main ──────────────────────────────────────────────────────────────────
async function main() {
  console.log('🌱 Seeding WorkflowOS database…\n');

  // ── 1. Wipe existing data (in dependency order) ──
  await prisma.workflowHistory.deleteMany();
  await prisma.request.deleteMany();
  await prisma.user.deleteMany();
  console.log('🗑️  Cleared existing data');

  // ── 2. Create users ──
  const createdUsers = {};
  for (const u of USERS) {
    const hashed = await bcrypt.hash(u.password, 12);
    const user   = await prisma.user.create({
      data: { name: u.name, email: u.email, role: u.role, password: hashed },
    });
    createdUsers[u.role] = user;
    console.log(`   ✅ ${u.role.padEnd(12)} → ${u.email}`);
  }

  const requester = createdUsers['Requester'];
  const reviewer  = createdUsers['Reviewer'];
  const approver  = createdUsers['Approver'];
  const admin     = createdUsers['Admin'];

  // ── 3. Create sample requests ──
  console.log('\n📋 Creating sample requests…');

  // Request 1: Still Pending
  const r1 = await prisma.request.create({
    data: {
      title      : 'Budget Approval for Q3 Marketing Campaign',
      description: 'Requesting approval for $25,000 marketing budget to run digital ads across Google and LinkedIn for Q3 product launch.',
      priority   : 'High',
      tags       : JSON.stringify(['finance', 'Q3', 'marketing']),
      status     : 'Pending',
      stage      : 'Request',
      createdById: requester.id,
    },
  });
  await prisma.workflowHistory.create({ data: {
    requestId: r1.id, actorId: requester.id,
    fromStatus: null, toStatus: 'Pending', comment: 'Request created.',
  }});
  console.log('   📄 Request 1: Pending');

  // Request 2: In Review
  const r2 = await prisma.request.create({
    data: {
      title      : 'New Vendor Onboarding — CloudServe Ltd',
      description: 'Proposal to onboard CloudServe Ltd as our primary cloud infrastructure vendor. Replaces existing contract with DataHost Inc.',
      priority   : 'Critical',
      tags       : JSON.stringify(['vendor', 'infrastructure']),
      status     : 'In Review',
      stage      : 'Review',
      createdById       : requester.id,
      assignedReviewerId: reviewer.id,
    },
  });
  await prisma.workflowHistory.createMany({ data: [
    { requestId: r2.id, actorId: requester.id, fromStatus: null,       toStatus: 'Pending',   comment: 'Request created.' },
    { requestId: r2.id, actorId: reviewer.id,  fromStatus: 'Pending',  toStatus: 'In Review', comment: 'Picked up for review.' },
  ]});
  console.log('   🔍 Request 2: In Review');

  // Request 3: Approved
  const r3 = await prisma.request.create({
    data: {
      title      : 'Remote Work Policy Update',
      description: 'Update the company remote work policy to allow 3 days per week from home for all non-client-facing employees.',
      priority   : 'Medium',
      tags       : JSON.stringify(['hr', 'policy']),
      status     : 'Approved',
      stage      : 'Approve',
      createdById       : admin.id,
      assignedReviewerId: reviewer.id,
      assignedApproverId: approver.id,
    },
  });
  await prisma.workflowHistory.createMany({ data: [
    { requestId: r3.id, actorId: admin.id,    fromStatus: null,        toStatus: 'Pending',   comment: 'Request created.' },
    { requestId: r3.id, actorId: reviewer.id, fromStatus: 'Pending',   toStatus: 'In Review', comment: 'Looks thorough. Moving to approval.' },
    { requestId: r3.id, actorId: approver.id, fromStatus: 'In Review', toStatus: 'Approved',  comment: 'Policy approved. Effective next quarter.' },
  ]});
  console.log('   ✅ Request 3: Approved');

  // Request 4: Rejected
  const r4 = await prisma.request.create({
    data: {
      title      : 'Purchase 10 New MacBook Pro 16"',
      description: 'Request to purchase 10 MacBook Pro 16-inch laptops for the engineering team to replace 4-year-old machines.',
      priority   : 'Low',
      tags       : JSON.stringify(['hardware', 'engineering']),
      status     : 'Rejected',
      stage      : 'Approve',
      createdById       : requester.id,
      assignedReviewerId: reviewer.id,
      assignedApproverId: approver.id,
    },
  });
  await prisma.workflowHistory.createMany({ data: [
    { requestId: r4.id, actorId: requester.id, fromStatus: null,        toStatus: 'Pending',   comment: 'Request created.' },
    { requestId: r4.id, actorId: reviewer.id,  fromStatus: 'Pending',   toStatus: 'In Review', comment: 'Reviewing hardware budget.' },
    { requestId: r4.id, actorId: approver.id,  fromStatus: 'In Review', toStatus: 'Rejected',  comment: 'Budget exceeded for this quarter. Please resubmit in Q4.' },
  ]});
  console.log('   ❌ Request 4: Rejected');

  // Request 5: Archived
  const r5 = await prisma.request.create({
    data: {
      title      : 'Office Renovation — Floor 3',
      description: 'Renovation of Floor 3 office space to create an open-plan layout with dedicated quiet zones.',
      priority   : 'Low',
      tags       : JSON.stringify(['facilities', 'renovation']),
      status     : 'Archived',
      stage      : 'Archive',
      isArchived : true,
      createdById       : admin.id,
      assignedReviewerId: reviewer.id,
      assignedApproverId: approver.id,
    },
  });
  await prisma.workflowHistory.createMany({ data: [
    { requestId: r5.id, actorId: admin.id,    fromStatus: null,        toStatus: 'Pending',   comment: 'Request created.' },
    { requestId: r5.id, actorId: reviewer.id, fromStatus: 'Pending',   toStatus: 'In Review', comment: 'Reviewing plans.' },
    { requestId: r5.id, actorId: approver.id, fromStatus: 'In Review', toStatus: 'Approved',  comment: 'Approved. Proceed with contractor.' },
    { requestId: r5.id, actorId: admin.id,    fromStatus: 'Approved',  toStatus: 'Archived',  comment: 'Renovation complete. Archiving.' },
  ]});
  console.log('   📦 Request 5: Archived');

  // ── Summary ──────────────────────────────────────────────
  console.log('\n✨ Seed complete!\n');
  console.log('┌─────────────────────────────────────────────┐');
  console.log('│  Demo Login Credentials                     │');
  console.log('├──────────────┬──────────────────────────────┤');
  console.log('│ Role         │ Email / Password             │');
  console.log('├──────────────┼──────────────────────────────┤');
  console.log('│ Admin        │ admin@demo.com / password123 │');
  console.log('│ Requester    │ requester@demo.com / pass… │');
  console.log('│ Reviewer     │ reviewer@demo.com  / pass… │');
  console.log('│ Approver     │ approver@demo.com  / pass… │');
  console.log('└──────────────┴──────────────────────────────┘');
  console.log('  Password for all accounts: password123\n');
}

main()
  .catch((e) => { console.error('❌ Seed failed:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });

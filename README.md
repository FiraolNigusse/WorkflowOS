# ────────────────────────────────────────────────────
#  WorkflowOS — Digital Approval Workflow System
#  Backend: Node.js, Express 4  |  Frontend: React + Vite
# ────────────────────────────────────────────────────

**Zero external dependencies — runs entirely on SQLite (file-based).**

## Tech Stack
| Layer    | Technology |
|----------|-----------|
| Frontend | React 18, React Router v6, Vite |
| Backend  | Node.js, Express 4 |
| Database | **SQLite** via **Prisma ORM** |
| Auth     | JWT (Bearer token, 7-day expiry) |
| Styling  | Vanilla CSS (dark-mode design system) |

---

## Workflow Stages
```
Request → Review → Approve → Archive
```

## State Machine
```
[Pending] ──Reviewer──► [In Review] ──Approver──► [Approved] ──Admin──► [Archived]
                                    └──Approver──► [Rejected] ──Admin──► [Archived]
```

## Roles & Permissions
| Role      | Create | View | Review | Approve/Reject | Archive | Manage Users |
|-----------|--------|------|--------|----------------|---------|--------------|
| Requester | ✅ own | ✅ own | ❌ | ❌ | ❌ | ❌ |
| Reviewer  | ❌ | ✅ all | ✅ | ❌ | ❌ | ❌ |
| Approver  | ❌ | ✅ all | ❌ | ✅ | ❌ | ❌ |
| Admin     | ✅ | ✅ all | ✅ | ✅ | ✅ | ✅ |

---

## Quick Start

### Prerequisites
- Node.js ≥ 18
- **No MongoDB, no external database required**

### 1 — Backend
```bash
cd server
npm install
npm run setup        # creates SQLite DB + seeds demo data
npm run dev          # http://localhost:5000
```

### 2 — Frontend (new terminal)
```bash
cd client
npm install
npm run dev          # http://localhost:5173
```

Open **http://localhost:5173** and log in with a demo account.

---

## Demo Accounts (created by seed)
| Role      | Email                  | Password    |
|-----------|------------------------|-------------|
| Admin     | admin@demo.com         | password123 |
| Requester | requester@demo.com     | password123 |
| Reviewer  | reviewer@demo.com      | password123 |
| Approver  | approver@demo.com      | password123 |

---

## Database Commands
```bash
npm run db:push      # Sync schema → SQLite (creates dev.db)
npm run db:seed      # Wipe & reseed demo data
npm run db:studio    # Open Prisma Studio (visual DB browser)
npm run setup        # db:push + db:seed in one command
```

---

## Project Structure
```
STSE/
├── server/
│   ├── server.js              # Entry: Helmet, CORS, rate-limit, routes
│   ├── prisma/
│   │   ├── schema.prisma      # User + Request + WorkflowHistory tables
│   │   ├── dev.db             # SQLite file (auto-generated, gitignored)
│   │   └── seed.js            # Demo data seeder
│   ├── lib/
│   │   └── prisma.js          # Prisma client singleton
│   ├── constants/
│   │   └── workflow.js        # Roles, statuses, stages (unchanged)
│   ├── controllers/           # authController, requestController, userController
│   ├── middleware/            # auth.js (protect/authorize), validate.js, errorHandler.js
│   ├── routes/                # authRoutes, requestRoutes, userRoutes (unchanged)
│   └── utils/
│       ├── generateToken.js   # JWT signing (unchanged)
│       ├── workflowEngine.js  # canTransition() (unchanged)
│       ├── password.js        # bcrypt helpers (extracted from old model)
│       └── serialize.js       # Prisma → API response shape (_id alias, tags parse)
│
└── client/
    └── src/                   # React app — UNCHANGED from original
```

---

## REST API Reference

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | None | Create account |
| POST | `/api/auth/login` | None | Get JWT token |
| GET  | `/api/auth/me` | Bearer | Current user |

### Requests
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/requests` | Create (Requester/Admin) |
| GET  | `/api/requests?status=&stage=&priority=&page=&limit=` | List (role-scoped) |
| GET  | `/api/requests/:id` | Detail + full audit history |
| PATCH | `/api/requests/:id` | Edit title/desc (Pending, owner only) |
| PATCH | `/api/requests/:id/transition` | `{ toStatus, comment? }` |
| DELETE | `/api/requests/:id` | Admin only |

### Users (Admin only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET   | `/api/users` | All users (paginated) |
| PATCH | `/api/users/:id/role` | `{ role }` |
| PATCH | `/api/users/:id/deactivate` | Soft-deactivate |

---

## Prisma Schema (summary)
```prisma
model User            { id, name, email, password, role, isActive, timestamps }
model Request         { id, title, description, stage, status, priority, tags,
                        createdById, assignedReviewerId, assignedApproverId, timestamps }
model WorkflowHistory { id, fromStatus, toStatus, comment, requestId, actorId, createdAt }
```
Relations: User → many Requests; Request → many WorkflowHistory (cascade delete)

---

## What Changed in the Prisma Migration
| Area | Before (Mongoose) | After (Prisma) |
|------|-------------------|----------------|
| Database | MongoDB (external) | SQLite (file-based) |
| ORM | Mongoose models | Prisma schema + client |
| Password hashing | Pre-save hook | `utils/password.js` |
| Response shape | `toPublicJSON()` method | `utils/serialize.js` |
| History | Virtual populate | Prisma `include` |
| Atomic transition | Two separate awaits | `prisma.$transaction()` |
| Error handling | Mongoose error codes | Prisma error codes (P2002, P2025) |
| Routes | Unchanged | Unchanged |
| Frontend | Unchanged | Unchanged |

---

## Security
- **Helmet** — secure HTTP headers
- **CORS** — whitelisted origin only
- **Rate limiting** — 100 req/15 min per IP
- **JWT** — 7-day expiry, verified on every protected request
- **bcrypt** — cost factor 12 for password hashing
- **express-validator** — field-level input validation on all mutations
- **Role gates** — middleware-level + controller-level checks

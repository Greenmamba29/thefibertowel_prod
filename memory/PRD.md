# TheFiberTile.com — B2B Reorder Infrastructure Platform PRD

## Original Problem Statement
Build TheFiberTile.com — a B2B microfiber and fiber accessory supply infrastructure platform targeting Hotels, Universities, Auto Detailing Chains, and Property Management firms. Primary revenue engine: Recurring bulk reorder subscriptions + enterprise contracts. Built on Medusa architecture patterns + React + FastAPI + MongoDB + Stripe.

## Architecture
- **Backend**: FastAPI (Python) with MongoDB — Medusa-inspired modular pricing engine
- **Frontend**: React 19 + Tailwind CSS + shadcn/ui — Dark industrial B2B theme
- **Payments**: Stripe (card + ACH) via emergentintegrations library
- **Database**: MongoDB (fibertile_db)
- **Design System**: Barlow Condensed headings, JetBrains Mono data, Inter body. Dark theme (#09090B bg, #F97316 primary)

## User Personas
1. **Hotel Procurement Manager** — Orders 5K-25K+ towels quarterly, needs Net-30, contract pricing
2. **Auto Detailing Shop Owner** — Orders 500-5K microfiber cloths monthly, needs subscription reorder
3. **University Facility Manager** — Orders 1K-10K gym/cleaning towels, needs predictable budgeting
4. **Property Management Buyer** — Orders across categories, needs bulk upload and invoices

## Core Requirements (Static)
- Tier pricing engine (100/500/1K/5K/25K breakpoints) — server-side enforced
- B2B account roles (admin/buyer/accounting)
- Subscription reordering (30/60/90 days)
- Enterprise contract portal
- Stripe checkout (card + ACH)
- SEO-optimized from day one
- Industry vertical landing pages

## What's Been Implemented (Feb 18, 2026)
### Backend (100% functional)
- Complete FastAPI server with 20+ API endpoints
- Tier pricing engine with server-side calculation
- B2B auth (JWT, register/login)
- Product catalog with 8 real SKUs (microfiber, bamboo, cotton)
- Cart management with tier-aware pricing
- Stripe checkout session creation + status polling
- Payment transactions collection
- Subscription CRUD
- Order management
- Dashboard stats
- Contact/enterprise inquiry
- Auto-seed on startup

### Frontend (95% complete)
- Landing page with hero, stats, industry cards, pricing preview, CTAs
- Product catalog with search + category filtering
- Product detail with full tier table + bulk calculator
- Interactive pricing page with SKU selector + calculator
- Industry verticals: Hotels, Auto Detailing, Universities
- Auth (login/register with tabs)
- Cart + Stripe checkout flow with status polling
- B2B Dashboard (overview stats, orders, subscriptions with pause/resume)
- Enterprise contact form
- Responsive navigation with industry dropdown
- Dark industrial theme (Barlow Condensed + JetBrains Mono + Inter)
- Full data-testid coverage

### Testing Results
- Backend: 100% (16/16 API tests passing)
- Frontend: 95% (all major UI flows working)

## Prioritized Backlog

### P0 (Next session)
- Airtable supplier sync integration (user has data prepared)
- Bulk CSV upload for orders
- Invoice generation and PDF export
- Net-30 payment capture flow

### P1
- Enterprise contract portal (custom price list upload, volume tracking)
- B2B account role permissions (admin/buyer/accounting restrictions)
- Subscription Stripe recurring billing
- Saved order templates / one-click reorder

### P2
- Email notifications (order confirmation, subscription reminders)
- SEO structured data (JSON-LD Product schema, Organization)
- PWA support
- Admin dashboard for supplier management
- Renewal alert notifications
- Multi-warehouse inventory tracking

## Next Tasks
1. Integrate Airtable supplier sync (user to provide API key)
2. Build invoice system with PDF export
3. Implement Net-30 payment terms
4. Add bulk CSV order upload
5. Enterprise contract management portal
6. SEO structured data and meta optimization

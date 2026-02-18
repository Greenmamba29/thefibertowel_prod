# TheFiberTowel.com — B2B Reorder Infrastructure Platform PRD

## Original Problem Statement
Build TheFiberTowel.com — a B2B microfiber and fiber accessory supply infrastructure platform targeting Hotels, Universities, Auto Detailing Chains, and Property Management firms. Primary revenue engine: Recurring bulk reorder subscriptions + enterprise contracts. Built on Medusa architecture patterns + React + FastAPI + MongoDB + Stripe + Airtable.

## Architecture
- **Backend**: FastAPI (Python) with MongoDB — Medusa-inspired modular pricing engine
- **Frontend**: React 19 + Tailwind CSS + shadcn/ui — Dark industrial B2B theme
- **Payments**: Stripe (card + ACH) via emergentintegrations library
- **Supplier Sync**: Airtable (bidirectional — push products/customers/orders, pull supplier intelligence)
- **Analytics**: Reorder Intelligence Engine (5-layer: consumption, timing, quantity, supplier, cost)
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
- Reorder Intelligence engine with multi-layer analytics
- Airtable bidirectional sync for supplier intelligence
- Invoice auto-generation
- SEO-optimized from day one
- Industry vertical landing pages

## What's Been Implemented

### Phase 1 (Feb 18, 2026) — Core B2B Storefront
- Complete FastAPI server with 25+ API endpoints
- 8 real product SKUs with market-research-backed tier pricing
- B2B auth (JWT, register/login)
- Cart + Stripe checkout integration
- Subscription management (30/60/90 day cycles)
- Landing page + Product catalog + Product detail + Checkout
- Industry verticals: Hotels, Auto Detailing, Universities
- Interactive pricing page with SKU selector
- Enterprise contact form
- Dark industrial design theme

### Phase 2 (Feb 18, 2026) — Intelligence & Airtable
- **Brand rename**: TheFiberTile -> TheFiberTowel (grep-all)
- **Reorder Intelligence Engine** (5 layers):
  - Layer 1: Consumption analysis (SKU breakdown, trends, monthly volume)
  - Layer 2: Reorder timing prediction (frequency, urgency, next order date)
  - Layer 3: Quantity optimization (tier upgrade suggestions)
  - Layer 4: Supplier intelligence (Airtable-sourced performance scores)
  - Layer 5: Cost optimization (savings identification, consolidation strategies)
- **Airtable Bidirectional Sync**:
  - Push: Products (8), Suppliers (3), Customers, Orders
  - Pull: Supplier intelligence, pricing rules
  - Real Airtable base: appKUPRzMRFEPeBor
- **Invoice System**: Auto-generated on order completion
- **Dashboard Tabs**: Intelligence (default), Overview, Orders, Subscriptions, Invoices
- **Actionable Recommendations**: Priority-ranked with expandable details

### Testing Results (Iteration 2)
- Backend: 95.5% (21/22 tests passing)
- Frontend: 100% (all features working)

## Prioritized Backlog

### P0 (Next session)
- Bulk CSV order upload
- Net-30 payment capture flow
- Enterprise contract portal (custom price list upload, volume tracking)

### P1
- B2B account role permissions (admin/buyer/accounting restrictions)
- Subscription Stripe recurring billing
- Saved order templates / one-click reorder
- Invoice PDF export

### P2
- Email notifications (order confirmation, subscription reminders, renewal alerts)
- SEO structured data (JSON-LD Product schema, Organization)
- PWA support
- Admin dashboard for supplier management
- Multi-warehouse inventory tracking
- Scheduled Airtable sync (cron job)

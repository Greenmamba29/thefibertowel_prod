# TheFiberTowel

B2B microfiber and fiber accessory supply infrastructure platform targeting Hotels, Universities, Auto Detailing Chains, and Property Management firms.

## Architecture

- **Backend**: FastAPI (Python) with MongoDB
- **Frontend**: React 19 + Tailwind CSS + shadcn/ui
- **Payments**: Stripe (card + ACH)
- **Supplier Sync**: Airtable (bidirectional)
- **Analytics**: Reorder Intelligence Engine (5-layer analysis)

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.10+
- MongoDB
- Stripe API key
- Airtable API key

### Frontend

```bash
cd frontend
yarn install
yarn start
```

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn server:app --reload
```

## Features

- **Tier Pricing Engine**: Volume-based pricing at 100/500/1K/5K/25K breakpoints
- **Industry Verticals**: Hotels, Auto Detailing, Universities landing pages
- **Reorder Intelligence**: 5-layer analytics (consumption, timing, quantity, supplier, cost)
- **Airtable Sync**: Bidirectional supplier intelligence integration
- **Subscription Management**: Automated 30/60/90 day reorder cycles
- **Invoice System**: Auto-generated invoices with PDF export
- **Enterprise Contracts**: Custom pricing and volume tracking
- **Admin Dashboard**: Supply risk monitoring, bulk operations, sync controls

## Project Structure

```
├── backend/
│   ├── server.py              # FastAPI application (25+ endpoints)
│   ├── airtable_sync.py       # Bidirectional Airtable integration
│   ├── reorder_intelligence.py # 5-layer analytics engine
│   ├── supply_risk.py         # Supply chain risk scoring
│   ├── invoice_pdf.py         # PDF invoice generation
│   ├── create_admin.py        # Admin user setup
│   └── reset_users.py         # User management utility
├── frontend/
│   ├── src/
│   │   ├── pages/             # Route pages (Home, Products, Dashboard, etc.)
│   │   ├── components/        # UI components + shadcn/ui primitives
│   │   ├── lib/               # API client, auth, cart utilities
│   │   └── hooks/             # Custom React hooks
│   └── tailwind.config.js
├── design_guidelines.json     # Design system specification
├── memory/PRD.md              # Product requirements document
└── tests/                     # Test suite
```

## API Endpoints

Key backend routes under `/api`:

- `POST /api/auth/register` / `POST /api/auth/login` — Authentication
- `GET /api/products` / `GET /api/products/{id}` — Product catalog
- `POST /api/cart/add` / `GET /api/cart` — Cart management
- `POST /api/checkout` / `GET /api/checkout/status/{id}` — Stripe checkout
- `GET /api/orders` — Order history
- `POST /api/subscriptions` / `GET /api/subscriptions` — Reorder subscriptions
- `GET /api/intelligence/customer` — Reorder intelligence analytics
- `GET /api/intelligence/fleet` — Fleet-wide platform metrics
- `GET /api/invoices` / `GET /api/invoices/{id}/pdf` — Invoice management
- `POST /api/admin/sync` — Trigger Airtable sync
- `GET /api/supply-risk/{product_id}` — Supply risk scoring

## Design System

- **Theme**: Dark industrial B2B (`#09090B` background, `#F97316` primary orange)
- **Typography**: Barlow Condensed (headings), Inter (body), JetBrains Mono (data)
- **Components**: shadcn/ui with sharp corners, industrial styling
- **Icons**: Lucide React

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Tailwind CSS 3, shadcn/ui, Framer Motion |
| Backend | FastAPI, Motor (async MongoDB), Pydantic |
| Database | MongoDB |
| Payments | Stripe (via emergentintegrations) |
| Sync | Airtable API |
| Build | CRACO, PostCSS |

## License

Proprietary — All rights reserved.

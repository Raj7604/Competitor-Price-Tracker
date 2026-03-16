# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Recharts + Tailwind CSS + shadcn/ui

## Project: Competitor Price Comparison Platform

A business analytics tool that compares product prices across Indian e-commerce platforms:
- **Blinkit**, **Zepto**, **Instamart**, **BigBasket**, **Amazon**

### Features
1. **Product Search** - Search by product name, view prices across all platforms
2. **Price Comparison Table** - Platform | Product | Price | Date, with lowest price highlighted in green
3. **Bar Chart** - Visual price comparison across platforms (Recharts)
4. **Line Chart** - Price history trend over time (Recharts)
5. **Platform Filter** - Filter by specific platform
6. **Pricing Insights** - Cheapest/most expensive platform, average price, price difference
7. **Dashboard** - Total products, cheapest platform, average price, recently updated prices
8. **Admin Panel** - Add products, add/update price data, view all data
9. **CSV Export** - Download comparison report as CSV

### Sample Data
Pre-seeded products: Milk, Rice, Bread, Eggs across all 5 platforms.

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── price-compare/      # React + Vite frontend (served at /)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
├── pnpm-workspace.yaml     # pnpm workspace
├── tsconfig.base.json      # Shared TS options
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## Database Schema

- **products** - id, name, category, created_at
- **platforms** - id, name, logo_url
- **price_data** - id, product_id, platform_id, price, date (current prices)
- **price_history** - id, product_id, platform_id, price, date (historical prices)

## API Endpoints

All endpoints prefixed with `/api`:

- `GET /healthz` - Health check
- `GET /products` - List all products
- `GET /products/search?q=` - Search products
- `POST /products` - Create product
- `GET /platforms` - List all platforms
- `GET /prices?productId=&platformId=&productName=` - Get prices with filters
- `POST /prices` - Add price data
- `PUT /prices/:id` - Update price
- `GET /prices/history?productId=&platformId=` - Price history for line chart
- `GET /prices/insights?productId=` - Pricing insights (cheapest/most expensive/average)
- `GET /prices/export?productId=&platformId=` - CSV export
- `GET /dashboard/stats` - Dashboard statistics

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client/zod from openapi.yaml
- `pnpm --filter @workspace/db run push` — push DB schema changes to PostgreSQL

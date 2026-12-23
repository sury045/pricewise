# PriceWise — Electronics Price Comparison MVP

PriceWise is an India-focused electronics price comparison prototype built with React, TypeScript, Vite, FastAPI and SQLite.

## Included in this package

- Responsive React + TypeScript frontend
- Python FastAPI backend
- SQLite database that is created automatically
- Product search by name, brand, category and description
- Category filters
- Product offer comparison
- Lowest listed total calculation (item price + delivery)
- Multi-word search (for example "gaming laptop" or "sony headphones")
- Saved products (kept in this browser only)
- Side-by-side comparison of up to 3 products
- Budget filter, "biggest saving" sort and savings shown on each card
- API health endpoint and interactive API docs

## Important data notice

The included products and prices are **illustrative sample data** for development. They are not live retailer prices. Retailer APIs, approved product feeds, verified store URLs and affiliate terms have not yet been integrated. Do not publish these sample offers as real prices.

## Requirements

- Node.js 20.19+ or 22.12+
- Python 3.10+

## Run on Windows

Keep two VS Code terminals open in the project root.

### Terminal 1 — Backend

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

If `py` is not recognized, try `python` instead.

Backend:
- API: http://127.0.0.1:8000
- Interactive API docs: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/api/health

### Terminal 2 — Frontend

From the project root (the folder containing `package.json`):

```powershell
npm install
npm run dev
```

Open the Vite URL printed in the terminal, normally http://localhost:5173.

## Build frontend for production

```powershell
npm run build
```

The production frontend files will be generated in `dist/`.

## Project structure

```text
PriceWise/
├── backend/
│   ├── main.py
│   └── requirements.txt
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   └── styles.css
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
└── README.md
```

## Current limitations

- No live retailer API integration yet.
- Store product URLs are intentionally empty until verified retailer links/data sources are connected.
- No authentication, price alerts or AI features are included in this MVP.
- The SQLite database is for local development; production deployment should use a managed database and secure environment configuration.

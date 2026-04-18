# AgriChain

## What is AgriChain?

AgriChain is a farm-to-fork transparency platform that connects farmers, retailers, transporters, and consumers on one traceable supply chain. Every crop batch can be tracked from harvest through delivery, with checkpoints, QR-based consumer traceability, and verified journey logs.

## Problem it solves

- **Opaque sourcing** — Buyers and consumers rarely know where produce really came from or how it was handled in transit.
- **Informal middlemen** — Multiple undocumented handoffs make disputes and quality issues hard to resolve.
- **Weak accountability** — Without a shared timeline, farmers, carriers, and stores can blame each other with no evidence.
- **Food safety gaps** — Recalls and quality questions need a clear path from farm to shelf; paper trails are slow and error-prone.
- **Trust deficit** — End customers cannot verify freshness, handling, or fair practices without accessible, verified data.

## Features by role

| Role | Key Features |
|------|----------------|
| Farmer | List crops (with optional images), view mandi benchmark prices, accept/reject retailer orders, manage crop status |
| Retailer | Browse marketplace with filters, place orders, track shipments, rate farmers, raise disputes, view batch QR codes |
| Transporter | View available jobs, accept deliveries, log checkpoints with notes and optional photos, real-time journey updates |
| Consumer | Public product journey page via QR (`/trace/:qrId`) — crop story, farmer profile, timeline, retailer availability |

## Tech stack

| Layer | Technology |
|-------|-------------|
| Frontend | React (Vite), React Router, Tailwind CSS, Axios, Socket.IO client |
| Backend | Node.js, Express, MongoDB (Mongoose), JWT auth, Multer uploads, Socket.IO |
| Real-time | Socket.IO rooms keyed by user id (`registerUser`) |
| Hosting / DB | MongoDB Atlas or local MongoDB |

## Getting started

### Prerequisites

- Node.js 18+
- MongoDB Atlas account (or local MongoDB)

### Backend setup

```bash
cd backend
npm install
```

Create `backend/.env` with the values in the section below, then:

```bash
npm run dev
```

### Frontend setup

```bash
cd frontend
npm install
npm run dev
```

### Environment variables (`backend/.env`)

```
PORT=5000
MONGO_URI=your_mongodb_uri
JWT_SECRET=agrichain_super_secret_2025
CLIENT_URL=http://localhost:5173
```

Frontend (e.g. `frontend/.env`):

```
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### Seed demo data

```bash
cd backend
node seed.js
```

Expected summary: **Users: 4**, **Crops: 10**, **Orders: 3**, **Shipments: 3**, **TraceLogs: 3**.

## Demo credentials

| Role | Email | Password |
|------|-------|----------|
| Farmer | farmer@agrichain.com | Test@1234 |
| Retailer | retailer@agrichain.com | Test@1234 |
| Transporter | transporter@agrichain.com | Test@1234 |

## Demo QR codes (consumer trace)

- Rice shipment: `http://localhost:5173/trace/demo-qr-rice-001`
- Tomato shipment: `http://localhost:5173/trace/demo-qr-tomato-002`
- In-transit demo (checkpoint flow): `http://localhost:5173/trace/demo-qr-intransit-003`

API JSON (optional): `http://localhost:5000/api/trace/<qrId>`

## Interview demo flow

1. **Farmer** — Log in → review mandi price feed → list or highlight an available crop.
2. **Retailer** — Log in → open marketplace → place an order on an available crop.
3. **Farmer** — Accept the pending order (creates shipment record for transporters).
4. **Transporter** — Log in → available jobs → accept job → open active delivery → log `picked_up` checkpoint (then `in_transit` / `delivered` as needed).
5. **Retailer** — Track shipment → open QR modal for delivered batches.
6. **Consumer** — Open `/trace/demo-qr-rice-001` (incognito) → walk through hero, farmer card, journey timeline, retailer block, trust footer.

## Author

AgriChain demo project — update with your name, GitHub, and LinkedIn when you ship your portfolio.

# MusePath — Interactive Museum Guide

A responsive MERN-stack museum guide with animated React pages, exhibit search, QR scanning, text-to-speech audio narration, personalized tours, favorites, visitor feedback, and an admin dashboard.

## Run locally

Requires Node.js 20+ and MongoDB (local or Atlas).

1. In `server`, copy `.env.example` to `.env`. Set `MONGO_URI` and a strong `ADMIN_KEY`.
2. In `server`, run `npm install`, then `npm run seed`, then `npm run dev`.
3. In another terminal, go to `client`, run `npm install` and `npm run dev`.
4. Open `http://localhost:5173`.

Frontend falls back to demo exhibits when the API is unreachable, so you can preview the design without MongoDB. Admin changes and visitor feedback require a working backend.

## Features

- Browse exhibits, category filtering, and search
- Camera QR scanner (requires localhost or HTTPS and camera permission) and manual exhibit code entry
- Detailed exhibit stories and browser speech-synthesis narration
- Save favorites and create a tour (browser localStorage)
- Visitor ratings and feedback persisted in MongoDB
- Admin key-protected exhibit publishing, deletion, and feedback viewing
- Mobile-friendly responsive design with Framer Motion transitions

## Important

All artwork descriptions and attributions are **fictional demo content**, not verified catalog records. Replace them with your museum's real collection and appropriately licensed imagery before publishing. Browser speech synthesis uses installed system voices; it is not a prerecorded audio tour. Favorites and tours are stored locally in the browser, not tied to accounts. Admin key authentication is a starter implementation; for production use individual admin accounts with server-side sessions, authorization, audit logs, and validation. The API includes an update endpoint; the admin UI currently supports publishing and deletion. QR codes should encode exhibit codes (e.g. `MP-001`) or exhibit page URLs. QR images/labels must be printed or generated separately.

## Deployment

Deploy `client` as a Vite static site and `server` as a Node web service. Set `MONGO_URI`, `ADMIN_KEY`, and `CLIENT_ORIGIN` in the backend environment. For production hosting on different domains, set `VITE_API_URL` and adjust frontend API configuration (the starter uses `/api` via Vite's local proxy); alternatively proxy `/api` to your backend at the hosting layer.

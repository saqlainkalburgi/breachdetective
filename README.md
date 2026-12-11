# BreachDetective (MERN Stack + XposedOrNot API)

A full-stack **MERN** (**MongoDB**, **Express**, **React**, **Node.js**) breach detection and exposure analytics web application powered by the **XposedOrNot API** (free, no API key required) and **Pwned Passwords k-Anonymity API**.

## Features

- **Real-Time Email Breach & Analytics Scanner (`/api/check-email`)**
  - Queries `https://api.xposedornot.com/v1/breach-analytics?email={email}` live with zero API key needed.
  - Displays risk score, exposed password hash strength (`PlainText`, `EasyToCrack`, `StrongHash`), year-by-year exposure chart, breach timeline cards, paste exposure, and remediation checklist.
- **Website & Domain Breach Lookup (`/api/domain-breaches/:domain`)**
  - Queries `https://api.xposedornot.com/v1/breaches?domain={domain}` to inspect breach history for any website or service.
- **Zero-Knowledge Password Checker (`/api/password-range/:prefix`)**
  - Hashes passwords locally in the browser (SHA-1 or NTLM) and queries `api.pwnedpasswords.com/range/{prefix}` with `Add-Padding: true`.
- **Global Breach Catalog, Metrics & Pulse (`/api/breaches`, `/api/metrics`, `/api/pulse`)**
  - Caches XposedOrNot's breach catalog in MongoDB (`BreachCatalog`) and displays live global breach metrics and pulse updates.
- **MongoDB Watchlist & Remediation Tracker (`/api/watchlist`, `/api/scans`)**
  - Persists monitored email accounts, remediation checklist progress, and masked scan history in MongoDB via Mongoose (with an automatic in-memory fallback if MongoDB is not running).
- **Cybercrime Economy Tracker (`Security Intelligence → Cybercrime Economy Tracker`, `/api/economy/*`)**
  - Interactive Recharts dashboards comparing World Bank nominal GDP against macro cybercrime damage estimates, FBI IC3 / FTC / IBM multi-year category trends across 8 categories, an interactive World Threat Intelligence map, an Economic Impact Calculator, live CISA KEV & NIST NVD feeds (cached in MongoDB with rate limiting), and a full Sources & Methodology transparency table.
  - Optional free threat-feed keys (`NVD_API_KEY`, `URLHAUS_AUTH_KEY`, `OTX_API_KEY`, `CLOUDFLARE_RADAR_TOKEN`) can be configured in `.env`.

## Setup

1. Copy `.env.example` to `.env` and set `MONGODB_URI`, plus `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID`, and `SESSION_SECRET`.
   - When Firebase env vars are set, the login page signs in with Google via Firebase (`signInWithPopup`) and verifies Firebase ID tokens server-side with `firebase-admin`.
   - When Firebase env vars are unset, a local dev Google Sign-In preview is available on the login page.
2. Install dependencies and start in development mode:
   ```bash
   npm install
   npm run dev
   ```
   - React + Vite UI: `http://localhost:5173`
   - Express + Mongoose API: `http://localhost:3001`
3. Build & run production:
   ```bash
   npm run build
   npm start
   ```
4. Run tests:
   ```bash
   npm test
   ```

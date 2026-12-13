# LITTLE STEPS — Big Dreams, Bright Futures

A full-stack scholarship and government educational schemes platform built exclusively for **parents and guardians of students studying in Classes 1 to 7 in India**.

---

## Key Features Implemented

- **Exclusively Classes 1–7:** Backend Zod validators, eligibility rules, and catalog schemas enforce that only opportunities covering Classes 1–7 are included.
- **Separate Verified Directories:**
  - Government Scholarships (Central & State)
  - Private & Corporate CSR Scholarships
  - Government Educational Welfare Schemes (PM POSHAN, Samagra Shiksha, RTE 25% Quota, JNVST Class 6, AISSEE Class 6, KGBV, Ksheera Bhagya, Vidya Vikas, KREIS)
- **Smart Eligibility Checker:** Evaluates Class (1–7), State, District, School Type, Category, Income Range, Marks, and special criteria with transparent reasons, missing-information prompts, required documents, official links, and a clear preliminary-guidance disclaimer.
- **Parent Account & Child Profile Management:** Firebase Authentication (`Register`, `Login`, `Logout`, `Forgot Password`, `Reset Password`) with strict parent-owned child profiles, account deletion, and strict rejection of Aadhaar numbers, OTPs, or banking credentials.
- **Interactive Document Checklist & Manual Application Tracker:** Save document availability progress, add/update/delete manual application tracking entries across 7 statuses with audit history.
- **Bilingual English & Kannada Support:** Live language switcher translating navigation, homepage, forms, validation messages, verified opportunity titles/descriptions, guides, checklists, notifications, and footer.
- **Authorised Admin Portal:** Role-restricted dashboard (`custom claim admin: true` or `admins` collection) to add/edit/delete opportunities, update verification statuses (`Verified`, `Needs Verification`, `Expired`, `Temporarily Unavailable`) & last verified dates, publish announcements, edit site content, and inspect `auditLogs`.
- **Database Security:** `firestore.rules` and backend ownership/role middleware enforce strict parent data isolation and admin-only writes.

---

## Project Structure

```text
LittleStep/
├── backend/                 # Node.js + Express + Firebase Admin REST API
│   ├── scripts/
│   │   ├── seedDatabase.js  # Non-destructive Firestore seed script
│   │   └── setAdminClaim.js # Assign admin role to a Firebase user
│   ├── src/
│   │   ├── config/          # Firebase Admin init & domain constants
│   │   ├── data/            # Verified Classes 1–7 catalog & FAQs
│   │   ├── middleware/      # Firebase token verification & error handling
│   │   ├── routes/          # REST endpoints (public, parent, child, admin)
│   │   ├── services/        # Eligibility engine, opportunity queries, audit logs
│   │   ├── validators/      # Zod schemas & sensitive-field guards
│   │   ├── app.js
│   │   └── server.js
│   └── tests/               # Node test + Supertest API & eligibility tests
├── frontend/                # React 18 + Vite + Firebase Web SDK
│   ├── src/
│   │   ├── components/
│   │   ├── context/         # AuthContext & LanguageContext (EN / KN)
│   │   ├── i18n/            # English & Kannada translations
│   │   ├── pages/
│   │   ├── services/        # Backend REST client
│   │   └── styles/          # Navy & Teal responsive accessible CSS
│   └── tests/               # Vitest + Testing Library UI tests
├── firebase.json
├── firestore.rules
└── firestore.indexes.json
```

---

## Setup & Configuration Instructions

### 1. Firebase Project Setup (Required Before Running Live Auth & Database)

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create or open a project.
2. Enable **Authentication** -> **Sign-in method** -> **Email/Password**.
3. Create a **Cloud Firestore** database in production mode.
4. Generate a **Firebase Admin Service Account Key** (Project Settings -> Service Accounts -> Generate New Private Key) for the backend.
5. Register a **Web App** in Firebase Project Settings to get your `VITE_FIREBASE_*` web config values for the frontend.

> **Security Note:** Never commit `.env`, `.env.local`, or `service-account.json` files to Git.

---

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and configure:
- `PORT=5000`
- `FRONTEND_URL=http://localhost:5173`
- Either `GOOGLE_APPLICATION_CREDENTIALS=./service-account.json` **OR** `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`.

Seed the verified Classes 1–7 catalog into Firestore (non-destructive merge):

```bash
npm run seed
```

Start the backend API server:

```bash
npm run dev
```

To promote an existing registered account to Administrator:

```bash
npm run set-admin -- admin@yourdomain.com
```

---

### 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

Edit `frontend/.env` with your Firebase Web SDK keys (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`).

Start the frontend development server:

```bash
npm run dev
```

Open `http://localhost:5173`.

---

## Running Tests & Production Build

- **Backend tests** (eligibility engine, Zod validation, parent data isolation, role authorization, audit logs):
  ```bash
  npm --prefix backend test
  ```
- **Frontend tests** (bilingual English/Kannada UI & card rendering):
  ```bash
  npm --prefix frontend test
  ```
- **Frontend production build**:
  ```bash
  npm --prefix frontend run build
  ```

---

## Deployment Instructions

1. **Deploy Firestore Rules & Indexes** (requires Firebase CLI login & your project permission):
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```
2. **Deploy Backend (`backend/`)**:
   - Host on Cloud Run, Render, Railway, or a Node.js server (`npm start`).
   - Configure all `backend/.env` environment variables in your host's secret manager and set `FRONTEND_URL` to your deployed frontend origin.
3. **Deploy Frontend (`frontend/`)**:
   - Build with `npm run build` (`frontend/dist/`).
   - Set `VITE_API_BASE_URL` to your deployed backend `/api` URL and configure `VITE_FIREBASE_*` environment variables.
   - Deploy to Firebase Hosting, Vercel, or Netlify.

---

## Troubleshooting

- **`Firebase Admin configuration is missing` on backend startup:** Ensure `backend/.env` has valid `GOOGLE_APPLICATION_CREDENTIALS` or `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY`.
- **Login / Register disabled in UI:** Verify `frontend/.env` has all `VITE_FIREBASE_*` keys set (without placeholder `your-` values) and restart `npm run dev`.
- **Admin Portal shows Access Denied:** Run `npm run set-admin -- <email>` in `backend/`, then sign out and sign back in so Firebase issues a refreshed ID token with the `admin: true` claim.
- **CORS error in production:** Ensure `FRONTEND_URL` in `backend/.env` exactly matches the deployed frontend origin (e.g., `https://littlesteps.example.com`).

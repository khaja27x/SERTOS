# SERTOS — Smart Emergency Response & Traffic Optimization System

SERTOS is a web-based emergency response and ambulance corridor coordination platform built with **React**, **TypeScript**, **Vite**, and **Google Maps / Routes API**, designed to connect with a **Django REST Framework** backend (`sertos.onrender.com` or local Django server) while also supporting a standalone **Demo Mode** for offline/classroom presentations.

---

## Key Features

- **Voice & Text Emergency Activation**: Browser `SpeechRecognition` (Chrome/Edge) with text-to-speech (`speechSynthesis`) playback, typed emergency fallback, and automatic extraction of emergency type, Bengaluru location, patient count, consciousness, breathing status, and severity.
- **Simplified Emergency Dispatch Confirmation**: Streamlined confirmation modal with **Emergency Type** and **Detected Location** (GPS or Bengaluru area selector) plus duplicate-submission protection.
- **Emergency Processing Dashboard**:
  - Real-time incident status, assigned hospital, distance, and ETA.
  - **Google Maps JS API & Google Routes API v2** integration (`VITE_GOOGLE_MAPS_API_KEY`) with dark emerald map styling, route polyline, clickable hospital markers, and simulated traffic signal markers.
  - **Demo GPS Simulation**: Configurable speed (`30` / `42` / `60 km/h`), 8 Bengaluru test areas (*Majestic, Vidhana Soudha, MG Road, KR Market, Indiranagar, Vijayanagar, Jayanagar, Electronic City*), live marker movement along the route, and fallback simulated routing.
  - **Simulated Coordination Feeds**: Police alert progression, corridor traffic signal preemption, hospital notification status, and chronological event timeline.
- **Driver Portal & Authentication**:
  - JWT login, token refresh, logout, and driver registration (`POST /api/auth/login/`, `/api/auth/register/`, `/api/auth/logout/`), plus a clearly labeled Demo Driver session mode.
  - Dedicated **Driver Dashboard** with KPI cards, 6-step mission workflow (`REQUEST RECEIVED` → `COMPLETED`), duty controls with active-mission handover guard, mission history, quick actions, and notifications center.
- **Dual Mode (Backend Mode & Demo Mode)**: Seamless switching between live Django REST API calls and local simulated state persisted in `localStorage`.

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, React Router, Lucide React
- **Maps & Routing**: Google Maps JavaScript API, Google Routes API v2 (`computeRoutes`), Leaflet (installed dependency)
- **Backend Integration**: Django REST Framework + SimpleJWT (`VITE_API_BASE_URL`)

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your values:
```env
VITE_API_BASE_URL=https://sertos.onrender.com
# Or for local Django development:
# VITE_API_BASE_URL=http://127.0.0.1:8000

VITE_GOOGLE_MAPS_API_KEY=YOUR_GOOGLE_MAPS_API_KEY
```
> **Note**: `.env` is ignored by `.gitignore` so API keys are never committed.

### 3. Run Development Server
```bash
npm run dev
```

### 4. Production Build & Type Check
```bash
npx tsc --noEmit
npm run build
```

---

## Project Structure

```text
src/
├── api/                  # Fetch client, JWT refresh handling, DRF endpoint directory
├── components/           # EmergencyProcessingDashboard, DriverDashboard, MapView, UI components
├── context/              # AuthContext (JWT + Demo session), BackendContext (health & mode toggle)
├── data/                 # Static demo fallback records
├── demo/                 # Centralized Demo Simulation engine (Bengaluru locations, hospitals, extraction)
├── pages/                # Role-based dashboard pages (Overview, Emergencies, Hospital, Police, Traffic, Route)
├── services/             # Google Maps JS loader & Google Routes API v2 client
├── types/                # TypeScript definitions matching DRF serializers
├── App.tsx               # Home page, voice/text activation, auth & confirmation modals
└── main.tsx              # Application entry point
```

# How to run Uber Video (MERN) — 100% Free

## Requirements
- **Node.js 18+** (and npm)
- **MongoDB**: Local MongoDB Community Edition, or a **free MongoDB Atlas (M0)** cluster (512 MB free forever, no credit card needed)
- **No Google Maps API key required!** By default, the app uses free **OpenStreetMap** (Leaflet + Nominatim + OSRM) for live map rendering, address autocomplete, geocoding, and distance/fare calculation.
  - *(Optional)* If you have a Google Maps API key, set `GOOGLE_MAPS_API` in `Backend/.env` and `VITE_GOOGLE_MAPS_API_KEY` in `frontend/.env` and the app will automatically use Google Maps instead.

---

## Option A: Run Locally (Free)

### 1. Backend
```bash
cd Backend
npm install
cp .env.example .env      # Edit DB_CONNECT if using MongoDB Atlas
npm run dev               # or: npm start
```
You should see: `Server is running on port 4000` and `Connected to DB`.

### 2. Frontend (new terminal)
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open http://localhost:5173

---

## Option B: Deploy Online (100% Free)
1. **Database — MongoDB Atlas (Free M0):**
   - Create a free M0 cluster at mongodb.com, create a DB user, allow `0.0.0.0/0` in Network Access, and copy the connection string.
2. **Backend — Render (Free Web Service):**
   - Push this repo to GitHub and connect it on Render (or use the included `render.yaml` Blueprint).
   - Set `DB_CONNECT` to your MongoDB Atlas string (and `FRONTEND_URL` once your frontend is deployed).
   - Render's free tier supports Node.js + Socket.io WebSockets (sleeps after 15 mins idle, wakes in ~30s).
3. **Frontend — Vercel or Netlify (Free Static Hosting):**
   - Import the `frontend` folder on Vercel (`frontend/vercel.json` is included) or Netlify (`frontend/public/_redirects` is included).
   - Set environment variable `VITE_BASE_URL` to your Render backend URL (e.g., `https://uber-video-backend.onrender.com`).

---

## Try it
1. Window A (normal): `/captain-signup` -> create a captain, allow location access.
2. Window B (incognito): `/signup` -> create a user, allow location access.
3. User: enter pickup + destination (3+ chars) -> pick a vehicle -> confirm.
4. Captain: accept the ride popup -> enter the OTP shown on the user's screen.
5. Captain: finish the ride.

Note: a captain only receives rides within 2 km of the pickup, so use a pickup near the captain's real location.

# VoiceShield SOS — Voice-First Emergency Assistance Prototype

VoiceShield SOS is a full-stack, multilingual (`en-IN`, `te-IN`, `hi-IN`), elderly-friendly, monochromatic emergency assistance prototype built with **React + Vite + TypeScript + Tailwind CSS** and **FastAPI + SQLAlchemy + SQLite**.

> **Important Disclaimer:** VoiceShield is an emergency assistance prototype. It does not replace official emergency services. For immediate emergency assistance in India, call **112**.

---

## Features

- **Premium Monochromatic & Elderly-Friendly UI**: Warm off-white (`#FAFAF9`), pure white cards (`#FFFFFF`), charcoal ink (`#171717`), large touch targets (`>= 56px`), Standard / Large / Extra-Large text modes, High Contrast mode, and Reduced Motion mode.
- **Full Multilingual Support**: English (`en-IN`), Telugu (`te-IN`), and Hindi (`hi-IN`) across all 13 routes, voice recognition, spoken TTS feedback, and emergency confirmations.
- **Voice Assistant (`/voice`)**: Browser Web Speech API recognition (`en-IN`, `te-IN`, `hi-IN`), text fallback, multilingual rule-based intent classification (`/api/classify`), confidence & explanation display, and mandatory confirmation before SOS.
- **Confirmed Emergency SOS Workflow (`/emergency`)**: Activation -> Confirmation ("Do you need emergency assistance?") -> 5-second cancellable countdown -> Idempotent incident creation -> Active status with `tel:112`, contacts, hospitals, and communication links.
- **Verified Delhi Hospital Directory & Map (`/hospitals`)**: Includes Manipal Hospital (Dwarka Sector 6), Indraprastha Apollo Hospitals (Jasola Vihar), AIIMS New Delhi (Ansari Nagar), Safdarjung Hospital (Ansari Nagar West), Sir Ganga Ram Hospital, and Max Saket, with Haversine GPS distance sorting, Delhi locality fallback, and MapLibre GL monochromatic map.
- **Ambulance Assistance (`/ambulance`)**: Verified Delhi emergency numbers (`112`, `102`, `1099`, `011-40407070`, `1066`) with user-initiated `tel:` links and official source metadata.
- **Emergency Communication Centre (`/communication`)**: One-touch `tel:` calling, native `sms:` composer, WhatsApp sharing (`wa.me`), Web Share API, clipboard copy, and honest delivery-status reporting.
- **Trusted Contacts (`/contacts`)**, **My Location (`/location`)**, **Emergency Response (`/response`)** (clearly labelled backend-driven Ambulance & Drone Demo Simulations), **Incident History (`/history`)**, **Settings (`/settings`)**, and **Demo Centre (`/demo`)**.

---

## Startup Instructions (Windows)

### 1. Backend (FastAPI + SQLite)
If ports `8000` or `8001` are occupied on Windows, run on port `8002`:
```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8002 --reload
```
API docs: `http://127.0.0.1:8002/docs`

### 2. Frontend (React + Vite)
`vite.config.ts` proxies `/api` to `http://127.0.0.1:8002` by default (override via `VITE_API_TARGET`).
```powershell
npm.cmd run dev
```
Open: `http://localhost:5173`

---

## Testing

### Backend Tests
```powershell
python -m pytest backend/tests/test_api.py backend/tests/test_classifier.py backend/tests/test_agent.py backend/tests/test_voiceshield_v2.py -v
```

### Frontend Production Build
```powershell
npm.cmd run build
```

---

## Limitations & Safety Boundaries

- **Browser Speech Recognition**: Uses the browser's Web Speech API where supported. It does not listen when the browser is closed, in the background, or when the phone is locked.
- **No Automated Dispatch or Messaging**: VoiceShield does not dispatch real ambulances or drones, and does not send SMS/WhatsApp messages without user action in the native app/composer.
- **Delhi Hospital Data**: Unverified facilities (such as an unverified "Time Hospital") are excluded. Hospital phone numbers and emergency details carry `last_verified_date` and should be confirmed against official portals.

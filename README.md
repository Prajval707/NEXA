# NEXA — Next-Gen Expert Assistant

NEXA (**Next-Gen Expert Assistant**) is a full-stack, customizable AI virtual voice assistant built with the **MERN** stack (MongoDB, Express, React, Node.js), **Google Gemini API**, **Cloudinary**, and the browser's **Web Speech API** (`SpeechRecognition` & `SpeechSynthesis`).

Users can sign up, personalize their assistant's avatar, name, voice, and speech rate in a live-preview setup flow, and interact via **on-demand wake-word voice commands** or an **always-available text composer** to ask questions, check live weather, save/list reminders, open web apps, and search Google or YouTube.

---

## Table of Contents

1. [Features](#features)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Knowledge Transfer (KT)](#knowledge-transfer-kt)
   - [1. Authentication & Session Flow](#1-authentication--session-flow)
   - [2. Assistant Customization & Media Upload](#2-assistant-customization--media-upload)
   - [3. Voice & Text Command Pipeline](#3-voice--text-command-pipeline)
   - [4. Supported Intents & Actions](#4-supported-intents--actions)
   - [5. Database Schema (`User`)](#5-database-schema-user)
   - [6. API Reference](#6-api-reference)
   - [7. Known Quirks & Developer Notes](#7-known-quirks--developer-notes)
5. [Setup & Installation](#setup--installation)

---

## Features

- **User Authentication**: Sign up, sign in, and log out using `bcryptjs` password hashing and JWT stored in HTTP-only cookies (password hashes are stripped from auth responses).
- **Unified Assistant Customization (`/customize`)**:
  - Choose from 7 built-in avatar presets (stored as stable `preset:1`–`preset:7` keys) or upload a custom image up to 5 MB (stored via Multer + Cloudinary).
  - Set a custom assistant name (also used as the whole-word voice wake word).
  - Select any available browser TTS voice (with fallback handling if a saved voice is unavailable on the current device) and adjust speech rate (`0.5x` – `2.0x`) with a **Test Voice** live preview.
- **Dual Input Modes**:
  - **Voice (`useVoiceAssistant`)**: Explicit 6-state machine (`off`, `waiting`, `hearing`, `thinking`, `speaking`, `error`). Listening starts manually via **Start Listening** (not automatically on page load), pauses while `thinking` and `speaking`, matches whole-word/multi-word wake words, and provides a **Stop Speaking** control.
  - **Text**: Always-available text composer (fixed bottom bar with safe-area padding on mobile/tablet) that works even when `SpeechRecognition` is unsupported or microphone permission is denied.
- **AI Intent Classification**: Uses Google Gemini (`geminiResponse`) with structured JSON output (`responseMimeType: "application/json"`) and the last 6 conversation turns for context.
- **Live Utilities & Actions**:
  - Real-time weather lookup via **Open-Meteo** Geocoding & Forecast APIs.
  - Basic MongoDB **Reminders** (`add-reminder` and `get-reminders`; timed scheduling and reminder management endpoints are not yet implemented).
  - Date, time, day, and month queries.
  - Clickable **Open** link cards (plus best-effort tab open) for Google Search, YouTube Search/Play, Calculator, Instagram, and Facebook.
- **Conversation History**: Persistent right sidebar on desktop (`lg+`) and bottom sheet on mobile/tablet (`<lg`), ordered newest-first with individual delete and **Clear All** confirmation (capped at the latest 20 entries in MongoDB).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 7, React Router DOM 7, Tailwind CSS 4, Axios, React Icons, Web Speech API |
| **Backend** | Node.js (ES Modules), Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `cors`, `multer`, `dotenv` |
| **Database** | MongoDB |
| **External Services** | Google Gemini API, Cloudinary (image hosting), Open-Meteo API (weather) |

---

## Project Structure

```text
NEXA/
├── backend/
│   ├── config/
│   │   ├── cloudinary.js       # Cloudinary config & upload helper
│   │   ├── db.js               # MongoDB connection
│   │   └── token.js            # JWT generation (10d expiry)
│   ├── controllers/
│   │   ├── auth.controller.js  # signup, login, logOut (password omitted from JSON)
│   │   └── user.controller.js  # getCurrentUser, updateAssistant, askToAssistant, history CRUD
│   ├── middlewares/
│   │   ├── isAuth.js           # Verifies JWT cookie (returns 401 on missing/invalid/expired token)
│   │   └── multer.js           # Disk storage into ./public
│   ├── models/
│   │   └── user.model.js       # User, history, reminders, voice settings schema
│   ├── routes/
│   │   ├── auth.routes.js      # /api/auth/*
│   │   └── user.routes.js      # /api/user/*
│   ├── public/                 # Temporary local upload folder for Multer
│   ├── gemini.js               # Gemini API integration & system prompt
│   ├── index.js                # Express app entry point
│   └── package.json
└── frontend/
    ├── .env.example            # VITE_API_URL template
    ├── index.html              # Sora & Inter fonts, NEXA page title
    ├── src/
    │   ├── api/
    │   │   ├── client.js       # Shared Axios instance (VITE_API_URL, timeout, 401 interceptor)
    │   │   ├── auth.js         # signUp, signIn, logout
    │   │   └── user.js         # getCurrentUser, updateAssistant, askAssistant, history APIs
    │   ├── assets/             # Preset assistant WebP images
    │   ├── components/
    │   │   ├── AppHeader.jsx
    │   │   ├── auth/
    │   │   │   └── AuthShell.jsx
    │   │   ├── customize/
    │   │   │   ├── AssistantPreviewCard.jsx
    │   │   │   └── AvatarPicker.jsx
    │   │   ├── home/
    │   │   │   ├── HistoryPanel.jsx
    │   │   │   ├── OnboardingHints.jsx
    │   │   │   ├── TranscriptPanel.jsx
    │   │   │   ├── VoiceAvatar.jsx
    │   │   │   └── VoiceControls.jsx
    │   │   └── ui/
    │   │       ├── AlertBanner.jsx
    │   │       ├── Button.jsx
    │   │       └── InputField.jsx
    │   ├── constants/
    │   │   └── presets.js      # preset:1–preset:7 definitions & fallback resolver
    │   ├── context/
    │   │   ├── userDataContext.js
    │   │   └── UserContext.jsx # Session hydration, history state, Retry error handling
    │   ├── hooks/
    │   │   └── useVoiceAssistant.js # Voice recognition + TTS state machine & wake-word matcher
    │   ├── pages/
    │   │   ├── SignIn.jsx      # Login page
    │   │   ├── SignUp.jsx      # Registration page
    │   │   ├── Customize.jsx   # Unified avatar, name, voice & speed setup (/customize2 redirects here)
    │   │   └── Home.jsx        # Main assistant stage, voice/text controls, history sidebar/sheet
    │   ├── App.jsx             # Routes, loading/connection-retry screens, auth guards
    │   ├── index.css           # Tailwind CSS 4 theme tokens & reduced-motion rules
    │   └── main.jsx            # React root
    └── package.json
```

---

## Knowledge Transfer (KT)

### 1. Authentication & Session Flow

1. **Sign Up (`POST /api/auth/signup`)**:
   - Validates unique `email` and `password.length >= 6` (enforced on both client and server).
   - Hashes password with `bcryptjs` (salt rounds: `10`).
   - Creates the `User` document, signs a JWT (`genToken(user._id)` with `expiresIn: "10d"`), sets an HTTP-only cookie `token` (`maxAge: 7 days`, `sameSite: "strict"`, `secure: false`), and returns the user without `password`.
   - Frontend redirects to `/customize`.
2. **Sign In (`POST /api/auth/signin`)**:
   - Verifies email and password, sets the `token` cookie, returns the user without `password`, and redirects to `/`.
3. **Session Hydration & `401` Handling (`api/client.js`, `UserContext.jsx`, `App.jsx`)**:
   - On app mount, `UserContext` calls `GET /api/user/current` with `withCredentials: true`.
   - `isAuth` middleware reads `req.cookies.token`, verifies it with `process.env.JWT_SECRET`, returns `401` if missing/invalid/expired, and otherwise sets `req.userId`.
   - If `/api/user/current` returns `401`, the user is treated as signed out; if the server is unreachable or times out, `App.jsx` shows a **Connection Issue** card with **Retry** instead of signing the user out.
   - Any non-auth API call returning `401` triggers the Axios interceptor to clear `userData` and navigate to `/signin`.
   - `App.jsx` routes `/` to `<Home />` only if `userData.assistantImage` and `userData.assistantName` are set; otherwise it redirects to `/customize` (`/customize2` and `*` redirect cleanly).

### 2. Assistant Customization & Media Upload

1. **Unified Customization (`Customize.jsx`, `AvatarPicker.jsx`, `AssistantPreviewCard.jsx`)**:
   - Users pick a preset (`preset:1`–`preset:7`) or upload a custom image file (`<= 5 MB`, MIME-checked as `image/*`).
   - Users enter `assistantName` (trimmed), select a `voiceName` from `window.speechSynthesis.getVoices()`, and adjust `voiceRate` (`0.5` to `2.0`) with live preview.
   - Submitting sends `FormData` (`30s+` upload timeout: `45s`) to `POST /api/user/update`.
   - On the backend, `multer` temporarily saves uploaded files to `backend/public/`, `uploadOnCloudinary()` uploads to Cloudinary and deletes the local file via `fs.unlinkSync`, and `User.findByIdAndUpdate` persists the settings.

### 3. Voice & Text Command Pipeline

1. **Voice Capture (`hooks/useVoiceAssistant.js`)**:
   - Uses a single `SpeechRecognition` instance (`continuous = true`, `interimResults = true`, `lang = 'en-US'`) started manually via **Start Listening**.
   - State machine transitions: `off` -> `waiting` -> `hearing` -> `thinking` -> `speaking` -> `waiting` (or `off` after text commands when voice wasn't active, or `error` on permission/mic/network failures).
   - Final transcripts are checked against `userData.assistantName` using whole-word regex matching (`matchesWakeWord`, supporting multi-word names).
   - Recognition is paused while `thinking` and `speaking` and aborted (along with `speechSynthesis.cancel()`) on unmount, logout, or navigation to `/customize`.
2. **Backend Processing (`POST /api/user/ask`)**:
   - `askToAssistant` passes `(command, assistantName, userName, user.history)` to `geminiResponse()`.
   - `geminiResponse` sends the last 6 history items + current command to `process.env.GEMINI_API_URL` with `responseMimeType: "application/json"`.
   - The controller parses `{ type, userinput, response }`, executes server-side logic (date/time, Open-Meteo weather, MongoDB reminders), appends `{ command, response }` to `user.history` (trimmed to last 20 items), saves the user, and returns `{ type, userInput, response, historyItem }` (plus `reminders` for reminder intents).
3. **Client Execution (`Home.jsx`)**:
   - `useVoiceAssistant` speaks `data.response` using the configured `voiceName` and `voiceRate`.
   - `Home.jsx` appends `data.historyItem` to `UserContext` and displays an **Open** link card for external site/search intents (alongside attempting `window.open`).

### 4. Supported Intents & Actions

| Intent `type` | Handled By | Behavior |
| :--- | :--- | :--- |
| `general` | Gemini | Returns spoken informational answer |
| `get-time` / `get-date` / `get-day` / `get-month` | Backend | Formats current server date/time |
| `weather-show` | Backend | Queries Open-Meteo Geocoding + Forecast APIs (defaults to `Mumbai` if no city given) |
| `add-reminder` | Backend + Frontend | Pushes `{ text }` to `user.reminders` in MongoDB and speaks/displays the saved confirmation |
| `get-reminders` | Backend | Reads and formats `user.reminders` |
| `google-search` | Frontend | Shows **Open** card & opens `https://www.google.com/search?q=...` |
| `youtube-search` / `youtube-play` | Frontend | Shows **Open** card & opens `https://www.youtube.com/results?search_query=...` |
| `calculator-open` | Frontend | Shows **Open** card & opens Google Calculator search |
| `instagram-open` | Frontend | Shows **Open** card & opens `https://www.instagram.com/` |
| `facebook-open` | Frontend | Shows **Open** card & opens `https://www.facebook.com/` |

### 5. Database Schema (`User`)

Defined in `backend/models/user.model.js`:
- `name` (String, required)
- `email` (String, required, unique)
- `password` (String, required, hashed)
- `assistantName` (String)
- `assistantImage` (String, `preset:1`–`preset:7` key or Cloudinary URL)
- `history` (Array of `{ command, response, timestamp }`)
- `reminders` (Array of `{ text, time, createdAt }`)
- `voiceName` (String, default `""`)
- `voiceRate` (Number, default `1`)
- `timestamps: true` (`createdAt`, `updatedAt`)

### 6. API Reference

#### Auth Routes (`/api/auth`)
- `POST /api/auth/signup` — Register a new user, set `token` cookie, return user (without `password`).
- `POST /api/auth/signin` — Authenticate user, set `token` cookie, return user (without `password`).
- `GET /api/auth/logout` — Clear `token` cookie.

#### User Routes (`/api/user`, all protected by `isAuth`)
- `GET /api/user/current` — Get current authenticated user (excludes `password`).
- `POST /api/user/update` — Update `assistantName`, `assistantImage` (file or `imageUrl`), `voiceName`, `voiceRate`.
- `POST /api/user/ask` — Send `{ command }` to Gemini and execute intent; returns `{ type, userInput, response, historyItem }`.
- `DELETE /api/user/history/:id` — Delete a specific history entry by subdocument `_id`.
- `DELETE /api/user/history` — Clear all conversation history.

### 7. Known Quirks & Developer Notes

- **Port Mismatch**: `frontend` defaults `VITE_API_URL` to `http://localhost:8000`, while `backend/index.js` falls back to `5000` if `PORT` is not set. Set `PORT=8000` in `backend/.env` or configure `VITE_API_URL` in `frontend/.env`.
- **CORS Origin**: `backend/index.js` allows `origin: "http://localhost:5173"` with `credentials: true`. Update this if deploying or running Vite on another port.
- **Incomplete Backend Features**: Timed reminder extraction/CRUD endpoints (`/api/user/reminders`) and structured weather payload fields are not yet implemented on the backend.

---

## Setup & Installation

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB instance (local or Atlas)
- Google Gemini API key
- Cloudinary account (for custom avatar uploads)

### 1. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=8000
MONGODB_URL=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
GEMINI_API_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent
GEMINI_API_KEY=your_gemini_api_key
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Start the backend server:

```bash
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Create `frontend/.env` (see `frontend/.env.example`):

```env
VITE_API_URL=http://localhost:8000
```

Start the frontend dev server:

```bash
npm run dev
```

Open `http://localhost:5173` in a Chromium-based browser (for full Web Speech API support).

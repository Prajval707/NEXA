# NEXA — Next-Gen Expert Assistant

NEXA (**Next-Gen Expert Assistant**) is a full-stack, customizable AI virtual voice assistant built with the **MERN** stack (MongoDB, Express, React, Node.js), **Google Gemini API**, **Cloudinary**, and the browser's **Web Speech API** (`SpeechRecognition` & `SpeechSynthesis`).

Users can sign up, personalize their assistant's avatar, name, voice, and speech rate, and interact via **continuous wake-word voice commands** or **text input** to ask questions, check live weather, manage reminders, open web apps, and search Google or YouTube.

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

- **User Authentication**: Secure signup, sign-in, and logout using `bcryptjs` password hashing and JWT stored in HTTP-only cookies.
- **Customizable Assistant**:
  - Choose from 7 built-in avatar presets or upload a custom image (stored via Multer + Cloudinary).
  - Set a custom assistant name (also acts as the voice wake word).
  - Select any available browser TTS voice and adjust speech rate (`0.5x` – `2.0x`) with live preview.
- **Dual Input Modes**:
  - **Voice**: Continuous `SpeechRecognition` listening for the assistant's name as a wake word.
  - **Text**: Direct text input form on the home screen.
- **AI Intent Classification**: Uses Google Gemini (`geminiResponse`) with structured JSON output (`responseMimeType: "application/json"`) and the last 6 conversation turns for context.
- **Live Utilities & Actions**:
  - Real-time weather lookup via **Open-Meteo** Geocoding & Forecast APIs.
  - Persistent **Reminders** saved in MongoDB with browser `Notification` alerts.
  - Date, time, day, and month queries.
  - Automated tab opening for Google Search, YouTube Search/Play, Calculator, Instagram, and Facebook.
- **Conversation History**: View, delete individual items, or clear all conversation history (capped at the latest 20 entries in MongoDB).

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
│   │   ├── auth.controller.js  # signup, login, logOut
│   │   └── user.controller.js  # getCurrentUser, updateAssistant, askToAssistant, history CRUD
│   ├── middlewares/
│   │   ├── isAuth.js           # Verifies JWT cookie & attaches req.userId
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
    ├── src/
    │   ├── assets/             # Preset assistant images & backgrounds
    │   ├── components/
    │   │   └── Card.jsx        # Avatar selection card
    │   ├── context/
    │   │   └── UserContext.jsx # Global user state, serverUrl, API helpers
    │   ├── pages/
    │   │   ├── SignIn.jsx      # Login page
    │   │   ├── SignUp.jsx      # Registration page
    │   │   ├── Customize.jsx   # Step 1: Avatar selection / upload
    │   │   ├── Customize2.jsx  # Step 2: Name, voice, and speech rate
    │   │   └── Home.jsx        # Main assistant UI, voice loop, history drawer
    │   ├── App.jsx             # Protected & public route definitions
    │   └── main.jsx            # React root
    └── package.json
```

---

## Knowledge Transfer (KT)

### 1. Authentication & Session Flow

1. **Sign Up (`POST /api/auth/signup`)**:
   - Validates unique `email` and `password.length >= 6`.
   - Hashes password with `bcryptjs` (salt rounds: `10`).
   - Creates the `User` document, signs a JWT (`genToken(user._id)` with `expiresIn: "10d"`), and sets an HTTP-only cookie `token` (`maxAge: 7 days`, `sameSite: "strict"`, `secure: false`).
   - Frontend redirects to `/customize`.
2. **Sign In (`POST /api/auth/signin`)**:
   - Verifies email and password, sets the `token` cookie, and redirects to `/`.
3. **Session Hydration (`UserContext.jsx`)**:
   - On app mount, `UserContext` calls `GET /api/user/current` with `withCredentials: true`.
   - `isAuth` middleware reads `req.cookies.token`, verifies it with `process.env.JWT_SECRET`, and sets `req.userId`.
   - `App.jsx` routes `/` to `<Home />` only if `userData.assistantImage` and `userData.assistantName` are set; otherwise it redirects to `/customize`.

### 2. Assistant Customization & Media Upload

1. **Step 1 (`Customize.jsx`)**:
   - Users pick a preset image (`Card.jsx`) or upload a custom file via a hidden `<input type="file">`.
   - Preset selection stores the asset path in `selectedImage`; custom upload stores the `File` in `backendImage` and a local preview URL in `frontendImage`.
2. **Step 2 (`Customize2.jsx`)**:
   - Users enter `assistantName`, select a `voiceName` from `window.speechSynthesis.getVoices()`, and set `voiceRate` (`0.5` to `2.0`).
   - Submitting sends `FormData` to `POST /api/user/update`.
   - On the backend, `multer` temporarily saves any uploaded file to `backend/public/`, `uploadOnCloudinary()` uploads it to Cloudinary and deletes the local file via `fs.unlinkSync`, and `User.findByIdAndUpdate` persists the settings.

### 3. Voice & Text Command Pipeline

1. **Voice Capture (`Home.jsx`)**:
   - Initializes `window.SpeechRecognition || window.webkitSpeechRecognition` with `continuous = true` and `lang = 'en-US'`.
   - On `onresult`, if the recognized transcript contains `userData.assistantName` (case-insensitive wake word), it calls `processCommand(transcript)`.
   - While speaking (`SpeechSynthesisUtterance.onstart`), recognition is paused to prevent the assistant from hearing itself, and restarted on `onend`.
2. **Backend Processing (`POST /api/user/ask`)**:
   - `askToAssistant` fetches the user and passes `(command, assistantName, userName, user.history)` to `geminiResponse()`.
   - `geminiResponse` sends the last 6 history items + current command to `process.env.GEMINI_API_URL` with `responseMimeType: "application/json"`.
   - The controller parses the JSON `{ type, userinput, response }`, executes any server-side logic (date/time, Open-Meteo weather, MongoDB reminders), appends `{ command, response }` to `user.history` (trimmed to last 20 items), saves the user, and returns the payload.
3. **Client Execution (`Home.jsx`)**:
   - `speakText(data.response)` reads the reply aloud using the user's configured `voiceName` and `voiceRate`.
   - `handleCommand(data)` opens external URLs in a new tab when applicable.

### 4. Supported Intents & Actions

| Intent `type` | Handled By | Behavior |
| :--- | :--- | :--- |
| `general` | Gemini | Returns spoken informational answer |
| `get-time` / `get-date` / `get-day` / `get-month` | Backend | Formats current server date/time |
| `weather-show` | Backend | Queries Open-Meteo Geocoding + Forecast APIs (defaults to `Mumbai` if no city given) |
| `add-reminder` | Backend + Frontend | Pushes reminder to `user.reminders` in MongoDB; triggers browser `Notification` |
| `get-reminders` | Backend | Reads and formats `user.reminders` |
| `google-search` | Frontend | Opens `https://www.google.com/search?q=...` |
| `youtube-search` / `youtube-play` | Frontend | Opens `https://www.youtube.com/results?search_query=...` |
| `calculator-open` | Frontend | Opens Google Calculator search |
| `instagram-open` | Frontend | Opens `https://www.instagram.com/` |
| `facebook-open` | Frontend | Opens `https://www.facebook.com/` |

### 5. Database Schema (`User`)

Defined in `backend/models/user.model.js`:
- `name` (String, required)
- `email` (String, required, unique)
- `password` (String, required, hashed)
- `assistantName` (String)
- `assistantImage` (String, URL or asset path)
- `history` (Array of `{ command, response, timestamp }`)
- `reminders` (Array of `{ text, time, createdAt }`)
- `voiceName` (String, default `""`)
- `voiceRate` (Number, default `1`)
- `timestamps: true` (`createdAt`, `updatedAt`)

### 6. API Reference

#### Auth Routes (`/api/auth`)
- `POST /api/auth/signup` — Register a new user and set `token` cookie.
- `POST /api/auth/signin` — Authenticate user and set `token` cookie.
- `GET /api/auth/logout` — Clear `token` cookie.

#### User Routes (`/api/user`, all protected by `isAuth`)
- `GET /api/user/current` — Get current authenticated user (excludes `password`).
- `POST /api/user/update` — Update `assistantName`, `assistantImage` (file or URL), `voiceName`, `voiceRate`.
- `POST /api/user/ask` — Send `{ command }` to Gemini and execute intent.
- `DELETE /api/user/history/:id` — Delete a specific history entry by subdocument `_id`.
- `DELETE /api/user/history` — Clear all conversation history.

### 7. Known Quirks & Developer Notes

- **Port Mismatch**: `frontend/src/context/UserContext.jsx` hardcodes `serverUrl = "http://localhost:8000"`, while `backend/index.js` falls back to `5000` if `PORT` is not set. Ensure `PORT=8000` is set in `backend/.env`.
- **CORS Origin**: `backend/index.js` allows `origin: "http://localhost:5173"` with `credentials: true`. Update this if deploying or running Vite on another port.
- **Case-Sensitive Import**: `frontend/src/App.jsx` imports `./pages/customize` (lowercase `c`), whereas the file is `Customize.jsx`. This works on Windows but will fail on Linux/macOS builds unless matched.
- **Cloudinary Error Handling**: In `backend/config/cloudinary.js`, the `catch` block references `res.status(500)...` without `res` in scope.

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
npm run dev
```

Open `http://localhost:5173` in a Chromium-based browser (for full Web Speech API support).

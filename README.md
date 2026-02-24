<<<<<<< HEAD
## AI-Powered Support Assistant

A full-stack assignment project with:
- **Frontend**: React (Vite)
- **Backend**: Node.js + Express
- **Database**: SQLite (via `better-sqlite3`)

The assistant answers *only* from `docs.json`; if a question is not covered, it responds with:
> Sorry, I don’t have information about that.

---

## How to Run the Project

### 1. Prerequisites

- Node.js 18+ (you are using Node 20, which is fine)

### 2. Clone / Open the Project

Place the project at:

```text
D:\AI-Powered Support Assistant
```

All commands below assume this as the project root.

### 3. Start the Backend (API + SQLite)

In a terminal:

```bash
cd "D:\AI-Powered Support Assistant\backend"
npm install          # first time only
npm run start        # or: npm run dev
```

The backend will start on:

- `http://localhost:3001`
- Health check: `http://localhost:3001/api/health`

### 4. Start the Frontend (React UI)

Open a second terminal:

```bash
cd "D:\AI-Powered Support Assistant\frontend"
npm install          # first time only
npm run dev -- --host 0.0.0.0 --port 5173
```

Then open the UI in your browser:

```text
http://localhost:5173
```

### 5. Using the App

- On first load, a `sessionId` is created and stored in `localStorage`.
- Type a question and press **Send**.
- The assistant responds only using entries in `docs.json`:
  - Example questions:
    - “How can I reset my password?”
    - “What is your refund policy?”
    - “How do I enable two factor authentication?”
  - If the topic is missing from `docs.json`, you will see:
    > Sorry, I don’t have information about that.

---

## Quick Commands Overview

From the **project root**:

```bash
# Backend
cd backend
npm run start

# Frontend (in a second terminal)
cd frontend
npm run dev -- --host 0.0.0.0 --port 5173
```

=======
# AI-Powered-Support-Assistant
AI-Powered Support Assistant is a smart application that automates customer support by understanding user queries and providing accurate, context-aware responses. It connects with backend APIs and LLM models to deliver real-time help, improve efficiency, and enhance user experience.
>>>>>>> 23d9f4f6c742f2efc7cb6a375e924927477e482b

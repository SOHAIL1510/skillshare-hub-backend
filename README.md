# SkillShare Hub

A peer-to-peer learning platform: people host skill-sharing sessions (online or in person) and others browse and join them.

- **backend/**: Express + MongoDB (Mongoose) REST API with JWT auth
- **frontend/**: React + Vite single-page app with an animated three.js background

## Quick start

### 1. Backend

```bash
cd backend
cp .env.example .env   # then fill in MONGO_URI and a long random JWT_SECRET
npm install
npm run dev            # http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173 (proxies /api to :5000)
```

For a production build that talks to a backend on another origin, set `VITE_API_URL` (see `frontend/.env.example`) and add the frontend's origin to the backend's `CLIENT_ORIGIN`.

## Deploy to Vercel

The repo is set up to deploy the frontend and the API together as one Vercel project (`vercel.json` + `api/index.js`).

1. Import the repository at https://vercel.com/new. Leave the root directory as the repo root and the framework preset as **Other**; the build settings come from `vercel.json`.
2. Under **Environment Variables**, add:
   - `MONGO_URI`: your MongoDB Atlas connection string
   - `JWT_SECRET`: at least 32 random characters
   - `NODE_ENV`: `production`
3. In MongoDB Atlas, go to **Security → Network Access** and allow `0.0.0.0/0`. Vercel functions don't have fixed IP addresses, so rely on a strong database password.
4. Deploy. The site and API share one domain, so no CORS or `VITE_API_URL` setup is needed.

If the variables are missing, the API answers `503` with a message saying which are missing.

### Tests

The backend integration tests need a running MongoDB (they use and then drop a throwaway `skillshare-hub-test` database):

```bash
cd backend
TEST_MONGO_URI=mongodb://127.0.0.1:27017/skillshare-hub-test npm test
```

## API

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | – | Health check |
| POST | `/api/auth/register` | – | `{ name, email, password }` → `{ token, user }` |
| POST | `/api/auth/login` | – | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | ✔ | Current user |
| PATCH | `/api/auth/me` | ✔ | Update `name`, `bio`, `skills` |
| GET | `/api/sessions` | – | List; query: `q`, `category`, `mode`, `upcoming=true`, `host`, `attendee`, `page`, `limit` |
| GET | `/api/sessions/meta` | – | Allowed categories and modes |
| GET | `/api/sessions/:id` | – | Session details |
| POST | `/api/sessions` | ✔ | Create (you become the host) |
| PATCH | `/api/sessions/:id` | host | Update |
| DELETE | `/api/sessions/:id` | host | Delete |
| POST | `/api/sessions/:id/join` | ✔ | Join (respects capacity) |
| POST | `/api/sessions/:id/leave` | ✔ | Leave |

Send the token as `Authorization: Bearer <token>`.

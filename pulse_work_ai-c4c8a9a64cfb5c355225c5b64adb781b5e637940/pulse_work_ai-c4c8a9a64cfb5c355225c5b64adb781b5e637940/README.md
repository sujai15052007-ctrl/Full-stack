# PulseWorks AI

A responsive team workspace dashboard built with React, Vite, and Zod.

## Getting started

1. Copy `.env.example` to `.env` and adjust the values if needed.
2. Run `npm install`.
3. Run `npm run dev` and open the local URL printed by Vite.

The task creation form validates its input in the browser with a strict Zod
schema. The dashboard currently uses in-memory sample data, with separate
Tasks, Analytics, and Settings workspace pages.

The Analytics page calculates workspace metrics from local task data. Its
optional daily quote is fetched read-only from `https://dummyjson.com/quotes/random`;
the request sends no workspace data or credentials, uses a timeout, and validates
the response before displaying it. The quote remains unavailable when the
external service cannot be reached.

## PulseWorks API

The MongoDB-backed Express API is in `pulseworks-backend/` and runs separately
from the demo dashboard:

1. Start MongoDB locally or provide a MongoDB connection string.
2. Copy `pulseworks-backend/.env.example` to `pulseworks-backend/.env` and set
   `MONGODB_URI`, `PORT`, the allowed `FRONTEND_ORIGIN`, a random `JWT_SECRET`
   of at least 32 bytes, and your Cloudinary cloud name, API key, and API secret.
   Generate a JWT secret with
   `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
3. Run `npm install` and `npm run dev` from `pulseworks-backend/`.

The API uses Helmet security headers, restricts browser CORS to exact origins
listed in `FRONTEND_ORIGIN` (comma-separated origins are supported) and HTTP
loopback origins on any local development port. It does not use wildcard CORS.
For deployment, set `FRONTEND_ORIGIN` to the exact Vercel frontend origin.
Requests use credentialed HttpOnly cookies; production cookies use `Secure`
and `SameSite=None` for cross-origin Vercel-to-Render requests. The API validates
and sanitizes JSON payloads and returns consistent global errors. Register and
log in through `POST /api/auth/register` and `POST /api/auth/login`; both set
an HttpOnly JWT cookie. `GET /api/auth/me` returns the signed-in user and
`POST /api/auth/logout` clears the cookie. Passwords are stored as scrypt
hashes. Registration always creates a `member`; roles cannot be selected in
the public registration form. Admins can manage users at `/api/users`, while
both admins and members can use `/api/tasks`. All resource endpoints require
authentication. The first admin can be promoted directly in MongoDB after
registering:

```javascript
db.users.updateOne(
  { email: "admin@example.com" },
  { $set: { role: "admin" } },
)
```

The auth cookie expires after six hours. Set the frontend API base URL with
`VITE_API_URL` to the backend URL ending in `/api` (for example, the deployed
Render API URL in Vercel); by default it follows the hostname used to open the
frontend on port 3000. The Socket.IO connection uses the same host as
`VITE_API_URL` and authenticates with the existing HttpOnly session cookie.
The Activity page streams authenticated task events and loads the latest 100
events from MongoDB. Messages are persisted in MongoDB, delivered in real time
to the recipient, and exposed as unread notifications; chat history is retained
for each sender/recipient pair. The dashboard task list still uses local sample
data, so its actions publish activity events but do not modify backend tasks.
`GET /api/health` is available for health checks.

Run backend route and unit tests from `pulseworks-backend/` with `npm test`.
Jest route tests use mocked model methods and do not require a MongoDB instance.

## AI task summarizer

Authenticated clients can request a task summary through
`POST /api/ai/summarize` with a JSON body containing `title` and optional
task context fields, or through `POST /api/tasks/:id/summarize` for a MongoDB
task. Configure `AI_API_KEY` in `pulseworks-backend/.env`; `AI_API_URL`,
`AI_MODEL`, and `AI_REQUEST_TIMEOUT_MS` optionally select an OpenAI-compatible
provider and timeout. AI requests are server-side proxy calls, so provider
credentials are never exposed to the browser. Summaries are rate-limited per
authenticated user (10 requests per 15 minutes by default); override limits
with `AI_RATE_LIMIT_MAX` and `AI_RATE_LIMIT_WINDOW_MS`.

Task image attachments can be uploaded to
`POST /api/tasks/:id/attachments` as `multipart/form-data` with one `image`
field. JPEG, PNG, GIF, WebP, and AVIF files up to 5 MB are accepted. Images are
stored in Cloudinary, and their HTTPS URL and file metadata are saved on the
MongoDB task document and returned in the response. Cloudinary credentials
must be configured in the backend environment; do not put them in frontend
code or commit them. The current dashboard uses local sample tasks, so this
API upload endpoint is for MongoDB-backed tasks and is not yet wired to the
demo task form.
"# pulse_work_ai" 

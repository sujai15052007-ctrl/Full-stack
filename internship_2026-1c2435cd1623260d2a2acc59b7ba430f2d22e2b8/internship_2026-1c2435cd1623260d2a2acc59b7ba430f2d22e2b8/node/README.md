# Winter Arc Store

## Run with Docker

From the repository root, build and start the frontend, API, and MongoDB:

```sh
docker compose up --build
```

Open the app at `http://localhost:8080`. The API is also available at
`http://localhost:5000`; the frontend proxies `/api` requests to it. MongoDB data
is stored in the `mongo-data` Docker volume and is retained when the containers stop.
Stop the stack with `docker compose down`. To also delete the database data, use
`docker compose down --volumes`.

## Start the MongoDB API

Start a local MongoDB server, then open a terminal in `Desktop\node\Backend`:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

The default `.env.example` connects to MongoDB at `mongodb://127.0.0.1:27017/winter_arc`.
For MongoDB Atlas, replace `MONGODB_URI` in `Backend/.env` with your connection string.
Keep `.env` private; it is ignored by Git.

## Start the frontend

In a second terminal, open `Desktop\node\node` and run:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. Its `/api` proxy forwards registration requests to
the API on port 5000.

## Task API

Task endpoints are public and operate on the shared task collection:

- `GET /api/tasks` lists tasks.
- `POST /api/tasks` creates a task. Provide a `title`; `description`, `completed`,
  `dueDate`, and `priority` are optional.
- `GET /api/tasks/:id` retrieves one task.
- `PATCH /api/tasks/:id` updates supplied task fields.
- `DELETE /api/tasks/:id` deletes a task.

Priority values are `low`, `medium`, or `high`. Due dates should be valid date strings.

Run frontend checks from `Desktop\node\node`:

```powershell
npm run build
npm run lint
```

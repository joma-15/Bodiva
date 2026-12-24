# Bodiva API

Flask API for generating personalized workout and nutrition suggestions.

## Run locally

```powershell
cd server
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:GROQ_API_KEY = "your-groq-key"
python run.py
```

Alternatively, copy `.env.example` to `.env`, set `GROQ_API_KEY`, and run
`pip install -r requirements.txt`. The application loads `server/.env`
automatically at startup.

The client calls `POST /api/v1/recommendations`. Deployment URLs live in
`client/deployment.config.json` (defaults to `https://bodiva.onrender.com/` for
both the frontend origin and API base URL). Change that file to move the app to
another host. `VITE_API_BASE_URL` / `VITE_FRONTEND_URL` (and legacy
`VITE_API_URL`) can override the values at build time without editing source.

During development, Vite proxies `/api` to the configured API base URL. To use a
local backend, set `VITE_API_BASE_URL=http://localhost:5000` in your local
client environment. The API sends CORS headers, configurable with
`CORS_ORIGINS` (comma-separated origins, or `*`).

## Deploy on Render

The repository's `render.yaml` and `server/Procfile` use:

- Root directory: `server`
- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn app:app --bind 0.0.0.0:$PORT --workers 1 --threads 4 --timeout 240 --access-logfile -`
- Required env var: `GROQ_API_KEY`
- Optional env vars: `GROQ_MODEL`, `GROQ_TIMEOUT_SECONDS`, `CORS_ORIGINS`

The long gunicorn timeout is required because Groq can take more than the
default 30 seconds to return a structured plan. `run.py` also respects Render's
`PORT` variable if you start it with `python run.py`.

The API deliberately does not persist profile data. Put an API key in your local
environment (or deployment secret store), not in the browser or `.env.example`.

## Structure

- `app/domain`: profile rules and provider-independent interfaces
- `app/application`: recommendation use case
- `app/infrastructure`: Groq HTTP adapter and prompt
- `app/api`: Flask request/response boundary

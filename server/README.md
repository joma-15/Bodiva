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

The client calls `POST /api/v1/recommendations`. During development Vite proxies
`/api` to `http://localhost:5000`.

The API deliberately does not persist profile data. Put an API key in your local
environment (or deployment secret store), not in the browser or `.env.example`.

## Structure

- `app/domain`: profile rules and provider-independent interfaces
- `app/application`: recommendation use case
- `app/infrastructure`: Groq HTTP adapter and prompt
- `app/api`: Flask request/response boundary

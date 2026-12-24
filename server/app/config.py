import logging
import os
from pathlib import Path

from dotenv import load_dotenv


# Load server/.env before this module reads configuration values. This keeps
# secrets on the server and out of the frontend bundle.
load_dotenv(Path(__file__).resolve().parents[1] / ".env")


class Config:
    DEBUG = os.getenv("FLASK_ENV") == "development"
    # OPENAI_* fallbacks preserve local setups created before Groq was selected.
    GROQ_API_KEY = os.getenv("GROQ_API_KEY", os.getenv("OPENAI_API_KEY", ""))
    GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")
    # Conservative defaults make structured plans more repeatable. Deployments
    # may tune these without changing application code.
    GROQ_TEMPERATURE = float(os.getenv("GROQ_TEMPERATURE", "0.2"))
    GROQ_MAX_OUTPUT_TOKENS = int(os.getenv("GROQ_MAX_OUTPUT_TOKENS", "6000"))
    GROQ_TIMEOUT_SECONDS = int(os.getenv("GROQ_TIMEOUT_SECONDS", "45"))
    # Comma-separated frontend origins allowed to call the deployed API.
    # "*" is fine for a public, credential-free API.
    CORS_ORIGINS = os.getenv("CORS_ORIGINS", "*")

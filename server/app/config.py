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

import logging

from flask import Flask, jsonify, request
from werkzeug.exceptions import HTTPException

from app.api.recommendation_routes import recommendation_blueprint
from app.application.generate_recommendation import GenerateRecommendation
from app.config import Config
from app.infrastructure.groq_recommendation_generator import GroqRecommendationGenerator


logger = logging.getLogger(__name__)


def _allowed_origin(origin: str | None, configured: str) -> str | None:
    values = [item.strip() for item in str(configured or "").split(",") if item.strip()]
    if not values or "*" in values:
        return "*"
    if origin and origin in values:
        return origin
    return None


def create_app(config_object: type[Config] = Config) -> Flask:
    """Application factory and dependency-composition root."""
    app = Flask(__name__)
    app.config.from_object(config_object)

    generator = GroqRecommendationGenerator(
        api_key=app.config["GROQ_API_KEY"],
        model=app.config["GROQ_MODEL"],
        temperature=app.config["GROQ_TEMPERATURE"],
        max_output_tokens=app.config["GROQ_MAX_OUTPUT_TOKENS"],
        timeout_seconds=app.config["GROQ_TIMEOUT_SECONDS"],
    )
    app.extensions["generate_recommendation"] = GenerateRecommendation(generator)
    app.register_blueprint(recommendation_blueprint, url_prefix="/api/v1")

    @app.after_request
    def add_cors_headers(response):
        allowed = _allowed_origin(request.headers.get("Origin"), app.config.get("CORS_ORIGINS", "*"))
        if allowed:
            response.headers["Access-Control-Allow-Origin"] = allowed
            if allowed != "*":
                response.headers.add("Vary", "Origin")
            response.headers["Access-Control-Allow-Headers"] = "Content-Type"
            response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        return response

    @app.get("/api/health")
    def health_check():
        return jsonify({"status": "ok"})

    @app.get("/")
    def home():
        return jsonify({"status": "Bodiva backend is running"})

    @app.errorhandler(HTTPException)
    def handle_http_error(error: HTTPException):
        if request.path.startswith("/api/"):
            return jsonify({
                "error": {
                    "message": f"HTTP {error.code} {error.name}: {error.description}",
                    "code": "http_error",
                    "errorType": error.__class__.__name__,
                }
            }), error.code or 500
        return error

    @app.errorhandler(Exception)
    def handle_unexpected_error(error: Exception):
        logger.exception("Unhandled backend error on %s %s", request.method, request.path)
        detail = str(error).strip() or repr(error)
        return jsonify({
            "error": {
                "message": f"Backend error during {request.method} {request.path}: {type(error).__name__}: {detail}",
                "code": "internal_error",
                "errorType": type(error).__name__,
            }
        }), 500

    return app


# Exported for WSGI servers (for example `gunicorn app:app` on Render).
app = create_app()

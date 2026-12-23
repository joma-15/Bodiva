from flask import Flask, jsonify

from app.api.recommendation_routes import recommendation_blueprint
from app.application.generate_recommendation import GenerateRecommendation
from app.config import Config
from app.infrastructure.groq_recommendation_generator import GroqRecommendationGenerator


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

    @app.get("/api/health")
    def health_check():
        return jsonify({"status": "ok"})
    
    @app.get("/")
    def home(): 
        return jsonify({"status" : "Bodiva backend is running"})

    @app.errorhandler(404)
    def not_found(_error):
        return jsonify({"error": {"message": "Route not found."}}), 404

    return app

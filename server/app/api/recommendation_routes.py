from flask import Blueprint, current_app, jsonify, request

from app.domain.profile import Profile, ProfileValidationError
from app.domain.nutrition import NutritionCalculationError, calculate_nutrition_estimate
from app.infrastructure.groq_recommendation_generator import RecommendationServiceError

recommendation_blueprint = Blueprint("recommendations", __name__)


@recommendation_blueprint.post("/recommendations")
def create_recommendation():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": {"message": "A JSON profile is required."}}), 400
    try:
        profile = Profile.from_dict(payload)
        recommendation = current_app.extensions["generate_recommendation"].execute(profile)
        return jsonify({"data": recommendation}), 200
    except ProfileValidationError as error:
        return jsonify({"error": {"message": str(error)}}), 422
    except NutritionCalculationError as error:
        return jsonify({"error": {"message": str(error)}}), 422
    except RecommendationServiceError as error:
        return jsonify({"error": {"message": str(error)}}), 503


@recommendation_blueprint.post("/nutrition-targets")
def get_nutrition_targets():
    """Recompute deterministic targets for saved plans from older builds."""
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": {"message": "A JSON profile is required."}}), 400
    try:
        profile = Profile.from_dict(payload)
        estimate = calculate_nutrition_estimate(profile)
        return jsonify({
            "data": {
                "dailyTargets": estimate.display_targets(),
                "calculation": estimate.calculation_details(),
            }
        }), 200
    except ProfileValidationError as error:
        return jsonify({"error": {"message": str(error)}}), 422
    except NutritionCalculationError as error:
        return jsonify({"error": {"message": str(error)}}), 422

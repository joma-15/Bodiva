from app.domain.profile import Profile
from app.domain.recommendation_generator import RecommendationGenerator


class GenerateRecommendation:
    def __init__(self, generator: RecommendationGenerator):
        self._generator = generator

    def execute(self, profile: Profile) -> dict:
        return self._generator.generate(profile)

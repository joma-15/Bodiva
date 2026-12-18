from abc import ABC, abstractmethod

from app.domain.profile import Profile


class RecommendationGenerator(ABC):
    @abstractmethod
    def generate(self, profile: Profile) -> dict:
        """Return a JSON-serializable personalized plan."""

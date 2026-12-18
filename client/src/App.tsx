import { useState } from "react";
import Layout from "./components/layout/Layout";
import RecommendationPage, { type Recommendation } from "./pages/RecommendationPage";
import SetupProfilePage from "./pages/SetupProfilePage";

export default function App() {
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);

  return (
    <Layout>
      {recommendation ? (
        <RecommendationPage plan={recommendation} onStartOver={() => setRecommendation(null)} />
      ) : (
        <SetupProfilePage onRecommendationReady={setRecommendation} />
      )}
    </Layout>
  );
}

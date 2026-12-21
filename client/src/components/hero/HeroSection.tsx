import { Brain, Sparkles, Target, TrendingUp } from "lucide-react";
import mainBodyImg from "../../assets/main body .png";

const FEATURES = [
  { icon: Brain, label: "AI Analysis" },
  { icon: Target, label: "Personalized Plan" },
  { icon: TrendingUp, label: "Track Progress" },
];

/**
 * Left hero panel of the Setup Profile page, styled with the dashboard's
 * light navy + mint design system.
 */
export default function HeroSection() {
  return (
    <section className="setup-hero" aria-labelledby="setup-hero-title">
      <div className="setup-hero__stripes" aria-hidden="true" />
      <div className="setup-hero__glow" aria-hidden="true" />

      <div className="setup-hero__art">
        <img src={mainBodyImg} alt="Athletic physique" />
      </div>

      <div className="setup-hero__fade" aria-hidden="true" />

      <div className="setup-hero__copy">
        <span className="setup-hero__eyebrow">
          <Sparkles size={13} aria-hidden="true" />
          AI-powered setup
        </span>
        <h1 id="setup-hero-title">
          Tell us about <span>yourself</span>
        </h1>
        <p>Help us understand your current body and goals.</p>
        <span className="setup-hero__rule" aria-hidden="true" />
      </div>

      <div className="setup-hero__features">
        {FEATURES.map(({ icon: Icon, label }) => (
          <div key={label} className="setup-feature">
            <span className="setup-feature__icon" aria-hidden="true">
              <Icon size={17} strokeWidth={1.9} />
            </span>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

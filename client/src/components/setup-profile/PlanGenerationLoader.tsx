import { useEffect, useState } from "react";
import { Check, Sparkles } from "lucide-react";

const STEPS = [
  "Reading your goals and preferences…",
  "Building a balanced workout routine…",
  "Putting together your nutrition guidance…",
  "Adding recovery tips for your week…",
];

export default function PlanGenerationLoader() {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setActiveStep((step) => Math.min(step + 1, STEPS.length - 1));
    }, 1700);
    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <section aria-live="polite" className="plan-loader">
      <div className="plan-loader__pulse" aria-hidden="true">
        <span className="plan-loader__icon">
          <Sparkles size={20} strokeWidth={2.2} />
        </span>
      </div>

      <p className="plan-loader__eyebrow">Bodiva AI</p>
      <h2>Creating your plan</h2>
      <p className="plan-loader__sub">
        We're tailoring each recommendation to the details you shared. This usually
        takes a few seconds.
      </p>

      <div className="plan-steps">
        {STEPS.map((step, index) => {
          const complete = index < activeStep;
          const current = index === activeStep;

          return (
            <div
              key={step}
              className={`plan-step${complete ? " is-complete" : ""}${
                current ? " is-current" : ""
              }`}
            >
              <span className="plan-step__dot" aria-hidden="true">
                {complete && <Check size={11} strokeWidth={3} />}
              </span>
              <span className="plan-step__text">{step}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

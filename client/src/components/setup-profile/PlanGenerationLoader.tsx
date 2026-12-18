import { useEffect, useState } from "react";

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
    <section aria-live="polite" className="flex min-h-[520px] flex-col items-center justify-center px-4 text-center">
      <div className="relative flex h-20 w-20 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-[#aee6c3]/50" />
        <span className="absolute inset-2 animate-pulse rounded-full bg-[#aee6c3]" />
        <svg className="relative text-[#1a1a2e]" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      </div>

      <p className="mt-8 text-sm font-semibold uppercase tracking-[0.16em] text-[#479765]">Bodiva AI</p>
      <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#1a1a2e] sm:text-3xl">Creating your plan</h2>
      <p className="mt-3 max-w-sm text-sm leading-6 text-gray-500">We’re tailoring each recommendation to the details you shared. This usually takes a few seconds.</p>

      <div className="mt-8 w-full max-w-sm space-y-3 text-left">
        {STEPS.map((step, index) => {
          const complete = index < activeStep;
          const current = index === activeStep;
          return (
            <div key={step} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${current ? "bg-[#e9f8ee]" : ""}`}>
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${complete ? "bg-[#32935a] text-white" : current ? "border-2 border-[#32935a] bg-white text-[#32935a]" : "border-2 border-gray-200 text-transparent"}`}>
                {complete ? "✓" : current ? "•" : "·"}
              </span>
              <span className={`text-sm ${current ? "font-semibold text-[#267447]" : complete ? "text-gray-500" : "text-gray-400"}`}>{step}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

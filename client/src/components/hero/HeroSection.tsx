/**
 * Left-side hero panel for the Setup Profile page.
 * Shows a motivational heading, subtitle, and feature highlights.
 * Image placeholder is included — swap the gray area for a real image later.
 */
export default function HeroSection() {
  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-b from-gray-100 to-gray-200 p-8 min-h-[calc(100vh-6rem)]">
      {/* ── Image placeholder ── */}
      {/* Replace this div with an <img> tag pointing to your hero image */}
      <div className="absolute inset-0 z-0">
        {/* Space reserved for image – add your image here later */}
        <div className="h-full w-full bg-gradient-to-br from-gray-200 via-gray-300 to-gray-400 opacity-60" />
      </div>

      {/* ── Text content ── */}
      <div className="relative z-10 mt-8">
        <h1 className="text-4xl font-bold leading-tight text-gray-900 lg:text-5xl">
          Tell us about
          <br />
          yourself
        </h1>

        <p className="mt-4 max-w-xs text-sm text-gray-600">
          Help us understand your current body and goals.
        </p>

        {/* Decorative line */}
        <div className="mt-6 h-1 w-12 rounded-full bg-gray-900" />
      </div>

      {/* ── Feature highlights ── */}
      <div className="relative z-10 flex items-center gap-8 mt-auto pt-8">
        <FeatureItem
          icon={
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4M12 8h.01" />
            </svg>
          }
          label="AI Analysis"
        />
        <FeatureItem
          icon={
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
          }
          label="Personalized Plan"
        />
        <FeatureItem
          icon={
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
          }
          label="Track Progress"
        />
      </div>
    </div>
  );
}

/** A single feature highlight with icon + label. */
function FeatureItem({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-2 text-gray-800">
      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-300">
        {icon}
      </div>
      <span className="text-xs font-medium text-center">{label}</span>
    </div>
  );
}

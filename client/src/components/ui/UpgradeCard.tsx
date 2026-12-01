export default function UpgradeCard() {
  return (
    <div className="rounded-xl bg-gray-50 border border-gray-100 p-4">
      {/* Crown icon */}
      <span className="text-2xl">👑</span>

      <h4 className="mt-2 text-sm font-semibold text-gray-900">Upgrade to Pro</h4>
      <p className="mt-0.5 text-xs text-gray-500">
        Unlock advanced AI features and more.
      </p>

      <button className="mt-3 inline-flex items-center gap-1 rounded-lg bg-[#1a1a2e] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2a2a3e]">
        Go Pro
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      </button>
    </div>
  );
}

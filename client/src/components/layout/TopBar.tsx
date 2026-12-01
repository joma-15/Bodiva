export default function TopBar() {
  return (
    <header className="fixed top-0 right-0 left-56 z-20 flex h-16 items-center justify-end gap-4 bg-white/80 backdrop-blur-sm px-6 border-b border-gray-100">
      {/* Notification bell */}
      <button className="relative rounded-full p-2 text-gray-500 hover:bg-gray-100 transition-colors">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {/* Red notification dot */}
        <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-500" />
      </button>

      {/* User avatar */}
      <button className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1a1a2e] text-sm font-semibold text-white">
          J
        </div>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
    </header>
  );
}

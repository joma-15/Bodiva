interface AdditionalInfoProps {
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
}

export default function AdditionalInfo({
  value,
  onChange,
  maxLength = 200,
}: AdditionalInfoProps) {
  return (
    <div>
      {/* Section label */}
      <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-800">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
        Additional Info
        <span className="font-normal text-gray-400">(Optional)</span>
      </div>

      {/* Textarea */}
      <div className="relative">
        <textarea
          value={value}
          onChange={(e) => {
            if (e.target.value.length <= maxLength) {
              onChange(e.target.value);
            }
          }}
          maxLength={maxLength}
          rows={3}
          placeholder="Tell us anything else (e.g. fitness experience, injuries, or specific preferences)..."
          className="w-full resize-none rounded-xl border border-gray-200 bg-white px-3.5 pt-3 pb-8 sm:px-4 text-sm text-gray-800 placeholder-gray-400 outline-none focus:border-[#1a1a2e] transition-colors"
        />

        {/* Character counter */}
        <span className="absolute bottom-2.5 right-3.5 text-xs text-gray-400">
          {value.length} / {maxLength}
        </span>
      </div>
    </div>
  );
}

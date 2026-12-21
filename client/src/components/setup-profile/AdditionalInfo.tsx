import { ClipboardList } from "lucide-react";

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
    <div className="setup-section">
      <div className="setup-label">
        <span className="setup-label__icon" aria-hidden="true">
          <ClipboardList size={15} />
        </span>
        <span>Additional Info</span>
        <span className="setup-label__optional">(Optional)</span>
      </div>

      <div className="field-textarea-wrap">
        <textarea
          value={value}
          onChange={(e) => {
            if (e.target.value.length <= maxLength) {
              onChange(e.target.value);
            }
          }}
          maxLength={maxLength}
          rows={3}
          aria-label="Additional information"
          placeholder="Tell us anything else (e.g. fitness experience, injuries, or specific preferences)..."
          className="field-textarea"
        />

        <span className="field-counter">
          {value.length} / {maxLength}
        </span>
      </div>
    </div>
  );
}

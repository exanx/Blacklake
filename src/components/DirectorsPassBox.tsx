import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';

interface DirectorsPassBoxProps {
  active: boolean;
  onRedeemCode: (code: string) => boolean;
  onDisable: () => void;
  compact?: boolean;
}

export const DirectorsPassBox: React.FC<DirectorsPassBoxProps> = ({
  active,
  onRedeemCode,
  onDisable,
  compact = false,
}) => {
  const [code, setCode] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    const ok = onRedeemCode(code);
    if (ok) {
      setCode('');
      setFeedback('All Doors & Wings Unlocked · All Gear & Tapes · Unlimited .38, Stamina & Power');
    } else {
      setFeedback('Invalid Pass Code');
    }
  };

  return (
    <div
      className={`border border-white/20 bg-black/80 ${
        compact ? 'p-3 space-y-2' : 'p-4 space-y-2.5'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-osd text-xs text-white">
          <KeyRound className="h-3.5 w-3.5 text-neutral-300" />
          <span>Director’s Pass</span>
        </div>
        <span className="font-mono-osd text-[11px] text-neutral-400">
          {active ? 'ACTIVE' : 'LOCKED'}
        </span>
      </div>

      {active ? (
        <div className="flex items-center justify-between gap-3 pt-0.5">
          <span className="text-xs text-neutral-300">
            All doors &amp; wings unlocked · All tapes, notes &amp; gear · IR everywhere · Unlimited .38, stamina &amp; power · Wing fast-travel
          </span>
          <button
            type="button"
            onClick={() => {
              onDisable();
              setFeedback(null);
            }}
            className="border border-white/25 px-2.5 py-1 font-mono-osd text-[11px] text-neutral-200 hover:border-white hover:text-white whitespace-nowrap shrink-0"
          >
            Disable
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (feedback) setFeedback(null);
            }}
            placeholder="Enter pass code..."
            aria-label="Director's Pass code"
            autoComplete="off"
            spellCheck={false}
            className="min-w-0 flex-1 border border-white/25 bg-neutral-950 px-3 py-1.5 font-mono-osd text-xs text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
          />
          <button
            type="submit"
            className="border border-white/35 bg-neutral-900 px-3 py-1.5 font-mono-osd text-xs text-white hover:border-white hover:bg-neutral-800 whitespace-nowrap shrink-0"
          >
            Apply
          </button>
        </form>
      )}

      {feedback && !active && (
        <p className="font-mono-osd text-[11px] text-neutral-300">{feedback}</p>
      )}
    </div>
  );
};

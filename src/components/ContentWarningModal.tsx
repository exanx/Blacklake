import React, { useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';

interface ContentWarningModalProps {
  onAccept: () => void;
}

export const ContentWarningModal: React.FC<ContentWarningModalProps> = ({ onAccept }) => {
  const [declined, setDeclined] = useState(false);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#050505]/96 p-3 sm:p-4 text-[#f2f2f2]">
      <div className="max-h-[92dvh] w-full max-w-sm overflow-y-auto vhs-scroll border border-white/30 bg-[#080808] p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-2.5">
          <h1 className="font-display text-2xl font-semibold text-white">Content Warning</h1>
          <AlertTriangle className="h-4 w-4 shrink-0 text-white" />
        </div>

        {declined ? (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-neutral-300">
              Playback paused. Continue only if you are comfortable with flashing lights and intense horror.
            </p>
            <button
              type="button"
              onClick={() => setDeclined(false)}
              className="min-h-[40px] border border-white/35 bg-neutral-950 px-4 py-2 font-mono-osd text-xs text-white hover:border-white hover:bg-neutral-900"
            >
              Back
            </button>
          </div>
        ) : (
          <>
            <p className="text-xs leading-relaxed text-neutral-300">
              Contains camcorder strobe flashes, sudden loud 3D audio, and psychological horror.
              Reduced Flash and Master Volume options are available in Settings.
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeclined(true)}
                className="min-h-[40px] border border-white/30 bg-black px-3.5 py-2 font-mono-osd text-xs text-neutral-300 hover:border-white hover:text-white whitespace-nowrap shrink-0"
              >
                Exit
              </button>
              <button
                type="button"
                onClick={onAccept}
                className="inline-flex min-h-[40px] items-center gap-1.5 border border-white bg-white px-4 py-2 font-mono-osd text-xs font-semibold text-black hover:bg-neutral-200 whitespace-nowrap shrink-0"
              >
                <Check className="h-3.5 w-3.5" />
                Continue
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

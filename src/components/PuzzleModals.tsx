import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Delete,
  Disc,
  FileText,
  Headphones,
  Lock,
  Maximize2,
  Minimize2,
  RotateCcw,
  Settings,
  Sliders,
  Volume2,
  X,
} from 'lucide-react';
import { UiSoundKind } from '../game/binauralAudio';
import { DIFFICULTY_CONFIG, DIFFICULTY_ORDER, ENDINGS, NOTES, TAPES, TOUCH_MODE_ORDER } from '../game/storyData';
import { EndingId, GameSettings } from '../game/types';
import { DirectorsPassBox } from './DirectorsPassBox';

/* ============================================================================
   1. KEYPAD MODAL
============================================================================ */
interface KeypadModalProps {
  label: string;
  expectedCode: string;
  hint: string;
  onPlaySound: (kind: UiSoundKind) => void;
  onSolved: () => void;
  onClose: () => void;
}

export const KeypadModal: React.FC<KeypadModalProps> = ({
  label,
  expectedCode,
  hint,
  onPlaySound,
  onSolved,
  onClose,
}) => {
  const [digits, setDigits] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const digitsRef = useRef(digits);
  digitsRef.current = digits;

  const pressDigit = (d: string) => {
    if (digitsRef.current.length >= 4) return;
    onPlaySound('keypad_beep');
    setErrorMsg(null);
    setDigits((prev) => (prev.length >= 4 ? prev : prev + d));
  };

  const handleSubmit = () => {
    if (digitsRef.current === expectedCode) {
      onSolved();
    } else {
      onPlaySound('locked');
      setErrorMsg('Invalid Code');
      setDigits('');
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        e.stopPropagation();
        if (digitsRef.current.length < 4) {
          onPlaySound('keypad_beep');
          setErrorMsg(null);
          setDigits((prev) => (prev.length >= 4 ? prev : prev + e.key));
        }
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        onPlaySound('click');
        setDigits((d) => d.slice(0, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        if (digitsRef.current === expectedCode) {
          onSolved();
        } else {
          onPlaySound('locked');
          setErrorMsg('Invalid Code');
          setDigits('');
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expectedCode, onClose, onPlaySound, onSolved]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/88 p-3 sm:p-4 text-[#f2f2f2]">
      <div className="max-h-[92dvh] w-full max-w-sm overflow-y-auto vhs-scroll border border-white/25 bg-[#0b0b0b] p-5 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex items-center justify-between border-b border-white/15 pb-3">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-white" />
            <h2 className="font-display text-xl font-semibold text-white">{label}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-white"
            aria-label="Close keypad"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border border-white/25 bg-black py-3 text-center font-mono-osd text-2xl tracking-[0.45em] text-white">
          {digits.padEnd(4, '_')}
        </div>

        {errorMsg ? (
          <p className="text-center font-mono-osd text-xs text-white">{errorMsg}</p>
        ) : (
          <p className="text-center text-xs text-neutral-400">{hint}</p>
        )}

        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => pressDigit(n)}
              className="border border-white/20 bg-neutral-950 py-3 font-mono-osd text-base text-white hover:border-white hover:bg-neutral-900"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              onPlaySound('click');
              setDigits((d) => d.slice(0, -1));
            }}
            className="flex items-center justify-center border border-white/20 bg-neutral-950 py-3 text-neutral-300 hover:border-white hover:text-white"
            aria-label="Backspace"
          >
            <Delete className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => pressDigit('0')}
            className="border border-white/20 bg-neutral-950 py-3 font-mono-osd text-base text-white hover:border-white hover:bg-neutral-900"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="flex items-center justify-center border border-white bg-white py-3 font-mono-osd text-xs font-semibold text-black hover:bg-neutral-200"
          >
            <Check className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   2. BREAKER CABINET MODAL
============================================================================ */
interface BreakerModalProps {
  initialSwitches: [boolean, boolean, boolean];
  title?: string;
  description?: string;
  solution?: [boolean, boolean, boolean];
  energizedLabel?: string;
  offlineLabel?: string;
  onToggleSwitches: (next: [boolean, boolean, boolean]) => boolean;
  onClose: () => void;
}

export const BreakerModal: React.FC<BreakerModalProps> = ({
  initialSwitches,
  title = 'Hydrotherapy Relay Cabinet',
  description = 'Set the three heavy circuit breakers to route emergency power to the Sub-Basement Service Lift without shorting Tank II.',
  solution = [true, false, true],
  energizedLabel = 'Lift Relay: ENERGIZED',
  offlineLabel = 'Lift Relay: OFFLINE',
  onToggleSwitches,
  onClose,
}) => {
  const isSolved = (vals: [boolean, boolean, boolean]) =>
    vals[0] === solution[0] && vals[1] === solution[1] && vals[2] === solution[2];

  const [switches, setSwitches] = useState<[boolean, boolean, boolean]>(initialSwitches);
  const [energized, setEnergized] = useState(isSolved(initialSwitches));

  const flip = (idx: 0 | 1 | 2) => {
    const next: [boolean, boolean, boolean] = [...switches] as [boolean, boolean, boolean];
    next[idx] = !next[idx];
    setSwitches(next);
    const solved = onToggleSwitches(next);
    setEnergized(solved);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/88 p-3 sm:p-4 text-[#f2f2f2]">
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto vhs-scroll border border-white/25 bg-[#0b0b0b] p-4 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-white/15 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-white shrink-0" />
            <h2 className="font-display text-lg sm:text-xl font-semibold text-white">
              {title}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="text-neutral-400 hover:text-white shrink-0">
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-neutral-400">{description}</p>

        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {(['Relay I', 'Relay II', 'Relay III'] as const).map((name, idx) => {
            const on = switches[idx];
            return (
              <button
                key={name}
                type="button"
                onClick={() => flip(idx as 0 | 1 | 2)}
                className={`flex flex-col items-center justify-between border p-2.5 sm:p-4 transition-colors ${
                  on
                    ? 'border-white bg-neutral-900 text-white'
                    : 'border-white/20 bg-black text-neutral-400 hover:border-white/50'
                }`}
              >
                <span className="font-mono-osd text-[11px] sm:text-xs">{name}</span>
                <div className="my-3 sm:my-4 flex h-14 sm:h-16 w-7 sm:w-8 flex-col justify-between border border-white/30 bg-black p-1">
                  <div className={`h-5 sm:h-6 w-full ${on ? 'bg-white' : 'bg-transparent'}`} />
                  <div className={`h-5 sm:h-6 w-full ${!on ? 'bg-neutral-600' : 'bg-transparent'}`} />
                </div>
                <span className="font-mono-osd text-[11px] sm:text-xs font-semibold">
                  {on ? 'UP / ON' : 'DN / OFF'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-white/15 pt-4">
          <span className="font-mono-osd text-xs text-white">
            {energized ? energizedLabel : offlineLabel}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="border border-white bg-white px-4 py-2 font-mono-osd text-xs font-semibold text-black hover:bg-neutral-200"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   2B. CRYPT & TOMBSTONE SYMBOL / DATE LOCK MODAL
============================================================================ */
type TombSymbol = 'cross' | 'skull' | 'crescent' | 'lantern';

const TOMB_SYMBOLS: { id: TombSymbol; label: string }[] = [
  { id: 'cross', label: 'Cross' },
  { id: 'skull', label: 'Skull' },
  { id: 'crescent', label: 'Crescent' },
  { id: 'lantern', label: 'Lantern' },
];

const TombSymbolGlyph: React.FC<{ symbol: TombSymbol }> = ({ symbol }) => {
  if (symbol === 'cross') {
    return (
      <svg viewBox="0 0 24 24" className="h-6 w-6 stroke-current fill-none" strokeWidth="2">
        <path d="M12 3v18M6 9h12" />
      </svg>
    );
  }
  if (symbol === 'skull') {
    return (
      <svg viewBox="0 0 24 24" className="h-6 w-6 stroke-current fill-none" strokeWidth="1.8">
        <path d="M6 11a6 6 0 1 1 12 0c0 2.5-1.2 4.2-2.5 5v3h-7v-3C7.2 15.2 6 13.5 6 11z" />
        <circle cx="9.5" cy="11" r="1.2" fill="currentColor" />
        <circle cx="14.5" cy="11" r="1.2" fill="currentColor" />
        <path d="M10.5 19v-2M13.5 19v-2" />
      </svg>
    );
  }
  if (symbol === 'crescent') {
    return (
      <svg viewBox="0 0 24 24" className="h-6 w-6 stroke-current fill-none" strokeWidth="1.8">
        <path d="M15.5 4.5A7.5 7.5 0 1 0 19.5 16a6 6 0 1 1-4-11.5z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 stroke-current fill-none" strokeWidth="1.8">
      <path d="M9 5h6M8 8h8l-1 10H9L8 8zM10 18v2h4v-2" />
      <circle cx="12" cy="13" r="1.5" fill="currentColor" />
    </svg>
  );
};

interface TombLockModalProps {
  hint: string;
  onPlaySound: (kind: UiSoundKind) => void;
  onSolved: () => void;
  onClose: () => void;
}

export const TombLockModal: React.FC<TombLockModalProps> = ({
  hint,
  onPlaySound,
  onSolved,
  onClose,
}) => {
  const [slots, setSlots] = useState<{ symbolIdx: number; digit: number }[]>([
    { symbolIdx: 0, digit: 0 },
    { symbolIdx: 1, digit: 0 },
    { symbolIdx: 2, digit: 0 },
    { symbolIdx: 3, digit: 0 },
  ]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cycleSymbol = (slotIndex: number, delta: number) => {
    onPlaySound('click');
    setErrorMsg(null);
    setSlots((prev) =>
      prev.map((s, idx) =>
        idx === slotIndex
          ? { ...s, symbolIdx: (s.symbolIdx + delta + TOMB_SYMBOLS.length) % TOMB_SYMBOLS.length }
          : s
      )
    );
  };

  const stepDigit = (slotIndex: number, delta: number) => {
    onPlaySound('keypad_beep');
    setErrorMsg(null);
    setSlots((prev) =>
      prev.map((s, idx) => (idx === slotIndex ? { ...s, digit: (s.digit + delta + 10) % 10 } : s))
    );
  };

  const handleSubmit = () => {
    const expected: { id: TombSymbol; digit: number }[] = [
      { id: 'cross', digit: 1 },
      { id: 'skull', digit: 9 },
      { id: 'crescent', digit: 8 },
      { id: 'lantern', digit: 4 },
    ];
    const ok = slots.every(
      (s, i) => TOMB_SYMBOLS[s.symbolIdx].id === expected[i].id && s.digit === expected[i].digit
    );
    if (ok) {
      onSolved();
    } else {
      onPlaySound('locked');
      setErrorMsg('Stone Tumblers Jammed — Check the 4 Graveyard Headstones');
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/90 p-3 sm:p-4 text-[#f2f2f2]">
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto vhs-scroll border border-white/30 bg-[#0b0b0b] p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex items-center justify-between border-b border-white/15 pb-3">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-white shrink-0" />
            <h2 className="font-display text-lg sm:text-xl font-semibold text-white">
              Crypt &amp; Tombstone Symbol Lock
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-white shrink-0"
            aria-label="Close tomb lock"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-neutral-400">{hint}</p>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {slots.map((slot, idx) => {
            const sym = TOMB_SYMBOLS[slot.symbolIdx];
            return (
              <div
                key={idx}
                className="flex flex-col items-center border border-white/25 bg-black p-3 space-y-2.5"
              >
                <div className="font-mono-osd text-[10px] text-neutral-400">SEAL 0{idx + 1}</div>
                <button
                  type="button"
                  onClick={() => cycleSymbol(idx, 1)}
                  className="flex w-full flex-col items-center gap-1 border border-white/25 bg-neutral-950 py-2.5 text-white hover:border-white hover:bg-neutral-900"
                  title="Cycle carved symbol"
                >
                  <TombSymbolGlyph symbol={sym.id} />
                  <span className="font-mono-osd text-[10px] uppercase tracking-wider text-neutral-300">
                    {sym.label}
                  </span>
                </button>

                <div className="flex w-full items-center justify-between border border-white/20 bg-neutral-950">
                  <button
                    type="button"
                    onClick={() => stepDigit(idx, -1)}
                    className="px-2 py-1.5 font-mono-osd text-sm text-neutral-300 hover:bg-neutral-800 hover:text-white"
                    aria-label={`Decrease seal ${idx + 1} digit`}
                  >
                    -
                  </button>
                  <span className="font-mono-osd text-lg font-bold text-white tabular-nums">
                    {slot.digit}
                  </span>
                  <button
                    type="button"
                    onClick={() => stepDigit(idx, 1)}
                    className="px-2 py-1.5 font-mono-osd text-sm text-neutral-300 hover:bg-neutral-800 hover:text-white"
                    aria-label={`Increase seal ${idx + 1} digit`}
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {errorMsg && (
          <div className="border border-white/30 bg-neutral-950 px-3 py-2 text-center font-mono-osd text-xs text-white">
            {errorMsg}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-white/15 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="border border-white/25 px-4 py-2 font-mono-osd text-xs text-neutral-300 hover:border-white hover:text-white"
          >
            Step Back
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 border border-white bg-white px-5 py-2 font-mono-osd text-xs font-semibold text-black hover:bg-neutral-200"
          >
            <Check className="h-3.5 w-3.5" />
            Unbolt South Pier Gate
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   3. PAUSE MODAL
============================================================================ */
interface PauseModalProps {
  isFullscreen: boolean;
  canFullscreen: boolean;
  onToggleFullscreen: () => void;
  onResume: () => void;
  onOpenTapes: () => void;
  onOpenArchive: () => void;
  onOpenSettings: () => void;
  onQuitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  isFullscreen,
  canFullscreen,
  onToggleFullscreen,
  onResume,
  onOpenTapes,
  onOpenArchive,
  onOpenSettings,
  onQuitToTitle,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onResume();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onResume]);

  return (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/85 p-3 sm:p-4 text-[#f2f2f2]">
    <div className="max-h-[92dvh] w-full max-w-sm overflow-y-auto vhs-scroll border border-white/25 bg-[#090909] p-5 sm:p-6 space-y-4">
      <div className="border-b border-white/15 pb-3">
        <div className="font-mono-osd text-xs text-neutral-400">TAPE PAUSED</div>
        <h2 className="font-display text-3xl font-semibold text-white">Blacklake Tape 1986</h2>
      </div>

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="border border-white bg-white px-4 py-2.5 text-sm font-semibold text-black hover:bg-neutral-200"
        >
          Resume Recording
        </button>
        <button
          type="button"
          onClick={onOpenTapes}
          className="inline-flex items-center justify-center gap-2 border border-white/25 bg-black px-4 py-2.5 text-sm text-white hover:border-white"
        >
          <Disc className="h-4 w-4" />
          Camcorder Tape Deck
        </button>
        <button
          type="button"
          onClick={onOpenArchive}
          className="inline-flex items-center justify-center gap-2 border border-white/25 bg-black px-4 py-2.5 text-sm text-white hover:border-white"
        >
          <FileText className="h-4 w-4" />
          Case Notes &amp; Map
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center justify-center gap-2 border border-white/25 bg-black px-4 py-2.5 text-sm text-white hover:border-white"
        >
          <Settings className="h-4 w-4" />
          Settings
        </button>
        {canFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="inline-flex items-center justify-center gap-2 border border-white/25 bg-black px-4 py-2.5 text-sm text-white hover:border-white"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4" />
                Exit Fullscreen
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" />
                Enter Fullscreen
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onQuitToTitle}
          className="border border-white/15 px-4 py-2 text-xs font-mono-osd text-neutral-400 hover:border-white/40 hover:text-white"
        >
          Exit to Title Tape
        </button>
      </div>
    </div>
  </div>
  );
};

/* ============================================================================
   4. SETTINGS MODAL
============================================================================ */
interface SettingsModalProps {
  settings: GameSettings;
  directorsPass: boolean;
  onCalibrationPing: (side: 'left' | 'right' | 'center') => void;
  onRedeemDirectorCode: (code: string) => boolean;
  onDisableDirectorsPass: () => void;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  directorsPass,
  onCalibrationPing,
  onRedeemDirectorCode,
  onDisableDirectorsPass,
  onChange,
  onClose,
}) => {
  const [testedSide, setTestedSide] = useState<string | null>(null);

  const handleTest = (side: 'left' | 'right' | 'center') => {
    onCalibrationPing(side);
    setTestedSide(
      side === 'left'
        ? 'Left channel calibrated'
        : side === 'right'
          ? 'Right channel calibrated'
          : 'Center depth calibrated'
    );
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/88 p-4 text-[#f2f2f2]">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto vhs-scroll border border-white/25 bg-[#0a0a0a] p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-white/15 pb-3">
          <h2 className="font-display text-2xl font-semibold text-white">Camcorder Settings</h2>
          <button type="button" onClick={onClose} className="text-neutral-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div className="space-y-2 border-b border-white/10 pb-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono-osd text-xs">
              <span className="text-white">Difficulty Mode</span>
              <span className="text-neutral-300">
                {DIFFICULTY_CONFIG[settings.difficulty].shortDesc}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Difficulty Mode">
              {DIFFICULTY_ORDER.map((mode) => {
                const cfg = DIFFICULTY_CONFIG[mode];
                const active = settings.difficulty === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChange({ ...settings, difficulty: mode })}
                    className={`border px-2.5 py-2 font-mono-osd text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                      active
                        ? 'border-white bg-white font-semibold text-black'
                        : 'border-white/25 bg-black text-neutral-300 hover:border-white/60 hover:text-white'
                    }`}
                  >
                    {cfg.label} ({cfg.batteryDrainMult.toFixed(1)}x)
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 border-b border-white/10 pb-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono-osd text-xs">
              <span className="text-white">On-Screen Touch Controls</span>
              <span className="text-neutral-400">
                {settings.touchControls === 'auto'
                  ? 'Automatic on touch devices'
                  : settings.touchControls === 'on'
                    ? 'Always visible'
                    : 'Hidden'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="On-Screen Touch Controls">
              {TOUCH_MODE_ORDER.map((mode) => {
                const active = settings.touchControls === mode;
                const label = mode === 'auto' ? 'Auto' : mode === 'on' ? 'Always On' : 'Off';
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChange({ ...settings, touchControls: mode })}
                    className={`border px-2.5 py-2 font-mono-osd text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                      active
                        ? 'border-white bg-white font-semibold text-black'
                        : 'border-white/25 bg-black text-neutral-300 hover:border-white/60 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block space-y-1.5">
            <div className="flex justify-between font-mono-osd text-xs">
              <span>Master Volume</span>
              <span>{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(e) => onChange({ ...settings, masterVolume: Number(e.target.value) })}
              className="w-full accent-white"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between font-mono-osd text-xs">
              <span>Look Sensitivity</span>
              <span>{settings.mouseSensitivity.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min={0.4}
              max={2.2}
              step={0.1}
              value={settings.mouseSensitivity}
              onChange={(e) => onChange({ ...settings, mouseSensitivity: Number(e.target.value) })}
              className="w-full accent-white"
            />
          </label>

          <label
            className={`block space-y-1.5 ${
              directorsPass && settings.rawVisuals ? 'opacity-45' : ''
            }`}
          >
            <div className="flex justify-between font-mono-osd text-xs">
              <span>
                VHS Magnetic Grain
                {directorsPass && settings.rawVisuals ? ' (Off in Raw Mode)' : ''}
              </span>
              <span>{Math.round(settings.vhsGrain * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.2}
              max={1.4}
              step={0.05}
              disabled={directorsPass && settings.rawVisuals}
              value={settings.vhsGrain}
              onChange={(e) => onChange({ ...settings, vhsGrain: Number(e.target.value) })}
              className="w-full accent-white disabled:cursor-not-allowed"
            />
          </label>

          <label
            className={`flex items-center justify-between border-t border-white/10 pt-3 ${
              directorsPass && settings.rawVisuals ? 'opacity-45' : ''
            }`}
          >
            <div>
              <div className="text-sm font-medium text-white">Reduced Flash &amp; Camera Jolt</div>
              <div className="text-xs text-neutral-400">
                Disables rapid strobe flashes during jumpscare spikes
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.reducedFlash}
              disabled={directorsPass && settings.rawVisuals}
              onChange={(e) => onChange({ ...settings, reducedFlash: e.target.checked })}
              className="h-4 w-4 accent-white"
            />
          </label>

          {directorsPass && (
            <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  <span>Raw Realistic Visuals</span>
                  <span className="border border-white/25 px-1.5 py-0.5 font-mono-osd text-[10px] text-neutral-300">
                    DIR PASS
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-neutral-400">
                  Disables VHS filter, scanlines, lens distortion, glitch tears &amp; HUD overlays for crisp full-color 3D
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.rawVisuals}
                onClick={() => onChange({ ...settings, rawVisuals: !settings.rawVisuals })}
                className={`border px-3 py-1.5 font-mono-osd text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                  settings.rawVisuals
                    ? 'border-white bg-white font-semibold text-black hover:bg-neutral-200'
                    : 'border-white/30 bg-black text-neutral-200 hover:border-white hover:text-white'
                }`}
              >
                {settings.rawVisuals ? 'ON · RAW' : 'OFF · VHS'}
              </button>
            </div>
          )}

          <div className="space-y-2.5 border-t border-white/10 pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-white">
                <Headphones className="h-4 w-4 text-neutral-200 shrink-0" />
                <span>Binaural 3D Audio · Headphones Recommended</span>
              </div>
              <span className="font-mono-osd text-[10px] text-neutral-400">HRTF STEREO</span>
            </div>
            <p className="text-xs leading-relaxed text-neutral-400">
              Footsteps, door slams, and whispers pan in 3D around your head. Calibrate both ear
              channels before recording.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleTest('left')}
                className="inline-flex min-h-[36px] items-center gap-1.5 border border-white/25 bg-black px-3 py-1.5 font-mono-osd text-xs text-neutral-200 hover:border-white hover:bg-neutral-900 whitespace-nowrap shrink-0"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Test Left
              </button>
              <button
                type="button"
                onClick={() => handleTest('center')}
                className="inline-flex min-h-[36px] items-center gap-1.5 border border-white/25 bg-black px-3 py-1.5 font-mono-osd text-xs text-neutral-200 hover:border-white hover:bg-neutral-900 whitespace-nowrap shrink-0"
              >
                Test Center
              </button>
              <button
                type="button"
                onClick={() => handleTest('right')}
                className="inline-flex min-h-[36px] items-center gap-1.5 border border-white/25 bg-black px-3 py-1.5 font-mono-osd text-xs text-neutral-200 hover:border-white hover:bg-neutral-900 whitespace-nowrap shrink-0"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Test Right
              </button>
              {testedSide && (
                <span className="font-mono-osd text-[11px] text-white">{testedSide}</span>
              )}
            </div>
          </div>

          <div className="border-t border-white/10 pt-3">
            <DirectorsPassBox
              active={directorsPass}
              onRedeemCode={onRedeemDirectorCode}
              onDisable={onDisableDirectorsPass}
            />
          </div>
        </div>

        <div className="flex justify-end border-t border-white/15 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="border border-white bg-white px-5 py-2 font-mono-osd text-xs font-semibold text-black hover:bg-neutral-200"
          >
            Save &amp; Close
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   5. ENDING MODAL (ARCHIVAL POLICE REPORT EPILOGUE)
============================================================================ */
interface EndingModalProps {
  endingId: EndingId;
  tapesFound: number;
  notesFound: number;
  tasksCompleted: number;
  timeSeconds: number;
  scaresEndured: number;
  mutantDead: boolean;
  onRestart: () => void;
  onExitToTitle: () => void;
}

export const EndingModal: React.FC<EndingModalProps> = ({
  endingId,
  tapesFound,
  notesFound,
  tasksCompleted,
  timeSeconds,
  scaresEndured,
  mutantDead,
  onRestart,
  onExitToTitle,
}) => {
  const mins = Math.floor(timeSeconds / 60);
  const secs = String(timeSeconds % 60).padStart(2, '0');
  const ending = ENDINGS[endingId];
  const isWitness = endingId === 'witness';
  const allTapesCollected = tapesFound >= TAPES.length;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/95 p-3 sm:p-6 text-[#f2f2f2]">
      <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto vhs-scroll border border-white/30 bg-[#080808] p-5 sm:p-8 space-y-5 sm:space-y-6">
        <div className="font-mono-osd text-xs tracking-widest text-neutral-400">
          {ending.code} // {ending.label.toUpperCase()}
        </div>
        <h2 className="font-display text-3xl font-semibold text-white sm:text-4xl md:text-5xl">
          {ending.title}
        </h2>
        <p className="text-sm leading-relaxed text-neutral-300">
          {ending.epilogue}
        </p>

        {isWitness && (
          <div className="border border-white/25 bg-black p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2.5 font-mono-osd text-[11px] tracking-wider text-neutral-300">
              <span>STATE BUREAU ARCHIVAL DOSSIER · CASE #BL-1986-0803</span>
              <span className="text-white">EVIDENCE VERIFIED ({tapesFound}/{TAPES.length} REELS)</span>
            </div>

            <div className="space-y-2 text-xs leading-relaxed text-neutral-300">
              <p>
                <span className="font-mono-osd text-white">OFFICIAL INQUIRY &amp; RAID:</span>{' '}
                Officer Matthew Riverston surrendered the dubbed Incident 408 master recording and
                recovered VHS reels at 06:14 hrs. A joint state task force raided Blacklake Island at
                dawn, seizing Dr. E. Mercer’s sealed chemical compound ledgers from 1981–1985 and
                indicting surviving administrative directors for unlawful human experimentation.
              </p>
              <p>
                <span className="font-mono-osd text-white">SPECIMEN #408 DISPOSITION:</span>{' '}
                {mutantDead
                  ? 'Forensic teams recovered the deceased body of Subject #408 from the flooded south storm culvert—confirming lethal .38 Special wounds, severe chemical necrosis, and years of forced compound injections.'
                  : 'Containment sweeps sealed the flooded storm culvert pending deep-tunnel clearance.'}
              </p>
            </div>

            <div className="border-t border-white/15 pt-3 space-y-2">
              <div className="font-mono-osd text-[11px] tracking-wider text-neutral-400">
                ORIGINAL INVESTIGATION TEAM — FINAL FATE ROSTER (JULY 13, 1986)
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 font-mono-osd text-[11px]">
                <div className="border border-white/15 bg-[#0b0b0b] p-2.5">
                  <div className="text-white font-semibold">MARK FROST · TEAM LEADER</div>
                  <div className="mt-0.5 text-neutral-400">
                    Deceased — ambushed by Subject #408 during final regroup sweep.
                  </div>
                </div>
                <div className="border border-white/15 bg-[#0b0b0b] p-2.5">
                  <div className="text-white font-semibold">JANE AURELIA · INVESTIGATOR</div>
                  <div className="mt-0.5 text-neutral-400">
                    Deceased — last recorded on Tape 06 fleeing sub-basement after finding Mark.
                  </div>
                </div>
                <div className="border border-white/15 bg-[#0b0b0b] p-2.5">
                  <div className="text-white font-semibold">CHARLES BARON · INVESTIGATOR</div>
                  <div className="mt-0.5 text-neutral-400">
                    Deceased — cut off with Luke in North Sector; radio &amp; camcorder dropped.
                  </div>
                </div>
                <div className="border border-white/15 bg-[#0b0b0b] p-2.5">
                  <div className="text-white font-semibold">LUKE THOMAS · INVESTIGATOR</div>
                  <div className="mt-0.5 text-neutral-400">
                    Deceased — vanished alongside Charles in Detention / Sub-Basement sector.
                  </div>
                </div>
              </div>
            </div>

            {allTapesCollected ? (
              <div className="border border-white/40 bg-[#0d0d0d] p-3 font-mono-osd text-[11px] leading-relaxed text-neutral-200">
                <div className="font-semibold text-white">
                  {TAPES.length}/{TAPES.length} COMPLETE REEL ADDENDUM — FULL CONVICTION UNLOCKED
                </div>
                <p className="mt-1 text-neutral-300">
                  With all {TAPES.length} camcorder tapes recovered intact, prosecutors matched every timestamped
                  voice, crypt seal, Second Floor compound log, and sub-basement reel—securing permanent closure of the
                  Blacklake Foundation and full posthumous honors for Frost, Aurelia, Baron, and Thomas.
                </p>
              </div>
            ) : (
              <div className="border border-white/15 bg-[#0a0a0a] p-2.5 font-mono-osd text-[11px] text-neutral-400">
                COLLECT ALL {TAPES.length}/{TAPES.length} TAPES TO UNLOCK THE FULL FORENSIC CONVICTION ADDENDUM ({tapesFound}/{TAPES.length} RECOVERED).
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 border-y border-white/15 py-4 font-mono-osd sm:grid-cols-5">
          <div>
            <div className="text-[11px] text-neutral-400">Reels Found</div>
            <div className="mt-1 text-lg text-white tabular-nums">{tapesFound} / {TAPES.length}</div>
          </div>
          <div>
            <div className="text-[11px] text-neutral-400">Records</div>
            <div className="mt-1 text-lg text-white tabular-nums">{notesFound} / {NOTES.length}</div>
          </div>
          <div>
            <div className="text-[11px] text-neutral-400">Tasks Cleared</div>
            <div className="mt-1 text-lg text-white tabular-nums">{tasksCompleted}</div>
          </div>
          <div>
            <div className="text-[11px] text-neutral-400">Tape Duration</div>
            <div className="mt-1 text-lg text-white tabular-nums">
              {mins}:{secs}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-neutral-400">Encounters</div>
            <div className="mt-1 text-lg text-white tabular-nums">{scaresEndured}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-2 border border-white bg-white px-5 py-2.5 text-xs font-semibold text-black hover:bg-neutral-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Record Again
          </button>
          <button
            type="button"
            onClick={onExitToTitle}
            className="border border-white/25 px-5 py-2.5 text-xs font-mono-osd text-neutral-200 hover:border-white"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   6. DEATH / SIGNAL LOST MODAL
============================================================================ */
interface DeathModalProps {
  reason: string;
  fromOverloadTimeout: boolean;
  fromMutantKill?: boolean;
  onRetry: () => void;
  onExitToTitle: () => void;
}

export const DeathModal: React.FC<DeathModalProps> = ({
  reason,
  fromOverloadTimeout,
  fromMutantKill = false,
  onRetry,
  onExitToTitle,
}) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/95 p-3 sm:p-6 text-[#f2f2f2]">
    <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto vhs-scroll border border-white/35 bg-[#080808] p-5 sm:p-8 space-y-5 sm:space-y-6">
      <div className="font-mono-osd text-xs tracking-widest text-neutral-400">
        {fromMutantKill
          ? 'SUBJECT #408 // RUN TERMINATED — FULL RESET'
          : fromOverloadTimeout
            ? 'CASSETTE JAM // BREACH FAILURE'
            : 'TAPE SEVERED // SUBJECT CAUGHT'}
      </div>
      <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">Signal Terminated</h2>
      <p className="text-sm leading-relaxed text-neutral-300">{reason}</p>

      <div className="border-y border-white/15 py-3 font-mono-osd text-xs text-neutral-400">
        {fromMutantKill
          ? 'Tip: Listen for Subject #408’s escalating breathing and wet scrapes. When it crouches and shrieks, sidestep or sprint perpendicular out of its lunge lane, burn it with light [F/T], mask scent [C], or fire your .38 [G].'
          : 'Tip: Aim directly at the jammed North Projection Screen to record Incident 408, keep your .38 loaded [X] to drive Subject #408 back in CCTV & finish it in the Storm Sewer, and use deodorant [C] or lit rooms to evade it in the dark.'}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 border border-white bg-white px-5 py-2.5 text-xs font-semibold text-black hover:bg-neutral-200"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {fromMutantKill ? 'Restart Run (Gatehouse)' : 'Retry Checkpoint'}
        </button>
        <button
          type="button"
          onClick={onExitToTitle}
          className="border border-white/25 px-5 py-2.5 text-xs font-mono-osd text-neutral-200 hover:border-white"
        >
          Return to Title
        </button>
      </div>
    </div>
  </div>
);

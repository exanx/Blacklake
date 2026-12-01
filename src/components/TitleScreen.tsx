import React from 'react';
import { Maximize2, Minimize2, Play, RotateCcw, Settings } from 'lucide-react';
import { DIFFICULTY_CONFIG, DIFFICULTY_ORDER } from '../game/storyData';
import { DifficultyMode } from '../game/types';

interface TitleScreenProps {
  hasSave: boolean;
  difficulty: DifficultyMode;
  isFullscreen: boolean;
  canFullscreen: boolean;
  onToggleFullscreen: () => void;
  onSelectDifficulty: (mode: DifficultyMode) => void;
  onStartNew: () => void;
  onResume: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  difficulty,
  isFullscreen,
  canFullscreen,
  onToggleFullscreen,
  onSelectDifficulty,
  onStartNew,
  onResume,
  onOpenSettings,
}) => {
  return (
    <div
      className="fixed inset-0 z-20 flex h-[100dvh] w-[100dvw] flex-col justify-between gap-4 overflow-y-auto overflow-x-hidden overscroll-contain vhs-scroll p-3.5 sm:p-6 lg:px-10 lg:py-7 text-[#f2f2f2]"
      style={{
        backgroundImage:
          'linear-gradient(90deg, rgba(5,5,5,0.92) 0%, rgba(5,5,5,0.72) 48%, rgba(5,5,5,0.22) 100%), repeating-linear-gradient(to bottom, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 3px)',
      }}
    >
      {/* Viewfinder outer corner framing brackets */}
      <div className="pointer-events-none fixed inset-2.5 sm:inset-5">
        <div className="absolute left-0 top-0 h-5 w-5 sm:h-6 sm:w-6 border-l-2 border-t-2 border-white/45" />
        <div className="absolute right-0 top-0 h-5 w-5 sm:h-6 sm:w-6 border-r-2 border-t-2 border-white/45" />
        <div className="absolute bottom-0 left-0 h-5 w-5 sm:h-6 sm:w-6 border-b-2 border-l-2 border-white/45" />
        <div className="absolute bottom-0 right-0 h-5 w-5 sm:h-6 sm:w-6 border-b-2 border-r-2 border-white/45" />
      </div>

      {/* Top Camcorder Standby Bar */}
      <div className="relative flex flex-wrap items-center justify-between gap-2.5 border-b border-white/20 px-1 pb-3">
        <div className="min-w-0 space-y-0.5 font-mono-osd">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] sm:text-xs tracking-widest text-white">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="inline-block h-2 w-2 bg-white" aria-hidden="true" />
              STBY
            </span>
            <span className="text-neutral-500">|</span>
            <span>AUG 03 1986 · CAM-A</span>
            <span className="hidden text-neutral-500 sm:inline">|</span>
            <span className="hidden text-neutral-300 sm:inline">SP · MONOCHROME</span>
          </div>
          <div className="truncate text-[10px] sm:text-[11px] tracking-wider text-neutral-400">
            BLACKLAKE ISLAND DISPATCH · OFFICER MATTHEW RIVERSTON
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 border border-white/30 bg-black/80 px-3 py-1.5 font-mono-osd text-[11px] sm:text-xs text-neutral-200 transition-colors hover:border-white hover:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap shrink-0"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  Exit Fullscreen
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  Fullscreen
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 border border-white/30 bg-black/80 px-3.5 py-1.5 font-mono-osd text-[11px] sm:text-xs text-neutral-200 transition-colors hover:border-white hover:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap shrink-0"
          >
            <Settings className="h-3.5 w-3.5" />
            Settings
          </button>
        </div>
      </div>

      {/* Main Responsive Two-Column Layout */}
      <div className="relative mx-auto my-auto grid w-full max-w-6xl grid-cols-1 items-center gap-6 px-1 lg:grid-cols-12 lg:gap-8">
        {/* Left Column: Title, Premise & Primary Play CTAs */}
        <div className="space-y-5 lg:col-span-7">
          <div className="space-y-2.5">
            <div className="font-mono-osd text-[11px] sm:text-xs tracking-[0.2em] text-neutral-400 uppercase">
              Case File 86-0803 · Officer Matthew Riverston
            </div>
            <h1
              className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl xl:text-6xl"
              style={{ textWrap: 'balance' }}
            >
              Blacklake Tape 1986
            </h1>
            <p className="max-w-lg text-xs leading-relaxed text-neutral-300 sm:text-sm">
              On July 13, 1986, investigators Mark Frost, Jane Aurelia, Charles Baron, and Luke
              Thomas vanished inside abandoned Blacklake Sanatorium—shuttered in 1985 after alleged
              illegal 1981 experiments. Three weeks later, Officer Matthew Riverston lands with a
              .38 revolver and a video camera to document the island and recover their lost tapes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartNew}
              className="inline-flex min-h-[44px] items-center gap-2 border border-white bg-white px-5 py-2.5 font-mono-osd text-xs sm:text-sm font-semibold text-black transition-colors hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4 fill-current" />
              Insert Blank Tape &amp; Play
            </button>

            {hasSave && (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex min-h-[44px] items-center gap-2 border border-white/40 bg-black/85 px-5 py-2.5 font-mono-osd text-xs sm:text-sm font-medium text-white transition-colors hover:border-white hover:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                Resume Saved Tape
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Difficulty Mode & Field Brief */}
        <div className="space-y-3.5 lg:col-span-5">
          {/* Difficulty Mode Selector */}
          <div className="border border-white/25 bg-black/85 p-3.5 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="font-mono-osd text-xs font-medium tracking-wider text-white">
                Difficulty Mode
              </span>
              <span className="font-mono-osd text-[11px] text-neutral-300">
                {DIFFICULTY_CONFIG[difficulty].shortDesc}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Difficulty Mode">
              {DIFFICULTY_ORDER.map((mode) => {
                const cfg = DIFFICULTY_CONFIG[mode];
                const active = difficulty === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onSelectDifficulty(mode)}
                    className={`min-h-[38px] border px-1.5 sm:px-3 py-1.5 font-mono-osd text-[11px] sm:text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                      active
                        ? 'border-white bg-white font-semibold text-black'
                        : 'border-white/25 bg-neutral-950 text-neutral-300 hover:border-white/60 hover:text-white'
                    }`}
                  >
                    {cfg.label} ({cfg.batteryDrainMult.toFixed(1)}x)
                  </button>
                );
              })}
            </div>
          </div>

          {/* Concise Field Rig Summary */}
          <div className="border border-white/20 bg-black/80 p-3.5 sm:p-4 space-y-2 text-xs text-neutral-300">
            <div className="font-mono-osd text-[11px] tracking-wider text-white uppercase">
              Field Camcorder &amp; Service Rig
            </div>
            <p className="leading-relaxed text-neutral-400">
              Unlit rooms indoors drain sanity in darkness. Flip wall switches, manage your halogen
              lamp (F), conserve scarce .38 rounds (G fire / X reload) to stagger threats, search
              the enclosed backyard for a heavy torch (Q) and chapel crucifix, and tune audio in
              Settings.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Camcorder Controls Legend */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-white/20 px-1 pt-3 font-mono-osd text-[11px] sm:text-xs text-neutral-400">
        <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1">
          <span>WASD: Move</span>
          <span aria-hidden="true">·</span>
          <span>Mouse / Touch: Look</span>
          <span aria-hidden="true">·</span>
          <span>E / Tap: Interact</span>
          <span aria-hidden="true">·</span>
          <span>G / X: .38 &amp; Load</span>
          <span aria-hidden="true">·</span>
          <span>F: Lamp</span>
          <span aria-hidden="true">·</span>
          <span>Q: Torch</span>
          <span aria-hidden="true">·</span>
          <span>N: IR</span>
          <span aria-hidden="true">·</span>
          <span>T: Tapes</span>
          <span aria-hidden="true">·</span>
          <span>J: Notes</span>
          <span aria-hidden="true">·</span>
          <span>H: Menu</span>
        </div>
        <span className="text-neutral-500 whitespace-nowrap">10 AREAS · 2 ENDINGS</span>
      </div>
    </div>
  );
};

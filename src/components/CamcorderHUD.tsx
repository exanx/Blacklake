import React, { useEffect, useState } from 'react';
import {
  Activity,
  Battery,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Disc,
  Eye,
  FileText,
  Flashlight,
  Maximize2,
  Menu,
  Minimize2,
  Pause,
  Shield,
  Sun,
  Wind,
  Wrench,
} from 'lucide-react';
import { DIFFICULTY_CONFIG, NOTES, REQUIRED_TAPES_FOR_GOOD_ENDING, TAPES } from '../game/storyData';
import { HudSnapshot } from '../game/types';

interface CamcorderHUDProps {
  hud: HudSnapshot;
  showTouchControls: boolean;
  isFullscreen: boolean;
  canFullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenTapes: () => void;
  onOpenArchive: () => void;
  onPause: () => void;
  onReloadBattery: () => void;
  onLockPointer: () => void;
  onSkipPrologue: () => void;
  onNextOnboardingTip: () => void;
  onDismissOnboardingTip: () => void;
}

function formatTapeCounter(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export const CamcorderHUD: React.FC<CamcorderHUDProps> = ({
  hud,
  showTouchControls,
  isFullscreen,
  canFullscreen,
  onToggleFullscreen,
  onOpenTapes,
  onOpenArchive,
  onPause,
  onReloadBattery,
  onLockPointer,
  onSkipPrologue,
  onNextOnboardingTip,
  onDismissOnboardingTip,
}) => {
  const [sideMenuOpen, setSideMenuOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (hud.prologueActive || hud.isPaused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyH') {
        setSideMenuOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.prologueActive, hud.isPaused]);

  const segments = 5;
  const filledBattery = Math.ceil((hud.battery / 100) * segments);
  const filledSanity = Math.ceil((hud.sanity / 100) * segments);
  const sanityStateLabel =
    hud.sanity >= 70
      ? 'STEADY'
      : hud.sanity >= 45
        ? 'SHAKEN'
        : hud.sanity >= 25
          ? 'FRACTURED'
          : hud.sanity >= 12
            ? 'HALLUCINATING'
            : 'PANIC';

  const rawVisuals = hud.directorsPass && hud.rawVisuals;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex h-[100dvh] w-[100dvw] flex-col justify-between overflow-hidden p-2.5 sm:p-4 md:p-6 text-[#f2f2f2]">
      {/* Viewfinder outer corner framing brackets */}
      {!rawVisuals && (
        <div className="pointer-events-none fixed inset-2 sm:inset-4 md:inset-6">
          <div className="absolute left-0 top-0 h-5 w-5 sm:h-6 sm:w-6 border-l-2 border-t-2 border-white/45" />
          <div className="absolute right-0 top-0 h-5 w-5 sm:h-6 sm:w-6 border-r-2 border-t-2 border-white/45" />
          <div className="absolute bottom-0 left-0 h-5 w-5 sm:h-6 sm:w-6 border-b-2 border-l-2 border-white/45" />
          <div className="absolute bottom-0 right-0 h-5 w-5 sm:h-6 sm:w-6 border-b-2 border-r-2 border-white/45" />
        </div>
      )}

      {/* Top HUD Stack (Minimal Corner Viewfinder + Urgent Top-Edge Alerts) */}
      <div className="flex flex-col gap-1.5">
        {rawVisuals && showTouchControls && !hud.prologueActive && (
          <div
            className="pointer-events-auto flex justify-end px-1 pt-0.5"
            onTouchStart={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause and Settings"
              className="inline-flex min-h-[36px] items-center gap-1.5 border border-white/25 bg-black/55 px-2.5 py-1 font-mono-osd text-[11px] text-neutral-100 hover:border-white hover:text-white"
            >
              <Pause className="h-3.5 w-3.5 shrink-0" />
              <span>Menu</span>
            </button>
          </div>
        )}

        {/* Top Viewfinder Bar */}
        {!rawVisuals && (
        <div className="flex items-start justify-between gap-2 sm:gap-4 px-1 pt-0.5 sm:px-2 sm:pt-1">
          {/* Top-Left: Minimal REC + Zone + Collapsible Side Drawer */}
          <div className="min-w-0 flex-1 space-y-1">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 sm:gap-3 font-mono-osd text-xs sm:text-sm tracking-wider text-white">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span className="inline-block h-2 w-2 sm:h-2.5 sm:w-2.5 bg-white" aria-hidden="true" />
                  REC
                </span>
                <span className="text-neutral-400">·</span>
                <span className="tabular-nums">{formatTapeCounter(hud.elapsedTapeSeconds)}</span>
                <span className="text-neutral-400">·</span>
                <span className="tabular-nums">{hud.zoomLevel.toFixed(1)}x</span>
              </div>
              <div className="font-mono-osd text-[10px] sm:text-xs leading-tight text-neutral-300 break-words">
                AUG 03 1986 · {hud.zoneTitle} · {DIFFICULTY_CONFIG[hud.difficulty].label.toUpperCase()}
              </div>
            </div>

            {!hud.prologueActive && (
              <div
                className="pointer-events-auto relative inline-block pt-0.5"
                onTouchStart={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  aria-expanded={sideMenuOpen}
                  onClick={() => setSideMenuOpen((prev) => !prev)}
                  className={`inline-flex min-h-[36px] sm:min-h-[34px] items-center gap-1.5 border px-2.5 py-1 font-mono-osd text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                    sideMenuOpen
                      ? 'border-white bg-black/92 text-white'
                      : 'border-white/30 bg-black/75 text-neutral-200 hover:border-white hover:text-white'
                  }`}
                >
                  <Menu className="h-3.5 w-3.5 shrink-0" />
                  <span className="tabular-nums">
                    Menu · {hud.collectedTapesCount}/{TAPES.length}
                  </span>
                  {!showTouchControls && <span className="hidden sm:inline text-neutral-400">[H]</span>}
                  {sideMenuOpen ? (
                    <ChevronDown className="h-3 w-3 shrink-0 text-neutral-300" />
                  ) : (
                    <ChevronRight className="h-3 w-3 shrink-0 text-neutral-400" />
                  )}
                </button>

                {sideMenuOpen && (
                  <div
                    className="absolute left-0 top-full z-30 mt-1.5 w-[248px] sm:w-[276px] max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-7.5rem)] overflow-y-auto vhs-scroll border border-white/30 bg-black/90 p-2.5 sm:p-3 space-y-2.5 shadow-lg"
                    onTouchStart={(e) => e.stopPropagation()}
                  >
                    {/* Small Plain-Text Objective Readout */}
                    <div className="space-y-0.5 text-left font-mono-osd">
                      <div className="text-[10px] tracking-wider text-neutral-400 tabular-nums">
                        Objective · {hud.collectedTapesCount}/{TAPES.length} tapes ({REQUIRED_TAPES_FOR_GOOD_ENDING}+ to escape)
                      </div>
                      <p className="text-[11px] sm:text-xs leading-snug text-white">
                        {hud.objectiveWhisper || 'Explore the area and recover the missing tapes.'}
                      </p>
                    </div>

                    {/* Utility Controls (Tapes, Notes, Cell, Fullscreen, Pause) */}
                    <div className="flex flex-col gap-1.5 border-t border-white/15 pt-2 font-mono-osd text-[11px] sm:text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setSideMenuOpen(false);
                          onOpenTapes();
                        }}
                        className="flex min-h-[38px] sm:min-h-[34px] w-full items-center justify-between gap-2 border border-white/25 bg-black/70 px-2.5 py-1 text-neutral-200 transition-colors hover:border-white hover:text-white whitespace-nowrap"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Disc className="h-3.5 w-3.5 shrink-0" />
                          Tapes
                        </span>
                        <span className="tabular-nums text-neutral-400">
                          {hud.collectedTapesCount}/{TAPES.length}
                          {!showTouchControls ? ' [T]' : ''}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSideMenuOpen(false);
                          onOpenArchive();
                        }}
                        className="flex min-h-[38px] sm:min-h-[34px] w-full items-center justify-between gap-2 border border-white/25 bg-black/70 px-2.5 py-1 text-neutral-200 transition-colors hover:border-white hover:text-white whitespace-nowrap"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 shrink-0" />
                          Notes
                        </span>
                        <span className="tabular-nums text-neutral-400">
                          {hud.collectedNotesCount}/{NOTES.length}
                          {!showTouchControls ? ' [J]' : ''}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={onReloadBattery}
                        disabled={hud.isReloadingBattery || (hud.spareCells <= 0 && !hud.directorsPass)}
                        className="flex min-h-[38px] sm:min-h-[34px] w-full items-center justify-between gap-2 border border-white/25 bg-black/70 px-2.5 py-1 text-neutral-200 transition-colors hover:border-white hover:text-white disabled:opacity-45 whitespace-nowrap"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Battery className="h-3.5 w-3.5 shrink-0" />
                          {hud.isReloadingBattery ? 'Swapping Cell...' : 'Reload Cell'}
                        </span>
                        <span className="tabular-nums text-neutral-400">
                          {hud.directorsPass ? 'INF' : `${hud.spareCells}`}
                          {!showTouchControls ? ' [R]' : ''}
                        </span>
                      </button>

                      {canFullscreen && (
                        <button
                          type="button"
                          onClick={onToggleFullscreen}
                          className="flex min-h-[38px] sm:min-h-[34px] w-full items-center justify-between gap-2 border border-white/25 bg-black/70 px-2.5 py-1 text-neutral-200 transition-colors hover:border-white hover:text-white whitespace-nowrap"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {isFullscreen ? (
                              <Minimize2 className="h-3.5 w-3.5 shrink-0" />
                            ) : (
                              <Maximize2 className="h-3.5 w-3.5 shrink-0" />
                            )}
                            {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setSideMenuOpen(false);
                          onPause();
                        }}
                        className="flex min-h-[38px] sm:min-h-[34px] w-full items-center justify-between gap-2 border border-white/25 bg-black/70 px-2.5 py-1 text-neutral-200 transition-colors hover:border-white hover:text-white whitespace-nowrap"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Pause className="h-3.5 w-3.5 shrink-0" />
                          Pause
                        </span>
                        {!showTouchControls && <span className="text-neutral-400">[Esc]</span>}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Top-Right: Minimal Camera Mode, Battery & Sanity/Pulse */}
          <div className="flex shrink-0 flex-col items-end gap-1 sm:gap-1.5 font-mono-osd text-[10px] sm:text-xs">
            <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-3">
              {hud.directorsPass && (
                <>
                  <span className="text-white">DIR PASS</span>
                  <span className="text-neutral-500">/</span>
                </>
              )}
              <span className="inline-flex items-center gap-1 text-neutral-200">
                <Flashlight className="h-3.5 w-3.5" />
                {hud.flashlightOn ? 'LAMP ON' : 'LAMP OFF'}
              </span>
              {hud.hasHeavyTorch && (
                <>
                  <span className="text-neutral-500">/</span>
                  <span className={`inline-flex items-center gap-1 ${hud.heavyTorchOn ? 'text-white font-semibold' : 'text-neutral-400'}`}>
                    <Sun className="h-3.5 w-3.5" />
                    {hud.heavyTorchOn ? 'TORCH ON' : 'TORCH OFF'}
                  </span>
                </>
              )}
              {hud.hasCrucifix && (
                <>
                  <span className="text-neutral-500">/</span>
                  <span className="inline-flex items-center gap-1 text-white">
                    <Shield className="h-3.5 w-3.5" />
                    CRUCIFIX
                  </span>
                </>
              )}
              {hud.hasCrowbar && (
                <>
                  <span className="text-neutral-500">/</span>
                  <span className="inline-flex items-center gap-1 text-white">
                    <Wrench className="h-3.5 w-3.5" />
                    CROWBAR
                  </span>
                </>
              )}
              <span className="text-neutral-500">/</span>
              <span className={`inline-flex items-center gap-1 ${hud.irUnlocked ? 'text-neutral-200' : 'text-neutral-500'}`}>
                <Eye className="h-3.5 w-3.5" />
                {!hud.irUnlocked ? 'IR LOCKED' : hud.nightVisionOn ? 'IR GAIN ON' : 'IR OFF'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Battery className="h-4 w-4 text-neutral-300" />
              <div className="flex items-center gap-0.5 border border-white/45 p-0.5">
                {Array.from({ length: segments }).map((_, idx) => {
                  const segFill = hud.isReloadingBattery
                    ? Math.max(0, Math.min(1, (hud.battery / 100) * segments - idx))
                    : idx < filledBattery
                      ? 1
                      : 0;
                  return (
                    <div key={idx} className="relative h-2.5 w-3 bg-white/15 overflow-hidden">
                      <div
                        className="h-full bg-white transition-[width] duration-75"
                        style={{ width: `${Math.round(segFill * 100)}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <span className="w-9 text-right text-white tabular-nums">
                {hud.directorsPass ? 'INF' : `${hud.battery}%`}
              </span>
              <span className="text-neutral-400">
                {hud.directorsPass
                  ? '(pass)'
                  : hud.isReloadingBattery
                    ? '(swapping)'
                    : `(${hud.spareCells} cells)`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-neutral-300" />
              <div className="flex items-center gap-0.5 border border-white/45 p-0.5">
                {Array.from({ length: segments }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-2.5 w-3 ${idx < filledSanity ? 'bg-white' : 'bg-white/15'}`}
                  />
                ))}
              </div>
              <span className="w-9 text-right text-white tabular-nums">{hud.sanity}%</span>
              <span className="text-neutral-400">
                ({hud.directorsPass ? 'CALM' : sanityStateLabel})
              </span>
            </div>

            <div className="flex items-center gap-2 text-neutral-200">
              <Crosshair className="h-3.5 w-3.5 text-neutral-300" />
              <span className="tabular-nums text-white">
                .38 {hud.directorsPass ? 'INF' : `${hud.revolverAmmo}/${hud.revolverMax}`}
              </span>
              <span className="tabular-nums text-neutral-400">
                {hud.directorsPass
                  ? '(pass)'
                  : hud.isReloadingRevolver
                    ? '(reloading)'
                    : `(+${hud.revolverReserve} rds)`}
              </span>
              {!showTouchControls && (
                <span className="hidden sm:inline text-neutral-500">[G/X]</span>
              )}
            </div>

            <div className="flex items-center gap-2 text-neutral-200">
              <Wind className="h-3.5 w-3.5 text-neutral-300" />
              <span className="tabular-nums text-white">
                DEOD {hud.directorsPass ? 'INF' : hud.deodorantSprays}
              </span>
              {hud.scentMaskTimer > 0 && (
                <span className="tabular-nums font-semibold text-white">
                  MASK {hud.scentMaskTimer.toFixed(0)}s
                </span>
              )}
              {!showTouchControls && (
                <span className="hidden sm:inline text-neutral-500">[C]</span>
              )}
            </div>
          </div>
        </div>
        )}

        {/* Transient Climax / Escape Alerts Only (Docked Compactly at Top Edge) */}
        <div className="pointer-events-none flex flex-col items-center gap-1.5 px-1">
          {hud.boatDeparting ? (
            <div className="border border-white bg-black/92 px-4 py-1.5 text-center font-mono-osd text-xs font-semibold tracking-widest text-white">
              BLACKLAKE PIER — DEPARTING BY MOTOR BOAT INTO THE FOG
            </div>
          ) : hud.vaultStage === 'boss_waiting_turn' ? (
            <div className="border-2 border-white bg-black/95 px-5 py-2 text-center font-mono-osd text-white">
              <div className="text-xs sm:text-sm font-bold tracking-widest">
                BLAST DOOR BREACHED BEHIND YOU — TURN AROUND!
              </div>
              <div className="mt-0.5 text-[10px] sm:text-[11px] tracking-wider text-neutral-300">
                DRAW YOUR .38 REVOLVER [G] AND DRIVE SUBJECT #408 BACK
              </div>
            </div>
          ) : hud.vaultStage === 'boss_fight' ? (
            <div className="border-2 border-white bg-black/95 px-5 py-2 text-center font-mono-osd text-white">
              <div className="text-xs sm:text-sm font-bold tracking-widest tabular-nums">
                SUBJECT #408 ATTACKING · FIRE .38 REVOLVER [G] · {hud.vaultBossHp}/{hud.vaultBossMaxHp}
              </div>
              <div className="mt-0.5 text-[10px] sm:text-[11px] tracking-wider text-neutral-300">
                SHOOT UNTIL IT SHRIEKS &amp; FLEES UPSTAIRS
              </div>
            </div>
          ) : hud.vaultStage === 'jammed' || hud.vaultStage === 'recording' ? (
            <div className="w-full max-w-md border-2 border-white bg-black/95 px-4 py-2 text-center font-mono-osd text-white">
              <div className="flex items-center justify-between gap-3 text-[11px] sm:text-xs font-bold tracking-widest tabular-nums">
                <span>
                  {hud.screenAimLocked
                    ? 'DUBBING PROJECTOR SCREEN'
                    : 'CASSETTE JAMMED — AIM AT NORTH SCREEN'}
                </span>
                <span>{Math.round(hud.screenDubProgress * 100)}%</span>
              </div>
              <div className="mt-1.5 h-2 w-full border border-white/50 bg-black p-[1px]">
                <div
                  className="h-full bg-white transition-[width] duration-75"
                  style={{ width: `${Math.round(hud.screenDubProgress * 100)}%` }}
                />
              </div>
              <div className="mt-1 text-[10px] tracking-wider text-neutral-300">
                {hud.screenAimLocked
                  ? 'HOLD CAMCORDER STEADY ON SCREEN (ZOOM [Z] DUBS FASTER)'
                  : 'POINT LENS DIRECTLY AT THE NORTH PROJECTION WALL TO RECORD'}
              </div>
            </div>
          ) : hud.zone === 'sewer' ? (
            <div className="border-2 border-white bg-black/92 px-4 py-1.5 text-center font-mono-osd text-[11px] sm:text-xs font-semibold tracking-widest text-white tabular-nums">
              {!hud.mutantDead
                ? `STORM SEWER AMBUSH — SHOOT SUBJECT #408 [G] (${hud.sewerBossHp}/${hud.sewerBossMaxHp} REMAINING)`
                : hud.collectedTapesCount >= REQUIRED_TAPES_FOR_GOOD_ENDING
                  ? `SUBJECT #408 DEAD — CLIMB SOUTH EXIT LADDER · ${hud.collectedTapesCount}/${TAPES.length} TAPES VERIFIED`
                  : `SUBJECT #408 DEAD — ${hud.collectedTapesCount}/${TAPES.length} TAPES (NEED ${REQUIRED_TAPES_FOR_GOOD_ENDING}+) · HATCH WELDED`}
            </div>
          ) : (hud.vaultStage === 'cleared' || hud.soundOverloadDone) && !hud.graveyardEscapeActive ? (
            <div className="border border-white/80 bg-black/90 px-4 py-1.5 text-center font-mono-osd text-[11px] sm:text-xs font-semibold tracking-widest text-white">
              {hud.zone === 'backyard'
                ? hud.hasCrowbar && hud.sewerMapCollected
                  ? 'CROWBAR & MAP SECURED — PRY OPEN THE SOUTH-EAST STORM SEWER MANHOLE HATCH'
                  : 'SEARCH NE MAIN STORAGE BUILDING FOR THE CROWBAR & STORM SEWER OUTFALL MAP'
                : 'SUBJECT #408 REPELLED — EXIT EAST REAR GROUNDS STAIRWELL TO BACKYARD'}
            </div>
          ) : hud.graveyardEscapeActive ? (
            <div className="border border-white bg-black/92 px-4 py-1.5 text-center font-mono-osd text-[11px] sm:text-xs font-semibold tracking-widest text-white">
              GRAVEYARD FINALE — SOLVE 4 CRYPT &amp; TOMBSTONE SEALS AT SOUTH PIER GATE TO BOARD BOAT
            </div>
          ) : hud.escapeActive ? (
            <div className="border border-white bg-black/90 px-4 py-1.5 font-mono-osd text-xs sm:text-sm font-semibold tracking-widest text-white tabular-nums">
              CIRCUIT COLLAPSE · ESCAPE NORTH · {hud.escapeTimer}S
            </div>
          ) : null}
          {hud.mutantStunned && (
            <div className="border border-white bg-black/90 px-3.5 py-1 font-mono-osd text-[11px] font-semibold tracking-widest text-white">
              TARGET STAGGERED BY .38 ROUND — KEEP FIRING OR REPOSITION!
            </div>
          )}
          {!rawVisuals && hud.blackoutBanner && (
            <div className="border border-white/75 bg-black/92 px-4 py-1.5 font-mono-osd text-[11px] sm:text-xs font-semibold tracking-widest text-white">
              {hud.blackoutBanner}
            </div>
          )}
          {!rawVisuals && hud.cutBanner && !hud.prologueActive && (
            <div className="bg-black/80 px-3 py-1 font-mono-osd text-[11px] sm:text-xs tracking-widest text-neutral-200">
              {hud.cutBanner}
            </div>
          )}
        </div>
      </div>

      {/* Center Reticle / Target Prompt / Chapter Card / Prologue */}
      <div className="pointer-events-none fixed inset-0 flex flex-col items-center justify-center px-6">
        {hud.prologueActive ? (
          <div className="max-w-lg border border-white/25 bg-black/82 px-6 py-5 text-center space-y-3">
            <p className="font-mono-osd text-sm tracking-wide text-white">
              {hud.prologueCaption}
            </p>
            <button
              type="button"
              onClick={onSkipPrologue}
              className="pointer-events-auto border border-white/25 px-3.5 py-2 font-mono-osd text-[11px] text-neutral-300 hover:border-white hover:text-white"
            >
              {showTouchControls ? 'Tap · Skip Intro' : 'Click or Space · Skip Intro'}
            </button>
          </div>
        ) : hud.chapterCard ? (
          <div className="max-w-md border-y border-white/45 bg-black/85 px-10 py-6 text-center space-y-1.5">
            <div className="font-mono-osd text-xs tracking-[0.25em] text-neutral-400 uppercase">
              {hud.chapterCard.number}
            </div>
            <div className="font-display text-3xl font-semibold text-white md:text-4xl">
              {hud.chapterCard.title}
            </div>
            <div className="font-mono-osd text-xs text-neutral-300">
              {hud.chapterCard.subtitle}
            </div>
          </div>
        ) : (
          <>
            {!hud.isHiding && (
              <div
                className={`h-1.5 w-1.5 transition-transform duration-150 ${
                  hud.targetPrompt ? 'scale-150 bg-white' : 'bg-white/60'
                }`}
              />
            )}
            {(hud.targetPrompt || hud.isHiding) && (
              <div className="mt-5 border border-white/35 bg-black/85 px-4 py-2 text-center">
                <div className="font-mono-osd text-xs font-medium text-white">
                  {showTouchControls ? '' : 'Click / E · '}
                  {hud.isHiding ? 'Exit Steel Locker' : hud.targetPrompt}
                </div>
                {(hud.isHiding || hud.targetSubPrompt) && (
                  <div className="mt-0.5 text-[11px] text-neutral-300">
                    {hud.isHiding
                      ? hud.flashlightOn
                        ? 'Inside Locker · Turn off Lamp to recover sanity'
                        : 'Hidden · Sanity recovering'
                      : hud.targetSubPrompt}
                  </div>
                )}
              </div>
            )}
            {!showTouchControls && !hud.pointerLocked && !hud.isPaused && !hud.isHiding && (
              <div className="pointer-events-auto mt-14 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onLockPointer}
                  className="border border-white/30 bg-black/80 px-3.5 py-1.5 font-mono-osd text-[11px] text-neutral-200 hover:border-white hover:text-white"
                >
                  Click Viewport to Lock Mouse (or Drag to Look)
                </button>
                {rawVisuals && (
                  <button
                    type="button"
                    onClick={onPause}
                    className="border border-white/30 bg-black/80 px-3 py-1.5 font-mono-osd text-[11px] text-neutral-200 hover:border-white hover:text-white"
                  >
                    Menu / Settings [Esc]
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Onboarding Tip & Whisper */}
      <div
        className={`flex flex-col items-center gap-2 px-1 sm:px-2 ${
          showTouchControls ? 'pb-36 sm:pb-32' : 'pb-1'
        }`}
      >
        {hud.onboardingTip && !hud.prologueActive && !hud.chapterCard && (
          <div className="pointer-events-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-2.5 border border-white/35 bg-black/90 px-3.5 py-2 text-xs">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-2 font-mono-osd text-[11px] text-neutral-300">
                <span className="font-semibold text-white">{hud.onboardingTip.stepLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{hud.onboardingTip.title}</span>
              </div>
              <p className="text-xs leading-snug text-neutral-200">{hud.onboardingTip.detail}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onNextOnboardingTip}
                className="border border-white/35 px-2.5 py-1 font-mono-osd text-[11px] text-white hover:border-white hover:bg-neutral-900 whitespace-nowrap shrink-0"
              >
                {hud.onboardingTip.stepLabel.startsWith('GUIDE 3') ? 'Done' : 'Next Tip'}
              </button>
              <button
                type="button"
                onClick={onDismissOnboardingTip}
                className="border border-white/20 px-2.5 py-1 font-mono-osd text-[11px] text-neutral-300 hover:border-white hover:text-white whitespace-nowrap shrink-0"
              >
                Skip
              </button>
            </div>
          </div>
        )}

        {hud.whisperText && (
          <div className="max-w-lg border border-white/25 bg-black/85 px-4 py-2 text-center text-xs text-white">
            {hud.whisperText}
          </div>
        )}
      </div>
    </div>
  );
};

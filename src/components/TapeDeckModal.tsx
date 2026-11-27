import React, { useEffect, useRef, useState } from 'react';
import { Disc, FastForward, Pause, Play, Rewind, RotateCcw, X } from 'lucide-react';
import { TAPES } from '../game/storyData';
import { UiSoundKind } from '../game/binauralAudio';

interface TapeDeckModalProps {
  collectedTapeIds: string[];
  watchedTapeIds?: string[];
  initialTapeId?: string;
  onPlaySound: (kind: UiSoundKind) => void;
  onTapeAudioState?: (playing: boolean, irMode: boolean) => void;
  onTapeCue?: (tapeId: string, cueIndex: number) => void;
  onRenderTapeFrame: (
    tapeId: string,
    timeSec: number,
    isScrubbing: boolean,
    canvas: HTMLCanvasElement
  ) => void;
  onTapeWatched?: (tapeId: string) => void;
  onDisposePreview: () => void;
  onClose: () => void;
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export const TapeDeckModal: React.FC<TapeDeckModalProps> = ({
  collectedTapeIds,
  watchedTapeIds = [],
  initialTapeId,
  onPlaySound,
  onTapeAudioState,
  onTapeCue,
  onRenderTapeFrame,
  onTapeWatched,
  onDisposePreview,
  onClose,
}) => {
  const available = TAPES.filter((t) => collectedTapeIds.includes(t.id));
  const [selectedId, setSelectedId] = useState<string>(
    initialTapeId && collectedTapeIds.includes(initialTapeId)
      ? initialTapeId
      : available[0]?.id ?? ''
  );
  // rate: 0 = paused, 1 = normal play, -3.5 = rewind, 3.5 = fast-forward
  const [playRate, setPlayRate] = useState<number>(available.length > 0 ? 1 : 0);
  const [currentTime, setCurrentTime] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastScrubSoundRef = useRef<number>(0);
  const currentTimeRef = useRef<number>(0);
  const lastCueRef = useRef<number>(-1);

  const onPlaySoundRef = useRef(onPlaySound);
  const onTapeAudioStateRef = useRef(onTapeAudioState);
  const onTapeCueRef = useRef(onTapeCue);
  const onRenderRef = useRef(onRenderTapeFrame);
  const onDisposeRef = useRef(onDisposePreview);
  const onWatchedRef = useRef(onTapeWatched);
  const onCloseRef = useRef(onClose);
  onPlaySoundRef.current = onPlaySound;
  onTapeAudioStateRef.current = onTapeAudioState;
  onTapeCueRef.current = onTapeCue;
  onRenderRef.current = onRenderTapeFrame;
  onDisposeRef.current = onDisposePreview;
  onWatchedRef.current = onTapeWatched;
  onCloseRef.current = onClose;

  const selectedTape = available.find((t) => t.id === selectedId) ?? null;

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  // Advance playback timer without calling setState inside another state updater
  useEffect(() => {
    if (!selectedTape || playRate === 0) return;
    let raf = 0;
    let prev = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.1);
      prev = now;

      const next = currentTimeRef.current + dt * playRate;
      if (next >= selectedTape.durationSeconds * 0.6) {
        onWatchedRef.current?.(selectedTape.id);
      }
      if (next >= selectedTape.durationSeconds) {
        currentTimeRef.current = selectedTape.durationSeconds;
        setCurrentTime(selectedTape.durationSeconds);
        setPlayRate(0);
        return;
      }
      if (next <= 0) {
        currentTimeRef.current = 0;
        setCurrentTime(0);
        setPlayRate(0);
        return;
      }

      currentTimeRef.current = next;
      setCurrentTime(next);

      if (Math.abs(playRate) > 1.5 && now - lastScrubSoundRef.current > 180) {
        lastScrubSoundRef.current = now;
        onPlaySoundRef.current('tape_scrub');
      }

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playRate, selectedTape]);

  // Dispose shared 3D preview assets & stop deck audio bed when Tape Deck unmounts
  useEffect(() => {
    return () => {
      onTapeAudioStateRef.current?.(false, false);
      onDisposeRef.current();
    };
  }, []);

  // Reset timeline cue tracker when changing tapes
  useEffect(() => {
    lastCueRef.current = -1;
  }, [selectedId]);

  // Continuous VHS capstan/hiss bed & per-cue synthesized tape audio
  useEffect(() => {
    const playing = Boolean(selectedTape && playRate === 1);
    const irMode = Boolean(
      selectedTape &&
        (selectedTape.id === 'tape_03' ||
          selectedTape.id === 'tape_08' ||
          selectedTape.id === 'tape_10' ||
          (selectedTape.id === 'tape_04' && currentTime >= 8.5))
    );
    onTapeAudioStateRef.current?.(playing, irMode);

    if (selectedTape && playing) {
      const cueIdx = Math.max(
        0,
        Math.min(
          selectedTape.transcript.length - 1,
          Math.ceil(
            (currentTime / Math.max(1, selectedTape.durationSeconds)) *
              selectedTape.transcript.length
          ) - 1
        )
      );
      if (cueIdx > lastCueRef.current) {
        lastCueRef.current = cueIdx;
        onTapeCueRef.current?.(selectedTape.id, cueIdx);
      }
    }
  }, [selectedTape, currentTime, playRate]);

  // Keyboard shortcuts: Escape closes, Space toggles Play/Pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
      } else if (e.code === 'Space' && selectedTape) {
        e.preventDefault();
        e.stopPropagation();
        onPlaySoundRef.current('click');
        setPlayRate((prev) => {
          if (prev === 1) return 0;
          if (currentTimeRef.current >= selectedTape.durationSeconds) {
            currentTimeRef.current = 0;
            lastCueRef.current = -1;
            setCurrentTime(0);
          }
          return 1;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedTape]);

  // Render live 3D gameplay cutscene frame into the VHS monitor canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !selectedTape) return;
    onRenderRef.current(
      selectedTape.id,
      currentTime,
      Math.abs(playRate) > 1.5,
      canvas
    );
  }, [selectedTape, currentTime, playRate]);

  const handleSelectTape = (id: string) => {
    onPlaySoundRef.current('tape_insert');
    currentTimeRef.current = 0;
    lastCueRef.current = -1;
    setSelectedId(id);
    setCurrentTime(0);
    setPlayRate(1);
  };

  const handleScrub = (val: number) => {
    currentTimeRef.current = val;
    setCurrentTime(val);
    if (selectedTape) {
      lastCueRef.current =
        Math.ceil(
          (val / Math.max(1, selectedTape.durationSeconds)) *
            selectedTape.transcript.length
        ) - 1;
      if (val >= selectedTape.durationSeconds * 0.6) {
        onWatchedRef.current?.(selectedTape.id);
      }
    }
    const now = performance.now();
    if (now - lastScrubSoundRef.current > 130) {
      lastScrubSoundRef.current = now;
      onPlaySoundRef.current('tape_scrub');
    }
  };

  const activeLineCount = selectedTape
    ? Math.max(
        1,
        Math.ceil(
          (currentTime / Math.max(1, selectedTape.durationSeconds)) *
            selectedTape.transcript.length
        )
      )
    : 0;

  const isCompleted = selectedTape ? currentTime >= selectedTape.durationSeconds - 1.5 : false;

  const modeLabel =
    playRate > 1.5
      ? 'FFWD >>'
      : playRate < -1.5
        ? 'REW <<'
        : playRate === 1
          ? 'PLAY >'
          : 'PAUSED ||';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/88 p-2.5 sm:p-4 md:p-8 text-[#f2f2f2]">
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden border border-white/25 bg-[#090909]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <Disc className="h-4 w-4 text-white shrink-0" />
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
              Camcorder Playback Deck
            </h2>
            <span className="font-mono-osd text-[11px] sm:text-xs text-neutral-400">
              {available.length} of {TAPES.length} Reels Recovered
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[36px] items-center gap-1.5 border border-white/25 px-3 py-1.5 font-mono-osd text-xs text-neutral-200 hover:border-white hover:text-white whitespace-nowrap shrink-0"
          >
            <X className="h-3.5 w-3.5" />
            Close
          </button>
        </div>

        {/* Body */}
        <div className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-3">
          {/* Reel List */}
          <div className="vhs-scroll max-h-[26dvh] shrink-0 overflow-y-auto border-b border-white/15 md:max-h-none md:border-b-0 md:border-r">
            {TAPES.map((tape) => {
              const owned = collectedTapeIds.includes(tape.id);
              const watched = watchedTapeIds.includes(tape.id);
              const active = tape.id === selectedId;
              return (
                <button
                  key={tape.id}
                  type="button"
                  disabled={!owned}
                  onClick={() => owned && handleSelectTape(tape.id)}
                  className={`flex w-full flex-col items-start gap-1 border-b border-white/10 px-4 py-3 sm:px-5 sm:py-4 text-left transition-colors ${
                    !owned
                      ? 'cursor-not-allowed opacity-35'
                      : active
                        ? 'bg-neutral-900 text-white'
                        : 'hover:bg-neutral-950 text-neutral-300'
                  }`}
                >
                  <div className="flex w-full items-center justify-between font-mono-osd text-xs">
                    <span>{tape.number}</span>
                    <span>
                      {owned ? (watched ? `${tape.durationLabel} · LOGGED` : tape.durationLabel) : 'MISSING'}
                    </span>
                  </div>
                  <div className="text-sm font-medium">
                    {owned ? tape.title : 'Unrecovered Cassette'}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Playback Viewport & Transcript */}
          <div className="vhs-scroll flex min-h-0 flex-1 flex-col justify-between overflow-y-auto p-4 sm:p-6 md:col-span-2">
            {selectedTape ? (
              <div className="space-y-5">
                {/* Live Monochrome VHS Video Monitor */}
                <div className="border border-white/25 bg-black p-3 space-y-3">
                  <div className="flex items-center justify-between font-mono-osd text-xs text-neutral-400">
                    <span>{selectedTape.timestamp}</span>
                    <span>{modeLabel}</span>
                  </div>

                  <canvas
                    ref={canvasRef}
                    width={480}
                    height={270}
                    className="aspect-video w-full border border-white/15 bg-black"
                  />

                  {/* Scrubber Bar */}
                  <div className="space-y-1">
                    <input
                      type="range"
                      min={0}
                      max={selectedTape.durationSeconds}
                      step={0.1}
                      value={currentTime}
                      onChange={(e) => {
                        setPlayRate(0);
                        handleScrub(Number(e.target.value));
                      }}
                      className="w-full accent-white cursor-pointer"
                      aria-label="VHS tape scrubber"
                    />
                    <div className="flex justify-between font-mono-osd text-[11px] text-neutral-400">
                      <span>{formatClock(currentTime)}</span>
                      <span>{selectedTape.durationLabel}</span>
                    </div>
                  </div>

                  {/* Transport Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onPlaySound('tape_rewind');
                        setPlayRate(-3.5);
                      }}
                      className={`inline-flex items-center gap-1 border px-3 py-1.5 font-mono-osd text-xs whitespace-nowrap shrink-0 ${
                        playRate < -1
                          ? 'border-white bg-neutral-800 text-white'
                          : 'border-white/25 text-neutral-200 hover:border-white'
                      }`}
                    >
                      <Rewind className="h-3.5 w-3.5" />
                      Rew
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onPlaySound('click');
                        if (playRate === 1) {
                          setPlayRate(0);
                        } else {
                          if (currentTime >= selectedTape.durationSeconds) {
                            setCurrentTime(0);
                          }
                          setPlayRate(1);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 border border-white bg-white px-4 py-1.5 font-mono-osd text-xs font-semibold text-black hover:bg-neutral-200 whitespace-nowrap shrink-0"
                    >
                      {playRate === 1 ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                      {playRate === 1 ? 'Pause' : 'Play'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onPlaySound('tape_scrub');
                        setPlayRate(3.5);
                      }}
                      className={`inline-flex items-center gap-1 border px-3 py-1.5 font-mono-osd text-xs whitespace-nowrap shrink-0 ${
                        playRate > 1.5
                          ? 'border-white bg-neutral-800 text-white'
                          : 'border-white/25 text-neutral-200 hover:border-white'
                      }`}
                    >
                      <FastForward className="h-3.5 w-3.5" />
                      FFwd
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onPlaySound('tape_rewind');
                        lastCueRef.current = -1;
                        currentTimeRef.current = 0;
                        setCurrentTime(0);
                        setPlayRate(1);
                      }}
                      className="inline-flex items-center gap-1 border border-white/20 px-3 py-1.5 font-mono-osd text-xs text-neutral-300 hover:border-white whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restart
                    </button>

                    {!isCompleted && (
                      <button
                        type="button"
                        onClick={() => {
                          setPlayRate(0);
                          setCurrentTime(selectedTape.durationSeconds);
                          onWatchedRef.current?.(selectedTape.id);
                        }}
                        className="ml-auto border border-white/15 px-3 py-1.5 font-mono-osd text-xs text-neutral-400 hover:text-white whitespace-nowrap shrink-0"
                      >
                        Reveal Full Log
                      </button>
                    )}
                  </div>

                  <p className="text-xs italic leading-relaxed text-neutral-400">
                    {selectedTape.visualDescription}
                  </p>
                </div>

                {/* Audio Transcript synced to timestamp */}
                <div className="space-y-2.5">
                  <div className="font-mono-osd text-xs tracking-wider text-neutral-400 uppercase">
                    Audio Transcript
                  </div>
                  <div className="space-y-2 text-sm leading-relaxed">
                    {selectedTape.transcript.slice(0, activeLineCount).map((line, i) => {
                      const isCurrent = i === activeLineCount - 1;
                      return (
                        <p
                          key={i}
                          className={`border-b border-white/10 pb-2 ${
                            isCurrent ? 'text-white' : 'text-neutral-400'
                          }`}
                        >
                          {line}
                        </p>
                      );
                    })}
                  </div>
                </div>

                {/* Clue Highlight */}
                {isCompleted && (
                  <div className="border border-white/35 bg-neutral-950 p-4">
                    <div className="font-mono-osd text-xs text-neutral-400">Recorded Clue</div>
                    <div className="mt-1 font-mono-osd text-sm font-medium text-white">
                      {selectedTape.clueHighlight}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="my-auto text-center text-sm text-neutral-400">
                No VHS cassettes recovered yet. Search desks, benches, and alcoves across Blacklake
                Sanatorium.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

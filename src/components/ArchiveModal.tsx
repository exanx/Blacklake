import React, { useEffect, useState } from 'react';
import { FileText, MapPin, X } from 'lucide-react';
import { NOTES, ZONE_METADATA } from '../game/storyData';
import { ZoneId } from '../game/types';

interface ArchiveModalProps {
  collectedNoteIds: string[];
  currentZone: ZoneId;
  initialNoteId?: string;
  directorsPass?: boolean;
  onTeleportZone?: (zone: ZoneId) => void;
  onClose: () => void;
}

const ZONE_ORDER: ZoneId[] = [
  'gatehouse',
  'graveyard',
  'reception',
  'cells',
  'infirmary',
  'hydrotherapy',
  'second_floor',
  'basement',
  'vault',
  'backyard',
  'sewer',
];

export const ArchiveModal: React.FC<ArchiveModalProps> = ({
  collectedNoteIds,
  currentZone,
  initialNoteId,
  directorsPass = false,
  onTeleportZone,
  onClose,
}) => {
  const available = NOTES.filter((n) => collectedNoteIds.includes(n.id));
  const [selectedId, setSelectedId] = useState<string>(
    initialNoteId && collectedNoteIds.includes(initialNoteId)
      ? initialNoteId
      : available[0]?.id ?? ''
  );

  const selectedNote = available.find((n) => n.id === selectedId) ?? null;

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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/88 p-2.5 sm:p-4 md:p-8 text-[#f2f2f2]">
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden border border-white/25 bg-[#090909]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <FileText className="h-4 w-4 text-white shrink-0" />
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
              Case Archive &amp; Wing Schematic
            </h2>
            <span className="font-mono-osd text-[11px] sm:text-xs text-neutral-400">
              {available.length} of {NOTES.length} Records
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

        {/* Facility Progression Strip */}
        <div className="vhs-scroll flex shrink-0 overflow-x-auto border-b border-white/15 bg-black/60">
          {ZONE_ORDER.map((zid, idx) => {
            const isCurrent = zid === currentZone;
            const meta = ZONE_METADATA[zid];
            if (directorsPass && onTeleportZone) {
              return (
                <button
                  key={zid}
                  type="button"
                  onClick={() => onTeleportZone(zid)}
                  title={`Director’s Pass Fast-Travel: ${meta.title}`}
                  className={`min-w-[142px] shrink-0 border-r border-white/10 px-3 py-2 text-left transition-colors last:border-r-0 ${
                    isCurrent
                      ? 'bg-neutral-900 text-white'
                      : 'text-neutral-300 hover:bg-neutral-900/70 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-mono-osd text-[10px]">
                    <span className="inline-flex items-center gap-1">
                      {isCurrent && <MapPin className="h-3 w-3 text-white" />}
                      AREA {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-neutral-400">{isCurrent ? 'HERE' : 'WARP'}</span>
                  </div>
                  <div className="mt-0.5 truncate text-xs font-medium">{meta.title}</div>
                </button>
              );
            }
            return (
              <div
                key={zid}
                className={`min-w-[135px] shrink-0 border-r border-white/10 px-3 py-2 last:border-r-0 ${
                  isCurrent ? 'bg-neutral-900 text-white' : 'text-neutral-400'
                }`}
              >
                <div className="flex items-center gap-1 font-mono-osd text-[10px]">
                  {isCurrent && <MapPin className="h-3 w-3 text-white" />}
                  <span>AREA {String(idx + 1).padStart(2, '0')}</span>
                </div>
                <div className="mt-0.5 truncate text-xs font-medium">{meta.title}</div>
              </div>
            );
          })}
        </div>

        {/* Notes List & Reader */}
        <div className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-3">
          <div className="vhs-scroll max-h-[24dvh] shrink-0 overflow-y-auto border-b border-white/15 md:max-h-none md:border-b-0 md:border-r">
            {NOTES.map((note) => {
              const owned = collectedNoteIds.includes(note.id);
              const active = note.id === selectedId;
              return (
                <button
                  key={note.id}
                  type="button"
                  disabled={!owned}
                  onClick={() => owned && setSelectedId(note.id)}
                  className={`flex w-full flex-col items-start gap-1 border-b border-white/10 px-4 py-3 sm:px-5 sm:py-3.5 text-left transition-colors ${
                    !owned
                      ? 'cursor-not-allowed opacity-35'
                      : active
                        ? 'bg-neutral-900 text-white'
                        : 'hover:bg-neutral-950 text-neutral-300'
                  }`}
                >
                  <div className="flex w-full items-center justify-between font-mono-osd text-[11px]">
                    <span>{note.code}</span>
                    <span>{owned ? note.date : 'UNREAD'}</span>
                  </div>
                  <div className="text-sm font-medium">{owned ? note.title : 'Uncollected Document'}</div>
                </button>
              );
            })}
          </div>

          <div className="vhs-scroll min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 md:col-span-2">
            {selectedNote ? (
              <div className="space-y-4 sm:space-y-5 bg-[#e6e6e6] p-4 sm:p-6 text-[#111111]">
                <div className="border-b border-black/20 pb-3">
                  <div className="flex items-center justify-between font-mono-osd text-xs text-neutral-700">
                    <span>{selectedNote.code}</span>
                    <span>{selectedNote.date}</span>
                  </div>
                  <h3 className="font-display mt-1 text-2xl sm:text-3xl font-bold text-black">
                    {selectedNote.title}
                  </h3>
                  <div className="mt-1 text-xs font-medium text-neutral-700">
                    Filed by: {selectedNote.author}
                  </div>
                </div>

                <div className="space-y-3 text-sm leading-relaxed text-neutral-900">
                  {selectedNote.body.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>

                {selectedNote.schematicLines && selectedNote.schematicLines.length > 0 && (
                  <div className="space-y-1.5 border border-black/35 bg-[#121212] p-4 text-[#f2f2f2]">
                    <div className="font-mono-osd text-[10px] tracking-widest text-neutral-400">
                      HAND-DRAWN ESCAPE SCHEMATIC
                    </div>
                    <pre className="overflow-x-auto font-mono-osd text-[11px] leading-snug text-white">
                      {selectedNote.schematicLines.join('\n')}
                    </pre>
                  </div>
                )}

                {selectedNote.clueHighlight && (
                  <div className="border border-black/30 bg-white/70 p-3 font-mono-osd text-xs font-semibold text-black">
                    Note: {selectedNote.clueHighlight}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-neutral-400">
                No case files or field notes collected yet. Inspect papers on desks and cots.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

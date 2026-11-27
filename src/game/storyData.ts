import { ChapterCardData, DifficultyMode, EndingId, GameSettings, NoteRecord, TapeRecord, TouchControlMode, ZoneId } from './types';

export const REQUIRED_TAPES_FOR_GOOD_ENDING = 8;

export const TOUCH_MODE_ORDER: TouchControlMode[] = ['auto', 'on', 'off'];

export function normalizeTouchControls(value: unknown): TouchControlMode {
  return value === 'on' || value === 'off' ? value : 'auto';
}

export const DIFFICULTY_ORDER: DifficultyMode[] = ['easy', 'normal', 'hard'];

export const DIFFICULTY_CONFIG: Record<
  DifficultyMode,
  {
    label: string;
    shortDesc: string;
    batteryDrainMult: number;
    sanityDropMult: number;
  }
> = {
  easy: {
    label: 'Easy',
    shortDesc: '1.0x slow drain & gentle sanity loss',
    batteryDrainMult: 1.0,
    sanityDropMult: 1.0,
  },
  normal: {
    label: 'Normal',
    shortDesc: '1.5x faster battery drain & sanity drop',
    batteryDrainMult: 1.5,
    sanityDropMult: 1.5,
  },
  hard: {
    label: 'Hard',
    shortDesc: '2.2x harsh battery drain & sanity drop',
    batteryDrainMult: 2.2,
    sanityDropMult: 2.2,
  },
};

export function normalizeDifficulty(value: unknown): DifficultyMode {
  return value === 'normal' || value === 'hard' ? value : 'easy';
}

export const ZONE_METADATA: Record<
  ZoneId,
  { title: string; subtitle: string; tapeMarker: string }
> = {
  gatehouse: {
    title: 'Lakeside Gatehouse & Pier',
    subtitle: 'Exterior Perimeter · 23:14',
    tapeMarker: 'CAM-A // SHORELINE',
  },
  graveyard: {
    title: 'Blacklake Memorial Graveyard & Crypt',
    subtitle: 'West Perimeter Grounds · 23:20',
    tapeMarker: 'CAM-A // CRYPT',
  },
  reception: {
    title: 'Main Reception & Isolation Ward',
    subtitle: 'Ground Floor West · 23:29',
    tapeMarker: 'CAM-A // WARD 01',
  },
  cells: {
    title: 'Patient Detention Block ("The Cells")',
    subtitle: 'West Detention Annex · 23:32',
    tapeMarker: 'CAM-A // THE CELLS',
  },
  infirmary: {
    title: 'St. Jude Large Infirmary Ward',
    subtitle: 'East Patient Annex · 23:36',
    tapeMarker: 'CAM-A // INFIRMARY',
  },
  hydrotherapy: {
    title: 'Hydrotherapy & Observation Wing',
    subtitle: 'Clinical Sub-Level · 23:44',
    tapeMarker: 'CAM-A // HYDRO',
  },
  basement: {
    title: 'Flooded Sub-Basement & Boilers',
    subtitle: 'Sub-Lake Level · 23:58',
    tapeMarker: 'CAM-A // BOILER',
  },
  vault: {
    title: 'CCTV Security & Screening Room',
    subtitle: 'Deep Archive · 00:11',
    tapeMarker: 'CAM-A // CCTV',
  },
  sewer: {
    title: 'Flooded Storm Sewer Culvert',
    subtitle: 'Subterranean Outfall · 00:18',
    tapeMarker: 'CAM-A // SEWER DRAIN',
  },
};

export const CHAPTER_CARDS: Record<ZoneId, ChapterCardData> = {
  gatehouse: {
    number: 'Chapter I',
    title: 'The Fog Line',
    subtitle: 'Blacklake Pier · 23:14',
  },
  graveyard: {
    number: 'Chapter I-B',
    title: 'Stone & Ash',
    subtitle: 'Blacklake Memorial Crypt · 23:20',
  },
  reception: {
    number: 'Chapter II',
    title: 'Locked Inside',
    subtitle: 'Main Reception & Isolation Cells · 23:29',
  },
  cells: {
    number: 'Chapter II-B',
    title: 'Iron & Bars',
    subtitle: 'Patient Detention Block ("The Cells") · 23:32',
  },
  infirmary: {
    number: 'Chapter III',
    title: 'Fourteen Beds',
    subtitle: 'St. Jude Large Infirmary · 23:36',
  },
  hydrotherapy: {
    number: 'Chapter IV',
    title: 'Immersion',
    subtitle: 'Hydrotherapy & Observation Wing · 23:44',
  },
  basement: {
    number: 'Chapter V',
    title: 'Below Waterline',
    subtitle: 'Flooded Sub-Basement & Boilers · 23:58',
  },
  vault: {
    number: 'Chapter VI',
    title: 'Incident 408',
    subtitle: 'CCTV Security & Screening Room · 00:11',
  },
  sewer: {
    number: 'Chapter VII',
    title: 'Below the Drain',
    subtitle: 'Flooded Storm Sewer Culvert · 00:18',
  },
};

export const ENDINGS: Record<
  EndingId,
  { code: string; label: string; title: string; epilogue: string }
> = {
  witness: {
    code: 'ENDING 1 OF 2',
    label: 'Best Ending · Survived Blacklake',
    title: 'Stillwater Witness',
    epilogue:
      'With at least eight of the ten VHS reels recovered, the manhole grate above the flooded storm sewer stood unlatched. Outrunning the towering mutant up the vertical shaft dropped you onto the fog-choked cemetery grounds while tombs scratched and howled around you. Aligning the four Crypt & Tombstone Symbol/Date seals unbolted the South Pier Gate, letting your boat glide away into the mist with undeniable proof of Project Stillwater.',
  },
  bad_death: {
    code: 'ENDING 2 OF 2',
    label: 'Bad Ending · Claimed in the Sewer',
    title: 'Drowned Signal',
    epilogue:
      'With fewer than eight VHS tapes recovered, the emergency storm-drain hatch at the end of the flooded sewer remained welded shut under rusted iron bars. Trapped waist-deep in black runoff water with nowhere left to climb, the giant mutant overtook you inside the concrete tunnel before the tape reel shredded to static.',
  },
};

export const TAPES: TapeRecord[] = [
  {
    id: 'tape_01',
    number: 'TAPE 01',
    title: 'Pier Arrival (Crew Reel #1)',
    timestamp: 'OCT 17 1986 · 22:08:11',
    durationLabel: '00:18',
    durationSeconds: 18,
    zone: 'gatehouse',
    visualDescription:
      'Shaky handheld footage of Blacklake wooden dock in heavy fog. Two figures approach the iron gate keypad and punch in four digits.',
    transcript: [
      '[MIC WIND] — "Roll it, Mara. Keep the date stamp on."',
      'MARA: "Place has been condemned since eighty-four. Why is the gate keypad still humming?"',
      'ELIAS: "Security log says the night lock resets to the closing date every October. Punching 1-0-2-4."',
      '[DISTANT METALLIC SPLASH FROM THE LAKE]',
      'MARA: "Did you hear that? Beneath the planks—something dragged against the pilings."',
    ],
    clueHighlight: 'Gatehouse Keypad Code: 1024 (Visible at 00:08 in video)',
  },
  {
    id: 'tape_02',
    number: 'TAPE 02',
    title: 'Intake Hallway',
    timestamp: 'OCT 17 1986 · 22:41:53',
    durationLabel: '00:18',
    durationSeconds: 18,
    zone: 'reception',
    visualDescription:
      'Checkered linoleum corridor. The camera lamp catches an empty wheelchair rolling itself past Isolation Cell 103.',
    transcript: [
      'ELIAS: "Look at the dust on the wheels. Someone rolled it out of Cell 103."',
      'MARA: "Stop talking. Listen to the intercom."',
      '[LOW 60HZ HUM — FAINT BREATHING INSIDE SPEAKER]',
      'MARA: "The Nurses’ Station padlock needs a brass key. Check the isolation cot inside Cell 103."',
      '[SHARP KNOCKING FROM BEHIND THE CAMERA — LENS WHIPS AROUND — EMPTY HALLWAY]',
    ],
    clueHighlight: 'Brass Wing Key hidden inside Isolation Cell 103.',
  },
  {
    id: 'tape_03',
    number: 'TAPE 03',
    title: 'Night Rounds (Archival 1984)',
    timestamp: 'OCT 24 1984 · 02:17:04',
    durationLabel: '00:20',
    durationSeconds: 20,
    zone: 'reception',
    visualDescription:
      'Grainy IR hospital surveillance feed sweeping past Cell 104—briefly catching an unnaturally huge, hunched humanoid figure lurking beside the doorway before static conceals it.',
    transcript: [
      '[HEAVY TAPE HISS — HEAVY WET BREATHING INSIDE CELL CORRIDOR]',
      'ORDERLY (DISTORTED): "Patient 408 refuses the cold tank again. Dr. Mercer ordered full deprivation in the lower wing."',
      '[CELL 104 DOOR STANDS AJAR. A TOWERING HUNCHED FIGURE SLIPS BACK INTO THE DARKENED FRAME.]',
      'ORDERLY: "Lift override stays at 0-4-0-8 until morning. Use the steel lockers if you hear footsteps in the hall."',
      '[STATIC SURGE — TIMESTAMP JUMPS]',
    ],
    clueHighlight: 'Service Lift Override Code: 0408 (Scrub to 00:11)',
  },
  {
    id: 'tape_04',
    number: 'TAPE 04',
    title: 'The Tank Session',
    timestamp: 'OCT 17 1986 · 23:19:40',
    durationLabel: '00:18',
    durationSeconds: 18,
    zone: 'hydrotherapy',
    visualDescription:
      'Camera pressed against cracked observation glass. Black water ripples inside an empty tub while three breaker switches flash in IR mode.',
    transcript: [
      'MARA (WHISPERING): "The water isn’t still. Nothing is in there and it’s breathing."',
      'ELIAS: "Mercer’s wiring note says Switch I and Switch III stay ON, Switch II stays OFF—otherwise the main relay trips."',
      '[GLASS CRACKS AUDIBLY — A PALE HAND PRESSES FROM THE INSIDE]',
      'MARA: "Use the camera’s IR mode on the tile walls! There’s writing we couldn’t see with the lamp!"',
    ],
    clueHighlight: 'Breaker Pattern: I UP (ON) · II DN (OFF) · III UP (ON)',
  },
  {
    id: 'tape_05',
    number: 'TAPE 05',
    title: 'Below Waterline',
    timestamp: 'OCT 18 1986 · 00:04:19',
    durationLabel: '00:20',
    durationSeconds: 20,
    zone: 'basement',
    visualDescription:
      'Ankle-deep black water reflects the camcorder lamp across three boiler valves (B, C, A) before a massive, towering figure splashes into view down the flooded corridor.',
    transcript: [
      'ELIAS (PANTING): "It’s huge—its shoulders nearly scrape the ceiling pipes! Whenever we splash, it turns."',
      'MARA: "The sub-vault stairwell is flooded past the lockup! We have to bleed the three pressure valves in exact order."',
      'ELIAS: "Maintenance tag says Valve B first, then Valve C, then Valve A. Any other sequence locks the manifold."',
      '[MASSIVE FOOTSTEPS SURGE THROUGH DEEP WATER — CAMERA DROPS ONTO CONCRETE]',
    ],
    clueHighlight: 'Boiler Drain Sequence: Valve B -> Valve C -> Valve A',
  },
  {
    id: 'tape_06',
    number: 'TAPE 06',
    title: 'Crew Log — Unspooled',
    timestamp: 'OCT 18 1986 · 00:31:02',
    durationLabel: '00:16',
    durationSeconds: 16,
    zone: 'basement',
    visualDescription:
      'Camera lies sideways on a concrete step, pointing down a flooded tunnel as an oversized, elongated silhouette stalks past the halogen beam.',
    transcript: [
      'MARA (DISTANT): "Leave the tripod! Just get to the projection vault!"',
      '[BINAURAL BREATHING DIRECTLY OVER THE MICROPHONE CAPSULE — SLOW, MASSIVE, UNHURRIED]',
      '[HUGE CLAWED LIMBS STEP CLEARLY INTO THE FRAME BEFORE PAUSING BESIDE THE LENS.]',
      '[AUDIO CLIPS TO PURE STATIC DISTORTION]',
    ],
    clueHighlight: 'Hide inside steel lockers with your lamp off when panic rises.',
  },
  {
    id: 'tape_07',
    number: 'TAPE 07',
    title: 'Incident 408 — Surgical Transfer',
    timestamp: 'OCT 24 1984 · 03:00:00',
    durationLabel: '00:22',
    durationSeconds: 22,
    zone: 'vault',
    visualDescription:
      'Operating theatre surveillance reel fed onto twelve CCTV wall monitors and the main screen—revealing the giant mutant standing beneath the projector beam.',
    transcript: [
      'DR. MERCER: "Begin cranial-acoustic infusion on Subject #408. Keep all wall monitors synced."',
      '[BONE CRACKING OVER SURGICAL MICROPHONE — MONITOR ALARMS PEAK]',
      'NURSE: "Doctor, the restraints are tearing—his frame is nearly nine feet tall!"',
      '[ROARING FEEDBACK — SPECIMEN BREAKS FREE OF OPERATING TABLE AND LUNGES AT LENS]',
      'TECH NOTE: "Collect at least 8 of the 10 VHS tapes before descending the flooded sewer, or the exit ladder hatch stays sealed."',
    ],
    clueHighlight: 'Activate the CCTV Console, survive the 10s Sound Overload sprint, then flee through the Sub-Basement Sewer with at least 8 of 10 tapes.',
  },
  {
    id: 'tape_08',
    number: 'TAPE 08',
    title: 'Crypt Exhumation (1984 Reel)',
    timestamp: 'OCT 18 1984 · 01:52:19',
    durationLabel: '00:18',
    durationSeconds: 18,
    zone: 'graveyard',
    visualDescription:
      'Handheld IR sweep across the fog-drenched west cemetery plots and Stillwater Crypt, catching the oversized mutant pacing beside the stone reliquary.',
    transcript: [
      '[WIND OVER GRAVEL — SHOVEL SCRAPING LIMESTONE]',
      'SEXTON: "Dr. Mercer ordered the unmarked Stillwater records sealed beneath the 1954 crypt altar before sunrise."',
      '[CAMERA PANS OVER THREE CARVED HEADSTONES: MERCER (06), VANCE (2), HOLLIS (9).]',
      'SEXTON: "Wait—the lid is already shifted! Something enormous is standing by the stone niches!"',
      '[HEAVY IRON DOOR CREAKS SHUT — TAPE AUDIO DISTORTS INTO DEEP HUM]',
    ],
    clueHighlight: 'Headstone Cipher: 0629 unlocks the Stone Crypt Reliquary.',
  },
  {
    id: 'tape_09',
    number: 'TAPE 09',
    title: 'Cell Block Intake (The Cells)',
    timestamp: 'OCT 17 1986 · 22:57:42',
    durationLabel: '00:18',
    durationSeconds: 18,
    zone: 'cells',
    visualDescription:
      'Handheld sweep down the central guard aisle of Patient Detention Block ("The Cells") as iron cell gates shudder and a tall silhouette drags wall shackles inside Cell P-04.',
    transcript: [
      'ELIAS: "Look at those barred doors—they weren’t built like hospital rooms. They bolted patients in here like convicts."',
      '[IRON GATE BARS RATTLE SHARPLY IN CELL P-04]',
      'MARA: "Kill the lamp! Someone’s shackles are still swinging against the concrete!"',
      '[HEAVY METAL CHAIN DRAGS ACROSS CONCRETE FLOOR — LOW GUTTURAL BREATH BEHIND THE BARS]',
      'ELIAS: "Check under the bunk in P-04—Samir dropped his backup cassette when the gate slammed!"',
    ],
    clueHighlight: 'Detention wing wall switches restore full caged corridor & cell row lighting.',
  },
  {
    id: 'tape_10',
    number: 'TAPE 10',
    title: 'Subject 408 Restraint Log',
    timestamp: 'OCT 24 1984 · 01:14:08',
    durationLabel: '00:20',
    durationSeconds: 20,
    zone: 'cells',
    visualDescription:
      'IR Night Vision surveillance sweep across Cell P-03, illuminating UV wall scratches above the bunk before the nine-foot subject forces its shoulders up to the iron bars.',
    transcript: [
      '[IR CAPACITOR HUM — BUZZER SOUNDS DOWN DETENTION CORRIDOR]',
      'ORDERLY (1984): "Subject #408 tore through wrist cuffs in P-01 and bent the middle bars in P-03 before sedation took hold."',
      '[IR CAMERA PANS TO BACK CONCRETE WALL — PHOSPHOR SCRATCHES GLOW IN GREEN NIGHT VISION]',
      'ORDERLY: "Transfer him to Hydrotherapy Tank Two immediately. Leave the restraint crates sealed inside Cell P-03."',
      '[CRACK OF STEEL BAR IMPACT — MASSIVE SILHOUETTE FILLS THE CELL DOORWAY]',
    ],
    clueHighlight: 'Search both North & South barred detention rows and recover at least 8 of 10 tapes before entering the storm sewer.',
  },
];

export const NOTES: NoteRecord[] = [
  {
    id: 'note_01',
    code: 'CREW-01',
    title: 'Mara’s Pier Arrival Note',
    author: 'Mara Lindqvist (Director)',
    date: 'Oct 17, 1986 · 22:05',
    zone: 'gatehouse',
    body: [
      'Docked our wooden skiff just past the south pier chain. The sanatorium has been shuttered since October 1984, yet the guard booth keypad still hums off an auxiliary battery.',
      'Samir checked the weathered security clipboard inside the shack—the night lock resets to the closing date: 1024 (Oct 24).',
      'If the main iron gate stalls, check the West Memorial Graveyard path first; Elias swears he saw footsteps in the wet gravel leading toward the old crypt.',
    ],
    clueHighlight: 'Main Iron Gate Keypad Code: 1024',
  },
  {
    id: 'note_02',
    code: 'CREW-02',
    title: 'Main Lobby Crew Memo',
    author: 'Samir Patel (Camera / Archive)',
    date: 'Oct 17, 1986 · 22:32',
    zone: 'reception',
    body: [
      'We’re inside Main Reception. The whole east half of St. Jude goes completely dark past the corridor—save your spare batteries and use the halogen lamp (F) for hallways instead of burning through Night Vision IR (N).',
      'We need the East Wing Keycard from the padlocked Nurses’ Station to cross into the Large Infirmary. Search Isolation Cells 101–104 for a brass key.',
    ],
    clueHighlight: 'Search Isolation Cells for Brass Key -> Unlock Nurses’ Station -> East Infirmary',
  },
  {
    id: 'note_03',
    code: 'CREW-03',
    title: 'Elias’s Isolation Corridor Scratchpad',
    author: 'Elias Ward (Sound Mixer)',
    date: 'Oct 17, 1986 · 22:48',
    zone: 'reception',
    body: [
      'Found the Brass Wing Key wedged beneath the mattress inside Isolation Cell 103.',
      'Keep your breathing steady in here—when static builds in the headphones and your pulse starts racing, step inside one of the empty steel ward lockers and shut your lamp off until the shaking stops.',
    ],
    clueHighlight: 'Brass Wing Key in Cell 103 · Steel lockers calm panic when lamp is off',
  },
  {
    id: 'note_04',
    code: 'CREW-04',
    title: 'Nurses’ Station Power Note',
    author: 'Samir Patel (Camera / Archive)',
    date: 'Oct 17, 1986 · 22:56',
    zone: 'reception',
    body: [
      'Grabbed the Hydrotherapy Keycard from the Nurses’ Station desk. Notice the ceiling transformers beyond this lobby are blown completely dead—complete blackout ahead.',
      'Reminder for the whole crew: the halogen lamp draws cells slowly, whereas IR Night Vision drains batteries fast. Ration IR strictly for reading faded UV wall markings.',
    ],
    clueHighlight: 'Lamp drains slowly · Save fast-draining IR Night Vision for hidden UV wall marks',
  },
  {
    id: 'note_05',
    code: 'CREW-05',
    title: 'Breaker Relay Field Sketch',
    author: 'Elias Ward (Sound Mixer)',
    date: 'Oct 17, 1986 · 23:24',
    zone: 'hydrotherapy',
    body: [
      'Traced the East Service Lift cabling to the Hydrotherapy breaker box. Tank II leaked into the middle circuit, so flipping Switch II trips the entire floor.',
      'Leave Switch I UP (ON), Switch II DOWN (OFF), and Switch III UP (ON). Once the lift relay energizes, enter 0408 on the lift keypad—the sealed file number Mara spotted in Reception.',
    ],
    clueHighlight: 'Breakers: I UP · II DN · III UP · Service Lift Override: 0408',
  },
  {
    id: 'note_06',
    code: 'CREW-06',
    title: 'Documentary Crew Call Sheet',
    author: 'Mara Lindqvist (Director)',
    date: 'Oct 17, 1986 · 23:31',
    zone: 'hydrotherapy',
    body: [
      'Equipment roll call: 7 fresh T-120 VHS reels distributed across our packs, plus Samir logged a rumor of an 8th archival tape sealed out in the West Cemetery Crypt.',
      'We’ve started tucking spare cassettes inside steel supply lockers, dark archive alcoves, and underneath ward cots so they don’t get knocked into the water. Recover at least 7 of the 8 reels—that’s the minimum archive seal needed to unlatch the sewer exit.',
    ],
    clueHighlight: '8 VHS tapes hidden in lockers, alcoves & under cots · At least 7 needed for Sewer Exit',
  },
  {
    id: 'note_07',
    code: 'CREW-07',
    title: 'Sub-Basement Valve Sequence',
    author: 'Samir Patel (Camera / Archive)',
    date: 'Oct 18, 1986 · 00:08',
    zone: 'basement',
    body: [
      'Power is completely dead down in the Flooded Sub-Basement—you cannot see two feet ahead without the camcorder lamp or IR.',
      'The heavy hatch to the lower CCTV Screening Room is pressure-locked behind three steam manifolds. Bleed them in strict order: Valve B (North Boiler) -> Valve C (East Sump) -> Valve A (South Trunk).',
    ],
    clueHighlight: 'Drain Sequence: Valve B -> Valve C -> Valve A',
  },
  {
    id: 'note_08',
    code: 'CREW-08',
    title: 'Torn Notebook Page (Mara)',
    author: 'Mara Lindqvist (Director)',
    date: 'Oct 18, 1986 · 00:22',
    zone: 'basement',
    body: [
      'Lost Elias in the black water right after we recorded near the north crate. My camcorder optics shorted out and my chest won’t stop hammering.',
      'If you start losing your nerve down here, climb into the steel maintenance lockers along the flooded walls and kill your lamp before the darkness closes in.',
    ],
  },
  {
    id: 'note_09',
    code: 'CREW-09',
    title: 'Samir’s Screening Console Note',
    author: 'Samir Patel (Camera / Archive)',
    date: 'Oct 18, 1986 · 01:12',
    zone: 'vault',
    body: [
      'Made it down to the CCTV Security Room ahead of Mara and Elias. Every ceiling fixture is dead—total blackout until you power up the Central Screening Console.',
      'Threaded an old 1984 reel labeled INCIDENT 408 onto the overhead projector. Once you hit play on the console, watch the full projection feed—Wait, something heavy is dragging right outside the blast door—',
    ],
    clueHighlight: 'Activate the Central Screening Console to run the projector & view Incident 408.',
  },
  {
    id: 'note_10',
    code: 'CREW-10',
    title: 'Elias’s Acoustic Overload Plan',
    author: 'Elias Ward (Sound Mixer)',
    date: 'Oct 18, 1986 · 01:18',
    zone: 'vault',
    body: [
      'Samir—I rigged my high-gain PA preamp straight into the East Speaker Rack’s "SOUND ON / MAX VOLUME" switch. Whatever has been stalking our footsteps in the dark cannot stand sharp acoustic pressure.',
      'If it forces that CCTV blast door open while the tape is rolling, do NOT freeze: hit MAX VOLUME within 10 seconds to disorient it, sprint back upstairs to the Sub-Basement South-West Secret Sewer Door, and climb out to our pier boat!',
    ],
    clueHighlight: 'Hit East Rack SOUND ON / MAX VOLUME on breach -> Flee to Sub-Basement Secret Sewer Door.',
  },
  {
    id: 'note_11',
    code: 'CREW-11',
    title: 'Boathouse Backup Skiff Note',
    author: 'Elias Ward (Sound Mixer)',
    date: 'Oct 17, 1986 · 22:12',
    zone: 'gatehouse',
    body: [
      'Stashed an extra camcorder battery cell inside the east boathouse shed. Our escape motorboat is moored at the south graveyard pier just past the locked cemetery pier gate—so if the main gate locks behind us, the water route is still open.',
      'Keep your halogen lamp on when walking dark halls, and save spare cells for Night Vision checks down below.',
    ],
    clueHighlight: 'Moored escape boat waits beyond the West Graveyard South Pier Gate.',
  },
  {
    id: 'note_12',
    code: 'CREW-12',
    title: 'Mirrored Corridor Warning',
    author: 'Mara Lindqvist (Director)',
    date: 'Oct 17, 1986 · 22:51',
    zone: 'reception',
    body: [
      'Saw tall shadows lingering at the far corner of the ward twice when I clicked my lamp off, yet every doorway is empty when I swing the halogen beam back over.',
      'Keep the camcorder lamp aimed at dark corners whenever your nerves fray—bright halogen light scatters those peripheral silhouettes.',
    ],
    clueHighlight: 'Halogen lamp light disperses corner shadows and slows panic.',
  },
  {
    id: 'note_13',
    code: 'CREW-13',
    title: 'Drainage Pipe Echoes',
    author: 'Mara Lindqvist (Director)',
    date: 'Oct 17, 1986 · 23:39',
    zone: 'hydrotherapy',
    body: [
      'Pressed the boom mic against the Cold Shower floor grate—there’s running water and deep scraping coming up from a level straight underneath us.',
      'Elias swears something answered when he knocked twice on the tile wall. Grab every battery cell you find before taking the lift down.',
    ],
  },
  {
    id: 'note_14',
    code: 'CREW-14',
    title: 'Elias’s Dropped Field Card',
    author: 'Elias Ward (Sound Mixer)',
    date: 'Oct 18, 1986 · 00:34',
    zone: 'basement',
    body: [
      'Mara—if you find this by the sump catwalk, don’t splash blindly through the dark water. Stay quiet, hide in a maintenance locker with your lamp off if panic hits, and follow the valve pipes south.',
      'Dropped my spare battery cell next to this card. Heading through the drained lockup hatch toward the CCTV room to find Samir.',
    ],
  },
  {
    id: 'note_15',
    code: 'CREW-15',
    title: 'Graveyard Crypt Cipher Note',
    author: 'Samir Patel (Camera / Archive)',
    date: 'Oct 17, 1986 · 22:20',
    zone: 'graveyard',
    body: [
      'Walked west into the fog cemetery before we unlocked the main gate. Someone sealed an archival 1984 tape inside the Stone Crypt Altar.',
      'Copied the cipher off the three marked headstones along the fog walk: E. Mercer (06), R. Vance (2), and D. Hollis (9) -> 0629. Heard fingernails scratching inside the stone tombs the whole time I was writing.',
    ],
    clueHighlight: 'Crypt Altar Cipher: 0629 -> Retrieve Tape 08 inside the Crypt.',
  },
  {
    id: 'note_16',
    code: 'MAP-01',
    title: 'Samir’s Sub-Basement Escape Sketch',
    author: 'Samir Patel (Annotated Blueprint)',
    date: 'Oct 17, 1986 · 23:45',
    zone: 'hydrotherapy',
    body: [
      'Copied this off a faded 1984 maintenance blueprint in the Observation Booth. Reception seals shut once you descend, so our only way back outside runs through a concealed iron SECRET SEWER DOOR on the SOUTH-WEST wall of the Sub-Basement (between the south locker and Valve A).',
      'The blueprint warns that the vertical exit ladder hatch at the far end of the flooded sewer tunnel is tied to the archive security latch: recover at least 7 of the 8 VHS tapes before entering the sewer, or the exit ladder hatch stays sealed shut.',
    ],
    schematicLines: [
      'FLOODED SUB-BASEMENT (LEVEL -2)',
      '+------------------------------------------+',
      '| [LIFT]         [VALVE B]                 |',
      '|                                [VALVE C] |',
      '| [LOCKER]               [CCTV HATCH]      |',
      '|  (SW)      [VALVE A]                     |',
      '+-----[ SECRET SEWER DOOR ]----------------+',
      '            |                              ',
      '            v  FLOODED SEWER -> EXIT LADDER',
    ],
    clueHighlight: 'Secret Sewer Door at SW Sub-Basement wall · Collect at least 7/8 tapes so the Sewer Exit Ladder unlatches.',
  },
  {
    id: 'note_17',
    code: 'CREW-17',
    title: 'Blackout Ward Airlock Log',
    author: 'Samir Patel (Camera / Archive)',
    date: 'Oct 17, 1986 · 23:06',
    zone: 'infirmary',
    body: [
      'Complete electrical blackout across the entire St. Jude Infirmary—without a camcorder lamp or Night Vision, you can barely see the bed frames.',
      'Found the Hydrotherapy Airlock Key inside this South-West Surgical Scrub & Prep Bay. Take it east across the fourteen-bed ward to open the Hydrotherapy Airlock.',
    ],
    clueHighlight: 'Hydrotherapy Airlock Key inside Infirmary SW Scrub Room -> East Airlock Door',
  },
  {
    id: 'note_18',
    code: 'CREW-18',
    title: 'Curtain Wing Audio Log',
    author: 'Elias Ward (Sound Mixer)',
    date: 'Oct 17, 1986 · 23:11',
    zone: 'infirmary',
    body: [
      'Swept the shotgun mic past Beds 05 through 12 in total darkness. Kept catching low, wet chuckling and shuffling beneath the privacy curtains right beside me, yet every time Mara flashed her lamp down the aisle, nobody was there.',
      'Don’t linger between the cots if your battery is low—get the airlock key and move east.',
    ],
  },
  {
    id: 'note_19',
    code: 'CREW-19',
    title: 'Cemetery Pier Gate Escape Note',
    author: 'Samir Patel (Camera / Archive)',
    date: 'Oct 17, 1986 · 23:16',
    zone: 'infirmary',
    body: [
      'Found a groundskeeper’s note near the east nurses’ island explaining the South Pier Gate padlock back in the cemetery: if you climb out of the storm sewer into the graveyard fog, line up the 4 Symbol & Date tumblers (Cross, Skull, Crescent, Lantern) from the fog-lit tombstones and crypt plaque to reach our boat.',
    ],
    clueHighlight: 'Graveyard Pier Gate uses the 4 Tombstone & Crypt Symbol/Date seals -> Escape Boat.',
  },
  {
    id: 'note_20',
    code: 'CREW-20',
    title: 'Detention Block Intake Sheet',
    author: 'Orderly Desk Ledger (1984)',
    date: 'Oct 23, 1984 · 23:55',
    zone: 'cells',
    body: [
      'Six reinforced iron cells (P-01 through P-06) wired onto two wall circuit switches inside the guard aisle. Do not leave Cell P-04 unbolted during night rounds.',
      'Several inmates scratched numbers into the plaster behind their bunks before transfer to Hydrotherapy and Sub-Basement Level -2. Guard booth spare NiCd cells stored inside the west desk.',
    ],
    clueHighlight: 'Detention Block light switches control Corridor & Cell Row ceiling cages.',
  },
];

export const SAVE_STORAGE_KEY = 'blacklake_tape_1986_save_v2';
export const SETTINGS_STORAGE_KEY = 'blacklake_tape_1986_settings_v1';
export const DIRECTORS_PASS_STORAGE_KEY = 'blacklake_tape_1986_directors_pass_v1';
export const DIRECTORS_PASS_CODE = 'paranormal';

export const DEFAULT_SETTINGS: GameSettings = {
  difficulty: 'easy',
  touchControls: 'auto',
  masterVolume: 0.85,
  mouseSensitivity: 1.0,
  vhsGrain: 0.75,
  reducedFlash: false,
  showControlsHint: true,
};

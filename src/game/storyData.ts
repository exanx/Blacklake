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
  backyard: {
    title: 'Overgrown Sanatorium Backyard',
    subtitle: 'Spike-Walled Grounds & Storage Row · 00:15',
    tapeMarker: 'CAM-A // BACKYARD',
  },
  infirmary: {
    title: 'St. Jude Large Infirmary Ward',
    subtitle: 'East Patient Annex · 23:36',
    tapeMarker: 'CAM-A // INFIRMARY',
  },
  second_floor: {
    title: 'Second Floor: Offices, Wards & Lab',
    subtitle: 'Upper Administration & Secret Wing · 23:40',
    tapeMarker: 'CAM-A // LEVEL 2',
  },
  attic: {
    title: 'Concealed Rafters & Clock Loft Attic',
    subtitle: 'Roofline Crawlspace & 1954 Archive · 23:43',
    tapeMarker: 'CAM-A // ATTIC LOFT',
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
  backyard: {
    number: 'Chapter VI-B',
    title: 'Behind the Walls',
    subtitle: 'Overgrown Sanatorium Backyard · 00:15',
  },
  infirmary: {
    number: 'Chapter III',
    title: 'Fourteen Beds',
    subtitle: 'St. Jude Large Infirmary · 23:36',
  },
  second_floor: {
    number: 'Chapter III-B',
    title: 'Executive Silence',
    subtitle: 'Second Floor Offices & Hidden Lab · 23:40',
  },
  attic: {
    number: 'Chapter III-C',
    title: 'Under the Rafters',
    subtitle: 'Concealed Sanatorium Attic & Clock Loft · 23:43',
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
    title: 'Case File Closed: Blacklake',
    epilogue:
      'Escaping through the spike-walled backyard, flooded storm sewer, and graveyard pier aboard the police motor boat with the camcorder dub of Incident 408 and the recovered VHS evidence, Officer Matthew Riverston delivered the tapes directly to state authorities. An official multi-agency investigation shut down Blacklake permanently, exposing the illegal 1981 compound experiments and documenting the fate of all four missing investigators.',
  },
  bad_death: {
    code: 'ENDING 2 OF 2',
    label: 'Bad Ending · Claimed in the Sewer',
    title: 'Drowned Signal',
    epilogue:
      'With fewer than eight VHS tapes recovered, the emergency storm-drain hatch at the end of the flooded sewer remained welded shut under rusted iron bars. Trapped waist-deep in black runoff water with nowhere left to climb, Officer Matthew Riverston was overtaken by the mutated creature inside the concrete tunnel before his camcorder reel shredded to static.',
  },
};

export const TAPES: TapeRecord[] = [
  {
    id: 'tape_01',
    number: 'TAPE 01',
    title: 'Island Landfall — Mark & Jane',
    timestamp: 'JUL 13 1986 · 01:12:08',
    durationLabel: '00:18',
    durationSeconds: 18,
    zone: 'gatehouse',
    visualDescription:
      'Shaky handheld footage of Blacklake wooden dock in heavy pre-dawn fog. Mark Frost walks ahead toward the iron gate keypad and punches in four digits while Jane Aurelia holds the camera.',
    transcript: [
      'JANE (BEHIND LENS): "Timecode’s rolling, Mark. July 13, 1986. Island’s dead silent."',
      'MARK FROST: "Closed officially last year in eighty-five, untouched since—yet the gate keypad is live. If we move fast we sweep the grounds before dawn and get back on the boat."',
      'JANE: "Charles and Luke are cutting west toward the detention annex. Should we really split into pairs?"',
      'MARK: "Keep walkie-talkies on Channel 4. Decommission audit sheet says the night lock resets to 1-0-2-4."',
      '[DISTANT METALLIC SPLASH BENEATH THE PIER PILINGS]',
    ],
    clueHighlight: 'Gatehouse Keypad Code: 1024 (Visible at 00:08 in video)',
  },
  {
    id: 'tape_02',
    number: 'TAPE 02',
    title: 'Intake Hallway — Mark & Jane',
    timestamp: 'JUL 13 1986 · 01:28:40',
    durationLabel: '00:18',
    durationSeconds: 18,
    zone: 'reception',
    visualDescription:
      'Checkered linoleum corridor. Jane’s camcorder beam catches an empty wheelchair rolling itself past Isolation Cell 103 while Mark checks the locked doors.',
    transcript: [
      'MARK FROST: "Look at the dust tracks on the wheels. That chair rolled straight out of Cell 103."',
      'JANE AURELIA: "Wait—Charles? Luke? Come in on Channel 4. All I’m getting is dead carrier buzz."',
      '[LOW 60HZ HUM — FAINT GASPING OVER WALKIE-TALKIE SPEAKER]',
      'MARK: "Nurses’ Station needs a brass key. Check the isolation cot inside Cell 103 so we can push east."',
      '[SHARP KNOCKING BEHIND JANE’S SHOULDER — CAMERA WHIPS AROUND TO AN EMPTY HALLWAY]',
    ],
    clueHighlight: 'Brass Wing Key hidden inside Isolation Cell 103.',
  },
  {
    id: 'tape_03',
    number: 'TAPE 03',
    title: 'Night Rounds (Archival Security)',
    timestamp: 'OCT 24 1984 · 02:17:04',
    durationLabel: '00:20',
    durationSeconds: 20,
    zone: 'reception',
    visualDescription:
      'Grainy IR hospital surveillance feed sweeping past Cell 104—briefly catching an unnaturally huge, hunched humanoid figure lurking beside the doorway before static conceals it.',
    transcript: [
      '[HEAVY TAPE HISS — WET BREATHING INSIDE CELL CORRIDOR]',
      'ORDERLY (ARCHIVE): "Three years since Dr. Mercer forcibly injected Subject 408 with the physiological compound—his bones keep twisting. Keep him sealed in total darkness before the inspection board shuts us down."',
      '[CELL 104 DOOR STANDS AJAR. A TOWERING HUNCHED FIGURE RECOILS FROM THE CORRIDOR LAMP.]',
      'ORDERLY: "Lift override stays at 0-4-0-8 until morning. Use the steel lockers if you hear footsteps or scraping in the hall."',
      '[STATIC SURGE — TIMESTAMP JUMPS]',
    ],
    clueHighlight: 'Service Lift Override Code: 0408 (Scrub to 00:11)',
  },
  {
    id: 'tape_04',
    number: 'TAPE 04',
    title: 'Tank Session — Charles & Luke',
    timestamp: 'JUL 13 1986 · 02:14:19',
    durationLabel: '00:18',
    durationSeconds: 18,
    zone: 'hydrotherapy',
    visualDescription:
      'Luke’s camcorder pressed against cracked observation glass. Black water ripples inside an empty tub while three breaker switches flash in IR mode.',
    transcript: [
      'LUKE THOMAS (WHISPERING): "Charles, look at Tank Two. Nothing’s in the tub and the water’s breathing."',
      'CHARLES BARON: "Keep rolling. Mercer’s wiring sheet says Switch I and Switch III stay ON, Switch II stays OFF—otherwise the main relay trips."',
      '[GLASS CRACKS AUDIBLY — A PALE HAND PRESSES FROM THE INSIDE]',
      'LUKE: "Switch to IR Night Vision on these tiles! There’s phosphorus writing all over the wall!"',
    ],
    clueHighlight: 'Breaker Pattern: I UP (ON) · II DN (OFF) · III UP (ON)',
  },
  {
    id: 'tape_05',
    number: 'TAPE 05',
    title: 'Dropped Camera — Charles & Luke',
    timestamp: 'JUL 13 1986 · 02:38:15',
    durationLabel: '00:20',
    durationSeconds: 20,
    zone: 'basement',
    visualDescription:
      'Charles and Luke wade through ankle-deep black water toward Boiler Valves B and C before panicked walkie-talkie screams erupt and the towering mutant emerges directly in front of them—knocking the camera onto concrete.',
    transcript: [
      'CHARLES BARON (PANTING): "Luke, bleed Valve B north, then Valve C east, then Valve A—before that noise gets closer!"',
      '[WALKIE-TALKIE CRACKLES ON MARK & JANE’S END: SCREAMS CUTTING THROUGH STATIC]',
      'LUKE THOMAS: "Charles—DON’T MOVE! Something massive is right in front of us in the water!"',
      '[MONSTROUS MUTANT EMERGES FULL-FRAME INTO THE HALOGEN BEAM — ROARING IMPACT — CAMERA HITS CONCRETE AND CUTS OUT]',
    ],
    clueHighlight: 'Boiler Drain Sequence: Valve B -> Valve C -> Valve A (Charles & Luke’s dropped tape)',
  },
  {
    id: 'tape_06',
    number: 'TAPE 06',
    title: 'Jane’s Final Tape — Mark Frost',
    timestamp: 'JUL 13 1986 · 03:04:42',
    durationLabel: '00:16',
    durationSeconds: 16,
    zone: 'basement',
    visualDescription:
      'Jane Aurelia’s camera sprints down the lower corridor after she watched Charles and Luke’s dropped tape—capturing the monstrous mutant hunched over Mark Frost before its head snaps up, locks eyes with Jane, and charges the lens.',
    transcript: [
      'JANE AURELIA (SOBBING): "Mark! I saw Charles and Luke’s tape—it’s real, get out of the—" [GASPS]',
      '[THE TOWERING MUTANT HUNCHES OVER MARK FROST’S FALLEN BODY IN THE FLOODED AISLE]',
      'JANE: "No, no, no—Mark!"',
      '[THE MUTANT LIFTS ITS SKULL, LOCKS EYES DIRECTLY WITH JANE’S CAMERA, AND CHARGES STRAIGHT AT THE LENS — CUT TO BLACK]',
    ],
    clueHighlight: 'Hide inside steel lockers with your lamp off when panic rises.',
  },
  {
    id: 'tape_07',
    number: 'TAPE 07',
    title: '1981 Breach — Surgical Transfer',
    timestamp: 'OCT 19 1981 · 03:00:00',
    durationLabel: '00:22',
    durationSeconds: 22,
    zone: 'vault',
    visualDescription:
      'Illicit 1981 operating theatre surveillance reel fed onto twelve CCTV wall monitors and the main screen—showing researchers forcibly injecting an experimental compound into Subject #408 before the deformed creature tears loose.',
    transcript: [
      'DR. MERCER (1981): "Pin Subject #408 down and administer the full physiological alteration compound. Keep all twelve wall monitors synced."',
      '[SYRINGE PLUNGES — BONE CRACKING OVER SURGICAL MICROPHONE — MONITOR ALARMS PEAK]',
      'NURSE: "Doctor, the compound triggered an instant mutation—his spine’s arching, restraints are snapping!"',
      '[ROARING FEEDBACK — MUTATED SPECIMEN BREAKS FREE OF OPERATING TABLE AND LUNGES AT LENS]',
      'OFFICER NOTE: "Collect at least 8 of the 12 VHS tapes before entering the flooded storm sewer, or the exit ladder hatch stays sealed."',
    ],
    clueHighlight: 'Play Console -> Film jammed screen -> Drive Subject #408 back -> Exit to Backyard for Crowbar & Sewer Map -> Descend Sewer with 8+ tapes.',
  },
  {
    id: 'tape_08',
    number: 'TAPE 08',
    title: 'Crypt Recon — Mark Frost',
    timestamp: 'JUL 13 1986 · 01:18:19',
    durationLabel: '00:18',
    durationSeconds: 18,
    zone: 'graveyard',
    visualDescription:
      'Handheld IR sweep across the fog-drenched west cemetery plots and Stillwater Crypt recorded by Mark Frost before entering the main gate, catching the oversized mutant pacing beside the stone reliquary.',
    transcript: [
      '[WIND OVER GRAVEL — IRON CRYPT GATE GROANS OPEN]',
      'MARK FROST: "Before we hit the main gate, check the 1981–1984 records sealed under this crypt altar. Mercer (06), Vance (2), Hollis (9)."',
      '[CAMERA PANS OVER THREE CARVED HEADSTONES: MERCER (06), VANCE (2), HOLLIS (9).]',
      'MARK: "Wait—the stone lid is already slid aside. Something enormous is standing inside the crypt!"',
      '[HEAVY IRON DOOR CREAKS SHUT — TAPE AUDIO DISTORTS INTO DEEP HUM]',
    ],
    clueHighlight: 'Headstone Cipher: 0629 unlocks the Stone Crypt Reliquary.',
  },
  {
    id: 'tape_09',
    number: 'TAPE 09',
    title: 'Detention Sweep — Charles & Luke',
    timestamp: 'JUL 13 1986 · 01:51:33',
    durationLabel: '00:18',
    durationSeconds: 18,
    zone: 'cells',
    visualDescription:
      'Charles Baron’s sweep down the central guard aisle of Patient Detention Block ("The Cells") as iron cell gates shudder and a tall silhouette drags wall shackles inside Cell P-04.',
    transcript: [
      'CHARLES BARON: "Mark, Jane—we’re inside the west detention annex. They bolted patients behind prison bars here."',
      '[IRON GATE BARS RATTLE SHARPLY IN CELL P-04]',
      'LUKE THOMAS: "Kill the lamp! Someone’s shackles are still swinging against the concrete!"',
      '[HEAVY METAL CHAIN DRAGS ACROSS CONCRETE FLOOR — LOW GUTTURAL BREATH BEHIND THE BARS]',
      'CHARLES: "Check under the bunk in P-04—I dropped my backup cassette when the cell gate slammed!"',
    ],
    clueHighlight: 'Detention wing wall switches restore full caged corridor & cell row lighting.',
  },
  {
    id: 'tape_10',
    number: 'TAPE 10',
    title: 'Subject 408 Restraint Log',
    timestamp: 'JUL 13 1986 · 02:02:10',
    durationLabel: '00:20',
    durationSeconds: 20,
    zone: 'cells',
    visualDescription:
      'IR Night Vision sweep by Luke Thomas across Cell P-03, illuminating UV wall scratches above the bunk and 1981 experiment logs before the nine-foot mutant forces its shoulders up to the iron bars.',
    transcript: [
      '[IR CAPACITOR HUM — BUZZER SOUNDS DOWN DETENTION CORRIDOR]',
      'LUKE THOMAS: "Look at these 1981 injection logs: they dosed Subject #408 against his will to force physiological change. Instead he mutated—and now he’s blind in the dark, crawling across floors by scent alone."',
      '[IR CAMERA PANS TO BACK CONCRETE WALL — PHOSPHOR SCRATCHES GLOW IN GREEN NIGHT VISION]',
      'CHARLES BARON: "Stay in lit rooms or mask your scent with aerosol deodorant sprays. They moved his tank straight to Hydrotherapy."',
      '[CRACK OF STEEL BAR IMPACT — MUTATED SILHOUETTE DROPS LOW TO THE CONCRETE]',
    ],
    clueHighlight: 'Search both North & South barred detention rows and recover at least 8 of 12 tapes before entering the storm sewer.',
  },
  {
    id: 'tape_11',
    number: 'TAPE 11',
    title: 'Upper Offices Sweep — Mark & Jane',
    timestamp: 'JUL 13 1986 · 02:09:45',
    durationLabel: '00:18',
    durationSeconds: 18,
    zone: 'second_floor',
    visualDescription:
      'Handheld sweep down the Second Floor administration corridor as Mark inspects Dr. Mercer’s oak-paneled office, spotting oiled iron floor tracks beneath the heavy eastern bookcase.',
    transcript: [
      'MARK FROST: "We’re up on the Second Floor now—upper patient wards to the south, clerical offices and Dr. Mercer’s suite along the north hall."',
      'JANE AURELIA: "Look at the dust scratches on the floor in front of Mercer’s east bookcase. That whole wall cabinet sits on sliding steel rails."',
      '[LOW SCRAPING ECHOES FROM THE LARGE UPPER WARD BEHIND THEM — LIGHTS FLICKER DOWN THE SPINE CORRIDOR]',
      'MARK: "Check his anatomical ledger shelf beside the bookcase—the tilted gray volume looks like a mechanical release latch."',
      '[DOOR LATCH CLICKS IN THE DARK WARD BEHIND JANE — CAMERA SWINGS BACK INTO BLACKNESS]',
    ],
    clueHighlight: 'Pull the tilted anatomy book lever beside Dr. Mercer’s east bookcase to expose the Hidden Laboratory.',
  },
  {
    id: 'tape_12',
    number: 'TAPE 12',
    title: 'Compound 408 Trial — Oct 19, 1981',
    timestamp: 'OCT 19 1981 · 02:44:12',
    durationLabel: '00:20',
    durationSeconds: 20,
    zone: 'second_floor',
    visualDescription:
      'Archival ceiling-mounted surveillance tape recovered from Dr. Mercer’s concealed Second Floor laboratory—showing Subject #408 strapped into the steel injection chair beneath the surgical lamp before the forced compound dose triggers catastrophic mutation.',
    transcript: [
      'DR. E. MERCER (1981 ARCHIVE): "Zero-four-hundred hours. Administering 400cc of Compound 408 directly into the cervical vein. Seal the bookshelf partition—no orderly enters this lab without clearance."',
      '[SYRINGE PUMP WHINES — SHARP BONE FRACTURES OVER SURGICAL MICROPHONE — LEATHER STRAPS GROAN]',
      'LAB ASSISTANT: "Doctor, his scapulae are elongating and dermal necrosis is spreading across both arms—his retinas just burned white!"',
      'DR. MERCER: "Kill the surgical lamp! Keep him in darkness, haul the chair rig out through the service lift down to Hydrotherapy Tank Two before inspection!"',
      '[SUBJECT #408 TEARS ONE WRIST STRAP FREE AND SHATTERS THE SPECIMEN CYLINDER — STATIC CUT]',
    ],
    clueHighlight: 'Subject #408 was forcibly created inside Mercer’s hidden Second Floor laboratory.',
  },
];

export const NOTES: NoteRecord[] = [
  {
    id: 'note_01',
    code: 'CASE-01',
    title: 'Dispatch Order & Mark’s Pier Note',
    author: 'Officer Matthew Riverston / Mark Frost',
    date: 'Aug 03, 1986 · 23:10',
    zone: 'gatehouse',
    body: [
      'DISPATCH BRIEF (OFFICER MATTHEW RIVERSTON): Three weeks ago on July 13, 1986, four independent investigators—team leader Mark Frost, Jane Aurelia, Charles Baron, and Luke Thomas—landed on Blacklake Island to document allegations of illegal 1981 experiments. None returned.',
      'FOUND CLIPPED TO GUARD BOOTH (MARK FROST, JUL 13): "Facility was officially closed in 1985 and left untouched, yet the keypad runs off an auxiliary cell. Audit sheet puts the night lock at 1024 (Oct 24). Use your service .38 sparingly (G to fire, X to reload)—stun rounds stagger shadows, not steel doors."',
    ],
    clueHighlight: 'Main Iron Gate Keypad Code: 1024 · G fires .38 stun rounds, X reloads',
  },
  {
    id: 'note_02',
    code: 'CASE-02',
    title: 'Main Lobby Investigation Note',
    author: 'Jane Aurelia (Investigator)',
    date: 'Jul 13, 1986 · 01:24',
    zone: 'reception',
    body: [
      'Mark and I breached Main Reception while Charles and Luke went west into the detention block. Everything past the lobby is pitch-dark—ration spare camcorder cells and lean on the halogen lamp (F) instead of burning through Night Vision IR (N).',
      'We need the East Wing Keycard from the padlocked Nurses’ Station to enter the Large Infirmary. Check Isolation Cells 101–104 for a brass key.',
    ],
    clueHighlight: 'Search Isolation Cells for Brass Key -> Unlock Nurses’ Station -> East Infirmary',
  },
  {
    id: 'note_03',
    code: 'CASE-03',
    title: 'Mark’s Isolation Corridor Scratchpad',
    author: 'Mark Frost (Team Leader)',
    date: 'Jul 13, 1986 · 01:33',
    zone: 'reception',
    body: [
      'Spotted the Brass Wing Key wedged beneath the mattress inside Isolation Cell 103.',
      'To anyone following us—unlit corridors wear your nerves down fast; once composure drops below 25%, the dark fills with phantom voices and shapes. Stay inside illuminated rooms or slip into an empty steel ward locker with your lamp off to recover.',
    ],
    clueHighlight: 'Brass Wing Key in Cell 103 · Lit rooms & lockers restore sanity (<25% triggers hallucinations)',
  },
  {
    id: 'note_04',
    code: 'CASE-04',
    title: 'Nurses’ Station Power Note',
    author: 'Jane Aurelia (Investigator)',
    date: 'Jul 13, 1986 · 01:41',
    zone: 'reception',
    body: [
      'Pulled the East Wing Keycard off the Nurses’ Station desk. Ceiling transformers east of this lobby have been dead since the 1985 closure—total blackout ahead.',
      'Field note: halogen lamp draws cells slowly, whereas IR Night Vision drains batteries fast. Save IR strictly for reading faded UV wall markings.',
    ],
    clueHighlight: 'Lamp drains slowly · Save fast-draining IR Night Vision for hidden UV wall marks',
  },
  {
    id: 'note_05',
    code: 'CASE-05',
    title: 'Breaker Relay Field Sketch',
    author: 'Charles Baron (Investigator)',
    date: 'Jul 13, 1986 · 02:18',
    zone: 'hydrotherapy',
    body: [
      'Luke and I traced the East Service Lift cabling to the Hydrotherapy breaker box. Tank II leaked into the middle circuit, blowing the main cartridge—you will need a fresh High-Voltage Relay Fuse from the Cells East Supply Cage before these switches carry load.',
      'Once fused, leave Switch I UP (ON), Switch II DOWN (OFF), and Switch III UP (ON). Then enter 0408 on the lift keypad.',
    ],
    clueHighlight: 'Needs Relay Fuse (Cells East Cage) · Breakers: I UP · II DN · III UP · Lift: 0408',
  },
  {
    id: 'note_06',
    code: 'CASE-06',
    title: 'Four-Investigator Field Roster',
    author: 'Mark Frost (Team Leader)',
    date: 'Jul 13, 1986 · 01:08',
    zone: 'hydrotherapy',
    body: [
      'Pair A (Mark Frost & Jane Aurelia): Pier Gatehouse, Reception, Infirmary, and Crypt perimeter. Pair B (Charles Baron & Luke Thomas): Detention Block ("The Cells"), Hydrotherapy, and Sub-Basement.',
      'Twelve T-120 VHS evidence reels are logged across the island—recover at least 8 of the 12 reels so the emergency storm sewer exit latch releases.',
    ],
    clueHighlight: '12 VHS tapes across Blacklake · At least 8 needed for Sewer Exit',
  },
  {
    id: 'note_07',
    code: 'CASE-07',
    title: 'Sub-Basement Valve Sequence',
    author: 'Charles Baron (Investigator)',
    date: 'Jul 13, 1986 · 02:32',
    zone: 'basement',
    body: [
      'Power is completely dead down in the Flooded Sub-Basement—you cannot see two feet ahead without the camcorder lamp or IR.',
      'The heavy hatch to the lower CCTV Screening Room is pressure-locked behind three steam manifolds. Bleed them in strict order: Valve B (North Boiler) -> Valve C (East Sump) -> Valve A (South Trunk).',
    ],
    clueHighlight: 'Drain Sequence: Valve B -> Valve C -> Valve A',
  },
  {
    id: 'note_08',
    code: 'CASE-08',
    title: 'Jane’s Torn Notebook Page',
    author: 'Jane Aurelia (Investigator)',
    date: 'Jul 13, 1986 · 02:56',
    zone: 'basement',
    body: [
      'Charles and Luke vanished down here—all we heard were screams over the walkie-talkies before I found their dropped camera by the north locker and played the tape. Something monstrous stepped right out of the dark in front of them.',
      'I’m racing south to warn Mark before it finds him. If you’re searching after us and panic hits, hide inside the steel maintenance lockers with your lamp OFF.',
    ],
  },
  {
    id: 'note_09',
    code: 'CASE-09',
    title: 'Luke’s Screening Console Note',
    author: 'Luke Thomas (Investigator)',
    date: 'Jul 13, 1986 · 02:26',
    zone: 'vault',
    body: [
      'Made it to the CCTV Security Room briefly before heading back up for Charles. Every ceiling fixture is dead—total blackout until you power up the Central Screening Console.',
      'Threaded the master reel INCIDENT 408 onto the overhead projector—the forced compound injection footage proving what they did to Subject 408. Note: the 1981 transport mechanism jams constantly on eject. If the tape sticks inside the deck, aim your camcorder straight at the projection screen to record the feed, then unbolt the East Rear Grounds Stairwell into the Sanatorium Backyard!',
    ],
    clueHighlight: 'Play Console -> Film Screen if jammed -> Drive Mutant back -> Exit East Stairwell to Backyard.',
  },
  {
    id: 'note_10',
    code: 'MAP-02',
    title: 'Storm Sewer Outfall Map',
    author: 'Blacklake Civil Engineering Survey (1981)',
    date: 'Jul 13, 1986 · 02:29',
    zone: 'backyard',
    body: [
      'Annotated utility blueprint found beside the Heavy Steel Crowbar inside the Massive Main Storage Building at the end of the Backyard storage row. Pinpoints a bolted cast-iron Storm Sewer Manhole Shaft in the South-East drainage clearing beyond the old stone well.',
      'Use the Crowbar from Main Storage to pry open the rusted manhole cover, descend into the flooded culvert to finish wounded Subject #408, climb the south exit ladder (unbolts at 8/12 tapes), and escape via the Memorial Graveyard Pier Boat.',
    ],
    schematicLines: [
      'SANATORIUM BACKYARD -> STORM SEWER OUTFALL',
      '+----------------------------------------------+',
      '|  [MAIN STORAGE BLDG] -> Crowbar + Sewer Map  |',
      '|           |                                  |',
      '|           v  (Past Stone Well & Shed Row)    |',
      '|  [SE DRAINAGE APRON] -> Rusted Manhole Hatch |',
      '|           |  (Pry Open with Crowbar)        |',
      '|           v                                  |',
      '|  ======= FLOODED CULVERT (-26m -> +26m) ===  |',
      '|  |  [!] Wounded Subject 408 Final Stand   |  |',
      '|  ======= SOUTH MANHOLE SHAFT (+25m) =======  |',
      '|           |  VERTICAL LADDER (8/12 TAPES)    |',
      '|           v                                  |',
      '|  [MEMORIAL GRAVEYARD -> SOUTH PIER BOAT]     |',
      '+----------------------------------------------+',
    ],
    clueHighlight: 'Backyard Main Storage (Crowbar + Map) -> Pry SE Manhole Hatch -> Kill Subject #408 in Sewer -> Climb South Ladder.',
  },
  {
    id: 'note_11',
    code: 'CASE-11',
    title: 'Boathouse Backup Skiff Note',
    author: 'Officer Matthew Riverston (Field Note)',
    date: 'Aug 03, 1986 · 23:13',
    zone: 'gatehouse',
    body: [
      'Moored the police skiff along the south graveyard pier past the cemetery iron gate in case the main gate seals behind me.',
      'Recovered spare NiCd cells and .38 Special stun rounds inside the boathouse shed. Keep the halogen lamp ready in unlit corridors and conserve IR cells for hidden UV wall notes.',
    ],
    clueHighlight: 'Moored escape boat waits beyond the West Graveyard South Pier Gate.',
  },
  {
    id: 'note_12',
    code: 'CASE-12',
    title: 'Mirrored Corridor Warning',
    author: 'Mark Frost (Team Leader)',
    date: 'Jul 13, 1986 · 01:37',
    zone: 'reception',
    body: [
      'Twice when Jane clicked her lamp off, tall shadows lingered at the far corner of the ward—yet every doorway stood empty when I swung my beam back over.',
      'Keep your halogen beam aimed straight at dark corners whenever your nerves fray; bright light scatters peripheral apparitions, and a .38 round will drop a manifestation fast.',
    ],
    clueHighlight: 'Halogen lamp light & .38 rounds disperse corner stalkers and slow panic.',
  },
  {
    id: 'note_13',
    code: 'CASE-13',
    title: 'Drainage Pipe Echoes',
    author: 'Luke Thomas (Investigator)',
    date: 'Jul 13, 1986 · 02:19',
    zone: 'hydrotherapy',
    body: [
      'Pressed my ear against the Cold Shower floor grate—there’s running water and heavy scraping directly beneath us.',
      'Charles swears something answered when he tapped twice on the tile wall. Grab every battery cell and .38 cartridge box you spot before taking the lift down.',
    ],
  },
  {
    id: 'note_14',
    code: 'CASE-14',
    title: 'Charles’s Dropped Walkie Card',
    author: 'Charles Baron (Investigator)',
    date: 'Jul 13, 1986 · 02:36',
    zone: 'basement',
    body: [
      'Mark, Jane—if you find this by the sump catwalk, don’t splash blindly through the dark water. Stay quiet, hide in a maintenance locker with your lamp off if panic hits, and follow the valve pipes south.',
      'Dropped a spare NiCd cell beside this card. Heading back north with Luke to bleed Valve B—wait, our walkie just cut to static—',
    ],
  },
  {
    id: 'note_15',
    code: 'CASE-15',
    title: 'Graveyard Crypt Cipher Note',
    author: 'Mark Frost (Team Leader)',
    date: 'Jul 13, 1986 · 01:16',
    zone: 'graveyard',
    body: [
      'Walked west into the fog cemetery before we unlocked the main gate. Someone sealed a covert Stillwater reel inside the Stone Crypt Altar before the 1985 closure.',
      'Copied the cipher off the three marked headstones along the fog walk: E. Mercer (06), R. Vance (2), and D. Hollis (9) -> 0629. Heard fingernails scratching inside the stone tombs the whole time I was writing.',
    ],
    clueHighlight: 'Crypt Altar Cipher: 0629 -> Retrieve Tape 08 inside the Crypt.',
  },
  {
    id: 'note_16',
    code: 'MAP-01',
    title: 'Luke’s Sub-Basement Escape Sketch',
    author: 'Luke Thomas (Annotated Blueprint)',
    date: 'Jul 13, 1986 · 02:22',
    zone: 'hydrotherapy',
    body: [
      'Copied this off a faded 1981–1985 maintenance blueprint in the Observation Booth. Reception seals shut once you descend, so the only route back outside runs through a concealed iron SECRET SEWER DOOR on the SOUTH-WEST wall of the Sub-Basement (between the south locker and Valve A).',
      'The blueprint warns that the vertical exit ladder hatch at the far end of the flooded sewer tunnel is tied to the archive security latch: recover at least 8 of the 12 VHS tapes before entering the sewer, or the exit ladder hatch stays sealed shut.',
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
    clueHighlight: 'Secret Sewer Door at SW Sub-Basement wall · Collect at least 8/12 tapes so the Sewer Exit Ladder unlatches.',
  },
  {
    id: 'note_17',
    code: 'CASE-17',
    title: 'Blackout Ward Airlock Log',
    author: 'Jane Aurelia (Investigator)',
    date: 'Jul 13, 1986 · 01:54',
    zone: 'infirmary',
    body: [
      'Complete electrical blackout across the entire St. Jude Infirmary—without a camcorder lamp or Night Vision, you can barely see the bed frames.',
      'Mark spotted the Hydrotherapy Airlock Key inside this South-West Surgical Scrub & Prep Bay. Carry it east across the fourteen-bed ward to unbolt the Hydrotherapy Wing Airlock.',
    ],
    clueHighlight: 'Hydrotherapy Airlock Key inside Infirmary SW Scrub Room -> East Hydrotherapy Airlock',
  },
  {
    id: 'note_18',
    code: 'CASE-18',
    title: 'Curtain Wing Audio Log',
    author: 'Mark Frost (Team Leader)',
    date: 'Jul 13, 1986 · 02:01',
    zone: 'infirmary',
    body: [
      'Swept past Beds 05 through 12 in pitch darkness. Kept hearing wet chuckling and shuffling beneath the privacy curtains right beside me, yet every time Jane flashed her lamp down the aisle, nobody was there.',
      'Don’t linger between the cots if your battery is low—grab the airlock key and move east.',
    ],
  },
  {
    id: 'note_19',
    code: 'CASE-19',
    title: 'Cemetery Pier Gate Escape Note',
    author: 'Jane Aurelia (Investigator)',
    date: 'Jul 13, 1986 · 02:07',
    zone: 'infirmary',
    body: [
      'Found a groundskeeper’s note near the east nurses’ island explaining the South Pier Gate padlock back in the cemetery: if you climb out of the storm sewer into the graveyard fog, line up the 4 Symbol & Date tumblers (Cross, Skull, Crescent, Lantern) from the fog-lit tombstones and crypt plaque to reach the pier boat.',
    ],
    clueHighlight: 'Graveyard Pier Gate uses the 4 Tombstone & Crypt Symbol/Date seals -> Escape Boat.',
  },
  {
    id: 'note_20',
    code: 'CASE-20',
    title: 'Detention Block Intake Sheet',
    author: 'Orderly Desk Ledger (1981–1985)',
    date: 'Oct 23, 1984 · 23:55',
    zone: 'cells',
    body: [
      'Six reinforced iron cells (P-01 through P-06) wired onto two wall circuit switches inside the guard aisle. Keep bright lights ON whenever containment subject 408 is loose—post-injection degeneration left it blind in pitch darkness, forced to crawl slowly and track staff solely by scent.',
      'Orderlies stored aerosol deodorant canisters across wings: spray walls or floors [C] to mask and divert its scent trail, kill room lights to slip past under IR, or drive it back into shadow vents with strong halogen beams and .38 rounds.',
    ],
    clueHighlight: 'Deodorant [C] masks/misleads scent · Crawling mutant hates light & refuses lit rooms',
  },
  {
    id: 'note_21',
    code: 'CASE-21',
    title: 'Detention Supply Cage Memo',
    author: 'Grounds Maintenance Log (1985 Closure)',
    date: 'Jun 19, 1985 · 19:40',
    zone: 'cells',
    body: [
      'Decommission order: lock the Heavy Searchlight Torch [Q] and spare High-Voltage Relay Fuse inside the North-East Detention Supply Cage before closing the ward. An orderly dropped the Detention Cage Key inside Cell P-05 before the block cleared out.',
      'The exterior Rear Yard bulkhead stays welded from the deep CCTV Security Wing until the screening room locks release.',
    ],
    clueHighlight: 'Detention Cage Key in Cell P-05 -> Opens NE Cells Supply Cage (Heavy Torch [Q] & Relay Fuse)',
  },
  {
    id: 'note_22',
    code: 'CASE-22',
    title: 'Groundsman’s Yard Shed Log',
    author: 'Blacklake Groundskeeping (1985)',
    date: 'Jul 13, 1986 · 01:44',
    zone: 'backyard',
    body: [
      'Twelve-foot compound walls and rusted spike wire seal the whole rear grounds—no climbing out over the perimeter. The row of decaying storage sheds behind the old stone well holds leftover .38 rounds and aerosol cans, leading east into the Massive Main Storage Building.',
      'Locked our Heavy Steel Crowbar and the 1981 Storm Sewer Outfall Map inside Main Storage before leaving. Grab both if you need to pry open the rusted manhole shaft in the South-East drainage clearing.',
    ],
    clueHighlight: 'Search the Massive Main Storage Building (NE) for Crowbar & Sewer Map -> Open SE Manhole Hatch',
  },
  {
    id: 'note_23',
    code: 'CASE-23',
    title: 'Vault Transfer & Relic Log',
    author: 'Clinical Archivist Record (1984)',
    date: 'Oct 22, 1984 · 01:15',
    zone: 'hydrotherapy',
    body: [
      'Left both the Vault Security Keycard and the Second Floor Elevator Keycard inside the Hydrotherapy Observation Booth desk drawer before transferring Dr. Mercer’s confiscated Silver Crucifix into the St. Jude Infirmary Isolation Annex.',
      'Take the Elevator Keycard back to the Main Reception Lobby Service Elevator to reach Dr. Mercer’s Second Floor suite, and bring the Vault Keycard into the Sub-Basement to unseal the CCTV Room Hatch.',
    ],
    clueHighlight: 'Vault & Second Floor Elevator Keycards in Hydrotherapy Booth · Crucifix in Infirmary Annex',
  },
  {
    id: 'note_24',
    code: 'CASE-24',
    title: 'Second Floor Staff Duty Memo',
    author: 'Head Nurse R. Hollis (1984)',
    date: 'Oct 18, 1984 · 22:40',
    zone: 'second_floor',
    body: [
      'Notice to night-shift staff: every Second Floor wing—Staff Break Lounge, Main Administration, Director Mercer’s Office, Storage Bays, and Large Patient Wards—runs on independent wall circuit switches beside each doorway.',
      'Keep room lights switched ON while crossing the upper wards if you hear wet scraping in the spine corridor. Maintenance also padlocked the old West Fire Escape stairwell and moved the tall Wooden Extension Ladder into the SE Orderly Equipment Room below the ceiling attic hatch in SW Storage.',
    ],
    clueHighlight: 'Toggle Second Floor wall switches · SE Orderly Room holds the Extension Ladder for the SW Storage Attic Hatch.',
  },
  {
    id: 'note_25',
    code: 'CASE-25',
    title: 'Director Suite Security Ledger',
    author: 'Blacklake Administration (1985)',
    date: 'Jun 12, 1985 · 16:15',
    zone: 'second_floor',
    body: [
      'Decommission Audit: Prior to sealing the Second Floor elevator from Main Reception, Dr. E. Mercer locked all Compound 408 trial records and backup surveillance reels inside his concealed research wing.',
      'Entry to Dr. Mercer’s secret wing is masked behind the floor-to-ceiling mahogany bookcase along the east wall of the Director’s Office. Pull the tilted gray anatomical ledger beside the bookcase to engage the sliding rail motor.',
    ],
    clueHighlight: 'Director’s Office East Wall -> Pull Tilted Anatomy Book beside Bookcase -> Hidden Lab.',
  },
  {
    id: 'note_26',
    code: 'CASE-26',
    title: 'Compound 408 Physiological Log',
    author: 'Dr. E. Mercer (Restricted File)',
    date: 'Oct 19, 1981 · 03:18',
    zone: 'second_floor',
    body: [
      'SUBJECT #408 — POST-INJECTION SUMMARY: Forced administration of 400cc Compound 408 produced irreversible hyper-osseous stretching (+38% humerus/femur growth), systemic dermal necrosis, and complete optic nerve burnout.',
      'Specimen now travels in an elongated, low-profile crawl, completely blind in darkness yet hyper-reactive to auditory spikes and scent trails. Transferring Subject #408 down to Hydrotherapy Tank II before inspection arrives.',
    ],
    clueHighlight: 'Confirms Subject #408 was engineered here · Recover Tape 12 from the stainless lab bench.',
  },
  {
    id: 'note_27',
    code: 'CASE-27',
    title: 'Blacklake 1981 Cover-Up Ledger',
    author: 'Dr. E. Mercer (Sealed Attic Strongbox)',
    date: 'Nov 02, 1984 · 04:08',
    zone: 'attic',
    body: [
      'STATE AUDIT FALSIFICATION RECORD: Displaced all unredacted Compound 408 procurement invoices and Subject #408 intake transfer sheets into the cedar gable loft behind the 1954 clock pediment.',
      'If inspectors inspect the Second Floor, pull the extension ladder from the SW Storage ceiling hatch before locking the lobby service elevator. Nobody looks above the rafters.',
    ],
    clueHighlight: 'Proves Dr. Mercer hid the unredacted 1981 black-budget funding ledger inside the Secret Attic.',
  },
  {
    id: 'note_28',
    code: 'CASE-28',
    title: 'Attic Isolation Intake Tag — #408',
    author: 'Night Orderly Transfer Log (1981)',
    date: 'Oct 18, 1981 · 23:50',
    zone: 'attic',
    body: [
      'INTAKE TAG #408: Prior to the midnight surgical injection, patient #408 was held off-roster on a strapped cot under the south clock gears for four nights so ward nurses would never log his name.',
      'Left spare .38 rounds and a battery cell beside the chimney trunk—if you hear claws below the floorboards, wait out the dark beneath the rafters before climbing back down.',
    ],
    clueHighlight: 'Documents Subject #408’s off-roster attic confinement prior to the October 1981 Lab Trial.',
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
  rawVisuals: false,
};

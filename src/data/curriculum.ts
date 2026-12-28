import type {
  BlockSlot,
  BlockTemplate,
  ChewItem,
  CrateRule,
  DogProfile,
  VocabularyEntry,
} from '../types/models.ts';
import { subtractDaysISO, toLocalDateISO } from '../utils/dates.ts';

export const BLOCK_SLOT_ORDER: BlockSlot[] = [
  'morning',
  'midday',
  'afternoon',
  'evening',
];

export const TRACKED_COMMANDS = ['Sit', 'Down', 'Place', 'Come', 'Crate'] as const;

export function createDefaultDogProfile(referenceDate = new Date()): DogProfile {
  // Pre-populate for BoBo at 13 weeks old (91 days)
  const todayISO = toLocalDateISO(referenceDate);
  const birthDateISO = subtractDaysISO(todayISO, 91);

  return {
    id: 'bo-default',
    name: 'BoBo',
    birthDateISO,
    breedNotes: '13-week puppy • House leash on whenever out of crate',
    blockReminderTimes: {
      morning: '07:30',
      midday: '12:00',
      afternoon: '15:30',
      evening: '18:30',
    },
    enableCrateCycleReminders: true,
    crateCycleIntervalMinutes: 180,
  };
}

export const BLOCK_TEMPLATES: BlockTemplate[] = [
  {
    id: 'block-morning',
    slot: 'morning',
    order: 1,
    title: 'Morning Block',
    windowLabel: 'Breakfast',
    usesMealKibble: true,
    subtitle: 'Marker clarity, Place bed foundation, and indoor recall using breakfast kibble.',
    drills: [
      {
        id: 'morning-d1',
        title: '"Yes" Marker Reps + Sit & Down Luring',
        shortTitle: 'Yes + Sit & Down',
        durationSeconds: 300,
        hardCapEnforced: false,
        targetCommands: ['Yes', 'Sit', 'Down'],
        markerTiming: 'Say "Yes" the exact split-second hips or elbows touch the floor.',
        cueWordNotes: [
          'Feed directly from BoBo’s breakfast kibble portion.',
          'Hold kibble at nose level, lure slowly up/back for Sit, straight down between paws for Down.',
          'Say "Yes" first, pause half a beat, then deliver kibble — marker predicts reward.',
          'Keep reps brisk and upbeat; reset position with a quick step away.',
        ],
        rewardType: 'food',
      },
      {
        id: 'morning-d2',
        title: 'Place Command Foundations',
        shortTitle: 'Place + Break',
        durationSeconds: 300,
        hardCapEnforced: false,
        targetCommands: ['Place', 'Break'],
        markerTiming: 'Say "Yes" as all 4 paws land on bed/cot; say "Break" to release off.',
        cueWordNotes: [
          'Lure all four paws onto the raised cot or mat, then mark "Yes" + feed on the bed.',
          'Build 3–10 seconds of calm stay while paying calm kibble on the bed.',
          'Always end each rep deliberately with "Break" + toss one piece off the bed.',
          'Never let BoBo self-release; gently guide back with house leash if he steps off early.',
        ],
        rewardType: 'food',
      },
      {
        id: 'morning-d3',
        title: 'Indoor Come Recall + Calm Crate Finish',
        shortTitle: 'Come + Crate',
        durationSeconds: 300,
        hardCapEnforced: false,
        targetCommands: ['Come', 'Crate'],
        markerTiming: 'Say "Yes" the instant BoBo turns and commits toward you.',
        cueWordNotes: [
          'Practice short 6–10 ft recalls on house leash across a quiet room.',
          'Back up invitingly, say "Come" once cheerfully, mark "Yes", reward right at your knees.',
          'Finish the last 60 seconds by luring into the crate on "Crate", mark "Yes", feed calmly inside.',
          'Close latch quietly only after BoBo settles calmly for a breath.',
        ],
        rewardType: 'food',
      },
    ],
  },
  {
    id: 'block-midday',
    slot: 'midday',
    order: 2,
    title: 'Midday Block',
    windowLabel: 'Midday',
    usesMealKibble: false,
    subtitle: 'Strict 5-min Boring Hands, structured toy play with leash rules, and chew settle.',
    drills: [
      {
        id: 'midday-d1',
        title: '"Boring Hands" Touch Desensitization',
        shortTitle: 'Boring Hands (5m Cap)',
        durationSeconds: 300,
        hardCapEnforced: true,
        targetCommands: ['Yes', 'No'],
        markerTiming: 'Mark "Yes" for 2 seconds of soft mouth or calm skin contact without biting.',
        cueWordNotes: [
          'STRICT 5:00 CAP — timer auto-locks at 05:00 so BoBo never gets over-aroused.',
          'Keep hands slow, low, and boring; gently touch collar, ears, paws, and chest.',
          'If teeth touch skin, stay calm: follow the 6-step Bite Protocol using the house leash.',
          'End while BoBo is still winning — calm neutrality beats long endurance.',
        ],
        rewardType: 'food',
      },
      {
        id: 'midday-d2',
        title: 'Structured Toy/Tug Play + Bite Protocol',
        shortTitle: 'Toy Play + Bite Rules',
        durationSeconds: 300,
        hardCapEnforced: false,
        targetCommands: ['Yes', 'No', 'Break'],
        markerTiming: 'Say "Yes" + present active toy ONLY after 2 seconds of calm.',
        cueWordNotes: [
          'Keep house leash on at all times during play.',
          'Hold long plush or rope tug away from fingers so BoBo targets the toy, not hands.',
          'If teeth hit skin or sleeves: calm "No", 1 ft leash pressure away, release on relax, wait 2s, "Yes" + toy.',
          'Keep intensity medium — if BoBo starts lunging repeatedly, tap End Early (Overtired).',
        ],
        rewardType: 'toy',
      },
      {
        id: 'midday-d3',
        title: 'Crate Settle with Wear-Down Chew',
        shortTitle: 'Crate + Chew Settle',
        durationSeconds: 300,
        hardCapEnforced: false,
        targetCommands: ['Crate'],
        markerTiming: 'Say "Yes" when BoBo lies down calmly inside crate before placing chew.',
        cueWordNotes: [
          'Cue "Crate", guide calmly inside, and reward quiet posture.',
          'Offer a wear-down chew (frozen Kong, coffee wood, or bully stick in safety holder).',
          'Sit nearby quietly for 2–3 minutes so crate equals calm decompression, not isolation.',
          'Transition smoothly into BoBo’s midday crate nap.',
        ],
        rewardType: 'chew',
      },
    ],
  },
  {
    id: 'block-afternoon',
    slot: 'afternoon',
    order: 3,
    title: 'Afternoon Block',
    windowLabel: 'Afternoon',
    usesMealKibble: false,
    subtitle: 'High-value crate enthusiasm, open-door impulse control, and brief independence.',
    drills: [
      {
        id: 'afternoon-d1',
        title: 'Rapid Crate Entry Reps',
        shortTitle: 'Rapid Crate Reps',
        durationSeconds: 300,
        hardCapEnforced: false,
        targetCommands: ['Crate', 'Yes', 'Break'],
        markerTiming: 'Say "Yes" the moment all 4 paws cross inside the crate.',
        cueWordNotes: [
          'Keep the crate door open for fast, fun in-and-out repetitions.',
          'Cue "Crate", lure inside, mark "Yes", feed deep at the back of the crate.',
          'Release with "Break" after 2–3 seconds so BoBo learns entering is rewarding, not a trap.',
          'Aim for 10–15 clean, eager entries without latching the door.',
        ],
        rewardType: 'food',
      },
      {
        id: 'afternoon-d2',
        title: 'Open-Door Threshold Drill',
        shortTitle: 'Open-Door Threshold',
        durationSeconds: 300,
        hardCapEnforced: false,
        targetCommands: ['Crate', 'Break'],
        markerTiming: 'Say "Yes" when door cracks open and BoBo stays seated/lying inside.',
        cueWordNotes: [
          'With BoBo in the crate, touch the latch; if he rushes forward, calmly close the door without scolding.',
          'Crack the door 2 inches, then halfway, then wide open — reward calm waiting inside.',
          'Wait for quiet stillness before giving the "Break" release cue to exit.',
          'Prevents door-bolting and teaches BoBo that calm self-control opens doors.',
        ],
        rewardType: 'food',
      },
      {
        id: 'afternoon-d3',
        title: 'Short Step-Away Independence Reps',
        shortTitle: 'Step-Away Calm',
        durationSeconds: 300,
        hardCapEnforced: false,
        targetCommands: ['Crate', 'Place'],
        markerTiming: 'Say "Yes" upon returning while BoBo is still quiet and settled.',
        cueWordNotes: [
          'Ask BoBo to settle on Place or in the crate, take 2 steps back, pause 3–5 seconds, return and reward.',
          'Gradually step out of direct sight for 5–15 seconds only if BoBo stays calm.',
          'Always return and reward quiet behavior — never reward barking or pawing.',
          'Keep endings calm and low-key so departures feel normal and predictable.',
        ],
        rewardType: 'food',
      },
    ],
  },
  {
    id: 'block-evening',
    slot: 'evening',
    order: 4,
    title: 'Evening Block',
    windowLabel: 'Dinner',
    usesMealKibble: true,
    subtitle: 'Second strict 5-min Boring Hands, fading lures on mixed commands, and evening settle.',
    drills: [
      {
        id: 'evening-d1',
        title: 'Second "Boring Hands" Drill',
        shortTitle: 'Boring Hands (5m Cap)',
        durationSeconds: 300,
        hardCapEnforced: true,
        targetCommands: ['Yes', 'No'],
        markerTiming: 'Mark "Yes" for calm acceptance of slow hand touch near collar and paws.',
        cueWordNotes: [
          'STRICT 5:00 CAP — timer locks at 05:00; puppies are witching-hour sensitive at dusk.',
          'Use dinner kibble to reinforce calm, loose posture while hands move slowly nearby.',
          'If BoBo gets mouthy, calmly run the 6-step leash protocol — never pull hands away rapidly like prey.',
          'Stop early for a crate nap if BoBo escalates into repeated lunging.',
        ],
        rewardType: 'food',
      },
      {
        id: 'evening-d2',
        title: 'Mixed Sit / Down / Place / Come (Fade Lures)',
        shortTitle: 'Mixed Commands',
        durationSeconds: 300,
        hardCapEnforced: false,
        targetCommands: ['Sit', 'Down', 'Place', 'Come'],
        markerTiming: 'Mark "Yes" immediately when BoBo responds to the cue + subtle hand signal.',
        cueWordNotes: [
          'Use an empty hand signal first, then feed dinner kibble from the opposite hand after "Yes".',
          'Mix sequences unpredictably: Sit → Place → Break → Come → Down.',
          'Say each cue once clearly; wait 2 seconds for BoBo to think before helping.',
          'Keep energy focused and calm so dinner winds BoBo down rather than hyping him up.',
        ],
        rewardType: 'food',
      },
      {
        id: 'evening-d3',
        title: 'Evening Calm Crate Transition',
        shortTitle: 'Evening Crate Wind-Down',
        durationSeconds: 300,
        hardCapEnforced: false,
        targetCommands: ['Crate'],
        markerTiming: 'Say "Yes" softly as BoBo drops his chin or curls calmly inside.',
        cueWordNotes: [
          'Cue "Crate" using the last pieces of dinner kibble tossed gently to the back.',
          'Lower voice tone and dim nearby stimulation for smooth evening decompression.',
          'Offer a safe chew if needed while BoBo transitions to sleep.',
          'Never open the crate for whining; wait for 5+ seconds of quiet first.',
        ],
        rewardType: 'chew',
      },
    ],
  },
];

export function getBlockTemplateById(blockId: string): BlockTemplate | undefined {
  return BLOCK_TEMPLATES.find((b) => b.id === blockId);
}

export const VOCABULARY_GUIDE: VocabularyEntry[] = [
  {
    word: 'Yes',
    category: 'marker',
    role: 'Positive bridge marker — tells BoBo "that exact moment earned a reward."',
    exactTiming: 'Within 0.5 seconds of the desired posture, eye contact, or 2s calm pause.',
    immediateNextAction: 'Pause half a beat, then deliver kibble, active toy, or praise — every "Yes" pays.',
  },
  {
    word: 'No',
    category: 'marker',
    role: 'Calm, neutral boundary marker — interrupts unwanted behavior without anger.',
    exactTiming: 'The exact instant teeth touch skin, paws jump up, or BoBo breaks a boundary.',
    immediateNextAction: 'Apply steady 1 ft house-leash pressure away (never push with hands), release immediately when he relaxes.',
  },
  {
    word: 'Break',
    category: 'release',
    role: 'Official release cue — ends a stationary hold (Place, Crate threshold, Sit/Down).',
    exactTiming: 'Only after BoBo holds calm stillness and waits for your permission.',
    immediateNextAction: 'Step back slightly or toss a reward off the mat/out the door so BoBo learns you control release.',
  },
  {
    word: 'Crate',
    category: 'command',
    role: 'Cue to voluntarily walk all 4 paws into the crate and settle calmly.',
    exactTiming: 'Say once clearly as you gesture toward the open crate entrance.',
    immediateNextAction: 'Mark "Yes" when all 4 paws cross inside, feed deep at the back, then latch or release with "Break".',
  },
  {
    word: 'Sit',
    category: 'command',
    role: 'Default polite stationary posture for meals, greetings, and calm focus.',
    exactTiming: 'Say once before lifting the food lure slightly up and back over BoBo’s nose.',
    immediateNextAction: 'Mark "Yes" the instant hips touch the floor, pay kibble, then release with "Break".',
  },
  {
    word: 'Down',
    category: 'command',
    role: 'Settling posture that lowers puppy arousal and builds impulse control.',
    exactTiming: 'From Sit or Stand, say "Down" once and move hand straight down between front paws.',
    immediateNextAction: 'Mark "Yes" when elbows hit the floor, deliver food directly between paws to keep BoBo grounded.',
  },
  {
    word: 'Place',
    category: 'command',
    role: 'Go to a designated raised cot or bed and stay until released.',
    exactTiming: 'Say "Place" once while pointing toward the bed/cot.',
    immediateNextAction: 'Mark "Yes" when all 4 paws are on the bed, pay calmly on the mat, end with "Break".',
  },
  {
    word: 'Come',
    category: 'command',
    role: 'High-value recall — drop everything and return straight to you.',
    exactTiming: 'Say "Come" once in an upbeat tone while slightly stepping backward.',
    immediateNextAction: 'Mark "Yes" the instant BoBo commits toward you, reward generously right at your knees.',
  },
];

export const CRATE_RULES: CrateRule[] = [
  {
    id: 'rule-bolting',
    title: 'Prevent Door Bolting',
    summary: 'Open door does NOT mean free exit — "Break" is the only exit permission.',
    steps: [
      'Unlatch slowly; if BoBo lunges toward the crack, calmly swing the door shut without scolding.',
      'Only open wider while BoBo keeps all 4 paws inside in a calm Sit or Down.',
      'Once the door stays open 2–3 seconds calmly, give a crisp "Break" to invite him out.',
    ],
  },
  {
    id: 'rule-quiet',
    title: 'Wait for Quiet Before Opening',
    summary: 'Opening during whining teaches BoBo that noise unlocks the latch.',
    steps: [
      'Pause calmly near the crate without eye contact or scolding if BoBo barks/whines.',
      'Count at least 5 full seconds of quiet stillness before touching the latch.',
      'If potty is genuinely overdue (3+ hours), carry straight to the potty spot with zero play.',
    ],
  },
  {
    id: 'rule-rhythm',
    title: '3-In / 3-Out Nap & Potty Rhythm',
    summary: 'A 13-week puppy needs 18–20 hours of sleep daily — overtired puppies bite hardest.',
    steps: [
      'Take BoBo straight out to potty immediately after every crate wake-up.',
      'Run one focused 15-minute training block + calm supervised time, then return to crate before melting down.',
      'When BoBo ignores food, zooms, or lunges repeatedly at hands, end the drill early and crate for a nap.',
    ],
  },
];

export const CHEW_ROTATION: ChewItem[] = [
  {
    id: 'chew-coffee-wood',
    name: 'Coffee Wood Chew',
    bestFor: 'Midday decompression & safe teething texture without splintering.',
    safetyTip: 'Check edges weekly; fibers should soften like mulch, never sharp splinters.',
  },
  {
    id: 'chew-frozen-kong',
    name: 'Frozen Stuffed Kong',
    bestFor: 'Crate settle after Midday block — licking naturally lowers heart rate.',
    safetyTip: 'Stuff with soaked kibble + thin smear of plain pumpkin or xylitol-free peanut butter.',
  },
  {
    id: 'chew-bully-stick',
    name: 'Bully Stick in Safety Holder',
    bestFor: 'High-value evening wind-down or step-away independence practice.',
    safetyTip: 'ALWAYS clamp firmly in a bully-stick safety holder so BoBo cannot swallow the last 2 inches.',
  },
];

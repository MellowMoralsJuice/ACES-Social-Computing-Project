/**
 * The story flow: join a goal group in the app, visit the gym through the glasses, log the
 * workout in the app, come back for a later visit, then answer someone's question.
 *
 * Two goal groups, each with its own station on the glasses:
 *   deadlift  "Lift heavier"          station: Lifting area (key kept as "deadlift" for the database)
 *   half      "Run a half marathon"   station: Treadmills
 * People in one group never see the other group's tips, questions or people.
 *
 * Two stages (visits). A tip can belong to one stage, or to none (a general tip, always shown):
 *   1  Visit 1, week 1: learning the movement
 *   2  Visit 2, week 5: the hard part (a plateau, sore shins)
 *
 * Everything here was written for the study, like the shoulder press seed. Authors reuse the
 * seeded contributors so names match across the prototype.
 */
import type { BreadcrumbKind } from './types.js';

export type GoalGroup = 'deadlift' | 'half';
export type Stage = 1 | 2;

export const GOAL_GROUP_KEYS = ['deadlift', 'half'] as const;

export interface GoalGroupInfo {
  key: GoalGroup;
  label: string;
  kind: string;
  blurb: string;
  station: { id: string; name: string; code: string };
  /** How progress is measured, for the journal. */
  metric: { label: string; placeholder: string };
}

export const GOAL_GROUPS: Record<GoalGroup, GoalGroupInfo> = {
  deadlift: {
    key: 'deadlift',
    label: 'Lift heavier',
    kind: 'Strength',
    blurb: 'Get stronger on the big lifts (deadlift, rows, hip thrusts), adding weight week by week without getting hurt',
    station: { id: '5f0c1a52-7d0e-4c8e-9a51-000000000003', name: 'Lifting area', code: 'deadlift' },
    metric: { label: 'Weight lifted', placeholder: '65 lb, 3 sets of 5' },
  },
  half: {
    key: 'half',
    label: 'Run a half marathon',
    kind: 'Endurance',
    blurb: 'From short runs to 13.1 miles, without getting hurt on the way',
    station: { id: '5f0c1a52-7d0e-4c8e-9a51-000000000004', name: 'Treadmills', code: 'treadmill' },
    metric: { label: 'Distance or time', placeholder: '2 miles, run 2 / walk 1' },
  },
};

export const STAGES: Record<Stage, { label: string; week: string; focus: string }> = {
  1: { label: 'Visit 1', week: 'Week 1', focus: 'Learning the movement' },
  2: { label: 'Visit 2', week: 'Week 5', focus: 'The hard part' },
};

export function groupOfStation(stationCode: string): GoalGroup | null {
  return (Object.values(GOAL_GROUPS).find((g) => g.station.code === stationCode)?.key as GoalGroup | undefined) ?? null;
}

/** One more seeded author for the running trail. */
export const STORY_CONTRIBUTORS = [{ id: 'c0000000-0000-4000-8000-000000000021', display_name: 'Rosa', has_loaf_badge: true }];

const C = {
  priya: 'c0000000-0000-4000-8000-000000000001',
  maya: 'c0000000-0000-4000-8000-000000000002',
  dev: 'c0000000-0000-4000-8000-000000000003',
  tomas: 'c0000000-0000-4000-8000-000000000004',
  rick: 'c0000000-0000-4000-8000-000000000005',
  sam: 'c0000000-0000-4000-8000-000000000007',
  aisha: 'c0000000-0000-4000-8000-000000000008',
  nina: 'c0000000-0000-4000-8000-000000000009',
  leo: 'c0000000-0000-4000-8000-000000000010',
  alex: 'c0000000-0000-4000-8000-000000000020',
  rosa: 'c0000000-0000-4000-8000-000000000021',
};

export interface StoryTip {
  id: string;
  group: GoalGroup;
  /** null = a general tip about the exercise, shown on every visit. */
  stage: Stage | null;
  kind: BreadcrumbKind;
  body: string;
  contributor_id: string;
  tags: string[];
  is_verified: boolean;
  is_flagged: boolean;
  flag_warning?: string;
  useful_count: number;
  helped_count: number;
  lastInteractionHoursAgo: number;
  createdHoursAgo: number;
}

const DAY = 24;
let n = 0;
/** Ids b0000000-0000-4000-8000-0000000001xx, so they never collide with the shoulder press seed. */
function tip(
  group: GoalGroup,
  stage: Stage | null,
  kind: BreadcrumbKind,
  author: string,
  body: string,
  extra: Partial<StoryTip> = {},
): StoryTip {
  n += 1;
  return {
    id: `b0000000-0000-4000-8000-0000000001${String(n).padStart(2, '0')}`,
    group,
    stage,
    kind,
    body,
    contributor_id: author,
    tags: [],
    is_verified: false,
    is_flagged: false,
    useful_count: 3,
    helped_count: 2,
    lastInteractionHoursAgo: 2 * DAY,
    createdHoursAgo: 12 * DAY,
    ...extra,
  };
}

export const STORY_TIPS: StoryTip[] = [
  // ---- Deadlift: general ----
  tip(
    'deadlift',
    null,
    'text',
    C.priya,
    'Bar over the middle of your foot, shins close to it. Push the floor away instead of yanking the bar.',
    {
      is_verified: true,
      useful_count: 18,
      helped_count: 15,
      lastInteractionHoursAgo: 3,
      tags: ['for-beginners'],
    },
  ),
  tip(
    'deadlift',
    null,
    'audio',
    C.dev,
    'Before every set I take a big breath into my belly and brace like someone is about to poke me in the stomach. Then I lift.',
    {
      useful_count: 7,
      helped_count: 6,
    },
  ),
  tip('deadlift', null, 'text', C.rick, 'Round your back a little. It lets you lift more.', {
    is_flagged: true,
    flag_warning: 'Popular with some lifters, but trainers say keep your back flat, especially while you are learning.',
    useful_count: 9,
    helped_count: 3,
    lastInteractionHoursAgo: 20,
  }),
  // ---- Deadlift: visit 1, week 1 ----
  tip(
    'deadlift',
    1,
    'text',
    C.aisha,
    'Week 1: learn the hinge with a kettlebell or just the bar first. The bar on the floor is low for most people, so lift it off blocks.',
    {
      useful_count: 11,
      helped_count: 9,
      lastInteractionHoursAgo: 5,
      tags: ['for-beginners'],
    },
  ),
  tip('deadlift', 1, 'text', C.tomas, 'Film your first set from the side. I was sure my back was flat. It was not.', {
    useful_count: 6,
    helped_count: 5,
  }),
  tip(
    'deadlift',
    1,
    'audio',
    C.maya,
    'Your first time, nobody is watching you as much as you think. Five clean reps with the empty bar is a real workout.',
    {
      is_verified: true,
      useful_count: 10,
      helped_count: 8,
      lastInteractionHoursAgo: 8,
    },
  ),
  // ---- Deadlift: visit 2, week 5 ----
  tip('deadlift', 2, 'text', C.aisha, 'Week 5 plateau? Mine was grip, not my back. Chalk and holding the bar longer at the top fixed it.', {
    useful_count: 12,
    helped_count: 10,
    lastInteractionHoursAgo: 4,
  }),
  tip(
    'deadlift',
    2,
    'text',
    C.leo,
    'Stuck at the same weight for three weeks. I dropped 20 lb, lowered it slowly, and passed my old number a week later.',
    {
      useful_count: 8,
      helped_count: 7,
    },
  ),
  tip(
    'deadlift',
    2,
    'audio',
    C.priya,
    'If your hips shoot up before the bar moves, the weight is too heavy for now. Take some off and think chest up as it leaves the floor.',
    {
      is_verified: true,
      useful_count: 14,
      helped_count: 12,
      lastInteractionHoursAgo: 6,
    },
  ),

  // ---- Half marathon: general ----
  tip('half', null, 'text', C.rosa, 'Easy pace means you can still talk. Most of your miles should feel almost too slow.', {
    is_verified: true,
    useful_count: 17,
    helped_count: 14,
    lastInteractionHoursAgo: 3,
    tags: ['for-beginners'],
  }),
  tip('half', null, 'audio', C.sam, 'Set the treadmill to a one percent incline. It feels closer to running outside.', {
    useful_count: 6,
    helped_count: 5,
  }),
  tip('half', null, 'text', C.rick, 'No pain, no gain. Run through the shin pain.', {
    is_flagged: true,
    flag_warning: 'Popular, but runners and trainers say sharp shin pain means rest a few days.',
    useful_count: 8,
    helped_count: 2,
    lastInteractionHoursAgo: 20,
  }),
  // ---- Half marathon: visit 1, week 1 ----
  tip('half', 1, 'text', C.nina, 'Run 2 minutes, walk 1, for 20 minutes. Nobody here will judge the walking.', {
    useful_count: 12,
    helped_count: 10,
    lastInteractionHoursAgo: 5,
    tags: ['for-beginners'],
  }),
  tip('half', 1, 'text', C.alex, 'Stand with your feet on the sides, start the belt slow, then step on. Not the other way around.', {
    useful_count: 7,
    helped_count: 6,
  }),
  tip('half', 1, 'audio', C.rosa, 'Your first week goal is just showing up three times. Not speed, not distance. Showing up.', {
    is_verified: true,
    useful_count: 11,
    helped_count: 9,
    lastInteractionHoursAgo: 8,
  }),
  // ---- Half marathon: visit 2, week 5 ----
  tip('half', 2, 'text', C.sam, 'Week 5 shins hurting? I took 4 days off and came back slower. It went away.', {
    useful_count: 13,
    helped_count: 11,
    lastInteractionHoursAgo: 4,
  }),
  tip('half', 2, 'text', C.nina, 'Bored on long treadmill runs? I switch to the indoor track every other mile.', {
    useful_count: 6,
    helped_count: 5,
  }),
  tip(
    'half',
    2,
    'audio',
    C.maya,
    'When the long run feels impossible, I break it into ten minute blocks and only think about the one I am in.',
    {
      useful_count: 9,
      helped_count: 8,
      lastInteractionHoursAgo: 6,
    },
  ),
];

/** Questions already in the gym when a participant arrives, so the answer page is never empty. */
export interface StoryQuestion {
  id: string;
  group: GoalGroup;
  author: string;
  body: string;
  answers: { author: string; body: string }[];
}

export const STORY_QUESTIONS: StoryQuestion[] = [
  {
    id: 'd0000000-0000-4000-8000-000000000001',
    group: 'deadlift',
    author: 'Guest 2',
    body: 'Is it normal that my lower back is sore the day after lifting?',
    answers: [],
  },
  {
    id: 'd0000000-0000-4000-8000-000000000002',
    group: 'deadlift',
    author: 'Casey',
    body: 'How do I know when it is time to add weight?',
    answers: [{ author: 'Coach Priya', body: 'When the last rep of every set looks like the first one, add 5 to 10 lb.' }],
  },
  {
    id: 'd0000000-0000-4000-8000-000000000003',
    group: 'half',
    author: 'Riley',
    body: 'Side stitch in the middle of a run: push through or walk?',
    answers: [],
  },
  {
    id: 'd0000000-0000-4000-8000-000000000004',
    group: 'half',
    author: 'Dana',
    body: 'How slow is too slow for an easy run?',
    answers: [{ author: 'Rosa', body: 'There is no too slow. If you can talk in full sentences, it is right.' }],
  },
];

/**
 * People in the room who wear a printed QR code. The glasses show a floating tag over them,
 * but only to participants in the same goal group. Print them from /qr.
 */
export interface QrPerson {
  code: string;
  name: string;
  group: GoalGroup;
  status: string;
  note: string;
}

export const QR_PEOPLE: QrPerson[] = [
  {
    code: 'holofit:deadlift:maya',
    name: 'Maya',
    group: 'deadlift',
    status: 'Week 7 on your trail',
    note: 'Got past the week 5 plateau. Happy to spot or answer a question.',
  },
  {
    code: 'holofit:half:sam',
    name: 'Sam',
    group: 'half',
    status: 'Week 6 on your trail',
    note: 'Training for the same half. Doing easy miles today.',
  },
];

export function qrPerson(text: string): QrPerson | null {
  return QR_PEOPLE.find((p) => p.code === text.trim()) ?? null;
}

// ---- Machines and their parts (printed posters with a QR code on each part) -----------------------

export interface PartNote {
  who: string;
  text: string;
  /** Only on this visit. Missing = every visit. */
  stage?: Stage;
}

export interface MachinePart {
  key: string;
  label: string;
  /** Where the code sits on the poster image, in percent from the top left. */
  x: number;
  y: number;
  notes: PartNote[];
}

/** A hologram: someone on the trail doing this machine's movement, replayed as a see-through figure. */
export interface Ghost {
  who: string;
  note: string;
  /** Body size relative to the default figure, so different bodies show different good form. */
  scale: number;
  /** Seconds per rep (or per stride). */
  tempo: number;
  stage?: Stage;
}

export type Movement = 'hinge' | 'row' | 'thrust' | 'run' | 'bike' | 'stretch';

export interface Machine {
  key: string;
  movement: Movement;
  ghosts: Ghost[];
  group: GoalGroup;
  name: string;
  /** The image: a local copy if one was added to public/machines, otherwise the Figma export. */
  image: string;
  imageFallback: string;
  parts: MachinePart[];
  /** Where people on this trail went next, and how many. */
  next: { machine: string; people: number }[];
}

const FIGMA = 'https://www.figma.com/api/mcp/asset/';

export const MACHINES: Machine[] = [
  {
    key: 'platform',
    movement: 'hinge',
    ghosts: [
      { who: 'Coach Priya', note: 'Hips and chest rise together. The bar stays close to your legs.', scale: 1, tempo: 3.2 },
      { who: 'Aisha, week 6', note: 'My week 1 version: lighter, slower, from blocks.', scale: 0.9, tempo: 4, stage: 1 },
      { who: 'Leo, week 9', note: 'Past the plateau: a 3 second hold at the top.', scale: 1.08, tempo: 4.5, stage: 2 },
    ],
    group: 'deadlift',
    name: 'Deadlift platform',
    image: '/machines/deadlift-platform.png',
    imageFallback: `${FIGMA}2f046f45-4e2b-424c-a4d6-a63ac378cf9d.png`,
    parts: [
      {
        key: 'bar',
        label: 'The bar',
        x: 46,
        y: 40,
        notes: [
          { who: 'Coach Priya', text: 'Hands just outside your legs. Squeeze the bar like you are trying to bend it.' },
          { who: 'Aisha, week 6', text: 'I did my first week with the empty bar. Nobody noticed, nobody cared.', stage: 1 },
          { who: 'Leo, week 9', text: 'Stuck? Hold the bar at the top for 3 seconds every rep. My grip was the plateau.', stage: 2 },
        ],
      },
      {
        key: 'plates',
        label: 'The plates',
        x: 80,
        y: 34,
        notes: [
          { who: 'Dev', text: 'Load one side, then the other, so the bar does not tip off.' },
          { who: 'Tomás, week 2', text: 'Bumper plates on blocks if the bar feels too low.', stage: 1 },
          { who: 'Maya, week 7', text: 'Add the small 2.5 lb plates. Five pounds a week adds up.', stage: 2 },
        ],
      },
      {
        key: 'floor',
        label: 'Where you stand',
        x: 50,
        y: 78,
        notes: [
          { who: 'Coach Priya', text: 'Feet hip-width, bar over the middle of your foot.' },
          { who: 'Aisha, week 6', text: 'Film from the side, from about here. That is how I saw my back round.', stage: 1 },
        ],
      },
    ],
    next: [
      { machine: 'row', people: 14 },
      { machine: 'thrust', people: 9 },
    ],
  },
  {
    key: 'row',
    movement: 'row',
    ghosts: [
      { who: 'Leo, week 9', note: 'Pull to the belly button, chest tall, pause.', scale: 1.05, tempo: 2.8 },
      { who: 'Tomás, week 2', note: 'Knees soft, no swinging back.', scale: 0.95, tempo: 3.2 },
    ],
    group: 'deadlift',
    name: 'Seated cable row',
    image: '/machines/cable-row.png',
    imageFallback: `${FIGMA}49e2e01b-1774-4fdf-9d1d-d9cfa9418b71.png`,
    parts: [
      {
        key: 'handle',
        label: 'The handle',
        x: 36,
        y: 30,
        notes: [
          { who: 'Leo, week 9', text: 'Pull to your belly button, not your chest. This builds the back every lift needs.' },
          { who: 'Maya, week 7', text: 'When my lifts stalled, heavier rows got them moving again.', stage: 2 },
        ],
      },
      {
        key: 'feet',
        label: 'Foot plates',
        x: 57,
        y: 72,
        notes: [{ who: 'Tomás, week 2', text: 'Knees slightly bent. Locked knees made my lower back do the work.', stage: 1 }],
      },
      {
        key: 'stack',
        label: 'Weight stack',
        x: 85,
        y: 42,
        notes: [
          { who: 'Aisha, week 6', text: 'Pin goes all the way in. Start two plates lighter than you think.' },
          { who: 'Dev', text: 'Three sets of ten here, then back to the platform.' },
        ],
      },
    ],
    next: [
      { machine: 'thrust', people: 11 },
      { machine: 'platform', people: 6 },
    ],
  },
  {
    key: 'thrust',
    movement: 'thrust',
    ghosts: [
      { who: 'Maya, week 7', note: 'Chin tucked, push through the heels, squeeze at the top.', scale: 0.95, tempo: 2.8 },
      { who: 'Leo, week 9', note: 'Same shape, heavier bar.', scale: 1.08, tempo: 3.2, stage: 2 },
    ],
    group: 'deadlift',
    name: 'Hip thrust bench',
    image: '/machines/hip-thrust.png',
    imageFallback: `${FIGMA}806b689c-2ff1-4c83-b6cf-96dc9fa51001.png`,
    parts: [
      {
        key: 'bench',
        label: 'The bench',
        x: 66,
        y: 30,
        notes: [{ who: 'Maya, week 7', text: 'Edge of the bench just under your shoulder blades.' }],
      },
      {
        key: 'pad',
        label: 'Bar pad',
        x: 48,
        y: 48,
        notes: [
          { who: 'Aisha, week 6', text: 'Use the pad. It is not a beginner thing, everyone uses it.', stage: 1 },
          { who: 'Leo, week 9', text: 'Strong hips were what got me past my plateau on every lift.', stage: 2 },
        ],
      },
      {
        key: 'mat',
        label: 'The mat',
        x: 24,
        y: 80,
        notes: [{ who: 'Tomás, week 2', text: 'Not ready for the bar? Glute bridges on the mat first.', stage: 1 }],
      },
    ],
    next: [
      { machine: 'platform', people: 8 },
      { machine: 'row', people: 5 },
    ],
  },
  {
    key: 'treadmill',
    movement: 'run',
    ghosts: [
      { who: 'Rosa', note: 'Short steps, feet landing under you. Easy enough to talk.', scale: 0.95, tempo: 0.8 },
      { who: 'Sam, week 6', note: 'A slower, smaller stride saved my shins.', scale: 1.05, tempo: 0.9, stage: 2 },
    ],
    group: 'half',
    name: 'Treadmill',
    image: '/machines/treadmill.png',
    imageFallback: `${FIGMA}3462d6f6-b1ba-4243-8381-6bf836caf631.png`,
    parts: [
      {
        key: 'console',
        label: 'The console',
        x: 34,
        y: 14,
        notes: [
          { who: 'Rosa', text: 'Set the incline to 1. It feels closer to running outside.' },
          { who: 'Nina, week 3', text: 'Run 2 minutes, walk 1. I set a timer so I did not have to think.', stage: 1 },
          { who: 'Sam, week 6', text: 'Long run day: cover the screen with a towel and stop watching the numbers.', stage: 2 },
        ],
      },
      {
        key: 'belt',
        label: 'The belt',
        x: 62,
        y: 68,
        notes: [
          { who: 'Alex, finished', text: 'Feet on the side rails, start the belt slow, then step on.', stage: 1 },
          { who: 'Sam, week 6', text: 'Shins hurting? Slow down before you go shorter.', stage: 2 },
        ],
      },
    ],
    next: [
      { machine: 'stretch', people: 15 },
      { machine: 'bike', people: 12 },
    ],
  },
  {
    key: 'bike',
    movement: 'bike',
    ghosts: [{ who: 'Nina, week 3', note: 'Light resistance, smooth circles, no bouncing.', scale: 0.95, tempo: 1.1 }],
    group: 'half',
    name: 'Stationary bike',
    image: '/machines/bike.png',
    imageFallback: `${FIGMA}6e6d6e4a-612f-4b8c-82c9-930c1e1ed4b3.png`,
    parts: [
      {
        key: 'saddle',
        label: 'The saddle',
        x: 30,
        y: 22,
        notes: [{ who: 'Nina, week 3', text: 'Saddle at hip height when you stand next to it.' }],
      },
      {
        key: 'pedals',
        label: 'The pedals',
        x: 48,
        y: 82,
        notes: [
          { who: 'Rosa', text: 'Easy spinning on rest days kept my legs fresh without pounding my shins.', stage: 2 },
          { who: 'Sam, week 6', text: '15 minutes here after a short run. Counts as training.', stage: 1 },
        ],
      },
      {
        key: 'knob',
        label: 'Resistance',
        x: 70,
        y: 18,
        notes: [{ who: 'Alex, finished', text: 'Keep it low enough that you could hold a conversation.' }],
      },
    ],
    next: [
      { machine: 'stretch', people: 10 },
      { machine: 'treadmill', people: 4 },
    ],
  },
  {
    key: 'stretch',
    movement: 'stretch',
    ghosts: [{ who: 'Rosa', note: 'Back heel down, lean into the wall, 30 seconds a side.', scale: 0.95, tempo: 4 }],
    group: 'half',
    name: 'Stretching corner',
    image: '/machines/stretch.png',
    imageFallback: `${FIGMA}36092555-4b1e-4648-b5bf-e37d74754815.png`,
    parts: [
      {
        key: 'rollers',
        label: 'Foam rollers',
        x: 84,
        y: 46,
        notes: [
          { who: 'Rosa', text: 'Roll your calves, not your shins. Slow, a minute per leg.' },
          { who: 'Sam, week 6', text: 'Rolling calves every day is what fixed my week 5 shins.', stage: 2 },
        ],
      },
      {
        key: 'mat',
        label: 'The mats',
        x: 36,
        y: 76,
        notes: [{ who: 'Nina, week 3', text: 'Five minutes of stretching after, every time. Even when I skip it in my head.', stage: 1 }],
      },
      {
        key: 'wall',
        label: 'Wall bar',
        x: 50,
        y: 26,
        notes: [{ who: 'Alex, finished', text: 'Calf stretch against the wall, 30 seconds each side.' }],
      },
    ],
    next: [
      { machine: 'treadmill', people: 9 },
      { machine: 'bike', people: 6 },
    ],
  },
];

export function partCode(machine: Machine, part: MachinePart): string {
  return `holofit:part:${machine.group}:${machine.key}:${part.key}`;
}

/** A scanned code that is a machine part: which machine and part. null for anything else. */
export function findPart(text: string): { machine: Machine; part: MachinePart } | null {
  const m = /^holofit:part:([a-z]+):([a-z]+):([a-z]+)$/.exec(text.trim());
  if (!m) return null;
  const machine = MACHINES.find((x) => x.group === m[1] && x.key === m[2]);
  const part = machine?.parts.find((p) => p.key === m[3]);
  return machine && part ? { machine, part } : null;
}

export function machineByKey(group: GoalGroup, key: string): Machine | undefined {
  return MACHINES.find((x) => x.group === group && x.key === key);
}

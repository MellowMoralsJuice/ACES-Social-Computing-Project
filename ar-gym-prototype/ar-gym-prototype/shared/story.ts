/**
 * The story flow: join a goal group in the app, visit the gym through the glasses, log the
 * workout in the app, come back for a later visit, then answer someone's question.
 *
 * Two goal groups, each with its own station on the glasses:
 *   deadlift  "Stronger deadlift"     station: Deadlift platform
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
    label: 'Stronger deadlift',
    kind: 'Strength',
    blurb: 'Learn to lift a bar off the floor safely, then add weight week by week',
    station: { id: '5f0c1a52-7d0e-4c8e-9a51-000000000003', name: 'Deadlift platform', code: 'deadlift' },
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
    body: 'Is it normal that my lower back is sore the day after deadlifts?',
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

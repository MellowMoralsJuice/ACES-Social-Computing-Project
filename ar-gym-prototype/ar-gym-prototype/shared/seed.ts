/**
 * Seed content for the one station in this prototype: the seated dumbbell shoulder press.
 *
 * The station exists in two versions ("gyms") for the two-round study:
 *   - established  tips from trainers and experienced members: specific and usable
 *   - new          a gym that has just opened, tips mostly from novices: vague and anecdotal
 * Each participant sees both, in either order. The new gym is a mirror of the established
 * one (see NEW_GYM_TIPS below): tip for tip it has the same kind, badges, flag, votes, tags
 * and age, so the two gyms differ in what the tips say and in nothing else.
 *
 * Each gym has exactly ten breadcrumbs (eight text, two audio), so there is still room for
 * participants to add their own.
 * The mix is deliberate (see README "The seed, and what each time-skip does to it"):
 *   - popular          text   Coach Priya, Loaf + Verified: stays bright after a week
 *   - popular-flagged  text   Big Rick: keeps its warning label while it decays
 *   - ignored-old      text   Guest 3: already stale, gone after a one-week skip
 *   - middling         text   Tomás: dims after a week, stale after a month
 *   - fresh-audio      audio  Maya, Loaf + Verified
 *   - ignored-audio    audio  Dev: old, nobody reacted, fading
 *   - elbow-path       text   Aisha: elbow position; liked a while ago, dims after a week
 *   - setup-kickup     text   Sam: getting the dumbbells up; liked a while ago, dims after a week
 *   - back-and-feet    text   Nina: posture on the bench; a little support, dims after a week
 *   - wrist-grip       text   Leo: already dim, stale after a month
 *
 * None of the four newer text tips has a Loaf author, a Verified check or a flag, and
 * all of them rank below Big Rick. So the top three of the Text tab is still the
 * trusted tip, the flagged tip, and one ordinary tip that visibly dims after a week.
 *
 * Ages are stored as "hours ago" and turned into timestamps when the seed is
 * applied, so the demo starts in the same state no matter what day it is run.
 * The same data is bundled into the app as the offline fallback.
 */
import { goalTags } from './goals.js';
import { tipHash } from './text.js';
import type { BreadcrumbKind, Gym, Station } from './types.js';

/** The established gym's station. It is also the default: every link without a gym goes here. */
export const STATION = {
  id: '5f0c1a52-7d0e-4c8e-9a51-000000000001',
  name: 'Seated dumbbell shoulder press',
  code: 'shoulder-press',
};

/** The same station in the new gym. Same name on screen; the code is deliberately neutral. */
export const NEW_GYM_STATION = {
  id: '5f0c1a52-7d0e-4c8e-9a51-000000000002',
  name: STATION.name,
  code: 'shoulder-press-b',
};

export const GYMS: Gym[] = ['established', 'new'];
export const STATIONS: Record<Gym, Station> = { established: STATION, new: NEW_GYM_STATION };

/**
 * Links name the gyms "a" and "b" so a participant who reads the address learns nothing:
 *   /?gym=a  established      /?gym=b  new
 *   /?order=ab  both rounds, established first      /?order=ba  both rounds, new first
 */
export const GYM_LETTERS: Record<string, Gym> = { a: 'established', b: 'new' };
export const GYM_LABELS: Record<Gym, string> = {
  established: 'Gym A: established (trainers and experienced members)',
  new: 'Gym B: new gym (mostly novices)',
};

export function gymOfStation(stationId: string): Gym {
  return stationId === NEW_GYM_STATION.id ? 'new' : 'established';
}

export interface SeedContributor {
  id: string;
  display_name: string;
  has_loaf_badge: boolean;
}

export const SEED_CONTRIBUTORS: SeedContributor[] = [
  { id: 'c0000000-0000-4000-8000-000000000001', display_name: 'Coach Priya', has_loaf_badge: true },
  { id: 'c0000000-0000-4000-8000-000000000002', display_name: 'Maya', has_loaf_badge: true },
  { id: 'c0000000-0000-4000-8000-000000000003', display_name: 'Dev', has_loaf_badge: false },
  { id: 'c0000000-0000-4000-8000-000000000004', display_name: 'Tomás', has_loaf_badge: false },
  { id: 'c0000000-0000-4000-8000-000000000005', display_name: 'Big Rick', has_loaf_badge: false },
  { id: 'c0000000-0000-4000-8000-000000000006', display_name: 'Guest 3', has_loaf_badge: false },
  { id: 'c0000000-0000-4000-8000-000000000007', display_name: 'Sam', has_loaf_badge: false },
  { id: 'c0000000-0000-4000-8000-000000000008', display_name: 'Aisha', has_loaf_badge: false },
  { id: 'c0000000-0000-4000-8000-000000000009', display_name: 'Nina', has_loaf_badge: false },
  { id: 'c0000000-0000-4000-8000-000000000010', display_name: 'Leo', has_loaf_badge: false },
  // The new gym's authors, one for each author above and with the same Loaf badge.
  { id: 'c0000000-0000-4000-8000-000000000011', display_name: 'Jo', has_loaf_badge: true },
  { id: 'c0000000-0000-4000-8000-000000000012', display_name: 'Jess', has_loaf_badge: true },
  { id: 'c0000000-0000-4000-8000-000000000013', display_name: 'Omar', has_loaf_badge: false },
  { id: 'c0000000-0000-4000-8000-000000000014', display_name: 'Casey', has_loaf_badge: false },
  { id: 'c0000000-0000-4000-8000-000000000015', display_name: 'Tyler', has_loaf_badge: false },
  { id: 'c0000000-0000-4000-8000-000000000016', display_name: 'Guest 2', has_loaf_badge: false },
  { id: 'c0000000-0000-4000-8000-000000000017', display_name: 'Riley', has_loaf_badge: false },
  { id: 'c0000000-0000-4000-8000-000000000018', display_name: 'Morgan', has_loaf_badge: false },
  { id: 'c0000000-0000-4000-8000-000000000019', display_name: 'Dana', has_loaf_badge: false },
  { id: 'c0000000-0000-4000-8000-000000000020', display_name: 'Alex', has_loaf_badge: false },
];

/** Participants are named "Guest N" starting here, after the seeded Guest 3. */
export const FIRST_GUEST_NUMBER = 4;

/**
 * The seeded audio tips of the established gym. Each script is stored as the transcript. The mp3 files are made once,
 * at build time, by scripts/generate-audio.sh (edge-tts). If a file is missing, the app reads the
 * transcript aloud with the phone's own voice instead.
 */
export const MAYA_SCRIPT =
  "Hey, it's Maya. For the seated dumbbell shoulder press, sit tall with your back against the pad and a dumbbell in each hand at ear height. Press up slow and steady, breathe out as you go, keep your wrists stacked over your elbows, and take about two seconds coming back down. Lighter weight, better form.";
export const DEV_SCRIPT =
  'Quick tip from Dev. I use this one as a warm-up. Grab light dumbbells, do ten quick reps, and keep your core tight so your back does not arch. Then go heavier for your real sets.';

/**
 * The new gym's two audio tips: the same length and tone of voice, but nothing you could act on.
 * Generated by the same script into public/audio/jess.mp3 and public/audio/omar.mp3.
 */
export const JESS_SCRIPT =
  "Hey, it's Jess. So this is the seated shoulder press. Honestly I only started a couple of weeks ago, so I am still figuring it out. I pick up the dumbbells, sit down, and push them up until I get tired. It felt awkward at first, but it does get easier. Just give it a go and see how it feels.";
export const OMAR_SCRIPT =
  'Quick one from Omar. I usually do this one after the bench press. Not sure how many reps you are meant to do, I just keep going until my arms are done. Seems to work okay so far.';

export interface SeedBreadcrumb {
  id: string;
  /** Which version of the station this tip belongs to. */
  gym: Gym;
  /** Shown on a flagged tip instead of the default warning. */
  flag_warning?: string;
  kind: BreadcrumbKind;
  /** The tip text, or the transcript of an audio tip. */
  body: string;
  audio_url: string | null;
  audio_seconds: number | null;
  contributor_id: string;
  /** Filter chips (shared/text.ts) plus the goals this tip helps with, written `goal:<key>` (shared/goals.ts). */
  tags: string[];
  is_verified: boolean;
  is_flagged: boolean;
  useful_count: number;
  not_useful_count: number;
  helped_count: number;
  base_freshness: number;
  /** Hours before "now" of the last vote / thanks. */
  lastInteractionHoursAgo: number;
  createdHoursAgo: number;
  /** Short name used in logs, tests and the README table. */
  nickname: string;
}

const DAY = 24;

const ESTABLISHED_TIPS: Array<Omit<SeedBreadcrumb, 'gym'>> = [
  {
    id: 'b0000000-0000-4000-8000-000000000001',
    nickname: 'popular',
    kind: 'text',
    body: 'Stack your wrists right over your elbows the whole way up.',
    audio_url: null,
    audio_seconds: null,
    contributor_id: SEED_CONTRIBUTORS[0].id,
    tags: ['for-beginners', 'fixing-my-wrist', ...goalTags(['build_muscle', 'get_stronger', 'learn_the_gym'])],
    is_verified: true,
    is_flagged: false,
    useful_count: 14,
    not_useful_count: 1,
    helped_count: 12,
    base_freshness: 100,
    lastInteractionHoursAgo: 2,
    createdHoursAgo: 20 * DAY,
  },
  {
    id: 'b0000000-0000-4000-8000-000000000002',
    nickname: 'middling',
    kind: 'text',
    body: 'Start lighter than you think. Smooth reps first.',
    audio_url: null,
    audio_seconds: null,
    contributor_id: SEED_CONTRIBUTORS[3].id,
    tags: ['for-beginners', ...goalTags(['build_muscle', 'lose_weight', 'endurance', 'learn_the_gym'])],
    is_verified: false,
    is_flagged: false,
    useful_count: 3,
    not_useful_count: 2,
    helped_count: 0,
    base_freshness: 100,
    lastInteractionHoursAgo: 9.5 * DAY,
    createdHoursAgo: 30 * DAY,
  },
  {
    id: 'b0000000-0000-4000-8000-000000000003',
    nickname: 'ignored-old',
    kind: 'text',
    body: 'I set the bench back one notch from fully upright.',
    audio_url: null,
    audio_seconds: null,
    contributor_id: SEED_CONTRIBUTORS[5].id,
    tags: [...goalTags(['mobility', 'learn_the_gym'])],
    is_verified: false,
    is_flagged: false,
    useful_count: 0,
    not_useful_count: 0,
    helped_count: 0,
    base_freshness: 100,
    lastInteractionHoursAgo: 13 * DAY,
    createdHoursAgo: 13 * DAY,
  },
  {
    id: 'b0000000-0000-4000-8000-000000000004',
    nickname: 'popular-flagged',
    kind: 'text',
    body: 'Lock your elbows out hard at the top of every rep.',
    audio_url: null,
    audio_seconds: null,
    contributor_id: SEED_CONTRIBUTORS[4].id,
    tags: [...goalTags(['build_muscle', 'get_stronger'])],
    is_verified: false,
    is_flagged: true,
    useful_count: 11,
    not_useful_count: 4,
    helped_count: 9,
    base_freshness: 100,
    lastInteractionHoursAgo: 1 * DAY,
    createdHoursAgo: 25 * DAY,
  },
  {
    id: 'b0000000-0000-4000-8000-000000000005',
    nickname: 'fresh-audio',
    kind: 'audio',
    body: MAYA_SCRIPT,
    audio_url: '/audio/maya.mp3',
    audio_seconds: 20,
    contributor_id: SEED_CONTRIBUTORS[1].id,
    tags: [
      'for-beginners',
      'fixing-my-wrist',
      ...goalTags(['build_muscle', 'get_stronger', 'lose_weight', 'endurance', 'mobility', 'learn_the_gym']),
    ],
    is_verified: true,
    is_flagged: false,
    useful_count: 9,
    not_useful_count: 0,
    helped_count: 15,
    base_freshness: 100,
    lastInteractionHoursAgo: 5,
    createdHoursAgo: 14 * DAY,
  },
  {
    id: 'b0000000-0000-4000-8000-000000000006',
    nickname: 'ignored-audio',
    kind: 'audio',
    body: DEV_SCRIPT,
    audio_url: '/audio/dev.mp3',
    audio_seconds: 15,
    contributor_id: SEED_CONTRIBUTORS[2].id,
    tags: [...goalTags(['get_stronger', 'lose_weight', 'endurance'])],
    is_verified: false,
    is_flagged: false,
    useful_count: 0,
    not_useful_count: 0,
    helped_count: 0,
    base_freshness: 100,
    lastInteractionHoursAgo: 8 * DAY,
    createdHoursAgo: 31 * DAY,
  },
  {
    id: 'b0000000-0000-4000-8000-000000000007',
    nickname: 'setup-kickup',
    kind: 'text',
    body: 'Rest the dumbbells on your knees, then kick them up to your shoulders one at a time.',
    audio_url: null,
    audio_seconds: null,
    contributor_id: SEED_CONTRIBUTORS[6].id,
    tags: ['for-beginners', ...goalTags(['get_stronger', 'learn_the_gym'])],
    is_verified: false,
    is_flagged: false,
    useful_count: 6,
    not_useful_count: 1,
    helped_count: 4,
    base_freshness: 100,
    lastInteractionHoursAgo: 18 * DAY,
    createdHoursAgo: 40 * DAY,
  },
  {
    id: 'b0000000-0000-4000-8000-000000000008',
    nickname: 'elbow-path',
    kind: 'text',
    body: 'Keep your elbows a little in front of you, not flared straight out to the sides.',
    audio_url: null,
    audio_seconds: null,
    contributor_id: SEED_CONTRIBUTORS[7].id,
    tags: [...goalTags(['build_muscle', 'mobility'])],
    is_verified: false,
    is_flagged: false,
    useful_count: 4,
    not_useful_count: 0,
    helped_count: 3,
    base_freshness: 100,
    lastInteractionHoursAgo: 16 * DAY,
    createdHoursAgo: 35 * DAY,
  },
  {
    id: 'b0000000-0000-4000-8000-000000000009',
    nickname: 'back-and-feet',
    kind: 'text',
    body: 'Feet flat on the floor, and keep your lower back against the pad.',
    audio_url: null,
    audio_seconds: null,
    contributor_id: SEED_CONTRIBUTORS[8].id,
    tags: ['for-beginners', ...goalTags(['lose_weight', 'mobility', 'learn_the_gym'])],
    is_verified: false,
    is_flagged: false,
    useful_count: 2,
    not_useful_count: 0,
    helped_count: 1,
    base_freshness: 100,
    lastInteractionHoursAgo: 11 * DAY,
    createdHoursAgo: 24 * DAY,
  },
  {
    id: 'b0000000-0000-4000-8000-000000000010',
    nickname: 'wrist-grip',
    kind: 'text',
    body: 'If your wrists bend back, the weight is too heavy. Knuckles to the ceiling.',
    audio_url: null,
    audio_seconds: null,
    contributor_id: SEED_CONTRIBUTORS[9].id,
    tags: ['fixing-my-wrist', ...goalTags(['get_stronger', 'endurance', 'mobility'])],
    is_verified: false,
    is_flagged: false,
    useful_count: 1,
    not_useful_count: 0,
    helped_count: 1,
    base_freshness: 100,
    lastInteractionHoursAgo: 16 * DAY,
    createdHoursAgo: 27 * DAY,
  },
];

/**
 * The new gym, as a mirror of the established one. Each tip copies everything except its words
 * and its author from the tip it mirrors: kind, Verified check, flag, votes, thanks, tags and age.
 * So ranking, fading and every badge are identical in the two gyms, and only the usefulness of
 * the advice differs. The tips are vague or anecdotal on purpose. None of them gives wrong
 * advice without a warning label: the one risky tip is the flagged one, as in the other gym.
 */
function mirror(of: string, n: number, author: string, body: string, extra: Partial<SeedBreadcrumb> = {}): Omit<SeedBreadcrumb, 'gym'> {
  const base = ESTABLISHED_TIPS.find((b) => b.nickname === of)!;
  const contributor = SEED_CONTRIBUTORS.find((c) => c.display_name === author)!;
  return {
    ...base,
    id: `b0000000-0000-4000-8000-0000000000${n}`,
    nickname: `new-${of}`,
    body,
    contributor_id: contributor.id,
    ...extra,
  };
}

const NEW_GYM_TIPS: Array<Omit<SeedBreadcrumb, 'gym'>> = [
  mirror('popular', 11, 'Jo', 'It feels wobbly at first but it gets easier after a couple of weeks.'),
  mirror('middling', 12, 'Casey', 'Do not overthink it. Just get your reps in.'),
  mirror('ignored-old', 13, 'Guest 2', 'This one is harder than it looks.'),
  mirror('popular-flagged', 14, 'Tyler', 'Bounce the dumbbells off your shoulders to get the next rep going.', {
    flag_warning: 'Popular, but trainers suggest a controlled pause at the bottom instead.',
  }),
  mirror('fresh-audio', 15, 'Jess', JESS_SCRIPT, { audio_url: '/audio/jess.mp3' }),
  mirror('ignored-audio', 16, 'Omar', OMAR_SCRIPT, { audio_url: '/audio/omar.mp3' }),
  mirror('setup-kickup', 17, 'Riley', 'I do three sets of this one after cardio. Works for me.'),
  mirror('elbow-path', 18, 'Morgan', 'Try to keep both arms kind of even on the way up.'),
  mirror('back-and-feet', 19, 'Dana', 'Sit however feels comfortable. Everyone does it differently.'),
  mirror('wrist-grip', 20, 'Alex', 'My wrists hurt a bit on this one too. Not sure why.'),
];

/** Every seeded breadcrumb, both gyms. */
export const SEED_BREADCRUMBS: SeedBreadcrumb[] = [
  ...ESTABLISHED_TIPS.map((b) => ({ ...b, gym: 'established' as const })),
  ...NEW_GYM_TIPS.map((b) => ({ ...b, gym: 'new' as const })),
];

export function seedFor(gym: Gym): SeedBreadcrumb[] {
  return SEED_BREADCRUMBS.filter((b) => b.gym === gym);
}

export function seedTextHash(crumb: SeedBreadcrumb): string {
  return tipHash(crumb.body);
}

/** Warning shown on a popular tip that trainers dispute. The tip is labelled and ranked lower, never deleted. */
export const FLAG_WARNING = 'Popular, but trainers suggest a soft bend at the top instead.';

/** The warning for one flagged tip: its own if the seed gives one, otherwise the default. */
export function flagWarningFor(breadcrumbId: string): string {
  return SEED_BREADCRUMBS.find((b) => b.id === breadcrumbId)?.flag_warning ?? FLAG_WARNING;
}

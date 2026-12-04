/**
 * The onboarding question: "What are you working toward?"
 *
 * Asked once in the app screens, before the glasses go on. A participant can pick any number
 * of goals, or skip. The answer is stored on the session (and copied to the same person's
 * second round), and shows up in the admin panel, the results view and the CSV.
 *
 * The goals also filter the tips. Every seeded tip is tagged with the goals it helps with
 * (a `goal:<key>` entry in its tags, see shared/seed.ts), and a tip a participant posts is
 * tagged with that participant's own goals. In the glasses the list opens on "For you":
 * the tips that match at least one of the participant's goals. "All" is one tap away.
 */
export const GOALS = [
  { key: 'build_muscle', label: 'Build muscle', icon: '💪' },
  { key: 'get_stronger', label: 'Get stronger', icon: '🏋️' },
  { key: 'lose_weight', label: 'Lose weight', icon: '🔥' },
  { key: 'endurance', label: 'Build endurance', icon: '🏃' },
  { key: 'mobility', label: 'Move and feel better', icon: '🧘' },
  { key: 'learn_the_gym', label: 'Learn my way around', icon: '🧭' },
] as const;

export type GoalKey = (typeof GOALS)[number]['key'];

export const GOAL_KEYS = GOALS.map((goal) => goal.key) as [GoalKey, ...GoalKey[]];

export const GOAL_LABELS = Object.fromEntries(GOALS.map((goal) => [goal.key, goal.label])) as Record<GoalKey, string>;

/** Known goals only, no repeats, in the order they are listed above. Accepts whatever the database or a client hands over. */
export function cleanGoals(value: unknown): GoalKey[] {
  const picked = new Set(Array.isArray(value) ? value.map(String) : []);
  return GOAL_KEYS.filter((key) => picked.has(key));
}

/** How a goal is written in a tip's tags. The prefix keeps goals apart from the visible filter chips (shared/text.ts). */
export const GOAL_TAG_PREFIX = 'goal:';

export function goalTag(key: GoalKey): string {
  return `${GOAL_TAG_PREFIX}${key}`;
}

export function goalTags(goals: readonly GoalKey[]): string[] {
  return goals.map(goalTag);
}

/** The goals a tip is tagged with. */
export function goalsOfTags(tags: readonly string[]): GoalKey[] {
  return cleanGoals(tags.filter((tag) => tag.startsWith(GOAL_TAG_PREFIX)).map((tag) => tag.slice(GOAL_TAG_PREFIX.length)));
}

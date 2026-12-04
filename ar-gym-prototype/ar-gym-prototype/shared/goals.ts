/**
 * The one onboarding question: "What are you working toward?"
 *
 * Asked once, right after the glasses go on and before the station. A participant can pick
 * any number of goals, or skip. The answer is stored on the session (and copied to the same
 * person's second round), and shows up in the admin panel, the results view and the CSV.
 * It changes nothing about which tips are shown.
 */
export const GOALS = [
  { key: 'build_muscle', label: 'Build muscle' },
  { key: 'get_stronger', label: 'Get stronger' },
  { key: 'lose_weight', label: 'Lose weight' },
  { key: 'endurance', label: 'Build endurance' },
  { key: 'mobility', label: 'Move and feel better' },
  { key: 'learn_the_gym', label: 'Learn my way around' },
] as const;

export type GoalKey = (typeof GOALS)[number]['key'];

export const GOAL_KEYS = GOALS.map((goal) => goal.key) as [GoalKey, ...GoalKey[]];

export const GOAL_LABELS = Object.fromEntries(GOALS.map((goal) => [goal.key, goal.label])) as Record<GoalKey, string>;

/** Known goals only, no repeats, in the order they are listed above. Accepts whatever the database or a client hands over. */
export function cleanGoals(value: unknown): GoalKey[] {
  const picked = new Set(Array.isArray(value) ? value.map(String) : []);
  return GOAL_KEYS.filter((key) => picked.has(key));
}

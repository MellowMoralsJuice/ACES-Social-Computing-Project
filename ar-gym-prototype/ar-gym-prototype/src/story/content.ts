/**
 * What the app shows around the glasses visits: the goal group's people and their progress,
 * reminders for each stage, and aftercare. Written for the study; names match the glasses' tips.
 */
import type { GoalGroup, Stage } from '../../shared/story';

export interface GroupPerson {
  name: string;
  started: string;
  now: string;
  branch: string;
  /** 0 to 1: how far along the goal. */
  progress: number;
  /** In the gym right now. */
  here?: boolean;
  near?: boolean;
}

export const GROUP_PEOPLE: Record<GoalGroup, GroupPerson[]> = {
  deadlift: [
    { name: 'Aisha', started: 'Never lifted', now: 'Week 6 · 95 lb for 5', branch: 'Blocks first', progress: 0.55, near: true },
    { name: 'Maya', started: 'Some yoga', now: 'Week 7 · past the plateau', branch: 'Kettlebell first', progress: 0.7, here: true },
    { name: 'Tomás', started: 'Played basketball', now: 'Week 2 · learning the hinge', branch: 'Blocks first', progress: 0.15, near: true },
    { name: 'Leo', started: 'Lifted in high school', now: 'Week 9 · 185 lb', branch: 'Straight to the bar', progress: 0.9 },
  ],
  half: [
    { name: 'Sam', started: 'Could run a mile', now: 'Week 6 · 6 miles easy', branch: 'Run-walk', progress: 0.5, here: true, near: true },
    { name: 'Rosa', started: 'Could not run a block', now: 'Week 10 · ran a 10K', branch: 'Walk first', progress: 0.75 },
    { name: 'Nina', started: 'Ran in college', now: 'Week 3 · 4 miles', branch: 'Mileage build', progress: 0.25, near: true },
    { name: 'Alex', started: 'Ran in high school', now: 'Finished · 1:58', branch: 'Mileage build', progress: 1 },
  ],
};

export const BRANCHES: Record<GoalGroup, { name: string; people: number }[]> = {
  deadlift: [
    { name: 'Blocks first', people: 14 },
    { name: 'Kettlebell first', people: 9 },
    { name: 'Straight to the bar', people: 5 },
  ],
  half: [
    { name: 'Run-walk', people: 16 },
    { name: 'Walk first', people: 8 },
    { name: 'Mileage build', people: 7 },
  ],
};

/** Before a visit: what to know going in. */
export const BEFORE: Record<GoalGroup, Record<Stage, string[]>> = {
  deadlift: {
    1: [
      'Today is about learning the hinge, not the weight.',
      'The lifting platforms are in the back corner. Blocks are on the rack next to them.',
    ],
    2: [
      'Week 5 is where most people in your group stall. That is normal.',
      'If you are stuck, the people ahead of you left notes about it at the platform.',
    ],
  },
  half: {
    1: ['Today is about showing up and finishing 20 minutes, walking included.', 'Treadmills are by the windows. Start the belt slow.'],
    2: ['Week 5 is when shins and boredom hit. Most of your group took an extra rest day.', 'Easy pace still means you can talk.'],
  },
};

/** After a visit: what people in the group do afterwards. */
export const AFTER: Record<GoalGroup, Record<Stage, { who: string; text: string }[]>> = {
  deadlift: {
    1: [
      { who: 'Coach Priya', text: 'Sore hamstrings on day 2 are normal. A sore lower back is a sign to film your next set.' },
      { who: 'Aisha, week 6', text: 'I write down the weight and how the last rep felt. Next time I only change one of the two.' },
    ],
    2: [
      { who: 'Leo, week 9', text: 'After a heavy day, an easy walk the next day helped my back more than stretching.' },
      { who: 'Maya, week 7', text: 'Sleep was my real plateau. Bad nights, bad lifts.' },
    ],
  },
  half: {
    1: [
      { who: 'Rosa', text: 'Walk for 5 minutes after, then calves against the wall.' },
      { who: 'Sam, week 6', text: 'I rate my shins 1 to 5 after every run. At 3 I take an extra rest day.' },
    ],
    2: [
      { who: 'Nina, week 3', text: 'Ice only if it still hurts the next morning.' },
      { who: 'Alex, finished', text: 'Eat something within an hour of a long run, even if you are not hungry.' },
    ],
  },
};

export const MOODS = ['Rough', 'Meh', 'Okay', 'Good', 'Great'] as const;

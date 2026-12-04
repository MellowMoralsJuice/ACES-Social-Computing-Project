/**
 * Content for the companion app (/app): goals, the people on each goal's trail, the questions
 * people asked at the hard part, and aftercare. Everything here is written for the study, like
 * the seeded tips on the glasses. Several names match the glasses' seeded authors on purpose
 * (Maya, Dev, Priya, Sam, Aisha), so the two prototypes read as one gym.
 *
 * Each goal has two versions, like the two gyms on the glasses:
 *   developed: week 6 of a busy community, many people on each trail
 *   day1:      the app just launched, one or two people, almost no answers
 */

export type Mode = 'developed' | 'day1';

export interface Stop {
  when: string;
  note: string;
  stuck?: boolean;
}

export interface Person {
  name: string;
  /** Where they started. Matching is on this, not on how impressive the result is. */
  start: string;
  now: string;
  branch: string;
  status: string;
  /** How easy their trail is to follow, out of 5. null = no ratings yet. */
  rating: number | null;
  /** A near peer: a few sessions ahead, with a similar start. */
  near?: boolean;
  stops: Stop[];
}

export interface Question {
  id: string;
  text: string;
  count: number;
  replies: [who: string, text: string][];
}

export interface Trail {
  key: string;
  label: string;
  kind: string;
  blurb: string;
  /** The glasses station on this trail, if any (its QR code value). */
  station: { code: string; name: string } | null;
  today: {
    next: string;
    nextNote: string;
    taken: string;
    wait: string;
    reroute: string;
    rerouteCount: string;
    rerouteDone: string;
    mate: string;
    mateRel: string;
    together: string;
    togetherDone: string;
  };
  stuck: { title: string; ask: string };
  helper: { name: string; answered: number; reply: string };
  aftercare: { who: string; text: string }[];
  people: Record<Mode, Person[]>;
  questions: Record<Mode, Question[]>;
}

export const STARTS = [
  { key: 'new', label: 'Brand new to this', hint: 'It feels unfamiliar' },
  { key: 'some', label: 'A little experience', hint: 'Sports, classes, or a few gym visits' },
  { key: 'back', label: 'Used to do this', hint: 'Coming back after a long break' },
] as const;

export const DAYS = ['2 days a week', '3 days a week', '4 or more days a week'] as const;

export const TRAILS: Trail[] = [
  {
    key: 'shoulders',
    label: 'Stronger shoulders',
    kind: 'Strength',
    blurb: 'Press a pair of dumbbells overhead with good form, then add weight',
    station: { code: 'shoulder-press', name: 'Seated dumbbell shoulder press' },
    today: {
      next: 'Seated dumbbell shoulder press',
      nextNote: 'Put on the glasses at the bench to see what people left there.',
      taken: 'Shoulder press bench',
      wait: 'Free in about 5 minutes',
      reroute: 'Standing dumbbell press by the mirror',
      rerouteCount: '8 people on your trail did this when the bench was taken',
      rerouteDone: 'Rerouted. Aisha left a note here: "brace your stomach like someone is about to poke it."',
      mate: 'Tomás',
      mateRel: 'Same trail, 2 sessions behind you',
      together: 'Work in?',
      togetherDone: 'Tomás gets "work in?" on his glasses. He taps yes, and you alternate sets on the bench.',
    },
    stuck: { title: 'Week 4. Your shoulders click and the weight stopped going up.', ask: 'Should my lower back be arching this much?' },
    helper: {
      name: 'Maya',
      answered: 19,
      reply:
        'Mine clicked too. Drop one weight, bring your elbows a bit forward, and stop each rep just before lockout. It went away in a week.',
    },
    aftercare: [
      {
        who: 'Maya, guides this trail',
        text: 'Shoulders are sore on day 2, not day 1. Light band pull-aparts the next morning help more than stretching.',
      },
      { who: 'Aisha, week 6', text: 'I write down the weight and how the last rep felt. Next session I only change one of the two.' },
      { who: 'Dev, finished', text: 'Sleep was the thing. Every time I pressed badly it was after a short night.' },
    ],
    people: {
      developed: [
        {
          name: 'Aisha',
          start: 'Never lifted, 3 days a week',
          now: 'Week 6: 15 lb dumbbells, 3 sets of 8',
          branch: 'Seated first',
          status: '3 sessions ahead of you',
          rating: 4.6,
          near: true,
          stops: [
            { when: 'Week 1', note: "Pressed 8 lb dumbbells. Saved Maya's audio tip about wrists from the glasses." },
            { when: 'Week 3', note: 'Up to 12 lb. Rested the dumbbells on my knees first, like the tip said.' },
            { when: 'Week 4', note: 'Shoulder clicked on every rep. Tapped me too, 9 others had it.', stuck: true },
            { when: 'Week 6', note: 'Elbows a little forward fixed it. 15 lb now.' },
          ],
        },
        {
          name: 'Maya',
          start: 'Some yoga, 3 days a week',
          now: 'Pressing 25 lb, now guides this trail',
          branch: 'Seated first',
          status: 'Finished, answers questions here',
          rating: 4.9,
          stops: [
            { when: 'Week 1', note: 'Learned to stack wrists over elbows. Left an audio tip about it.' },
            { when: 'Week 5', note: 'Plateau. Dropped the weight and slowed down.', stuck: true },
            { when: 'Week 10', note: '25 lb dumbbells. Now I answer the week 4 questions.' },
          ],
        },
        {
          name: 'Tomás',
          start: 'Played basketball, 2 days a week',
          now: 'Week 3: 10 lb, still learning the setup',
          branch: 'Standing first',
          status: '2 sessions behind you',
          rating: 4.1,
          stops: [
            { when: 'Week 1', note: 'Did not know you could sit. Pressed standing and arched my back a lot.' },
            { when: 'Week 3', note: 'Switched to the bench. Much steadier.' },
          ],
        },
        {
          name: 'Dev',
          start: 'Could already press 30 lb, 4 days a week',
          now: '50 lb dumbbells',
          branch: 'Heavy and slow',
          status: 'Started ahead of you',
          rating: 3.8,
          stops: [
            { when: 'Week 2', note: 'Added 5 lb a week until form broke.' },
            { when: 'Week 8', note: '50s. Grip and sleep were the limits.' },
          ],
        },
      ],
      day1: [
        {
          name: 'Aisha',
          start: 'Never lifted, 3 days a week',
          now: 'Week 1: 8 lb dumbbells',
          branch: 'Seated first',
          status: '1 session ahead of you',
          rating: null,
          near: true,
          stops: [{ when: 'Week 1', note: 'Pressed 8 lb. Not sure if that is too light.' }],
        },
        {
          name: 'Tomás',
          start: 'Played basketball, 2 days a week',
          now: 'Just started',
          branch: 'Standing first',
          status: 'Same week as you',
          rating: null,
          stops: [{ when: 'Day 1', note: 'Pressed standing. My back felt it more than my shoulders.' }],
        },
      ],
    },
    questions: {
      developed: [
        {
          id: 's1',
          text: 'My shoulder clicks on every rep since week 4. Keep going or stop?',
          count: 10,
          replies: [
            [
              'Maya, guides this trail',
              'Drop a weight and bring your elbows slightly forward. Painless clicking usually settles; pain means stop and ask a trainer.',
            ],
            ['Aisha, week 6', 'Same for me, it went away in about a week.'],
          ],
        },
        {
          id: 's2',
          text: 'How do I get heavy dumbbells up to my shoulders without hurting myself?',
          count: 7,
          replies: [['Dev, finished', 'Rest them on your knees and kick them up one at a time. There is a tip about it on the glasses.']],
        },
        { id: 's3', text: 'Is it normal that my lower back arches when I press?', count: 5, replies: [] },
      ],
      day1: [{ id: 's1', text: 'My shoulder clicks on every rep since week 4. Keep going or stop?', count: 1, replies: [] }],
    },
  },
  {
    key: 'pullup',
    label: 'First pull-up',
    kind: 'Strength',
    blurb: 'Go from zero to one unassisted pull-up',
    station: null,
    today: {
      next: 'Lat pulldown',
      nextNote: 'Your near peer did 3 sets of 10 here at your stage.',
      taken: 'Lat pulldown',
      wait: 'Free in about 10 minutes',
      reroute: 'Assisted pull-up machine',
      rerouteCount: '12 people on your trail used this at your stage',
      rerouteDone: 'Rerouted. Priya left a tip here: "more weight means more help. Start at 60."',
      mate: 'Jordan',
      mateRel: 'Same trail, 2 sessions behind you',
      together: 'Work in?',
      togetherDone: 'Jordan gets "work in?" on his glasses. He taps yes, and you alternate sets on the pulldown.',
    },
    stuck: { title: 'Week 5. Same weight, three sessions in a row.', ask: 'Why do my arms burn more than my back?' },
    helper: {
      name: 'Priya',
      answered: 14,
      reply:
        'I hit this exact wall in week 4. Add 3 sets of rows and finish with dead hangs. Give it a week before changing anything else.',
    },
    aftercare: [
      {
        who: 'Priya, guides this trail',
        text: 'Forearms get sore before your back does. That is normal and means your grip is catching up.',
      },
      { who: 'Maya, week 6', text: 'I log my pulldown weight right after, before I forget it.' },
    ],
    people: {
      developed: [
        {
          name: 'Maya',
          start: 'Never lifted, 3 days a week',
          now: 'Week 6: 70 lb pulldown, 4 slow negatives',
          branch: 'Pulldown first',
          status: '3 sessions ahead of you',
          rating: 4.6,
          near: true,
          stops: [
            { when: 'Week 1', note: 'Pulldown at 40 lb. Had no idea where the seat pin was until I saw a tip.' },
            { when: 'Week 3', note: 'Up to 55 lb. Fixed my shrugging.' },
            { when: 'Week 5', note: 'Stuck at 70 lb for two weeks. Tapped me too, 8 others were stuck too.', stuck: true },
            { when: 'Week 6', note: 'Added rows like Priya suggested. Moving again.' },
          ],
        },
        {
          name: 'Jordan',
          start: 'Played soccer, 2 days a week',
          now: 'First pull-up at week 9',
          branch: 'Band and negatives',
          status: 'Finished',
          rating: 4.2,
          stops: [
            { when: 'Week 2', note: 'Thickest band. Arms were jelly after 3 slow negatives.' },
            { when: 'Week 9', note: 'First pull-up. Did it twice to be sure.' },
          ],
        },
        {
          name: 'Priya',
          start: 'Some yoga, 3 days a week',
          now: '3 pull-ups, now maintaining',
          branch: 'Assisted machine',
          status: 'Finished, guides this trail',
          rating: 4.8,
          stops: [
            { when: 'Week 1', note: 'Assisted machine at 60 lb of help.' },
            { when: 'Week 4', note: 'Plateaued. Rows and dead hangs got me unstuck.', stuck: true },
            { when: 'Week 8', note: 'First pull-up. Now I answer questions here.' },
          ],
        },
      ],
      day1: [
        {
          name: 'Priya',
          start: 'Some yoga, 3 days a week',
          now: 'Week 1: assisted machine, 60 lb of help',
          branch: 'Assisted machine',
          status: '1 session ahead of you',
          rating: null,
          near: true,
          stops: [{ when: 'Week 1', note: 'Assisted machine at 60 lb of help. Not sure if that is a lot.' }],
        },
      ],
    },
    questions: {
      developed: [
        {
          id: 'p1',
          text: 'Stuck at the same pulldown weight for two weeks. Am I doing something wrong?',
          count: 9,
          replies: [['Priya, guides this trail', 'Normal around week 4 or 5. Add rows and 3 dead hangs at the end.']],
        },
        {
          id: 'p2',
          text: 'Is it normal that my grip gives out before my back does?',
          count: 6,
          replies: [['Jordan, finished', 'Yes. Dead hangs at the end of each session fixed it for me.']],
        },
        { id: 'p3', text: 'Slow negatives make my elbows ache the next day.', count: 4, replies: [] },
      ],
      day1: [{ id: 'p1', text: 'Stuck at the same pulldown weight for two weeks. Am I doing something wrong?', count: 1, replies: [] }],
    },
  },
  {
    key: 'half',
    label: 'Run a half marathon',
    kind: 'Endurance',
    blurb: 'From short runs to 13.1 miles',
    station: null,
    today: {
      next: 'Treadmill, easy 20 minutes',
      nextNote: 'Your near peer ran 2 minutes, walked 1, at your stage.',
      taken: 'Treadmill row',
      wait: 'All 6 in use',
      reroute: 'Indoor track',
      rerouteCount: '9 people on your trail did easy runs here at your stage',
      rerouteDone: 'Rerouted. Rosa left a tip at the track: "4 laps is a mile, and laps feel shorter than treadmill miles."',
      mate: 'Sam',
      mateRel: 'Same trail, 1 session ahead of you',
      together: 'Run together?',
      togetherDone: 'Sam gets "run together?" on his glasses. He taps yes, and you do easy laps side by side.',
    },
    stuck: { title: 'Week 4. Your shins hurt after every run.', ask: 'Is it okay to walk during a long run?' },
    helper: {
      name: 'Rosa',
      answered: 22,
      reply: 'Shins were my wall too. Take 4 or 5 days off, then come back at a pace where you can talk. It was my speed, not my distance.',
    },
    aftercare: [
      {
        who: 'Rosa, guides this trail',
        text: 'Walk for 5 minutes after, then calves against the wall. Ice only if it still hurts the next morning.',
      },
      { who: 'Sam, week 7', text: 'I log how my shins feel from 1 to 5. When it hits 3, I take an extra rest day.' },
    ],
    people: {
      developed: [
        {
          name: 'Sam',
          start: 'Could run about a mile, 3 days a week',
          now: 'Week 7: 6 miles at an easy pace',
          branch: 'Run-walk',
          status: '1 session ahead of you',
          rating: 4.5,
          near: true,
          stops: [
            { when: 'Week 1', note: 'Run 2 minutes, walk 1, for 20 minutes. The treadmill felt endless.' },
            { when: 'Week 3', note: 'First 3 miles without walking.' },
            { when: 'Week 5', note: 'Shins hurt after every run. Tapped me too, 11 others had it.', stuck: true },
            { when: 'Week 7', note: 'Slowed down, added a rest day. 6 miles.' },
          ],
        },
        {
          name: 'Rosa',
          start: 'Could not run a block, 3 days a week',
          now: 'Finished a 10K, now on the half',
          branch: 'Walk first',
          status: 'Guides this trail',
          rating: 4.9,
          stops: [
            { when: 'Week 1', note: 'Brisk incline walking. Nobody tells you that counts.' },
            { when: 'Week 4', note: 'Shin splints. Rested 5 days, came back slower.', stuck: true },
            { when: 'Week 10', note: 'Ran my first 10K.' },
          ],
        },
        {
          name: 'Alex',
          start: 'Ran in high school, 4 days a week',
          now: 'Half marathon in 1:58',
          branch: 'Mileage build',
          status: 'Finished',
          rating: 4.1,
          stops: [
            { when: 'Week 2', note: '4 miles felt fine, 6 did not.' },
            { when: 'Week 12', note: 'Race day.' },
          ],
        },
      ],
      day1: [
        {
          name: 'Rosa',
          start: 'Could not run a block, 3 days a week',
          now: 'Week 1: incline walking',
          branch: 'Walk first',
          status: '1 session ahead of you',
          rating: null,
          near: true,
          stops: [{ when: 'Week 1', note: 'Brisk incline walking. Not sure if this counts as training.' }],
        },
      ],
    },
    questions: {
      developed: [
        {
          id: 'h1',
          text: 'Shins hurt after every run since week 4. Push through or rest?',
          count: 11,
          replies: [
            ['Rosa, guides this trail', 'Rest a few days, then come back slower. My pace was the problem, not the distance.'],
            ['Sam, week 7', 'Same for me. A rest day between runs fixed it.'],
          ],
        },
        {
          id: 'h2',
          text: 'Treadmill or outside for long runs?',
          count: 5,
          replies: [['Alex, finished', 'Long runs outside if you can. Treadmill for easy days.']],
        },
        { id: 'h3', text: 'I get so bored on the treadmill that I quit early.', count: 7, replies: [] },
      ],
      day1: [{ id: 'h1', text: 'Shins hurt after every run since week 4. Push through or rest?', count: 1, replies: [] }],
    },
  },
];

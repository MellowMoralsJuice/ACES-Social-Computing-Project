# Gym Glasses: the breadcrumb prototype

A mobile-first web app that makes a phone feel like a pair of smart glasses for gym newcomers. Held sideways, the rear camera shows through one wide lens inside a dark glasses frame, and the whole participant experience happens inside that view, from the first screen to the last.

Breadcrumbs are the whole product: short tips other people left at one station (the seated dumbbell shoulder press).

- **Two kinds of breadcrumb: text and audio.** Each has an author, a Loaf chip (trusted contributor), a Verified check, a Helped count and a freshness bar. They visibly go stale and drop out of view unless people keep finding them useful.
- **Everyone can read, vote, thank and add.** There are no roles and no picker: the app goes straight into the experience. Each session is anonymous and gets a made-up name like "Guest 4".
- **Useful / Not useful** votes and a **Helped me** button that opens a one-tap thank-you the tip's author can read.
- **Adding:** type a tip, or record up to 20 seconds of audio. If the microphone is blocked, "Type it and I will read it aloud" saves the words and phones speak them.
- A one-screen **goals onboarding** ("What are you working toward?"), a **behavior log**, **results view** and **CSV export** for the class write-up, a **plain-text baseline** for comparison, and a hidden **admin panel** for the Fast-forward (time-skip) control. There is no questionnaire in the app: the team runs its own form afterwards (see section 4 for matching the two).

The glasses are a picture on the phone: one continuous view, no optics, and nothing in the camera picture is recognized. There is no hologram, ghost, form feedback, pose tracking, hotspot or role in this version.

Stack: TypeScript everywhere, React + Vite, Vercel serverless functions in `/api`, Postgres on Supabase, Supabase Realtime with a 2-second polling fallback, Supabase Storage for recordings, Zod validation, Vitest.

---

## 1. Run it locally (one install, one start)

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. That is all: with no `.env.local`, the dev server starts a built-in local Postgres (PGlite, stored in `.localdb/`), runs the migrations and loads the seed automatically. The admin PIN is **2468** in this mode.

| What            | Where                               |
| --------------- | ----------------------------------- |
| Participant app | http://localhost:5173/              |
| Printable codes | http://localhost:5173/qr            |
| Admin panel     | http://localhost:5173/admin         |
| Results and CSV | http://localhost:5173/admin/results |

**Testing on a real phone before deploying.** Phone cameras and microphones only work over HTTPS. Hold the phone sideways for the glasses view; upright works too, without the frame:

```bash
npm run dev:https
```

This serves on your LAN with a self-signed certificate. Open the `https://192.168.x.x:5173` address it prints on a phone on the same wifi and accept the certificate warning once.

### The starting audio clips (edge-tts, build time only)

Each gym's seed has two audio tips: Maya and Dev in the established gym, Jess and Omar in the new gym (see section 3, "The two-round study"). The script writes all four files (`maya.mp3`, `dev.mp3`, `jess.mp3`, `omar.mp3`); the paragraphs below describe the first two and apply to all four. Their sound files are generated once with [edge-tts](https://github.com/rany2/edge-tts) (Microsoft's online voices) and committed. **The app never calls edge-tts or Microsoft at run time**; it only plays the two mp3 files.

```bash
npm run audio:generate     # runs scripts/generate-audio.sh
```

The script runs `pip install edge-tts`, then writes `public/audio/maya.mp3` (voice `en-US-AriaNeural`) and `public/audio/dev.mp3` (voice `en-US-GuyNeural`). Commit both files. The words it speaks are the same two scripts stored as the transcripts in `shared/seed.ts`; a unit test fails if they drift apart. If your Mac's Python refuses a plain `pip install`, run `pipx install edge-tts` once and then run the two `edge-tts` lines from the script by hand.

**The two mp3 files are not in this zip.** The environment this was built in could not reach the Microsoft speech service (`speech.platform.bing.com` did not resolve), so the script was written and run but produced nothing. Until you run it, the app reads the two transcripts aloud with the phone's own speech voice (`speechSynthesis`) and marks those cards "Read aloud by this phone". That is a temporary fallback, not the intended voices. Once the files exist the app uses them automatically; nothing else needs to change.

Other commands:

| Command                           | What it does                                                       |
| --------------------------------- | ------------------------------------------------------------------ |
| `npm test`                        | Unit and API tests (decay, ranking, voting rules, every API route) |
| `npm run typecheck`               | Strict TypeScript check, front end and back end                    |
| `npm run lint` / `npm run format` | ESLint / Prettier                                                  |
| `npm run build`                   | Production build of the front end                                  |
| `npm run db:setup`                | Migrate + seed the database in `DATABASE_URL`                      |
| `npm run db:reseed`               | Restore every seeded breadcrumb to its starting state              |
| `npm run db:reset -- --yes`       | Drop and rebuild every table (needed once on an older database)    |
| `npm run audio:generate`          | Generate the two starting audio clips with edge-tts (see below)    |
| `npm run db:backup`               | Dump every table to `backups/<timestamp>.json`                     |
| `npm run db:local:reset`          | Delete the built-in local database                                 |

---

## 2. Deploy to production (Vercel + Supabase, both free)

### Step 1. Create the database

1. Create a project at supabase.com (free tier). Save the database password.
2. In the project, click **Connect** and copy the **Transaction pooler** connection string (port 6543). This is `DATABASE_URL`.
3. In **Project Settings > API** copy the project URL, the anon (publishable) key and the service role (secret) key.
4. In **Realtime > Settings**, leave "Allow public access" on (the default). The app uses one public broadcast channel that carries no data.

### Step 2. Create the tables and seed

```bash
cp .env.example .env.local      # then paste your values into .env.local
npm run db:setup
```

You should see `Applied: 001_init.sql`, `Applied: 002_gyms.sql`, `Applied: 003_goals.sql` and a seed line ending `20 breadcrumbs (16 text, 4 audio)`: ten per gym. It is safe to run again. **If your database was set up by an earlier version, run `npm run db:setup` once more**: it adds the gym columns, the second gym's tips and the goals column without touching existing sessions. Answers collected by the old in-app survey stay in the `survey_responses` table (included in `npm run db:backup`); the app no longer reads or writes it.

**If the database was created by an earlier version of this prototype** (hologram, hotspots or roles), `db:setup` stops and says so. The breadcrumb model changed too much to patch in place, so rebuild it: export the CSV or run `npm run db:backup` if you want the old data, then `npm run db:reset -- --yes`. The built-in local database rebuilds itself automatically.

**Recordings.** When `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set, recorded audio tips go to a public Supabase Storage bucket named `breadcrumb-audio`. The API creates it on the first upload with a 1 MB file limit and an audio-only type list; you can also create it yourself in the dashboard (Storage > New bucket, public, 1 MB limit). Without those variables (local dev) recordings are kept in the database and served by `/api/audio`.

### Step 3. Deploy

1. Push this folder to a new GitHub repository.
2. At vercel.com choose **Add New > Project**, import the repository. The framework is detected as Vite; `vercel.json` already sets the build and the page routing.
3. Before the first deploy, add the environment variables below under **Settings > Environment Variables** (Production and Preview).
4. Deploy. Every later `git push` redeploys the whole app (front end and API together).

### Environment variables

| Variable                    | Where it is used  | Value                                              |
| --------------------------- | ----------------- | -------------------------------------------------- |
| `DATABASE_URL`              | server            | Supabase **pooled** connection string (port 6543)  |
| `SUPABASE_URL`              | server            | `https://<ref>.supabase.co` (Realtime and Storage) |
| `SUPABASE_SERVICE_ROLE_KEY` | server, secret    | service role / secret key                          |
| `VITE_SUPABASE_URL`         | browser, public   | same URL as above                                  |
| `VITE_SUPABASE_ANON_KEY`    | browser, public   | anon / publishable key                             |
| `ADMIN_PIN`                 | server, secret    | the team PIN for `/admin`                          |
| `VITE_PUBLIC_URL`           | browser, optional | the address the QR codes point to (see section 3)  |
| `ADMIN_TOKEN_SECRET`        | server, optional  | any long random string                             |

The `VITE_` variables are baked in at build time, so **redeploy after changing them**. If the Supabase variables are missing, the app still works and simply polls every 2 seconds.

### Step 4. Check the deployment

- Open `/admin`, enter the PIN. The header says "Live (Supabase Realtime)" when Realtime is connected, or "Live (2-second polling)" when it is not.
- Open the app on a phone, start a session, and press **+1 week** in the admin panel. The phone should show "One week later" within a second or two.
- Record a short audio tip on one phone and play it on another. This is the one path that has never run against real Supabase Storage (see section 8).

---

## 3. Admin panel

- URL: `/admin` (not linked from the participant app). Results: `/admin/results`.
- PIN: the `ADMIN_PIN` environment variable (local dev default **2468**). The PIN is exchanged for a signed token that lasts 2 hours, then the panel asks again.
- It works on a phone or a laptop. Teammates open it on their own devices.

The participant experience runs start to finish if the panel is never opened. Controls:

| Control                            | Effect                                                                                                           |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Fast-forward +1 day / week / month | Shifts the virtual clock for every phone. The decay rule decides what fades. Nothing is deleted.                 |
| Reset time and restore             | Clock back to now, pins cleared, every seeded breadcrumb back to its starting state, votes on them cleared.      |
| Scripted time-skip on / off        | When on, each phone plays its own "One week later" after about 20 seconds of reading tips.                       |
| Keep fresh / Make stale (per tip)  | Keep fresh holds a tip at full freshness. Make stale makes it fade out at the next fast-forward, never mid-read. |
| Loaf (per tip's author)            | Switches the author's Loaf badge, which also moves their tips up or down the ranking.                            |
| Remove participant-added tips      | Deletes tips added during sessions; the seed stays. Clips in a Supabase Storage bucket are left there.           |
| Participants and session reset     | Who is in a session, the goals they picked, who has finished; Reset session (all phones back to welcome).        |
| Links and QR codes                 | The study links as QR codes on one fixed address (see "QR codes that stay the same"); tag sessions as 1 or 2.    |
| Action log                         | Every action with a timestamp.                                                                                   |

The panel is deliberately plain. It lists every breadcrumb (text, then audio) with its live freshness, votes, and any thank-you notes. There are no feedback-mode controls any more. A banner appears whenever hand-steering is active (time fast-forwarded, or a pin), and sessions running at that time are flagged in the results.

### The two-round study (two gyms)

The station exists in two versions. Each participant sees both, and what they do in each (and what they tell you in your own form) is compared.

|                        | Gym A: established                                                  | Gym B: new gym                                                        |
| ---------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Who wrote the tips     | trainers and experienced members                                    | mostly novices                                                        |
| What the tips are like | specific and usable ("Stack your wrists right over your elbows...") | vague or anecdotal ("It feels wobbly at first but it gets easier...") |
| Everything else        | identical                                                           | identical                                                             |

**Only the words differ.** Gym B is built as a mirror of gym A (`NEW_GYM_TIPS` in `shared/seed.ts`): tip for tip it has the same kind (text or audio), the same Loaf badge and Verified check, one flagged tip with a warning, the same votes and Helped counts, the same tags and the same age. So the two gyms rank, fade and time-skip identically (the table in section 5 holds for both), and a difference in the answers can only come from what the tips say. A unit test fails if the two drift apart. Edit the wording of gym B's tips freely; change a count or a badge in gym A and gym B follows by itself.

**Run it with the two order links.** One link runs both gyms back to back on one phone:

1. Welcome, the goals question, then the first gym.
2. A handover screen: "Next: the same station at a different gym."
3. The second gym (the goals question is not asked again; the answer is carried over), then the thank-you.

Give half your participants `/?order=ab` and the other half `/?order=ba`, so that getting used to the app is not mistaken for better tips. Nothing on screen says which gym is which or how they differ; the links say only "a" and "b". If you want participants to know the setting ("this gym opened last month"), say it yourselves, and say the matching line for both gyms.

Each round is its own session. Both carry the same `participant_id`, plus `gym` (`established` or `new`) and `round` (1 or 2), in the admin panel, the results view and every CSV. In your own form, ask which gym had the more helpful tips as "the first" or "the second" and read it together with the `gym` and `round` columns.

Votes and tips a participant adds stay in the gym they were made in. **Reset time and restore** puts both gyms back to their starting state.

### Participant links

| Link                                 | Use                                                                 |
| ------------------------------------ | ------------------------------------------------------------------- |
| `/`                                  | The full experience. No picker: it goes straight in.                |
| `/?group=novice` or `/?group=expert` | The same experience, with the session silently tagged for analysis. |
| `/?baseline=1`                       | Plain-text baseline (one static tip card)                           |
| `/?goal=deadlift` or `/?goal=half`   | The story with the goal group already picked (one iPad per group)   |
| `/qr`                                | Printable codes for the people in the room                          |
| `/posters`                           | Printable machine posters with a code on each part                  |

### The story flow (Friday's test)

The default link runs one story on one device, moving between the app and the glasses. One iPad per goal group works best (`/?goal=deadlift` and `/?goal=half`); a phone works too.

1. **Welcome**, a short how-it-works, then **join a goal group**: _Lift heavier_ or _Run a half marathon_, plus where you are starting.
2. **Before visit 1** (app): what to know going in, what to do in the glasses, and the group dashboard (people, progress, how they branched).
3. **Visit 1, week 1** (glasses): the goal's station (_Deadlift platform_ or _Treadmills_) shows the general tips plus the week 1 tips only. Participants mark the tips that actually helped (_Helped me_) and can _Save to app_. The tips window takes about a third of the lens and uses the app's light look.
4. **People in the room**: a teammate wears a printed code from `/qr`. The glasses read the camera picture; if the code's person shares the participant's goal, a tag floats over them ("Same goal as you", progress, Wave / Ask). The other group sees nothing.
5. **After** (app): aftercare from the group, saved tips, and a journal: what you did (weight or distance), how you feel, a note. Logged as `journal_logged` events. Then _fast-forward 4 weeks_.
6. **Visit 2, week 5** (glasses): the week 5 tips, plus _Ask your goal group_. A question is seen right away by everyone in the gym with the same goal, never by the other group, with answers appearing under it. It disappears when the asker finishes, unless they tick _Keep it_.
7. **Answer someone** (app): pick a question from your group and answer it. Then _Done_, with an option to run the other group's story too.

**Machine posters** (`/posters`, one landscape page per machine, three machines per goal group): each part of a machine has its own code. Scanning one in the glasses opens a card on the left with notes from people on the trail about that part (general ones plus the ones for this visit), _This helped_, and _where people on your trail went next_ with counts. From a part's card, _Watch a hologram here_ replays someone on the trail doing that machine's movement as a glowing see-through figure in the middle of the lens (several people per machine, different bodies, some only on visit 1 or 2), with _Slow down_ and _This helped_. Another group's codes open nothing. Events: `hologram_played`, `hologram_helped`, `part_scanned`, `part_note_helped`, `next_stop_chosen`. Pictures: see `public/machines/README.md`.

Content lives in `shared/story.ts` (stations, tips per visit, seeded questions, QR people) and `src/story/content.ts` (dashboard, reminders, aftercare). Data: `sessions.goal_group` and `sessions.stage`, `breadcrumbs.stage`, `live_questions` and `live_answers` (migration `005_story.sql`; run `npm run db:setup` once on an existing database). Events: `stage_changed`, `question_asked`, `question_saved`, `question_answered`, `qr_person_seen`, `journal_logged`.

The two-gym study (`/?order=ab`, `/?gym=a`) is no longer linked from the participant flow; its gym A and gym B content is still in the database and the results view.

**Save to app.** Every tip card has _Save to app_. Saves are stored in `saved_breadcrumbs` (migration `004_saved.sql`) and shown on the _After_ screen.

### QR codes that stay the same

A QR code is just a link drawn as a picture, so it only changes when the address inside it changes. The admin panel therefore builds every code on one fixed address instead of on whatever address the panel happens to be open at, and says which address that is above the codes:

| How you run it                    | Address in the codes                                                                                                                    |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Vercel (production)               | The project's production domain (`your-project.vercel.app`), not the per-deployment address that changes on every push. Nothing to set. |
| `npm run dev:https` on a Mac      | This computer's Bonjour name, `https://<computer-name>.local:5173`. It is the same on every wifi network, unlike `192.168.x.x`.         |
| Anything else, or to choose yours | Set `VITE_PUBLIC_URL` (in `.env.local`, or in Vercel's environment variables, then redeploy).                                           |

Print or screenshot the codes once and they keep working. Two things to know about the `.local` address: phones must be on the same wifi as the laptop (as before), and a few Android phones and locked-down networks (some campus wifi) cannot open `.local` names. If a phone cannot open it, switch the codes to "This page's address" with the button above them, or deploy to Vercel, which is the most reliable for a real session. The dev server now always uses port 5173 and stops with an error if that port is taken, because the port is part of the address.

---

## 4. Export the data, and match it to your own form

Open `/admin/results`, enter the PIN.

- **Download CSV**: one row per session (so two rows for someone who did both gyms, joined by `participant_id`) with `guest_name`, `finished_at`, the group tag, prototype version, baseline flag, the gym, the round, the participant id, `goals` (the onboarding answer, e.g. `build_muscle; lose_weight`; empty if skipped), the admin-override flag and the logged behavior (tab opened first, tabs opened, seconds per tab, tips viewed, audio plays, seconds of audio listened to, clips finished, transcripts opened, votes cast, thanks sent, tips added, and so on).
- **Raw behavior log**: every event with its timestamp and metadata.

The page also shows how many people picked each goal and a behavior table with one row per session.

**Matching a session to your Google Form.** The thank-you screen tells each participant the made-up name they had ("You were Guest 4 today."). Ask for that name as the first question of your form; it is the `guest_name` column in the CSV and the name in the admin panel's participant list. Someone who did both gyms has two names (one per round): the thank-you shows the second, and `participant_id` joins it to the first.

Sessions are anonymous: a session id, a made-up guest name, an optional group tag, a version, timestamps. No names or contact details are collected.

### Back up before and after each session

```bash
npm run db:backup          # writes backups/ar-gym-<timestamp>.json
```

For a full SQL dump, use Supabase's direct connection string: `pg_dump "<direct url>" > backup.sql`.

---

## 5. How decay works

Freshness is never stored as a live value and nothing loops over rows. Each breadcrumb stores `base_freshness` and `last_interaction_at`, and the current value is derived in O(1) whenever it is read (`shared/decay.ts`, used by both the server and the browser):

```
freshness = base_freshness * 0.5 ^ (elapsed / halfLife)
halfLife  = busyness half-life (quiet 14 d, normal 7 d, packed 3.5 d)
            * (1 + log2(1 + support)) / decay speed
support   = max(0, useful - not useful) + helped
```

- Useful +12, Not useful -15, Helped me +8, someone else leaving the same tip +8. Each re-bases the score and restarts the clock.
- States: **fresh** 60 and up, **fading** 35 to 60 (flatter card, slightly muted color), **stale** 15 to 35 (no fill, dashed outline, grey accents; the words stay readable and are never blurred), **gone** under 15 (collapses out of the list; still in the database).
- `elapsed` runs on the virtual clock: real time + `settings.virtual_clock_offset_seconds`. Fast-forward changes that one number.
- Pins are applied in the same calculation: `keep_fresh` reads as 100; `force_stale` reads as aged-out once any skip is in effect.
- Ranking (`rank_score`, stored and refreshed whenever a vote lands, indexed with station and kind): freshness + votes + thanks, +10 verified, +5 Loaf, -15 flagged. A flagged tip keeps its warning label and drops down the list; it is never deleted.
- Crowd control: each tab shows its top 3; **See more** reveals the rest; near-duplicate typed tips of the same kind merge into one card with "N people left this tip" (two recordings are never merged); filter chips narrow by tag. A tip posted in the last few minutes floats to the top of everyone's list.
- Audio tips decay, rank, and take votes and thanks exactly like text tips.

### The seed, and what each time-skip does to it (normal busyness)

Exactly ten breadcrumbs per gym: eight text, two audio. The table shows gym A (established); gym B (new) has a matching tip in every row with the same numbers, so it behaves the same. Rehearse with this table. The Text rows are in the order the tab shows them at the start; the tab shows the top three and the rest are behind **See more**.

| Breadcrumb                                                                  | Tab   | Start     | +1 day    | +1 week       | +1 month  |
| --------------------------------------------------------------------------- | ----- | --------- | --------- | ------------- | --------- |
| Coach Priya, "Stack your wrists right over your elbows..." (Loaf, verified) | Text  | 100 fresh | 98 fresh  | 88 fresh      | 59 fading |
| Big Rick, "Lock your elbows out hard..." (popular, flagged with a warning)  | Text  | 98 fresh  | 96 fresh  | 86 fresh      | 55 fading |
| Aisha, "Keep your elbows a little in front of you..." (liked a while ago)   | Text  | 67 fresh  | 66 fresh  | **57 fading** | 32 stale  |
| Sam, "Rest the dumbbells on your knees, then kick them up..."               | Text  | 66 fresh  | 65 fresh  | **56 fading** | 33 stale  |
| Nina, "Feet flat on the floor, and keep your lower back against the pad."   | Text  | 70 fresh  | 67 fresh  | **55 fading** | 26 stale  |
| Tomás, "Start lighter than you think..." (middling, a few votes)            | Text  | 62 fresh  | 59 fading | **44 fading** | **gone**  |
| Leo, "If your wrists bend back, the weight is too heavy..."                 | Text  | 54 fading | 52 fading | 41 fading     | 17 stale  |
| Guest 3, "I set the bench back one notch..." (ignored and old, 0 votes)     | Text  | 28 stale  | 25 stale  | **gone**      | gone      |
| Maya, audio (Loaf, verified, fresh)                                         | Audio | 100 fresh | 98 fresh  | 88 fresh      | 59 fading |
| Dev, audio (old, 0 helped)                                                  | Audio | 45 fading | 41 fading | **23 stale**  | **gone**  |

So the Breadcrumbs button reads 10 at the start (Text 8, Audio 2); after one week Text drops to 7; after one month Text is 6 and Audio is 1. The top three of the Text tab at the start is Coach Priya (trusted), Big Rick (flagged) and Aisha (an ordinary tip that dims after a week); Tomás and Guest 3 are now behind See more. Numbers drift down slightly the longer it has been since the seed was applied (Tomás's tip starts only just "fresh"), so press **Reset time and restore** before each participant.

**The scripted skip.** After a participant has had tips on screen for 20 seconds, their phone shows "One week later" and the tips re-read against the new time. This skip belongs to that phone only, so several participants can run at once. Turn it off in the admin panel under Scripted time-skip. **Reset time and restore** also clears it on phones that are mid-session.

**Nothing on screen explains why tips fade.** If you ask participants what they think a faded tip means, the answer is theirs: the app shows the fading, the freshness bar (a bar only, no word) and the time passing, and stops there. The banner says only "One week later" and the list says "1 tip faded away". The one-time Loaf hint says only that Loaf "marks a trusted contributor". Keep it that way if you edit the copy, or that survey question stops measuring anything.

---

## 6. What is built

**The glasses (phone sideways)**

- **Welcome.** Dark and minimal, one button: "Put on the glasses". A one-line explanation comes first ("Your phone will ask to use its camera so you can see the room through them. Nothing is recorded or saved."), then the phone's own permission prompt, then a one-second power-on: the picture opens from a bright line, the frame fades in and the HUD boots.
- **Field of view.** The rear camera fills one wide rounded lens. Around it is a dark frame that is slightly thicker along the top, with a nose-bridge notch at the bottom center and darker temple areas left and right. One continuous view, not two lenses. Rear camera only; there is no flip.
- **Lens effects, all subtle:** a soft vignette at the rim, a faint diagonal glare, a very slight cool tint, and a thin highlight where the lens meets the frame. The middle of the view is not darkened or blurred.
- **HUD.** Translucent dark glass panels with a soft shadow and a faint glow, rounded corners, small type, little chrome. A tiny status strip in the top right corner shows a camera dot, a battery icon and the clock (the battery is the phone's real level where the browser shares it; iPhone Safari does not, so it shows full there).
- **Closed state.** Only the station label top left, a labeled **Breadcrumbs** button on the right with a loaf icon and a count, and **Finish**. The center is clear.
- **The same frame holds everything:** welcome, camera permission, the main view, adding a breadcrumb, the goals question (one HUD panel over the dimmed live camera) and the thank-you.

**Phone upright**

- No glasses frame, but everything works: full-screen camera, the same Breadcrumbs button, the panel as a bottom sheet (swipe it down or tap Close), and a small dismissible hint, "Turn your phone sideways for the glasses view". Portrait is never blocked. Turning the phone mid-session keeps your place.

**The Breadcrumbs panel**

- Sideways it slides in from the right and takes 45% of the lens, so the room stays visible on the left. A Close button is always there; tapping the room also closes it.
- Two tabs, **Text** and **Audio**, each with a count. The panel opens with neither chosen, so which tab a participant goes to first is their own choice (it is logged).
- Filter chips (All, For beginners, Fixing my wrist), the top 3 per tab, See more, a line saying how many tips faded away, and a floating **Add** button that is always visible.
- **Text card:** tip, author, Loaf chip, Verified check, freshness bar, Helped count, Useful, Not useful, Helped me.
- **Audio card:** a large play button, a progress bar, the duration, a Show transcript toggle, plus everything the text card has. Only one clip plays at a time. Playback stops when the panel closes or the tab changes. Nothing ever plays by itself (iPhone Safari needs a tap anyway).
- **Loaf** is a labeled chip (the word plus a small loaf icon). The first time one is on screen a one-time hint explains it. Freshness is a bar only, with no loaf icon.
- **Flagged tips** carry a warning label and rank lower; they are never deleted. One is seeded (Big Rick).
- **Helped me** counts at once and opens a one-tap thank-you: three starter phrases that send with a single tap, or an optional note of up to 80 characters. Authors see the thank-yous on their own tips ("Your tip"), nobody else does, and nobody can vote on or thank their own tip.
- **Decay you can see:** a fading card dims and loses color, a stale one is grey and blurred, and a gone one collapses out of the list (hidden, not deleted).

**Adding a breadcrumb (anyone)**

- Add, then choose **Text** or **Audio**.
- Text: tappable starter phrases and a text box (140 characters), then Post.
- Audio: a big Record button (MediaRecorder), a visible countdown from 20 seconds, then listen back, Re-record, or Post. The format is picked at run time: MP4/AAC where the browser offers it (iPhone Safari), otherwise WebM/Opus (Chrome).
- The upload is checked on the server: an audio type from a short list, the first bytes of the file must really be that type, 1 MB at most, 20 seconds at most, three recordings a minute and five per session.
- Microphone blocked or recording unsupported: "Type it and I will read it aloud". The words are saved as an audio tip and every phone speaks them with browser `speechSynthesis`.
- A new breadcrumb appears at the top of everyone's panel without a reload, the Breadcrumbs button pulses and its count ticks up.

**Also built:** the plain-text baseline (a static card with three seeded text tips; no glasses, camera, panel, voting, audio or decay), the goals onboarding, the behavior log, the results view and CSV, and the admin panel.

**Removed in this version:** the hologram layer, ghost clips, the silhouette, Follow along, Rewind / Pause, pose tracking, scripted form colors, the kill switch and the flip-camera button (gone since the previous build); and now the four tappable hotspot dots, the Novice / Expert picker and roles themselves, the full-screen "turn your phone" block, and the feedback-mode leftovers in the admin panel. In the database: no `ghosts` table, no `layer`, `hotspot` or `role` column.

**Not built:** real AR anchoring, accounts, more stations, moderation of recordings, a service worker (offline support is a browser cache of the last content plus a bundled copy of the seed). The audio is two generated clips plus whatever participants record: a prototype, not an audio pipeline.

---

## 7. Choices worth knowing about

- **Realtime uses Broadcast, not table subscriptions.** After a write, the API sends one HTTP request to Supabase's Realtime broadcast endpoint; phones receive a "something changed" signal and refetch through `/api`. Row Level Security is on with no policies, so the public anon key cannot read or write any table. While Realtime is connected the phone still polls every 6 seconds as a safety net; when it is not, every 2 seconds.
- **Data model.** `breadcrumbs.kind` is `text` or `audio`. `body` is the tip, or the transcript of an audio tip. `audio_url` points at the sound file; an audio tip with no `audio_url` is read aloud from its `body`. `audio_seconds` is the clip length. `sessions.group_tag` holds the optional link tag. `audio_clips` holds recordings when no Storage bucket is configured. Check constraints enforce all of it (kind, lengths, the 1 MB cap, the type list). Other columns beyond the brief's schema, each backing a stated requirement: `sessions.completed_at`, `clock_skip_seconds`, `override_active`; `contributors.session_id`; `breadcrumbs.duplicate_count`, `is_seeded`; `helped_marks.note`; `settings.auto_skip_enabled`, `session_epoch`, `survey_*`, `prototype_version`, `content_rev`. Gym busyness and decay speed are still inputs to the decay rule (and are unit-tested) but are fixed at normal and 1x.
- **Guest names.** Every session gets a contributor row named from a database sequence ("Guest 4", "Guest 5", ...), so tips never carry a real identity. Seeded "Guest 3" is the ignored old tip.
- **Recordings are the one piece of media that leaves the phone**, and only when Post is tapped. The camera picture is still never recorded, analyzed or uploaded. A recording is a participant's voice: tell participants before the session that an audio tip can be played by everyone in the room, and empty the `breadcrumb-audio` bucket (and press "Remove participant-added breadcrumbs") when the study ends.
- **Read-aloud voices differ by phone.** `speechSynthesis` uses whatever voice the phone has, so the same read-aloud tip sounds different on an iPhone and an Android phone, and its progress bar is an estimate.
- **Thank-you notes are private to the author.** The query only returns a tip's notes when the session asking is the one that wrote it; the admin panel sees all of them.
- **No in-place upgrade from older builds.** The breadcrumb model changed (no hotspots, no roles, audio added), so an old database is rebuilt with `npm run db:reset -- --yes` instead of migrated. `db:setup` refuses to touch an old schema and says so.
- **Twelve functions.** `/api` has 12 route files, which is exactly the limit of Vercel's Hobby plan. Adding another route means merging two first.
- **Rate limiting is per function instance** (in memory): a brake on runaway clients, sized for a classroom. Durable rules are in the database: one vote and one thanks per participant per breadcrumb (unique constraints), at most 12 breadcrumbs and 5 recordings per session.
- **Local database.** PGlite is real Postgres compiled to WebAssembly, used only for `npm run dev` without a `DATABASE_URL` and for tests. Production uses postgres.js over the pooled connection.
- **Tagging session 2.** In the admin panel, under Links and QR codes, press "Tag new sessions as session 2" before the week-10 session.

---

## 8. What was tested, and what was not

Tested here:

- **114 automated tests pass** (`npm test`), including that the new gym mirrors the established one tip for tip, that each gym lists only its own tips, and that a person's two rounds share a participant id: the decay math and the seed table above, pins, ranking, top-3 / See more / filters / new tips on top / faded tips, duplicate hashing, the onboarding goals and finishing a session, the behavior summary (tabs, audio plays and seconds listened), and every API route: the ten seeds and the two transcripts, anonymous sessions with guest names and optional group tags, one vote and one thanks per participant, thank-you notes (length cap, set once, visible only to the author, none on your own tip), posting text, uploading a recording (type list, file-header check, 1 MB cap, 20-second cap, rate limit, per-session cap), playing it back whole and in byte ranges, the read-aloud audio tip, input validation, PIN auth, time-skip without row rewrites, admin actions, results and CSV, and the refusal to run on an old schema.
- **91 checks in a headless phone-sized browser, with no console errors**, using a stand-in camera picture and the browser's fake microphone:
  - **Landscape (844 x 390):** welcome, "Put on the glasses", the power-on, the closed state (station label, Breadcrumbs button with count, Finish, nothing else), the panel at 45% of the lens with no tab preselected, both tabs, top 3 and See more, the flagged warning, voting, Helped me and a one-tap thank-you, adding a text tip, recording, listening back, re-recording and posting an audio tip, playing the stored recording, a second phone seeing the new tip arrive without a reload, the author seeing a thank-you, the scripted "One week later" after 20 seconds, Finish, the whole survey with the right follow-ups, and the thank-you screen.
  - **Portrait (390 x 844):** not blocked, full-screen camera, no frame, the dismissible "turn your phone" hint, the bottom sheet, swipe down to close, recording and posting.
  - **Admin and the rest:** wrong PIN refused, +1 week and +1 month reaching the phone, Reset time and restore, Keep fresh and Make stale, the Loaf toggle, the action log, session reset, the results page, the baseline (no glasses, no camera request), and camera permission denied.
  - **Five sizes** (667 x 375, 844 x 390, 932 x 430, 375 x 667, 390 x 844): 13 screens each, every control inside the view and at least 30 px. (That pass was run on the previous version, which still had the survey; the goals screen and the survey-free flow were re-run in headless Chrome at 780 x 360 and 390 x 780.) On the smallest sideways phone the panel takes about half the lens instead of 45%.
- **A real Postgres 16** (local, not Supabase): `db:setup`, the refusal on an old-schema database, `db:reset -- --yes`, and the landscape browser run including uploading a recording and playing it back in byte ranges.
- Typecheck, lint and the production build pass, and the zip installs, tests and builds from a clean folder.

**Tested only with stand-ins, so treat as unproven:**

- **Read-aloud speech.** The headless browser has no speech voices, so the real `speechSynthesis` call returned an error there (the card then says "Could not play this one", which is the intended handling). The read-aloud path (play, progress, stop, one at a time, "Hear it") was exercised with a stand-in speech engine. No speech was actually heard.
- **Playing the two starting clips from files.** Exercised with two plain test tones saved under the real file names, then deleted. The real mp3s have never existed (see section 1).
- **Recording.** The browser's fake microphone recorded WebM/Opus. The MP4/AAC that iPhone Safari records was only checked on the server with a stand-in file header.

**Not tested at all, so check these first:**

- **edge-tts.** The Microsoft service was unreachable from the build environment. The generation script is shipped and was run; it failed at the network step. Run `npm run audio:generate` on your Mac and listen to both clips.
- An actual Vercel deployment and a real Supabase project. Supabase Realtime was not exercised; local runs used the polling fallback (2 seconds). **Supabase Storage uploads have never run**: locally recordings go to the database instead. Record on one phone and play on another as the first thing after deploying.
- Real iPhone and Android hardware: the rear camera, the camera and microphone permission prompts, whether asking for the microphone interrupts the camera on iPhone (the app restarts the camera if it does), Safari audio with the ring switch off, whether a clip recorded in Chrome plays on an iPhone and the other way round, the notch side, and how the frame and the HUD read over a real room.
- How the glasses look on a real screen. The frame, vignette, glare and tint were judged from screenshots only.

---

## 9. Test-day checklist

1. **The day before:** open the Supabase project (free projects pause after about a week idle), open the deployed app, run `npm run db:backup`.
2. Test on the exact phones participants will use, iPhone and Android. Grant camera permission ahead of time.
3. In `/admin`: no pins, scripted time-skip on (or off if you will fast-forward by hand), then **Reset time and restore**.
4. Run `npm run audio:generate` once beforehand and redeploy, so Maya and Dev have their real voices. Check the phone is not on silent: iPhones mute web audio with the ring switch off.
5. Participants hold the phone sideways and point it at the bench. Nothing needs to line up.
6. Between participants: the thank-you screen has "Start over for the next person"; use **Reset time and restore** to undo votes on the seed.
7. If the wifi fails, the app shows saved content and says "Offline". Keep screenshots or a screen recording as a fallback.
8. Afterwards: `npm run db:backup`, then download the CSV.

**Facilitator script (same words for everyone):** "Imagine you are wearing AR glasses in a gym. For today, this phone is your glasses. Hold it sideways and point it at the bench. People before you left tips here, and you can leave one too. There are no wrong answers; we are testing the design, not you." Stay quiet, note hesitations, step in only after about 30 seconds stuck. Do not explain why tips fade until after they have filled in your form. Debrief: say plainly that the starting tips and counts were written for the study, the two starting voices were computer-generated, the glasses were a picture on the phone, and time was simulated.

---

## 10. Repository layout

```
api/            Vercel serverless functions, one file per route (12 total)
  _lib/         db, http wrapper (validation, rate limit, errors), auth, realtime, queries, seed, audio (validation + storage)
  admin/        login, actions (overrides + overview), results (JSON + CSV)
  audio.ts      plays back recordings kept in the database (local dev), with byte ranges for iPhone Safari
db/             migrations/001_init.sql (the whole schema), migrate.ts, seed.ts, reset.ts
shared/         types, decay + ranking, seed data + the two audio scripts, onboarding goals, behavior summary, text + audio limits
src/            React app: App.tsx (flow), components/ (Glasses, Scene, cards, add flow, onboarding), lib/ (player, recorder, ...), admin/
public/audio/   maya.mp3 and dev.mp3 go here (generated, see section 1)
scripts/        generate-audio.sh (edge-tts, build time), local-db.ts (PGlite for dev and tests), backup.ts
tests/          decay.test.ts, shared.test.ts, api.test.ts
```

Where to change things for week 10:

- Onboarding goals: `shared/goals.ts` (no schema change needed).
- Seed tips and the two audio scripts: `shared/seed.ts` (if you change a script, change it in `scripts/generate-audio.sh` too and regenerate). Starter phrases and limits: `shared/text.ts`. Decay numbers: the `DECAY` constant in `shared/decay.ts` (re-run `npm test`; the seed table is asserted there).
- The look of the glasses: the "The glasses" block in `src/styles.css` (frame thickness, lens radius, vignette, glare, tint are each one rule).

## Notes for the write-up

- The touch screen stands in for in-air taps; testing real air-tap interaction is future work.
- The glasses frame is a visual stand-in. It does not model field of view, focus or brightness of real AR glasses.
- Phone details handled for test day: the screen is kept awake during the main view, the camera restarts when the browser returns from the background, and the layout stays above the on-screen keyboard.
- Privacy: the camera picture is only shown, never recorded, analyzed or uploaded. Sessions are anonymous (an optional group tag, a version, timestamps), everyone posts under a made-up guest name, and thank-you notes are shown only to the tip's author. Voice recordings are stored only when a participant taps Post, and can be played by everyone using the app.

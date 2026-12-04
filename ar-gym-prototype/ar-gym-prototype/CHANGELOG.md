# Changelog

## Hologram breadcrumbs; the strength group is about lifting in general

- **Holograms.** Every machine has hologram breadcrumbs: someone on the trail doing that machine's movement (hinge, row, hip thrust, running, cycling, calf stretch), drawn live as a glowing see-through figure. Several people per machine with different body sizes, some tied to a visit. Opened from a part's card; _Slow down_ and _This helped_ (`hologram_played`, `hologram_helped`).
- **"Lift heavier"** replaces "Stronger deadlift" as the strength group's name (station: Lifting area). The database key stays `deadlift`.

## Machine posters with codes on each part; roomier side windows

- **`/posters`**: six printable machine posters (deadlift platform, seated cable row, hip thrust bench; treadmill, stationary bike, stretching corner) with photo-like pictures from the team's Figma file and a QR code on each part. In the glasses, a part's code opens notes from people on the trail about that part (general plus this visit), _This helped_, and where people on the trail went next. Only the machine's own goal group can open them.
- **Side windows**: the tips and _Ask your goal group_ now share the right third of the lens, with a clear gap between them.

## The story flow: goal groups, two visits, live questions, QR tags

- **Story replaces the two-gym study** as the participant flow: welcome, join a goal group (stronger deadlift or half marathon), visit 1 in the glasses, log the workout in the app, visit 2 four weeks later, answer someone, done (or try the other group). `/?goal=deadlift` and `/?goal=half` preselect the group, one iPad per group. The `/app` companion page from the previous change is folded into this flow and removed.
- **Tips per visit.** Two new stations (Deadlift platform, Treadmills) with general tips plus week 1 and week 5 tips (`breadcrumbs.stage`). A visit shows only the general tips and its own stage. Tips a participant adds belong to their current visit.
- **Ask your goal group** (visit 2): `live_questions` / `live_answers` behind `/api/questions`. Same-goal participants see a question at once; the other group never does; it disappears when the asker finishes unless kept. Seeded questions keep the answer page from being empty.
- **QR tags over people.** The glasses scan the camera with jsQR; a printed code (`/qr`) for a person in your goal group gets a floating tag. Admin QR codes now point at the story links.
- **Glasses look.** The tips window is about a third of the lens with light cards and colored edges; a goal and visit chip sits under the station name.
- **Checked:** 119 tests (3 new for goal groups, visits and questions), typecheck, lint and build pass. The whole story for both groups, the QR tag (with a fake camera showing a printed code), the other group not seeing it, and live questions between two sessions were run in headless Chrome at iPad size. Not checked on a physical iPad.

## Companion app and Save to app

- **Companion app at `/app`.** For the time before and after a workout, on an iPad or a phone held normally: pick a goal (strength or endurance) and a starting point, choose someone who started where you did, find your spot on their trail, then use five tabs (Today, Saved, Stuck?, After, 8 weeks later). Team controls switch between a Day 1 and a Developed community and set the live helper's reply. See "The companion app" in the README.
- **Save to app on the glasses.** Every tip card has a Save to app button. Saves live in `saved_breadcrumbs` (migration `004_saved.sql`) and are served by `/api/saved`; the app finds them by guest name. Logged as `breadcrumb_saved` / `breadcrumb_unsaved`.
- **Checked:** 116 tests (2 new for `/api/saved`), typecheck, lint and build pass. Saving on the glasses and seeing the tip in the app was run end to end in headless Chrome against the dev server, with a fake camera. Not checked on a physical iPad or phone.

## Goals onboarding, no in-app questionnaire, fixed QR codes

- **Onboarding.** One screen after "Put on the glasses" and before the station: "What are you working toward?" with six goals (build muscle, get stronger, lose weight, build endurance, move and feel better, learn my way around). Pick any number, or skip. Stored on the session (`sessions.goals`, migration `003_goals.sql`), copied to the same person's second round so it is asked once, logged as a `goals_set` event, and shown in the admin panel, the results view and the CSV. It does not change which tips are shown. The baseline has the same question as a plain card.
- **Questionnaire removed.** The survey screens, `/api/survey`, the "Start survey" admin buttons, the score / answer sections of the results view and the answers CSV are gone. Finish now ends the round directly and marks the session finished (`session_finished` event; `completed_at`). The `survey_responses` table and the `survey_*` settings columns are left in the database, unused, so earlier answers are not lost.
- **Matching to an outside form.** The thank-you screen shows the participant's made-up name ("You were Guest 4 today."); the CSV has `guest_name`.
- **QR codes on a fixed address.** `VITE_PUBLIC_URL`, else the Vercel production domain, else the Mac's `.local` name under `npm run dev:https`. The admin panel shows the address and can switch back to the page's own. The dev port is now strict (5173).
- **Checked:** 114 tests, typecheck, lint and build pass; the order link, the portrait view, the baseline, the admin panel and the results view were run in headless Chrome against the dev server. Not checked on a physical phone, and `.local` addresses were not tried from an Android phone.

## Two-gym study, more starting tips, readable faded tips

- **Two gyms, two rounds.** The station now exists as gym A (established: trainers and experienced members) and gym B (a new gym: mostly novices). Gym B mirrors gym A tip for tip (kind, badges, flag, votes, tags, age), so only what the tips say differs. `/?order=ab` and `/?order=ba` run both gyms back to back on one phone with a handover screen between them; `/?gym=a` and `/?gym=b` show one gym for rehearsing. Sessions record `gym`, `round` and a `participant_id` shared by a person's two rounds, in the admin panel, the results view (a score column per gym) and every CSV. New migration `002_gyms.sql`: run `npm run db:setup` once on an existing database.
- **Survey.** New rating in every round, "How helpful were the tips you saw?". In a person's second round the two questions about them are skipped and "Which one had the more helpful tips?" is added.
- **Seed.** Ten tips per gym instead of six: four more text tips (getting the dumbbells up, elbow position, back and feet, wrists). The top three of the Text tab is still the trusted tip, the flagged tip and one ordinary tip that dims after a week.
- **Faded tips stay readable.** An aging card loses its glass fill and its color and gets a dashed outline; the words are never blurred and never drop below a comfortable contrast.
- **Audio.** `scripts/generate-audio.sh` also writes `jess.mp3` and `omar.mp3` for gym B. As before, a missing file means the phone reads the transcript aloud.
- **Not checked in a browser.** The API, the database migration and the survey rules are covered by tests (121 pass) and were exercised against the dev server. The on-screen flow of an order link (handover screen, switching gyms on one phone) has not been walked through on a device.

## Glasses redesign: text and audio breadcrumbs, no roles

The phone held sideways now looks like a pair of smart glasses, and the whole participant experience happens inside that view. Breadcrumbs come in two kinds, text and audio. Everyone can read, vote, thank and add.

### What works (run here)

- **The glasses.** Dark welcome with one button, "Put on the glasses"; a one-line explanation before the camera prompt; a one-second power-on. The rear camera shows through one wide rounded lens in a dark frame (thicker on top, nose-bridge notch, temple areas), with a soft vignette, a faint glare, a slight cool tint and a thin edge highlight. The center is clear. A tiny status strip shows a camera dot, battery and clock.
- **Closed state.** Station label ("Seated dumbbell shoulder press"), a Breadcrumbs button with a loaf icon and a count, and Finish. Nothing else.
- **Portrait.** Not blocked. Full-screen camera, the same button, the panel as a bottom sheet with swipe-down to close, and a dismissible "Turn your phone sideways for the glasses view" hint.
- **Breadcrumbs panel.** Slides in from the right at 45% of the lens. Text and Audio tabs with counts (neither is preselected), filter chips, top 3 per tab with See more, near-duplicate merging with a count, and an Add button that is always visible.
- **Text card and audio card.** Author, Loaf chip, Verified check, freshness bar, Helped count, Useful, Not useful, Helped me. The audio card adds a large play button, a progress bar, the duration and Show transcript. One clip at a time; playback stops when the panel closes or the tab changes; nothing autoplays.
- **Loaf.** A labeled chip with a one-time hint. Freshness is a bar only.
- **Flagged tip.** Warning label, lower rank, never deleted.
- **Helped me.** Counts at once and opens a one-tap thank-you (3 starters, or a note up to 80 characters). Authors see thank-yous on their own tips.
- **Decay.** Derived at read time from the virtual clock; stale tips dim, blur, then leave the list (hidden, not deleted). The unit tests are kept and extended to the audio seeds.
- **Adding, for anyone.** Text (starters, 140 characters). Audio with MediaRecorder: countdown from 20 seconds, listen back, re-record, post; the format is chosen at run time. The server checks type, file header, 1 MB, 20 seconds and rate. Microphone denied or unsupported falls back to "Type it and I will read it aloud".
- **Live.** A new breadcrumb reached a second phone without a reload (through the 2-second polling fallback here).
- **No roles.** Anonymous sessions named "Guest 4", "Guest 5", ... An optional `?group=novice` / `?group=expert` link tags the session silently. The survey asks "How experienced are you in a gym?".
- **Seed.** Exactly six: Coach Priya (text, Loaf, verified, 12 helped), Big Rick (text, 9 helped, flagged with the trainer warning), an ignored old guest tip (gone after a one-week skip), a middling tip (dims after a week, gone after a month), Maya (audio, Loaf, verified, fresh), Dev (audio, old, 0 helped, fading). Each audio seed stores its script as the transcript.
- **Baseline.** A static card with three text tips. No glasses, camera, panel, voting, audio or decay.
- **Admin panel (plain).** PIN, Fast-forward (+1 day / week / month), Reset time and restore, Keep fresh / Make stale, Loaf toggle, session reset, action log, group links and QR codes.
- **Survey (HUD panels over the dimmed camera, one per screen).** 13 or 14 screens, about 4 minutes: gym comfort, experience, first tab and why, whether the glasses view felt natural, what a faded tip means (asked before anything about time), the time-skip, trust and why, Loaf badge or warning, Helped count, the most confusing moment, one change. Follow-ups depend on behavior: posted or not, played audio or not.
- **Behavior log.** Tab opened first, seconds per tab, tips viewed, audio plays and seconds listened, clips finished, transcripts opened, votes, thank-yous, tips added and of which kind, and whether an admin override was active. All in the results view and the CSV.
- **Checks.** 110 automated tests; 91 browser checks in landscape (844 x 390) and portrait (390 x 844), plus layout at 667 x 375, 932 x 430 and 375 x 667; typecheck, lint, production build, clean-folder install.

### What could not be verified

- **The two edge-tts clips do not exist.** `scripts/generate-audio.sh` was written and run as asked. It failed because this build environment cannot reach the Microsoft speech service (`speech.platform.bing.com` did not resolve). No mp3 was produced, so none is committed. Until you run `npm run audio:generate`, the app reads Maya's and Dev's transcripts aloud with the phone's own `speechSynthesis` voice as a temporary fallback, and labels those cards "Read aloud by this phone".
- **Speech was never heard.** The headless browser has no speech voices. The read-aloud logic was exercised with a stand-in speech engine; real `speechSynthesis` returned an error there, which the app handles by saying the clip could not be played.
- **File playback of the seed clips** was exercised with two test tones under the real file names, then deleted.
- **Recording** used the browser's fake microphone and produced WebM/Opus. iPhone Safari's MP4/AAC was checked only on the server, with a stand-in file header.
- **Supabase Storage has never run.** Locally, recordings are kept in the database and served by `/api/audio`. The bucket upload code path is untested.
- A real Vercel deployment, Supabase Realtime ("live" here means the 2-second polling fallback), and any real phone: camera and microphone prompts, whether the microphone interrupts the camera on iPhone, audio with the ring switch off, cross-phone playback of recordings, and how the glasses frame looks on a real screen.

### What was removed

- The four tappable hotspot dots and everything about hotspots (markers, per-spot panels, the spot picker in the add flow).
- The Novice / Expert picker, roles, and the experts-only rule for posting.
- The full-screen "turn your phone sideways" block. Portrait now works.
- Leftovers of feedback mode in the admin panel and its tests.
- Still gone from the previous build: the hologram layer, ghost clips, the silhouette, Follow along, Rewind / Pause, pose tracking, scripted form colors, the kill switch and Flip camera.
- **Database:** no `ghosts` table, no `layer` column, no `hotspot` column, no `role` column. The schema is one clean migration again (`001_init.sql`); `002_breadcrumbs_only.sql` is deleted. A database from an older build is rebuilt with `npm run db:reset -- --yes` rather than upgraded; the local dev database rebuilds itself.
- **Survey:** the questions about spots and the role-specific questions. (Ghost, hologram, color and camera-flip questions were already gone.)
- **API and types:** `Role`, `HotspotKey`, `HOTSPOTS`, the `hotspot` request field, and the role fields in sessions, events, results and the CSV.

### Changed without being asked

- The panel opens with neither tab selected, because the survey asks which tab people opened first; a default tab would have answered it for them.
- The seeded "ignored old" tip now reads "I set the bench back one notch from fully upright." (a dumbbell bench has no seat pin), and the middling tip's votes were adjusted so it is gone, not merely stale, after a month.
- Nobody can thank their own tip (previously only voting on it was blocked in the interface).
- Vercel functions: 12 route files, exactly the Hobby limit (`/api/audio` is the new one).

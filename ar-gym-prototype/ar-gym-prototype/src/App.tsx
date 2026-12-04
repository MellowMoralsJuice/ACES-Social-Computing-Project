/**
 * Participant app: welcome -> (camera permission) -> goals -> the glasses view -> thank you.
 *
 * Everything a participant sees sits inside the glasses (see Glasses.tsx): the
 * welcome, the goals onboarding, the main view, adding a breadcrumb and the thank-you.
 * There is no questionnaire in the app: the team runs its own form afterwards, and the
 * thank-you screen shows the participant's made-up name so the two can be matched.
 * Turned sideways the phone looks like a pair of smart glasses; upright it is a
 * plain full-screen camera with the same controls.
 *
 * There are no accounts and no roles. Starting creates an anonymous session on
 * the server, which also hands out a friendly made-up name ("Guest 4"). Its id
 * is kept in this browser so a refresh does not lose the participant's place.
 *
 * Links the team can hand out (also shown as QR codes in the admin panel):
 *   /                       the full experience
 *   /?group=novice          the same, silently tagged for analysis (any short word works)
 *   /?group=expert
 *   /?baseline=1            the plain-text baseline version
 *   /?s=shoulder-press      the station QR code
 *   /?order=ab  /?order=ba  the two-round study: both gyms back to back, in that order
 *   /?gym=a     /?gym=b     one gym by itself (a = established, b = new), for rehearsing
 *
 * The two-round study: the station exists in two versions ("gyms") that differ only in
 * what the tips say. An order link runs welcome -> goals -> gym 1 -> a short handover
 * screen -> gym 2 -> thank you. Each round is its own session on the server; the second
 * carries the first one's participant id and goals, so the two can be paired and the
 * goals are asked once.
 * Nothing on screen says which gym is which.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GoalKey } from '../shared/goals';
import { GYM_LETTERS, NEW_GYM_STATION, STATIONS } from '../shared/seed';
import type { Gym, SessionInfo } from '../shared/types';
import { Baseline } from './components/Baseline';
import { Camera, type CameraStatus } from './components/Camera';
import { Glasses } from './components/Glasses';
import { IconArrow } from './components/Icons';
import { Onboarding } from './components/Onboarding';
import { Scene } from './components/Scene';
import { ApiFailure, api } from './lib/api';
import { useIsPortrait, useWakeLock } from './lib/device';
import { buzz } from './lib/feedback';
import { KEYS, loadJson, removeKey, saveJson } from './lib/storage';
import { flush, setTrackerSession, track } from './lib/tracker';
import { useGym } from './lib/useGym';

/** 'goals' is the onboarding question; 'between' is the handover screen after the first gym in a two-round link. */
type Stage = 'welcome' | 'goals' | 'scene' | 'between' | 'thanks';

/** A saved session is resumed after a refresh only if it started within this window. */
const RESUME_WINDOW_MS = 2 * 60 * 60 * 1000;
/** The power-on animation after "Put on the glasses". */
const BOOT_MS = 1100;

interface SavedSession {
  session: SessionInfo;
  stage: Stage;
  epoch: number | null;
  camera: boolean;
  /** 'ab' or 'ba' when the session was started from a two-round link. */
  order?: string | null;
}

function readParams() {
  const params = new URLSearchParams(window.location.search);
  const group = (params.get('group') ?? '').trim().toLowerCase();
  const station = params.get('s');
  const baseline = params.get('baseline') === '1';
  const order = (params.get('order') ?? '').toLowerCase();
  const single: Gym = GYM_LETTERS[(params.get('gym') ?? '').toLowerCase()] ?? (station === NEW_GYM_STATION.code ? 'new' : 'established');
  // The gyms this link visits, in order. The plain-text baseline is always one round at the established gym.
  const twoRounds = !baseline && (order === 'ab' || order === 'ba');
  const plan: Gym[] = baseline
    ? ['established']
    : order === 'ab'
      ? ['established', 'new']
      : order === 'ba'
        ? ['new', 'established']
        : [single];
  return {
    plan,
    order: twoRounds ? order : null,
    // A silent tag for analysis. Anything that is not a short plain word is ignored.
    group: /^[a-z0-9_-]{1,24}$/.test(group) ? group : null,
    baseline,
  };
}

export function App() {
  const params = useMemo(readParams, []);
  const saved = useMemo(() => {
    const stored = loadJson<SavedSession>(KEYS.session);
    if (!stored?.session) return null;
    // Resume only a session that matches this link and is recent. A phone handed from the
    // full version to the baseline link (or from one group's link to another) must start clean.
    const age = Date.now() - new Date(stored.session.created_at).getTime();
    const mismatch =
      params.group !== (stored.session.group ?? null) ||
      params.baseline !== stored.session.baseline_mode ||
      params.order !== (stored.order ?? null) ||
      params.plan[(stored.session.round ?? 1) - 1] !== stored.session.gym;
    if (mismatch || !(age >= 0 && age < RESUME_WINDOW_MS)) {
      removeKey(KEYS.session);
      return null;
    }
    return stored;
  }, [params]);
  const [session, setSession] = useState<SessionInfo | null>(saved?.session ?? null);
  const [stage, setStage] = useState<Stage>(saved?.session ? saved.stage : 'welcome');
  const [busy, setBusy] = useState(false);
  const [booting, setBooting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [cameraOn, setCameraOn] = useState(Boolean(saved?.camera && saved.session && saved.stage !== 'welcome'));
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [cameraKey, setCameraKey] = useState(0);
  const portrait = useIsPortrait();

  // Which gym is on screen. On the handover screen the second gym is already loading behind it.
  const currentGym: Gym = stage === 'between' ? (params.plan[1] ?? params.plan[0]) : (session?.gym ?? params.plan[0]);
  const gym = useGym(session, STATIONS[currentGym].code);
  const epochAtStart = useRef<number | null>(saved?.epoch ?? null);

  useEffect(() => {
    setTrackerSession(session?.id ?? null);
  }, [session?.id]);

  // Remember where this participant is.
  useEffect(() => {
    if (session) {
      saveJson(KEYS.session, {
        session,
        stage,
        epoch: epochAtStart.current,
        camera: cameraOn,
        order: params.order,
      } satisfies SavedSession);
    }
  }, [session, stage, cameraOn, params.order]);

  const reset = useCallback(() => {
    void flush();
    removeKey(KEYS.session);
    setSession(null);
    setStage('welcome');
    setCameraOn(false);
    setBooting(false);
    setError(null);
    epochAtStart.current = null;
  }, []);

  // Admin "New participant" (session epoch bump), or a session the server no longer knows: start over.
  useEffect(() => {
    if (!gym.synced || !session) return;
    if (epochAtStart.current === null) epochAtStart.current = gym.settings.session_epoch;
    if (gym.sessionLost || gym.settings.session_epoch !== epochAtStart.current) reset();
  }, [gym.synced, gym.sessionLost, gym.settings.session_epoch, session, reset]);

  /** "Put on the glasses": start the session, ask for the camera, play the power-on. */
  const start = async () => {
    if (busy) return;
    buzz(20);
    setBusy(true);
    setError(null);
    try {
      const created = await api.post<SessionInfo>('/api/sessions', { group: params.group, baseline: params.baseline, gym: params.plan[0] });
      epochAtStart.current = gym.synced ? gym.settings.session_epoch : null;
      setTrackerSession(created.id);
      setSession(created);
      setStage('goals');
      // The baseline is a plain card: it never asks for the camera and has no glasses to put on.
      if (!created.baseline_mode) {
        setCameraOn(true); // this is what makes the phone ask for permission
        setBooting(true);
        window.setTimeout(() => setBooting(false), BOOT_MS);
        track('glasses_on', { orientation: window.matchMedia('(orientation: portrait)').matches ? 'portrait' : 'landscape' });
      }
    } catch (failure) {
      setError(failure instanceof ApiFailure ? failure.message : 'Could not start. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const onCameraStatus = useCallback((status: CameraStatus) => {
    setCameraStatus(status);
    if (status === 'live') track('camera_ready', {});
    if (status === 'denied' || status === 'unavailable') track('camera_denied', { status });
  }, []);

  const retryCamera = useCallback(() => {
    setCameraOn(true);
    setCameraKey((k) => k + 1);
  }, []);

  // Log every turn of the phone, so time spent in each orientation can be seen in the data.
  useEffect(() => {
    if (session) track('orientation_changed', { orientation: portrait ? 'portrait' : 'landscape' });
  }, [portrait, session]);

  /** The onboarding answer (none = skipped). It is saved on the session before the station opens. */
  const saveGoals = async (goals: GoalKey[]) => {
    if (busy || !session) return;
    setBusy(true);
    setError(null);
    try {
      const saved = await api.post<{ goals: GoalKey[] }>('/api/sessions', { session_id: session.id, goals });
      setSession({ ...session, goals: saved.goals });
      setStage('scene');
    } catch (failure) {
      setError(failure instanceof ApiFailure ? failure.message : 'Could not save that. Check the wifi, then try again.');
    } finally {
      setBusy(false);
    }
  };

  /** Finish: mark the session complete. In a two-round link the first gym leads to the second, not to the thank-you. */
  const finish = useCallback(() => {
    if (!session) return;
    void flush();
    // Best effort: the participant moves on even if this one request is lost.
    void api.post('/api/sessions', { session_id: session.id, finished: true }).catch(() => undefined);
    setStage(session.round === 1 && params.plan.length === 2 ? 'between' : 'thanks');
  }, [session, params.plan]);

  /** "Go to the second gym": a new session for the same person, at the other gym. */
  const nextRound = async () => {
    if (busy || !session) return;
    buzz(20);
    setBusy(true);
    setError(null);
    try {
      await flush(); // the first round's last events belong to the first session
      const created = await api.post<SessionInfo>('/api/sessions', {
        group: params.group,
        baseline: false,
        gym: params.plan[1],
        after: session.id,
      });
      setTrackerSession(created.id);
      setSession(created);
      setStage('scene');
      track('glasses_on', { orientation: window.matchMedia('(orientation: portrait)').matches ? 'portrait' : 'landscape', round: 2 });
    } catch (failure) {
      setError(failure instanceof ApiFailure ? failure.message : 'Could not start. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const baseline = session ? session.baseline_mode : params.baseline;
  // The camera stays on behind the goals and the thank-you (dimmed), so the glasses never "come off".
  const guestName = session?.contributor.display_name ?? null;
  const showCamera = cameraOn && !baseline && stage !== 'welcome';
  const cameraLive = showCamera && cameraStatus === 'live';
  // Nobody touches the phone while reading or listening to a tip, so keep the screen from dimming or locking.
  useWakeLock(stage === 'scene');

  // ---- The plain-text baseline: no glasses, no camera ---------------------------------------
  if (baseline) {
    return (
      <div className="app app-plain">
        {stage === 'welcome' && (
          <main className="screen">
            <section className="panel plain-card">
              <p className="eyebrow">Gym tips</p>
              <h1>A few tips for one gym station.</h1>
              <p className="fine">One quick question first, then read them and try the movement.</p>
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              <button type="button" className="btn btn-primary btn-xl btn-wide" disabled={busy} onClick={() => void start()}>
                <span>{busy ? 'Starting…' : 'Start'}</span>
                <IconArrow />
              </button>
            </section>
          </main>
        )}
        {stage === 'goals' && session && <Onboarding plain busy={busy} error={error} onDone={(goals) => void saveGoals(goals)} />}
        {stage === 'scene' && session && <Baseline station={gym.station} breadcrumbs={gym.breadcrumbs} onFinish={finish} />}
        {stage === 'thanks' && (
          <main className="screen">
            <section className="panel plain-card">
              <p className="eyebrow">All done</p>
              <h1>Thank you. That helps a lot.</h1>
              {guestName && (
                <p className="guest-code">
                  You were <strong>{guestName}</strong> today.
                </p>
              )}
              <p className="fine">Please hand the phone back to the team.</p>
              <button type="button" className="btn btn-primary btn-xl btn-wide" onClick={() => (buzz(), reset())}>
                <span>Start over for the next person</span>
                <IconArrow />
              </button>
            </section>
          </main>
        )}
      </div>
    );
  }

  // ---- The glasses ---------------------------------------------------------------------------
  return (
    <div className="app">
      <Camera key={cameraKey} enabled={showCamera} onStatus={onCameraStatus} />

      <Glasses
        off={stage === 'welcome'}
        booting={booting}
        dim={stage === 'goals' || stage === 'between' || stage === 'thanks'}
        cameraLive={cameraLive}
      >
        {stage === 'welcome' && (
          <main className="hud-center">
            <section className="welcome">
              <p className="eyebrow">Gym Glasses</p>
              <h1>For today, this phone is a pair of smart glasses.</h1>
              {/* The one-line explanation comes before the phone's own permission prompt. */}
              <p className="fine">
                Your phone will ask to use its camera so you can see the room through them. Nothing is recorded or saved.
              </p>
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              <button type="button" className="btn btn-primary btn-xl" disabled={busy} onClick={() => void start()}>
                <span>{busy ? 'Starting…' : 'Put on the glasses'}</span>
                {!busy && <IconArrow />}
              </button>
            </section>
          </main>
        )}

        {/* Shown once the power-on has played, so the question arrives in a lit lens. */}
        {stage === 'goals' && session && !booting && <Onboarding busy={busy} error={error} onDone={(goals) => void saveGoals(goals)} />}

        {stage === 'scene' && session && (
          <Scene
            key={session.id}
            session={session}
            gym={gym}
            portrait={portrait}
            camera={{ on: cameraOn, status: cameraStatus }}
            onCameraRetry={retryCamera}
            onFinish={finish}
          />
        )}

        {/* Between the two gyms. It says a different gym and nothing about how the two differ. */}
        {stage === 'between' && (
          <main className="hud-center">
            <section className="hud-panel thanks">
              <p className="eyebrow">Part 1 of 2 done</p>
              <h1>Next: the same station at a different gym.</h1>
              <p className="fine">Other people left the tips there. Look around as you did before.</p>
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              <button type="button" className="btn btn-primary btn-xl" disabled={busy} onClick={() => void nextRound()}>
                <span>{busy ? 'Starting…' : 'Go to the second gym'}</span>
                {!busy && <IconArrow />}
              </button>
            </section>
          </main>
        )}

        {stage === 'thanks' && (
          <main className="hud-center">
            <section className="hud-panel thanks">
              <p className="eyebrow">All done</p>
              <h1>Thank you. That helps a lot.</h1>
              {guestName && (
                <p className="guest-code">
                  You were <strong>{guestName}</strong> today.
                </p>
              )}
              {/* The debrief, in plain words: what was real and what was not. */}
              <p className="fine">
                Good to know: the starting tips and their counts were written for this study, the glasses were a picture on your phone, and
                "later" was simulated. Please hand the phone back to the team.
              </p>
              <button type="button" className="btn btn-primary btn-xl" onClick={() => (buzz(), reset())}>
                <span>Start over for the next person</span>
                <IconArrow />
              </button>
            </section>
          </main>
        )}
      </Glasses>
    </div>
  );
}

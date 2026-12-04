/**
 * The participant flow: a story that moves between the app and the glasses on one device
 * (an iPad per goal group works best; a phone works too).
 *
 *   welcome -> join a goal group -> before visit 1 -> GLASSES (visit 1) -> after: log the workout
 *   -> before visit 2 ("four weeks later") -> GLASSES (visit 2, ask your group) -> answer someone
 *   -> done, or try the other goal group
 *
 * In the glasses the participant sees the station for their goal (deadlift platform or
 * treadmills), with the general tips plus the tips for this visit. People wearing a printed QR
 * code who share the goal get a floating tag (see story/QrTag.tsx); nobody else does.
 *
 * There are no accounts and no roles. Joining creates an anonymous session with a made-up name
 * ("Guest 4"). Its id is kept in this browser so a refresh does not lose the participant's place.
 *
 * Links the team can hand out (also shown as QR codes in the admin panel):
 *   /                       the story
 *   /?goal=deadlift         the story, with the goal group already picked (one iPad per group)
 *   /?goal=half
 *   /?group=novice          silently tagged for analysis (any short word works)
 *   /?baseline=1            the plain-text baseline: shoulder press tips on a static card
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GoalKey } from '../shared/goals';
import { STATION } from '../shared/seed';
import { GOAL_GROUPS, STAGES, type GoalGroup } from '../shared/story';
import type { SessionInfo } from '../shared/types';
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
import { After, Answer, Before, Done, Join, Welcome } from './story/AppScreens';
import { GroupWindow } from './story/GroupWindow';
import { QrTag } from './story/QrTag';
import './story/story.css';

type Stage = 'welcome' | 'join' | 'before' | 'gym' | 'after' | 'answer' | 'done' | 'goals' | 'scene' | 'thanks';

/** A saved session is resumed after a refresh only if it started within this window. */
const RESUME_WINDOW_MS = 3 * 60 * 60 * 1000;
/** The power-on animation after "Put on the glasses". */
const BOOT_MS = 1100;
const TOAST_MS = 3200;

interface SavedSession {
  session: SessionInfo;
  stage: Stage;
  epoch: number | null;
}

function readParams() {
  const params = new URLSearchParams(window.location.search);
  const group = (params.get('group') ?? '').trim().toLowerCase();
  const goal = (params.get('goal') ?? '').toLowerCase();
  return {
    group: /^[a-z0-9_-]{1,24}$/.test(group) ? group : null,
    baseline: params.get('baseline') === '1',
    goal: goal === 'deadlift' || goal === 'half' ? (goal as GoalGroup) : null,
    /** ?solid=1: plain opaque windows in the glasses, for laptops that draw the frosted glass badly. */
    solid: params.get('solid') === '1',
  };
}

export function App() {
  const params = useMemo(readParams, []);
  const saved = useMemo(() => {
    const stored = loadJson<SavedSession>(KEYS.session);
    if (!stored?.session) return null;
    const age = Date.now() - new Date(stored.session.created_at).getTime();
    const mismatch = params.group !== (stored.session.group ?? null) || params.baseline !== stored.session.baseline_mode;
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
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const inGym = stage === 'gym' || stage === 'scene';
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [cameraKey, setCameraKey] = useState(0);
  const portrait = useIsPortrait();

  const stationCode = session?.goal_group ? GOAL_GROUPS[session.goal_group].station.code : STATION.code;
  const gym = useGym(session, stationCode);
  const epochAtStart = useRef<number | null>(saved?.epoch ?? null);

  useEffect(() => {
    setTrackerSession(session?.id ?? null);
  }, [session?.id]);

  useEffect(() => {
    if (session) saveJson(KEYS.session, { session, stage, epoch: epochAtStart.current } satisfies SavedSession);
  }, [session, stage]);

  const say = useCallback((message: string) => {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  const reset = useCallback(() => {
    void flush();
    removeKey(KEYS.session);
    setSession(null);
    setStage('welcome');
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

  const attempt = async (action: () => Promise<void>, fallback: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (failure) {
      setError(failure instanceof ApiFailure ? failure.message : fallback);
    } finally {
      setBusy(false);
    }
  };

  const createSession = async (body: Record<string, unknown>) => {
    const created = await api.post<SessionInfo>('/api/sessions', { group: params.group, ...body });
    epochAtStart.current = gym.synced ? gym.settings.session_epoch : null;
    setTrackerSession(created.id);
    setSession(created);
    return created;
  };

  // ---- Story actions ----
  const join = (goal: GoalGroup) =>
    attempt(async () => {
      await createSession({ goal_group: goal });
      track('app_opened', { screen: 'before', goal });
      setStage('before');
    }, 'Could not join. Check the wifi and try again.');

  const enterGym = () => {
    setStage('gym');
    setBooting(true);
    window.setTimeout(() => setBooting(false), BOOT_MS);
    track('glasses_on', { orientation: portrait ? 'portrait' : 'landscape', visit: session?.stage ?? 1 });
  };

  const leaveGym = useCallback(() => {
    if (!session) return;
    void flush();
    setStage(session.stage === 1 ? 'after' : 'answer');
  }, [session]);

  const nextVisit = () =>
    attempt(async () => {
      if (!session) return;
      await api.post('/api/sessions', { session_id: session.id, stage: 2 });
      setSession({ ...session, stage: 2 });
      setStage('before');
    }, 'Could not move on. Check the wifi and try again.');

  const finishStory = () => {
    if (!session) return;
    void flush();
    void api.post('/api/sessions', { session_id: session.id, finished: true }).catch(() => undefined);
    setStage('done');
  };

  const otherGroup = () =>
    attempt(async () => {
      if (!session?.goal_group) return;
      const other: GoalGroup = session.goal_group === 'deadlift' ? 'half' : 'deadlift';
      await flush();
      await createSession({ goal_group: other, after: session.id });
      setStage('before');
    }, 'Could not switch groups. Try again.');

  // ---- The plain-text baseline (unchanged): shoulder press tips on a card ----
  const startBaseline = () =>
    attempt(async () => {
      await createSession({ baseline: true });
      setStage('goals');
    }, 'Could not start. Please try again.');
  const saveGoals = (goals: GoalKey[]) =>
    attempt(async () => {
      if (!session) return;
      const r = await api.post<{ goals: GoalKey[] }>('/api/sessions', { session_id: session.id, goals });
      setSession({ ...session, goals: r.goals });
      setStage('scene');
    }, 'Could not save that. Check the wifi, then try again.');

  const onCameraStatus = useCallback((status: CameraStatus) => {
    setCameraStatus(status);
    if (status === 'live') track('camera_ready', {});
    if (status === 'denied' || status === 'unavailable') track('camera_denied', { status });
  }, []);
  const retryCamera = useCallback(() => setCameraKey((k) => k + 1), []);

  useWakeLock(inGym);
  // The app screens scroll like a page; the glasses view does not.
  useEffect(() => {
    document.documentElement.classList.toggle('is-companion', !inGym && !params.baseline);
  }, [inGym, params.baseline]);

  if (params.baseline) {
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
              <button type="button" className="btn btn-primary btn-xl btn-wide" disabled={busy} onClick={() => void startBaseline()}>
                <span>{busy ? 'Starting…' : 'Start'}</span>
                <IconArrow />
              </button>
            </section>
          </main>
        )}
        {stage === 'goals' && session && <Onboarding plain busy={busy} error={error} onDone={(goals) => void saveGoals(goals)} />}
        {stage === 'scene' && session && <Baseline station={gym.station} breadcrumbs={gym.breadcrumbs} onFinish={finishStory} />}
        {stage === 'done' && (
          <main className="screen">
            <section className="panel plain-card">
              <h1>Thank you. That helps a lot.</h1>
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

  // ---- The app screens ----
  if (!inGym || !session?.goal_group) {
    if (stage === 'welcome' || !session) {
      return stage === 'join' ? (
        <Join busy={busy} error={error} preset={params.goal} onJoin={(g) => void join(g)} />
      ) : (
        <Welcome busy={busy} error={error} onStart={() => (buzz(), setStage('join'))} />
      );
    }
    if (stage === 'before') return <Before session={session} onGo={enterGym} />;
    if (stage === 'after') return <After session={session} onNext={() => void nextVisit()} />;
    if (stage === 'answer') return <Answer session={session} onDone={finishStory} />;
    return (
      <Done
        session={session}
        canSwitch={session.round === 1}
        busy={busy}
        onOther={() => void otherGroup()}
        onRestart={() => (buzz(), reset())}
      />
    );
  }

  // ---- The glasses ----
  const goal = GOAL_GROUPS[session.goal_group];
  const visit = STAGES[session.stage];
  const cameraLive = cameraStatus === 'live';
  return (
    <div className={`app story visit-${session.stage}${params.solid ? ' solid' : ''}`}>
      <Camera key={cameraKey} enabled onStatus={onCameraStatus} />
      <Glasses off={false} booting={booting} dim={false} cameraLive={cameraLive}>
        <Scene
          key={`${session.id}:${session.stage}`}
          session={session}
          gym={gym}
          portrait={portrait}
          camera={{ on: true, status: cameraStatus }}
          onCameraRetry={retryCamera}
          onFinish={leaveGym}
          story={{
            badge: `${goal.label} · ${visit.label}, ${visit.week.toLowerCase()}`,
            finishLabel: session.stage === 1 ? 'Done, back to the app' : 'Done, answer someone',
            finishTitle: 'Done with this visit?',
            finishNote: session.stage === 1 ? 'You will log your workout in the app.' : 'Next you answer someone in your group.',
          }}
        />
        {!booting && <GroupWindow sessionId={session.id} groupLabel={goal.label} />}
      </Glasses>
      {!booting && <QrTag group={session.goal_group} stage={session.stage} onAction={say} />}
      {toast && (
        <p className="story-toast" role="status">
          {toast}
        </p>
      )}
    </div>
  );
}

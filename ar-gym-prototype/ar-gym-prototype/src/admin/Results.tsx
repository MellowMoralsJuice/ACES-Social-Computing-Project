/**
 * Team results view (/admin/results, behind the PIN): the goals people picked in the
 * onboarding, the logged behavior per session, and CSV export. There is no questionnaire
 * in the app; each row carries the participant's made-up name ("Guest 4") so it can be
 * matched to the team's own form.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { GOALS, GOAL_LABELS } from '../../shared/goals';
import type { ResultsResponse, ResultsSession } from '../../shared/types';
import { api } from '../lib/api';
import { downloadCsv, isUnauthorized, logout } from './adminApi';
import { PinGate } from './PinGate';

function who(session: ResultsSession): string {
  return session.baseline_mode ? 'baseline' : `${session.group ?? 'no tag'} · gym ${session.gym === 'new' ? 'B' : 'A'}`;
}

/** A share of the whole, 0 to 1. */
function Bar({ value }: { value: number }) {
  return (
    <span className="score-bar" aria-hidden="true">
      <span style={{ width: `${Math.round(value * 100)}%` }} />
    </span>
  );
}

function yes(value: boolean | null): string {
  return value === null ? '-' : value ? 'yes' : 'no';
}

function View({ token, signOut }: { token: string; signOut: () => void }) {
  const [data, setData] = useState<ResultsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState<'all' | 'session_1' | 'session_2'>('all');
  const [hideSteered, setHideSteered] = useState(false);
  const [hideUnfinished, setHideUnfinished] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api.get<ResultsResponse>('/api/admin/results', token));
      setError(null);
    } catch (failure) {
      if (isUnauthorized(failure)) {
        logout();
        signOut();
        return;
      }
      setError(failure instanceof Error ? failure.message : 'Could not load results.');
    }
  }, [token, signOut]);

  useEffect(() => {
    void load();
  }, [load]);

  const sessions = useMemo(
    () =>
      (data?.sessions ?? []).filter(
        (s) =>
          (version === 'all' || s.prototype_version === version) &&
          !(hideSteered && s.override_active) &&
          !(hideUnfinished && !s.completed_at),
      ),
    [data, version, hideSteered, hideUnfinished],
  );
  const full = sessions.filter((s) => !s.baseline_mode);
  const baseline = sessions.filter((s) => s.baseline_mode);
  // One answer per person: someone who did both gyms has two sessions with the same goals.
  const people = Array.from(new Map(sessions.map((s) => [s.participant_id, s])).values());
  const answered = people.filter((s) => s.goals.length > 0);

  const exportCsv = async (kind: 'sessions' | 'events') => {
    try {
      await downloadCsv(kind, token);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Export failed.');
    }
  };

  if (!data) return <main className="admin">{error ? <p className="error">{error}</p> : <p className="loading">Loading…</p>}</main>;

  return (
    <main className="admin">
      <header className="admin-header">
        <div>
          <h1>Results</h1>
          <p className="admin-note">
            {sessions.length} session{sessions.length === 1 ? '' : 's'} shown ({full.length} full experience, {baseline.length} plain-text
            baseline)
          </p>
        </div>
        <div className="admin-actions">
          <a className="abtn" href="/admin">
            Admin panel
          </a>
          <button type="button" className="abtn" onClick={() => void load()}>
            Refresh
          </button>
        </div>
      </header>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <section className="admin-card">
        <h2>Export</h2>
        <p className="admin-note">CSV files open in Excel, Numbers or Google Sheets.</p>
        <div className="abtn-row">
          <button type="button" className="abtn abtn-strong" onClick={() => void exportCsv('sessions')}>
            Download CSV (one row per session: goals + behavior)
          </button>
          <button type="button" className="abtn" onClick={() => void exportCsv('events')}>
            Raw behavior log
          </button>
        </div>
        <div className="abtn-row">
          {(['all', 'session_1', 'session_2'] as const).map((v) => (
            <button
              key={v}
              type="button"
              className={`abtn${version === v ? ' is-on' : ''}`}
              aria-pressed={version === v}
              onClick={() => setVersion(v)}
            >
              {v === 'all' ? 'Both sessions' : v.replace('_', ' ')}
            </button>
          ))}
          <button
            type="button"
            className={`abtn${hideSteered ? ' is-on' : ''}`}
            aria-pressed={hideSteered}
            onClick={() => setHideSteered(!hideSteered)}
          >
            Hide hand-steered sessions
          </button>
          <button
            type="button"
            className={`abtn${hideUnfinished ? ' is-on' : ''}`}
            aria-pressed={hideUnfinished}
            onClick={() => setHideUnfinished(!hideUnfinished)}
          >
            Hide unfinished sessions
          </button>
        </div>
      </section>

      <section className="admin-card">
        <h2>Goals</h2>
        <p className="admin-note">
          What people said they are working toward, from the onboarding. {answered.length} of {people.length} participant
          {people.length === 1 ? '' : 's'} picked at least one; they could pick several.
        </p>
        <div className="choice-block">
          {GOALS.map((goal) => {
            const count = people.filter((s) => s.goals.includes(goal.key)).length;
            return (
              <p key={goal.key} className="choice-line">
                <span>{goal.label}</span>
                <Bar value={people.length ? count / people.length : 0} />
                <strong>{count}</strong>
              </p>
            );
          })}
        </div>
      </section>

      <section className="admin-card">
        <h2>Logged behavior</h2>
        <p className="admin-note">
          What people did, one row per session. Use the guest name to match a row to that person's answers in your own form.
        </p>
        <div className="table-wrap">
          <table className="results-table behavior-table">
            <thead>
              <tr>
                <th>Participant</th>
                <th>Goals</th>
                <th>Opened first</th>
                <th>Seconds per tab</th>
                <th>Tips viewed</th>
                <th>Audio plays (seconds heard, finished)</th>
                <th>Transcripts</th>
                <th>Votes</th>
                <th>Thanks (notes)</th>
                <th>See more / filter</th>
                <th>Tips added</th>
                <th>Reacted to Loaf / flagged</th>
                <th>Skip seen</th>
                <th>Faded for them</th>
                <th>Steered</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => {
                const b = s.behavior;
                return (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.guest_name ?? 'Guest'}</strong> · {who(s)}
                      {s.completed_at ? '' : ' · unfinished'}
                      <br />
                      <small>
                        {s.baseline_mode ? '' : `gym ${s.gym === 'new' ? 'B' : 'A'} · round ${s.round} · `}
                        {s.prototype_version.replace('_', ' ')} ·{' '}
                        {new Date(s.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </small>
                    </td>
                    <td>{s.goals.map((g) => GOAL_LABELS[g]).join(', ') || '-'}</td>
                    <td>{b.first_tab ?? '-'}</td>
                    <td>{b.tabs_opened.map((key) => `${key} ${Math.round((b.tab_view_ms[key] ?? 0) / 1000)}`).join(', ') || '-'}</td>
                    <td>{b.tips_viewed}</td>
                    <td>{b.audio_plays ? `${b.audio_plays} (${b.audio_listened_seconds} s, ${b.audio_completed})` : 'none'}</td>
                    <td>{b.transcripts_opened}</td>
                    <td>{b.votes_cast}</td>
                    <td>
                      {b.thanks_sent} ({b.thanks_notes_sent})
                    </td>
                    <td>
                      {yes(b.see_more_used)} / {yes(b.filter_used)}
                    </td>
                    <td>{b.tips_added ? `${b.tips_added} (${b.added_kinds.join(', ')})` : 'no'}</td>
                    <td>
                      {yes(b.reacted_to_loaf)} / {yes(b.reacted_to_flagged)}
                    </td>
                    <td>{yes(b.time_skip_seen)}</td>
                    <td>{b.faded_breadcrumbs.join('; ') || '-'}</td>
                    <td>{s.override_active ? <em className="flag">yes</em> : 'no'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

export default function Results() {
  return <PinGate title="Results">{(token, signOut) => <View token={token} signOut={signOut} />}</PinGate>;
}

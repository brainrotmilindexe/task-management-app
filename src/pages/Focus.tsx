import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Coffee,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer as TimerIcon,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { FocusMode } from '../types';
import { Badge, Button, PageHeader, Toggle } from '../components/ui';
import { formatShortDate, isoToDateKey, todayKey } from '../lib/dates';
import { sendBrowserNotification } from '../lib/notify';
import { clamp, compareByDue, cx, formatMinutes } from '../lib/utils';

const MODE_LABEL: Record<FocusMode, string> = {
  focus: 'Focus',
  short: 'Short break',
  long: 'Long break',
  custom: 'Custom focus',
};

const RING_RADIUS = 126;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function modeName(mode: FocusMode): string {
  if (mode === 'focus') return 'Focus session';
  if (mode === 'short') return 'Short break';
  if (mode === 'long') return 'Long break';
  return 'Custom focus';
}

export default function Focus() {
  const {
    tasks,
    sessions,
    prefs,
    updatePrefs,
    addSession,
    toast,
  } = useApp();

  const [mode, setMode] = useState<FocusMode>('focus');
  const [customMin, setCustomMin] = useState('30');
  const [running, setRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const endAtRef = useRef<number>(0);
  const completingRef = useRef(false);

  const customMinutes = clamp(parseInt(customMin, 10) || 30, 1, 180);
  const minutesForMode =
    mode === 'focus'
      ? prefs.focus.focusMinutes
      : mode === 'short'
        ? prefs.focus.shortMinutes
        : mode === 'long'
          ? prefs.focus.longMinutes
          : customMinutes;

  const [durationSec, setDurationSec] = useState(minutesForMode * 60);
  const [remainingSec, setRemainingSec] = useState(minutesForMode * 60);

  const deepWork = mode === 'focus' || mode === 'custom';

  // Keep the idle timer in sync with the selected mode and preferences.
  useEffect(() => {
    if (running || hasStarted) return;
    const secs = minutesForMode * 60;
    setDurationSec(secs);
    setRemainingSec(secs);
  }, [running, hasStarted, minutesForMode]);

  const handleComplete = useCallback(() => {
    const finishedMode = mode;
    const plannedMinutes = Math.max(1, Math.round(durationSec / 60));
    const now = new Date();
    const finishedDeepWork = finishedMode === 'focus' || finishedMode === 'custom';
    addSession({
      mode: finishedMode,
      duration: plannedMinutes,
      taskId: selectedTaskId || null,
      startedAt: new Date(now.getTime() - durationSec * 1000).toISOString(),
      endedAt: now.toISOString(),
      completed: true,
    });
    setHasStarted(false);
    completingRef.current = false;

    const task = tasks.find((t) => t.id === selectedTaskId);
    if (finishedDeepWork) {
      if (prefs.notifications.browserEnabled && prefs.notifications.focusComplete) {
        sendBrowserNotification(
          'Focus session complete',
          task ? `Great work on "${task.title}". Time for a short break.` : 'Great work. Time for a short break.',
        );
      }
      toast(
        task
          ? `Focus session complete: ${task.title}. Take a short break.`
          : 'Focus session complete. Take a short break.',
        { tone: 'success', duration: 6000 },
      );
      setMode('short');
    } else {
      if (prefs.notifications.browserEnabled && prefs.notifications.focusComplete) {
        sendBrowserNotification('Break finished', 'Ready for the next focus session?');
      }
      toast('Break finished. Ready for the next focus session?', { tone: 'info', duration: 6000 });
      setMode('focus');
    }
  }, [mode, durationSec, selectedTaskId, tasks, prefs.notifications, addSession, toast]);

  // Countdown ticker based on a target timestamp so it stays accurate in background tabs.
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0 && !completingRef.current) {
        completingRef.current = true;
        setRunning(false);
        handleComplete();
      }
    };
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [running, handleComplete]);

  const handleStart = () => {
    if (running) return;
    const planned = minutesForMode * 60;
    let remaining = remainingSec;
    if (!hasStarted || remaining <= 0) {
      remaining = planned;
      setDurationSec(planned);
      setRemainingSec(planned);
    }
    completingRef.current = false;
    endAtRef.current = Date.now() + remaining * 1000;
    setHasStarted(true);
    setRunning(true);
  };

  const handlePause = () => {
    if (!running) return;
    const left = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
    setRemainingSec(left);
    setRunning(false);
  };

  const handleReset = () => {
    completingRef.current = false;
    setRunning(false);
    setHasStarted(false);
    const secs = minutesForMode * 60;
    setDurationSec(secs);
    setRemainingSec(secs);
  };

  const changeMode = (next: FocusMode) => {
    if (running) return;
    completingRef.current = false;
    setRunning(false);
    setHasStarted(false);
    setMode(next);
  };

  const incompleteTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'completed').sort(compareByDue),
    [tasks],
  );
  const validSelectedId = incompleteTasks.some((t) => t.id === selectedTaskId) ? selectedTaskId : '';
  const selectedTask = tasks.find((t) => t.id === validSelectedId);

  const today = todayKey();
  const focusSessions = useMemo(
    () => sessions.filter((s) => s.completed && (s.mode === 'focus' || s.mode === 'custom')),
    [sessions],
  );
  const todaySessions = focusSessions.filter((s) => isoToDateKey(s.endedAt) === today);
  const todayMinutes = todaySessions.reduce((sum, s) => sum + s.duration, 0);
  const totalMinutes = focusSessions.reduce((sum, s) => sum + s.duration, 0);

  const history = useMemo(
    () =>
      [...sessions]
        .filter((s) => s.completed)
        .sort((a, b) => new Date(b.endedAt).getTime() - new Date(a.endedAt).getTime())
        .slice(0, 6),
    [sessions],
  );

  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const timeText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const fractionRemaining = durationSec > 0 ? remainingSec / durationSec : 0;
  const dashOffset = RING_CIRCUMFERENCE * (1 - fractionRemaining);
  const paused = hasStarted && !running && remainingSec > 0;

  const statusText = running
    ? deepWork
      ? 'Focusing…'
      : 'On a break'
    : paused
      ? 'Paused'
      : 'Ready to start';

  const modeOptions: Array<{ id: FocusMode; minutes: number | null }> = [
    { id: 'focus', minutes: prefs.focus.focusMinutes },
    { id: 'short', minutes: prefs.focus.shortMinutes },
    { id: 'long', minutes: prefs.focus.longMinutes },
    { id: 'custom', minutes: null },
  ];

  return (
    <>
      <PageHeader
        title="Focus Mode"
        description="Focus on what matters. Work in focused sessions, then take a real break."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Timer */}
        <section className="card relative overflow-hidden lg:col-span-2" aria-label="Focus timer">
          {prefs.focus.ambient && running && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              <div
                className="ambient-orb"
                style={{ width: 260, height: 260, top: '-60px', left: '-40px', background: 'var(--primary)' }}
              />
              <div
                className="ambient-orb"
                style={{
                  width: 240,
                  height: 240,
                  bottom: '-80px',
                  right: '-30px',
                  background: 'var(--accent)',
                  animationDelay: '1.2s',
                }}
              />
              <div
                className="ambient-orb"
                style={{
                  width: 180,
                  height: 180,
                  top: '35%',
                  right: '22%',
                  background: 'var(--primary-2)',
                  animationDelay: '2.1s',
                  opacity: 0.3,
                }}
              />
            </div>
          )}

          <div className="relative z-10 flex flex-col items-center px-4 py-6 sm:px-8 sm:py-8">
            <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Timer mode">
              {modeOptions.map((option) => {
                const active = mode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => changeMode(option.id)}
                    disabled={running}
                    aria-pressed={active}
                    title={running ? 'Pause or reset the timer before changing the mode.' : undefined}
                    className={cx(
                      'rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                      active
                        ? 'border-primary bg-primary text-on-primary'
                        : 'border-line bg-surface text-muted hover:bg-hover hover:text-ink',
                    )}
                  >
                    {MODE_LABEL[option.id]}
                    {option.minutes != null ? ` · ${option.minutes}m` : ''}
                  </button>
                );
              })}
            </div>

            {mode === 'custom' && (
              <div className="mt-3 flex items-center gap-2">
                <label htmlFor="custom-minutes" className="text-[13px] text-muted">
                  Custom length (minutes)
                </label>
                <input
                  id="custom-minutes"
                  type="number"
                  min={1}
                  max={180}
                  inputMode="numeric"
                  disabled={running}
                  value={customMin}
                  onChange={(e) => setCustomMin(e.target.value)}
                  onBlur={() => setCustomMin(String(customMinutes))}
                  className="input h-8 w-20 py-0 text-center"
                />
              </div>
            )}

            <div className="relative my-5 flex items-center justify-center sm:my-6">
              <svg
                viewBox="0 0 280 280"
                className="h-[236px] w-[236px] sm:h-[292px] sm:w-[292px]"
                role="img"
                aria-label={`${modeName(mode)} timer: ${mins} minutes and ${secs} seconds remaining`}
              >
                <circle
                  cx="140"
                  cy="140"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="var(--elevated)"
                  strokeWidth="12"
                />
                <circle
                  cx="140"
                  cy="140"
                  r={RING_RADIUS}
                  fill="none"
                  stroke={deepWork ? 'var(--primary)' : 'var(--accent)'}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 140 140)"
                  style={{ transition: 'stroke-dashoffset 0.3s linear' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                  {modeName(mode)}
                </span>
                <span
                  className="mt-1 font-display text-[52px] font-extrabold leading-none tabular-nums tracking-tight text-ink sm:text-6xl"
                  role="timer"
                  aria-live="off"
                >
                  {timeText}
                </span>
                <span className={cx('mt-2 text-[13px] font-medium', running ? 'text-primary' : paused ? 'text-warning' : 'text-muted')}>
                  {statusText}
                </span>
              </div>
            </div>

            {selectedTask && (
              <p className="mb-4 max-w-md truncate rounded-full bg-elevated px-3 py-1 text-xs text-muted">
                Working on: <span className="font-medium text-ink">{selectedTask.title}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {running ? (
                <Button size="lg" onClick={handlePause} className="w-36">
                  <Pause size={17} aria-hidden="true" /> Pause
                </Button>
              ) : (
                <Button size="lg" onClick={handleStart} className="w-36">
                  <Play size={17} aria-hidden="true" />
                  {paused ? 'Resume' : deepWork ? 'Start focus' : 'Start break'}
                </Button>
              )}
              <Button size="lg" variant="secondary" onClick={handleReset}>
                <RotateCcw size={16} aria-hidden="true" /> Reset
              </Button>
            </div>

            <div className="mt-6 grid w-full max-w-xl gap-3 border-t border-line pt-5 sm:grid-cols-2">
              <div className="min-w-0">
                <label htmlFor="focus-task" className="field-label">
                  Focus on a task <span className="font-normal text-muted">(optional)</span>
                </label>
                <select
                  id="focus-task"
                  className="input h-9"
                  value={validSelectedId}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                >
                  <option value="">No task selected</option>
                  {incompleteTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-start sm:justify-center">
                <span className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
                  <Sparkles size={15} className="text-primary" aria-hidden="true" /> Ambient glow
                </span>
                <Toggle
                  checked={prefs.focus.ambient}
                  onChange={(next) => updatePrefs({ focus: { ...prefs.focus, ambient: next } })}
                  label="Ambient glow while focusing"
                />
              </div>
            </div>
          </div>
        </section>

        <div className="space-y-4">
          {/* Today stats */}
          <section className="card" aria-label="Focus statistics">
            <div className="border-b border-line px-4 py-3">
              <h2 className="section-title">Your focus time</h2>
            </div>
            <div className="grid grid-cols-3 gap-2 p-3.5">
              <div className="rounded-xl bg-elevated px-2 py-3 text-center">
                <p className="font-display text-xl font-extrabold tabular-nums text-ink">{todaySessions.length}</p>
                <p className="mt-0.5 text-[11px] leading-tight text-muted">Sessions today</p>
              </div>
              <div className="rounded-xl bg-elevated px-2 py-3 text-center">
                <p className="font-display text-xl font-extrabold tabular-nums text-ink">{formatMinutes(todayMinutes)}</p>
                <p className="mt-0.5 text-[11px] leading-tight text-muted">Focus today</p>
              </div>
              <div className="rounded-xl bg-elevated px-2 py-3 text-center">
                <p className="font-display text-xl font-extrabold tabular-nums text-ink">{formatMinutes(totalMinutes)}</p>
                <p className="mt-0.5 text-[11px] leading-tight text-muted">All-time focus</p>
              </div>
            </div>
            <p className="px-4 pb-3.5 text-[11px] text-muted">
              Only finished focus and custom sessions are counted. Breaks are saved in history but not in focus totals.
            </p>
          </section>

          {/* Session history */}
          <section className="card" aria-label="Session history">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="section-title">Recent sessions</h2>
              <Badge tone="neutral">{sessions.filter((s) => s.completed).length} total</Badge>
            </div>
            <div className="p-2">
              {history.length === 0 ? (
                <div className="px-3 py-6 text-center">
                  <CheckCircle2 size={20} className="mx-auto mb-2 text-muted" aria-hidden="true" />
                  <p className="text-[13px] font-medium text-ink">No finished sessions yet</p>
                  <p className="mt-1 text-xs text-muted">
                    Start a timer and finish it. Completed sessions are recorded here with their duration.
                  </p>
                </div>
              ) : (
                <ul>
                  {history.map((session) => {
                    const isBreak = session.mode === 'short' || session.mode === 'long';
                    const task = session.taskId ? tasks.find((t) => t.id === session.taskId) : undefined;
                    const ended = new Date(session.endedAt);
                    return (
                      <li key={session.id} className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition-colors hover:bg-hover">
                        <span
                          className={cx(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                            isBreak ? 'bg-accent-soft text-accent' : 'bg-primary-soft text-primary',
                          )}
                        >
                          {isBreak ? <Coffee size={15} aria-hidden="true" /> : <TimerIcon size={15} aria-hidden="true" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-ink">
                            {session.duration} min · {isBreak ? MODE_LABEL[session.mode] : 'Focus'}
                          </p>
                          <p className="truncate text-[11px] text-muted">
                            {task ? task.title : 'No task selected'}
                          </p>
                        </div>
                        <div className="shrink-0 text-right text-[11px] text-muted">
                          <p>{ended.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</p>
                          <p>{isoToDateKey(session.endedAt) === today ? 'Today' : formatShortDate(isoToDateKey(session.endedAt))}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          {/* Rhythm tips */}
          <section className="card p-4" aria-label="Focus tips">
            <h2 className="section-title">A simple rhythm</h2>
            <ul className="mt-2.5 space-y-2 text-[13px] leading-relaxed text-muted">
              <li>Pick one task and work on it for a full focus session.</li>
              <li>Take a short break of {prefs.focus.shortMinutes} minutes. Stand up and look away from the screen.</li>
              <li>After a few sessions, take a longer break of {prefs.focus.longMinutes} minutes.</li>
              <li>Timers keep running when you change tabs, and stop cleanly when you reset them.</li>
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

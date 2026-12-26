import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  ExternalLink,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Stethoscope,
  Timer,
  Trash2,
} from 'lucide-react';
import { MED_QUICK_LINKS } from '../data/dundeeData';

const ROTATIONS = ['All', 'Medicine', 'Surgery', 'Paeds', 'O&G', 'GP / Ward'];

export default function MedHubView({ userData, onUpdateUserData, onBack }) {
  const [filter, setFilter] = useState('All');
  const [newTask, setNewTask] = useState('');
  const [newRotation, setNewRotation] = useState('Medicine');
  const [editingExam, setEditingExam] = useState(false);
  const [examTitle, setExamTitle] = useState(userData.osceExam?.title || 'Ninewells OSCE Assessment');
  const [examDate, setExamDate] = useState(userData.osceExam?.date || '2027-02-18');

  useEffect(() => {
    if (userData.osceExam?.title) setExamTitle(userData.osceExam.title);
    if (userData.osceExam?.date) setExamDate(userData.osceExam.date);
  }, [userData.osceExam?.title, userData.osceExam?.date]);

  // Study / OSCE Pomodoro Timer
  const [timerMode, setTimerMode] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const tasks = userData.medTasks || [];
  const filteredTasks = filter === 'All' ? tasks : tasks.filter((t) => t.rotation === filter);
  const completedCount = tasks.filter((t) => t.done).length;
  const pct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const daysUntilExam = Math.max(
    0,
    Math.ceil((new Date((userData.osceExam?.date || '2027-02-18') + 'T09:00:00Z').getTime() - Date.now()) / 86400_000)
  );

  const handleToggleTask = (id) => {
    const updated = tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
    onUpdateUserData({ medTasks: updated });
  };

  const handleDeleteTask = (id) => {
    onUpdateUserData({ medTasks: tasks.filter((t) => t.id !== id) });
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    const title = newTask.trim();
    if (!title) return;
    const item = {
      id: `t-${Date.now()}`,
      title,
      rotation: newRotation,
      done: false,
    };
    onUpdateUserData({ medTasks: [item, ...tasks] });
    setNewTask('');
  };

  const handleSaveExam = (e) => {
    e.preventDefault();
    onUpdateUserData({
      osceExam: {
        title: examTitle.trim() || 'Ninewells OSCE Assessment',
        date: examDate || '2027-02-18',
      },
    });
    setEditingExam(false);
  };

  const selectTimerMode = (mins) => {
    setRunning(false);
    setTimerMode(mins);
    setSecondsLeft(mins * 60);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="px-4 pb-28 pt-4">
      <div className="mb-4 flex items-center gap-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="tap-scale flex h-11 w-11 items-center justify-center rounded-2xl surface-card"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        <div>
          <h1 className="font-display text-lg font-bold">Ninewells Med Hub</h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            University of Dundee · Clinical & OSCE Suite
          </p>
        </div>
      </div>

      {/* OSCE Countdown Banner */}
      <div
        className="mb-4 rounded-3xl p-4 text-white shadow-sm"
        style={{ background: 'var(--hero-gradient)' }}
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
              <Stethoscope className="h-3.5 w-3.5" />
              Countdown
            </div>
            <h2 className="mt-2 font-display text-lg font-bold">{userData.osceExam?.title}</h2>
            <p className="text-xs text-white/80">Target date: {userData.osceExam?.date}</p>
          </div>
          <div className="text-right">
            <div className="font-display text-3xl font-extrabold">{daysUntilExam}</div>
            <div className="text-[11px] text-white/85">days left</div>
          </div>
        </div>

        <div className="mt-3">
          <div className="mb-1 flex justify-between text-xs text-white/90">
            <span>Checklist mastery</span>
            <span>
              {completedCount}/{tasks.length} ({pct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-amber-300 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEditingExam((v) => !v)}
          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-white/90 underline underline-offset-2"
        >
          <Calendar className="h-3.5 w-3.5" />
          {editingExam ? 'Cancel edit' : 'Edit exam date'}
        </button>

        {editingExam && (
          <form onSubmit={handleSaveExam} className="mt-3 space-y-2 rounded-2xl bg-white/15 p-3">
            <input
              type="text"
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              className="w-full rounded-xl bg-white px-3 py-2 text-sm text-slate-900"
              placeholder="Exam name"
            />
            <div className="flex gap-2">
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="flex-1 rounded-xl bg-white px-3 py-2 text-sm text-slate-900"
              />
              <button
                type="submit"
                className="tap-scale rounded-xl bg-amber-300 px-4 py-2 text-xs font-bold text-slate-900"
              >
                Save
              </button>
            </div>
          </form>
        )}
      </div>

      {/* OSCE / Study Focus Timer */}
      <div className="surface-card mb-4 rounded-3xl p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4" style={{ color: 'var(--rose-primary)' }} />
            <h2 className="font-display text-sm font-bold">OSCE Station & Study Timer</h2>
          </div>
          <div className="flex gap-1.5">
            {[
              { m: 8, label: '8m OSCE' },
              { m: 25, label: '25m Study' },
              { m: 5, label: '5m Break' },
            ].map((opt) => (
              <button
                key={opt.m}
                type="button"
                onClick={() => selectTimerMode(opt.m)}
                className="tap-scale rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: timerMode === opt.m ? 'var(--rose-primary)' : 'var(--bg-soft)',
                  color: timerMode === opt.m ? '#fff' : 'var(--text-muted)',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between pt-1">
          <div className="font-display text-3xl font-extrabold tabular-nums">
            {mm}:{ss}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="tap-scale inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-bold text-white"
              style={{ backgroundColor: 'var(--rose-primary)' }}
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? 'Pause' : 'Start'}
            </button>
            <button
              type="button"
              onClick={() => selectTimerMode(timerMode)}
              aria-label="Reset timer"
              className="tap-scale flex h-10 w-10 items-center justify-center rounded-2xl"
              style={{ backgroundColor: 'var(--bg-soft)', color: 'var(--text-main)' }}
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Clinical & OSCE Checklist */}
      <div className="surface-card mb-4 rounded-3xl p-4 shadow-sm">
        <h2 className="mb-3 font-display text-base font-bold">Clinical & OSCE Checklist</h2>

        <form onSubmit={handleAddTask} className="mb-3 space-y-2">
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="Add OSCE station or ward task..."
            className="w-full rounded-2xl border px-3.5 py-2.5 outline-none"
            style={{ backgroundColor: 'var(--bg-soft)', borderColor: 'var(--border-subtle)', color: 'var(--text-main)' }}
          />
          <div className="flex gap-2">
            <select
              value={newRotation}
              onChange={(e) => setNewRotation(e.target.value)}
              aria-label="Clinical rotation"
              className="flex-1 rounded-2xl border px-3 py-2 text-sm outline-none"
              style={{ backgroundColor: 'var(--bg-soft)', borderColor: 'var(--border-subtle)', color: 'var(--text-main)' }}
            >
              {ROTATIONS.filter((r) => r !== 'All').map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="tap-scale inline-flex items-center gap-1 rounded-2xl px-4 py-2 text-sm font-bold text-white"
              style={{ backgroundColor: 'var(--rose-primary)' }}
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
        </form>

        <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto pb-1">
          {ROTATIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setFilter(r)}
              className="tap-scale shrink-0 rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: filter === r ? 'var(--rose-primary)' : 'var(--bg-soft)',
                color: filter === r ? '#fff' : 'var(--text-muted)',
              }}
            >
              {r}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {filteredTasks.length === 0 ? (
            <p className="py-4 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              No tasks in this rotation yet. Add one above!
            </p>
          ) : (
            filteredTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-start gap-2.5 rounded-2xl p-3"
                style={{ backgroundColor: 'var(--bg-soft)' }}
              >
                <button
                  type="button"
                  onClick={() => handleToggleTask(task.id)}
                  aria-label={`Toggle ${task.title}`}
                  className="mt-0.5 shrink-0"
                  style={{ color: task.done ? '#10B981' : 'var(--rose-primary)' }}
                >
                  {task.done ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
                </button>
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-medium ${task.done ? 'line-through opacity-55' : ''}`}>
                    {task.title}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold" style={{ color: 'var(--rose-primary)' }}>
                    {task.rotation}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteTask(task.id)}
                  aria-label={`Delete ${task.title}`}
                  className="tap-scale p-1 opacity-55 hover:opacity-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* One-Tap UK Medical Quick Links */}
      <h2 className="mb-2.5 font-display text-sm font-bold">Essential UK Med Resources</h2>
      <div className="grid grid-cols-2 gap-2.5">
        {MED_QUICK_LINKS.map((item) => (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="tap-scale surface-card flex flex-col justify-between rounded-2xl p-3.5 shadow-sm"
          >
            <div className="mb-2 flex items-center justify-between">
              <span
                className="rounded-lg px-2 py-0.5 text-[10px] font-extrabold text-white"
                style={{ backgroundColor: 'var(--rose-primary)' }}
              >
                {item.badge}
              </span>
              <ExternalLink className="h-3.5 w-3.5 opacity-45" />
            </div>
            <div>
              <div className="font-display text-sm font-bold">{item.name}</div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {item.desc}
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

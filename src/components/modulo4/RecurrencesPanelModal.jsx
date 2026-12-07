import React, { useMemo, useState } from 'react';
import { X, Repeat, Play, Pause, RefreshCw, AlertTriangle } from 'lucide-react';
import { findDueRecurringTasks, spawnNextRecurrenceInstance } from '../../services/workEngineService';
import { saveWorkTaskCloud } from '../../services/firestoreSyncService';
import { formatShortDate, toRulePriority } from './workUtils';

export default function RecurrencesPanelModal({
  tasks = [],
  lists = [],
  projectsById = new Map(),
  onClose,
  onRecurrenceSpawned
}) {
  const [busyId, setBusyId] = useState(null);

  const listsById = useMemo(() => new Map((lists || []).map((l) => [l.id, l])), [lists]);

  const recurringTasks = useMemo(
    () => (tasks || []).filter((t) => t && t.archived !== true && Boolean(t.recurrence)),
    [tasks]
  );

  const activeNonPaused = useMemo(
    () => recurringTasks.filter((t) => !t.recurrence?.paused),
    [recurringTasks]
  );

  const dueRecurringIds = useMemo(() => {
    const due = findDueRecurringTasks(activeNonPaused);
    return new Set(due.map((t) => t.id));
  }, [activeNonPaused]);

  const handleSpawnNext = async (task) => {
    setBusyId(task.id);
    try {
      const list = listsById.get(task.listId) || null;
      const rawNextInstance = spawnNextRecurrenceInstance(task, list);
      const nextInstance = {
        ...rawNextInstance,
        priority: toRulePriority(rawNextInstance.priority)
      };
      await saveWorkTaskCloud(nextInstance);
      await saveWorkTaskCloud({
        ...task,
        priority: toRulePriority(task.priority),
        recurrenceSpawned: true
      });
      await onRecurrenceSpawned?.(nextInstance, task);
    } finally {
      setBusyId(null);
    }
  };

  const handleSpawnAllDue = async () => {
    const dueList = activeNonPaused.filter((t) => dueRecurringIds.has(t.id));
    for (const task of dueList) {
      await handleSpawnNext(task);
    }
  };

  const handleTogglePause = async (task) => {
    setBusyId(task.id);
    try {
      await saveWorkTaskCloud({
        ...task,
        recurrence: {
          ...task.recurrence,
          paused: !task.recurrence?.paused
        }
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
      <section className="w-full max-w-4xl max-h-[85vh] bg-[#080b11] border border-slate-800 rounded-2xl flex flex-col overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 bg-[#0c1017] border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <Repeat className="w-5 h-5 text-orange-400" />
            <div>
              <h2 className="text-sm font-bold text-white text-pretty">
                Auditoría de Tareas Recurrentes & Igualas
              </h2>
              <p className="text-xs text-slate-400 max-w-prose">
                {dueRecurringIds.size} ciclo(s) listo(s) para generar de {recurringTasks.length} regla(s) activas.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {dueRecurringIds.size > 0 && (
              <button
                type="button"
                onClick={handleSpawnAllDue}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold leading-none"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Generar Todos ({dueRecurringIds.size})</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#0f1422] border border-slate-800 text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {recurringTasks.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#0c1017] border border-slate-800 text-center text-xs text-slate-400">
              No hay tareas recurrentes configuradas en este alcance.
            </div>
          ) : (
            recurringTasks.map((task) => {
              const isDue = dueRecurringIds.has(task.id);
              const isPaused = Boolean(task.recurrence?.paused);
              const proj = projectsById.get(task.proyectoId);

              return (
                <article
                  key={task.id}
                  className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
                    isDue
                      ? 'bg-amber-950/20 border-amber-500/40'
                      : 'bg-[#0c1017] border-slate-800'
                  }`}
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {isDue && (
                        <span className="inline-flex items-center gap-2 px-2 py-2 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold leading-none">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Ciclo Pendiente</span>
                        </span>
                      )}
                      {isPaused && (
                        <span className="px-2 py-2 rounded bg-slate-800 text-slate-400 text-[10px] font-mono leading-none">
                          Pausada
                        </span>
                      )}
                      {task.recurrenceSpawned && (
                        <span className="px-2 py-2 rounded bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono leading-none">
                          Ciclo Generado
                        </span>
                      )}
                      <h3 className="text-xs font-bold text-slate-100 truncate text-pretty">
                        {task.title}
                      </h3>
                    </div>

                    <p className="text-xs font-mono text-slate-400">
                      {proj?.cliente?.empresa || proj?.nombre || 'Proyecto'} · Frecuencia:{' '}
                      {task.recurrence?.frequency || 'monthly'} · Vence:{' '}
                      {formatShortDate(task.dueDate)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === task.id}
                      onClick={() => handleTogglePause(task)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0f1422] border border-slate-700 text-xs text-slate-200 leading-none"
                    >
                      {isPaused ? (
                        <>
                          <Play className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Reanudar</span>
                        </>
                      ) : (
                        <>
                          <Pause className="w-3.5 h-3.5 text-amber-400" />
                          <span>Pausar</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={busyId === task.id || task.recurrenceSpawned}
                      onClick={() => handleSpawnNext(task)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-white text-xs font-bold leading-none"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Generar Siguiente Ciclo Ahora</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

import React, { useMemo } from 'react';
import { Users, AlertCircle, CheckCircle2 } from 'lucide-react';
import { computeTeamWorkload } from '../../services/workEngineService';
import { formatShortDate, getInitials, getMondayOfWeekISO } from './workUtils';

function getUtilizationBarColor(percent) {
  if (percent > 100) return 'bg-rose-500';
  if (percent > 80) return 'bg-amber-500';
  return 'bg-emerald-500';
}

function getUtilizationBadgeStyle(percent) {
  if (percent > 100) return 'bg-rose-950/60 border-rose-500/50 text-rose-300';
  if (percent > 80) return 'bg-amber-950/50 border-amber-500/40 text-amber-300';
  return 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300';
}

export default function WorkWorkloadView({
  tasks = [],
  teamMembers = [],
  projectsById = new Map(),
  onSelectTask,
  onUpdateTask
}) {
  const currentWeekStart = useMemo(() => getMondayOfWeekISO(0), []);
  const nextWeekStart = useMemo(() => getMondayOfWeekISO(1), []);

  const currentWorkload = useMemo(
    () => computeTeamWorkload(tasks, teamMembers, currentWeekStart),
    [tasks, teamMembers, currentWeekStart]
  );

  const nextWorkload = useMemo(
    () => computeTeamWorkload(tasks, teamMembers, nextWeekStart),
    [tasks, teamMembers, nextWeekStart]
  );

  const nextMemberById = useMemo(
    () => new Map((nextWorkload.members || []).map((m) => [m.memberId, m])),
    [nextWorkload]
  );

  const handleReassign = (task, newMemberId) => {
    if (!newMemberId) {
      onUpdateTask?.(task, { assigneeIds: [] });
      return;
    }
    onUpdateTask?.(task, { assigneeIds: [String(newMemberId)] });
  };

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#0c1017] border border-slate-800">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-orange-400" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 text-pretty">
              Carga Operativa del Equipo (Capacidad Semanal)
            </h2>
          </div>
          <p className="text-xs text-slate-400 max-w-prose">
            Semana actual ({formatShortDate(currentWorkload.weekStart)} – {formatShortDate(currentWorkload.weekEnd)}) y próxima semana ({formatShortDate(nextWorkload.weekStart)} – {formatShortDate(nextWorkload.weekEnd)}).
          </p>
          <p className="text-[11px] text-slate-500 max-w-2xl">
            ¿Cómo funciona? Suma las horas estimadas de las tareas asignadas a cada colaborador frente a su capacidad semanal (40h por defecto) para detectar sobrecargas y reasignar tareas con un clic.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="px-2 py-2 rounded bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 leading-none">
            ≤ 80% Óptimo
          </span>
          <span className="px-2 py-2 rounded bg-amber-950/50 border border-amber-500/40 text-amber-300 leading-none">
            81–100% Al Límite
          </span>
          <span className="px-2 py-2 rounded bg-rose-950/60 border border-rose-500/50 text-rose-300 leading-none">
            &gt; 100% Sobrecarga
          </span>
        </div>
      </header>

      <div className="space-y-4">
        {currentWorkload.members.map((cw) => {
          const nw = nextMemberById.get(cw.memberId) || {
            assignedHours: 0,
            capacityHoursPerWeek: cw.capacityHoursPerWeek,
            utilizationPercent: 0,
            tasksInWeek: []
          };
          const combinedTasks = Array.from(
            new Map([...(cw.tasksInWeek || []), ...(nw.tasksInWeek || [])].map((t) => [t.id, t])).values()
          );

          return (
            <article
              key={cw.memberId}
              className="rounded-xl bg-[#0c1017] border border-slate-800 p-4 space-y-4"
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-center">
                {/* Member identity */}
                <div className="flex items-center gap-4">
                  <span className="px-4 py-4 rounded-xl bg-[#0f1422] border border-slate-700 text-xs font-mono font-bold text-orange-300 leading-none">
                    {getInitials(cw.name)}
                  </span>
                  <div className="space-y-2 min-w-0">
                    <h3 className="text-sm font-bold text-slate-100 truncate text-pretty">
                      {cw.name}
                    </h3>
                    <p className="text-xs font-mono text-slate-400">
                      {cw.role} · Capacidad: {cw.capacityHoursPerWeek}h/sem · {cw.totalOpenTasks} abiertas
                    </p>
                  </div>
                </div>

                {/* Current week meter */}
                <div className="p-4 rounded-xl bg-[#0f1422] border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-slate-400">Semana Actual</span>
                    <span className={`px-2 py-2 rounded border font-mono font-bold leading-none ${getUtilizationBadgeStyle(cw.utilizationPercent)}`}>
                      {cw.assignedHours}h / {cw.capacityHoursPerWeek}h ({cw.utilizationPercent}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${getUtilizationBarColor(cw.utilizationPercent)}`}
                      style={{ width: `${Math.min(100, cw.utilizationPercent)}%` }}
                    />
                  </div>
                  {cw.overdueCount > 0 && (
                    <span className="inline-flex items-center gap-2 text-[11px] text-rose-400">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{cw.overdueCount} vencida(s)</span>
                    </span>
                  )}
                </div>

                {/* Next week meter */}
                <div className="p-4 rounded-xl bg-[#0f1422] border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-slate-400">Próxima Semana</span>
                    <span className={`px-2 py-2 rounded border font-mono font-bold leading-none ${getUtilizationBadgeStyle(nw.utilizationPercent)}`}>
                      {nw.assignedHours}h / {nw.capacityHoursPerWeek}h ({nw.utilizationPercent}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${getUtilizationBarColor(nw.utilizationPercent)}`}
                      style={{ width: `${Math.min(100, nw.utilizationPercent)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Member tasks with inline reassign */}
              {combinedTasks.length > 0 && (
                <div className="pt-2 border-t border-slate-800 space-y-2">
                  {combinedTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 rounded-lg bg-[#080b11] border border-slate-800"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onSelectTask?.(task)}
                          className="text-xs font-semibold text-slate-200 hover:text-orange-400 truncate text-left"
                        >
                          {task.title}
                        </button>
                        <span className="text-[11px] font-mono text-slate-500 shrink-0">
                          {projectsById.get(task.proyectoId)?.cliente?.empresa || ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-mono text-slate-400">
                          {Number(task.estimatedHours || 0).toFixed(1)}h · {formatShortDate(task.dueDate)}
                        </span>
                        <select
                          value={cw.memberId}
                          onChange={(e) => handleReassign(task, e.target.value)}
                          aria-label={`Reasignar ${task.title}`}
                          className="px-2 py-2 rounded-lg bg-[#0f1422] border border-slate-700 text-xs text-slate-200"
                        >
                          <option value="">Sin asignar</option>
                          {teamMembers.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Unassigned tasks */}
      <section className="rounded-xl bg-[#0c1017] border border-slate-800 p-4 space-y-4">
        <header className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 text-pretty">
              Tareas Sin Responsable ({currentWorkload.unassignedCount})
            </h3>
          </div>
        </header>

        {currentWorkload.unassignedTasks.length === 0 ? (
          <p className="text-xs text-slate-400">Todas las tareas abiertas tienen responsable asignado.</p>
        ) : (
          <div className="space-y-2">
            {currentWorkload.unassignedTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 rounded-lg bg-[#080b11] border border-slate-800"
              >
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onSelectTask?.(task)}
                    className="text-xs font-semibold text-slate-200 hover:text-orange-400 truncate text-left"
                  >
                    {task.title}
                  </button>
                  <p className="text-[11px] font-mono text-slate-500">
                    {projectsById.get(task.proyectoId)?.cliente?.empresa || 'Proyecto'} · {Number(task.estimatedHours || 0).toFixed(1)}h · {formatShortDate(task.dueDate)}
                  </p>
                </div>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) handleReassign(task, e.target.value);
                  }}
                  className="px-2 py-2 rounded-lg bg-[#0f1422] border border-slate-700 text-xs text-slate-200"
                >
                  <option value="">Asignar a...</option>
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}

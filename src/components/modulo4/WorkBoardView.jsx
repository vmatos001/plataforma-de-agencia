import React, { useMemo, useState } from 'react';
import {
  Eye,
  Lock,
  CheckSquare,
  Calendar,
  Play,
  Square,
  Plus
} from 'lucide-react';
import { STATUS_CATEGORIES } from '../../constants/workTemplates';
import {
  PRIORITY_MAP,
  TASK_TYPE_MAP,
  formatShortDate,
  getBlockingTasks,
  getInitials,
  getTaskChecklistStats,
  getTaskTrackedMinutes,
  isTaskOverdue,
  formatMinutesAsHours
} from './workUtils';

export default function WorkBoardView({
  tasks = [],
  allTasks = [],
  lists = [],
  activeList = null,
  projectsById = new Map(),
  teamMembers = [],
  activeTimerTaskId = null,
  timerLabel = '00:00',
  onSelectTask,
  onUpdateTask,
  onCreateTask,
  onOpenNewTaskModal,
  onToggleTimer
}) {
  const [draggingTaskId, setDraggingTaskId] = useState(null);
  const [dragOverColId, setDragOverColId] = useState(null);
  const [quickColDrafts, setQuickColDrafts] = useState({});

  const listsById = useMemo(() => new Map((lists || []).map((l) => [l.id, l])), [lists]);
  const membersById = useMemo(() => new Map((teamMembers || []).map((m) => [String(m.id), m])), [teamMembers]);

  const topLevelTasks = useMemo(() => tasks.filter((t) => !t.parentTaskId), [tasks]);

  const columns = useMemo(() => {
    if (activeList && Array.isArray(activeList.statuses) && activeList.statuses.length > 0) {
      return activeList.statuses
        .slice()
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((st) => ({
          id: st.id,
          label: st.label,
          category: st.category || 'active',
          color: st.color || '#64748b',
          isCategoryMode: false
        }));
    }
    return Object.values(STATUS_CATEGORIES).map((cat) => ({
      id: cat.id,
      label: cat.label,
      category: cat.id,
      color:
        cat.id === 'done'
          ? '#10b981'
          : cat.id === 'active'
          ? '#f59e0b'
          : cat.id === 'closed'
          ? '#475569'
          : '#64748b',
      isCategoryMode: true
    }));
  }, [activeList]);

  const handleDropOnColumn = (col, taskId) => {
    const task = topLevelTasks.find((t) => t.id === taskId);
    if (!task) return;
    if (!col.isCategoryMode) {
      onUpdateTask?.(task, { statusId: col.id, statusCategory: col.category });
      return;
    }
    const listObj = listsById.get(task.listId);
    const matchingStatus = listObj?.statuses?.find((s) => s.category === col.category);
    onUpdateTask?.(task, {
      statusCategory: col.category,
      statusId: matchingStatus ? matchingStatus.id : task.statusId
    });
  };

  const handleQuickAddInCol = async (col) => {
    const title = String(quickColDrafts[col.id] || '').trim();
    const colDefaults = {
      statusId: col.isCategoryMode ? (col.category === 'done' ? 'completado' : col.category === 'active' ? 'en_progreso' : 'backlog') : col.id,
      statusCategory: col.category
    };
    if (!title) {
      onOpenNewTaskModal?.(colDefaults);
      return;
    }
    if (!onCreateTask) return;
    await onCreateTask({
      title,
      ...colDefaults
    });
    setQuickColDrafts((prev) => ({ ...prev, [col.id]: '' }));
  };

  return (
    <section className="overflow-x-auto pb-4">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 min-w-[760px]">
        {columns.map((col) => {
          const colTasks = topLevelTasks.filter((t) =>
            col.isCategoryMode ? (t.statusCategory || 'not_started') === col.category : t.statusId === col.id
          );
          const isDropTarget = dragOverColId === col.id;

          return (
            <section
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverColId !== col.id) setDragOverColId(col.id);
              }}
              onDragLeave={(e) => {
                if (e.currentTarget.contains(e.relatedTarget)) return;
                setDragOverColId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverColId(null);
                setDraggingTaskId(null);
                const droppedId = e.dataTransfer.getData('text/plain');
                if (droppedId) handleDropOnColumn(col, droppedId);
              }}
              className={`rounded-xl border p-4 flex flex-col justify-between min-h-[480px] transition-colors ${
                isDropTarget
                  ? 'bg-orange-500/10 border-orange-500'
                  : 'bg-[#0c1017] border-slate-800'
              }`}
            >
              <div className="space-y-4">
                <header className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: col.color }}
                    />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 truncate text-pretty">
                      {col.label}
                    </h3>
                  </div>
                  <span className="px-2 py-2 rounded bg-slate-800 text-slate-300 text-xs font-mono leading-none">
                    {colTasks.length}
                  </span>
                </header>

                <div className="space-y-2">
                  {colTasks.map((task) => {
                    const pMeta = PRIORITY_MAP[task.priority] || PRIORITY_MAP.media;
                    const tMeta = TASK_TYPE_MAP[task.type] || TASK_TYPE_MAP.task;
                    const overdue = isTaskOverdue(task);
                    const checklist = getTaskChecklistStats(task);
                    const blocking = getBlockingTasks(task, allTasks);
                    const listObj = listsById.get(task.listId);
                    const proj = projectsById.get(task.proyectoId);
                    const trackedMins = getTaskTrackedMinutes(task);
                    const isTimerRunning = activeTimerTaskId === task.id;

                    // Up to 2 showOnCard custom fields
                    const customFieldsMeta = Array.isArray(listObj?.customFields) ? listObj.customFields : [];
                    const cardCustomFields = customFieldsMeta
                      .filter((f) => f?.showOnCard === true && task.customFieldValues?.[f.id] !== undefined && task.customFieldValues?.[f.id] !== '')
                      .slice(0, 2);

                    return (
                      <article
                        key={task.id}
                        draggable={true}
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', task.id);
                          e.dataTransfer.effectAllowed = 'move';
                          setTimeout(() => setDraggingTaskId(task.id), 0);
                        }}
                        onDragEnd={() => {
                          setDraggingTaskId(null);
                          setDragOverColId(null);
                        }}
                        className={`p-4 rounded-xl border space-y-2 cursor-grab active:cursor-grabbing transition-colors ${
                          draggingTaskId === task.id
                            ? 'opacity-50 border-dashed border-orange-500 bg-[#0f1422]'
                            : isTimerRunning
                            ? 'bg-emerald-950/20 border-emerald-500/60'
                            : 'bg-[#0f1422] border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-2 rounded bg-[#080b11] border border-slate-800 text-[10px] font-mono text-slate-400 leading-none">
                            {tMeta.label}
                          </span>
                          <div className="flex items-center gap-2">
                            {task.clientVisible && (
                              <span
                                title="Visible para el cliente"
                                className="text-emerald-400"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </span>
                            )}
                            <span
                              className="px-2 py-2 rounded text-[10px] font-bold uppercase leading-none border"
                              style={{
                                color: pMeta.color,
                                borderColor: `${pMeta.color}55`,
                                backgroundColor: `${pMeta.color}15`
                              }}
                            >
                              {pMeta.label}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectTask?.(task)}
                          className="w-full text-left text-xs font-semibold text-slate-100 hover:text-orange-400 transition-colors leading-snug"
                        >
                          {task.title}
                        </button>

                        {col.isCategoryMode && proj && (
                          <p className="text-[11px] text-slate-400 truncate">
                            {proj.cliente?.empresa || proj.nombre}
                          </p>
                        )}

                        {cardCustomFields.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {cardCustomFields.map((cf) => (
                              <span
                                key={cf.id}
                                className="px-2 py-2 rounded bg-[#080b11] border border-slate-800 text-[10px] font-mono text-slate-300 leading-none"
                              >
                                {cf.label}: {String(task.customFieldValues[cf.id])}
                              </span>
                            ))}
                          </div>
                        )}

                        {(blocking.length > 0 || checklist.total > 0) && (
                          <div className="flex flex-wrap items-center gap-2">
                            {blocking.length > 0 && (
                              <span className="inline-flex items-center gap-2 px-2 py-2 rounded bg-rose-950/40 border border-rose-500/40 text-rose-300 text-[10px] leading-none">
                                <Lock className="w-3 h-3" />
                                <span>Bloqueada</span>
                              </span>
                            )}
                            {checklist.total > 0 && (
                              <span className="inline-flex items-center gap-2 px-2 py-2 rounded bg-[#080b11] border border-slate-800 text-slate-300 text-[10px] font-mono leading-none">
                                <CheckSquare className="w-3 h-3 text-emerald-400" />
                                <span>
                                  {checklist.done}/{checklist.total}
                                </span>
                              </span>
                            )}
                          </div>
                        )}

                        <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {task.dueDate && (
                              <span
                                className={`inline-flex items-center gap-2 px-2 py-2 rounded text-[10px] font-mono leading-none border ${
                                  overdue
                                    ? 'bg-rose-950/50 border-rose-500/50 text-rose-300'
                                    : 'bg-[#080b11] border-slate-800 text-slate-400'
                                }`}
                              >
                                <Calendar className="w-3 h-3" />
                                <span>{formatShortDate(task.dueDate)}</span>
                              </span>
                            )}
                            <span className="text-[10px] font-mono text-slate-500">
                              {formatMinutesAsHours(trackedMins)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {(task.assigneeIds || []).slice(0, 2).map((id) => {
                              const m = membersById.get(String(id));
                              return (
                                <span
                                  key={id}
                                  title={m?.name || id}
                                  className="px-2 py-2 rounded-full bg-slate-800 border border-slate-700 text-[10px] font-mono font-bold text-slate-200 leading-none"
                                >
                                  {getInitials(m?.name || id)}
                                </span>
                              );
                            })}
                            <button
                              type="button"
                              onClick={() => onToggleTimer?.(task)}
                              className={`p-2 rounded-lg border leading-none ${
                                isTimerRunning
                                  ? 'bg-rose-600 border-rose-500 text-white'
                                  : 'bg-[#080b11] border-slate-800 text-emerald-400 hover:border-emerald-500/50'
                              }`}
                              title={isTimerRunning ? `Detener (${timerLabel})` : 'Iniciar cronómetro'}
                            >
                              {isTimerRunning ? (
                                <Square className="w-3 h-3 fill-current" />
                              ) : (
                                <Play className="w-3 h-3 fill-current" />
                              )}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}

                  {colTasks.length === 0 && (
                    <div className="p-4 rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
                      Sin tareas
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-800 flex items-center gap-2">
                <input
                  type="text"
                  placeholder="+ Nueva tarea..."
                  value={quickColDrafts[col.id] || ''}
                  onChange={(e) =>
                    setQuickColDrafts((prev) => ({ ...prev, [col.id]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleQuickAddInCol(col);
                    }
                  }}
                  className="flex-1 bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500"
                />
                <button
                  type="button"
                  onClick={() => handleQuickAddInCol(col)}
                  className="p-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white"
                  title="Crear tarea en columna"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}

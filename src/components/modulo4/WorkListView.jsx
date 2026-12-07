import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  CheckSquare,
  Plus,
  Play,
  Square,
  Trash2,
  UserPlus,
  Layers,
  Check
} from 'lucide-react';
import { PRIORITIES, STATUS_CATEGORIES } from '../../constants/workTemplates';
import {
  PRIORITY_MAP,
  TASK_TYPE_MAP,
  getBlockingTasks,
  getInitials,
  getTaskChecklistStats,
  getTaskTrackedMinutes,
  isTaskCompleted,
  isTaskOverdue,
  resolveTaskStatusMeta,
  formatShortDate,
  formatMinutesAsHours,
  toUiPriority
} from './workUtils';

const GROUP_OPTIONS = [
  { id: 'status', label: 'Estado' },
  { id: 'project', label: 'Cliente / Proyecto' },
  { id: 'assignee', label: 'Responsable' },
  { id: 'priority', label: 'Prioridad' },
  { id: 'dueDate', label: 'Fecha Límite' }
];

export default function WorkListView({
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
  onArchiveTasks,
  onBulkUpdateTasks,
  onToggleTimer
}) {
  const [groupBy, setGroupBy] = useState('status');
  const [collapsedGroups, setCollapsedGroups] = useState({});
  const [expandedSubtasks, setExpandedSubtasks] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);
  const [quickDrafts, setQuickDrafts] = useState({});
  const [openAssigneeMenuId, setOpenAssigneeMenuId] = useState(null);
  const [subtaskDrafts, setSubtaskDrafts] = useState({});

  const listsById = useMemo(() => new Map((lists || []).map((l) => [l.id, l])), [lists]);
  const membersById = useMemo(() => new Map((teamMembers || []).map((m) => [String(m.id), m])), [teamMembers]);

  // Separar tareas principales y subtareas 1-nivel
  const topLevelTasks = useMemo(() => tasks.filter((t) => !t.parentTaskId), [tasks]);
  const subtasksByParent = useMemo(() => {
    const map = new Map();
    for (const t of allTasks) {
      if (!t || t.archived === true || !t.parentTaskId) continue;
      const arr = map.get(t.parentTaskId) || [];
      arr.push(t);
      map.set(t.parentTaskId, arr);
    }
    return map;
  }, [allTasks]);

  const groupedSections = useMemo(() => {
    const groupsMap = new Map();
    const ensureGroup = (key, label, color = '#64748b', defaults = {}) => {
      if (!groupsMap.has(key)) {
        groupsMap.set(key, { key, label, color, defaults, items: [] });
      }
      return groupsMap.get(key);
    };

    if (groupBy === 'status') {
      if (activeList && Array.isArray(activeList.statuses)) {
        activeList.statuses
          .slice()
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .forEach((st) => {
            ensureGroup(st.id, st.label, st.color, { statusId: st.id, statusCategory: st.category });
          });
      } else {
        Object.values(STATUS_CATEGORIES).forEach((cat) => {
          ensureGroup(
            cat.id,
            cat.label,
            cat.id === 'done' ? '#10b981' : cat.id === 'active' ? '#f59e0b' : '#64748b',
            { statusCategory: cat.id }
          );
        });
      }
    } else if (groupBy === 'priority') {
      PRIORITIES.forEach((p) => ensureGroup(p.id, p.label, p.color, { priority: p.id }));
    }

    for (const task of topLevelTasks) {
      let key = 'other';
      let label = 'Otros';
      let color = '#64748b';
      let defaults = {};

      if (groupBy === 'status') {
        const st = resolveTaskStatusMeta(task, listsById);
        if (activeList) {
          key = st.id;
          label = st.label;
          color = st.color || '#64748b';
          defaults = { statusId: st.id, statusCategory: st.category };
        } else {
          const cat = STATUS_CATEGORIES[st.category] || STATUS_CATEGORIES.not_started;
          key = cat.id;
          label = cat.label;
          color = cat.id === 'done' ? '#10b981' : cat.id === 'active' ? '#f59e0b' : '#64748b';
          defaults = { statusCategory: cat.id };
        }
      } else if (groupBy === 'project') {
        const proj = projectsById.get(task.proyectoId);
        key = task.proyectoId || 'sin_proyecto';
        label = proj?.cliente?.empresa || proj?.nombre || 'Proyecto sin asignar';
        color = '#FF6B00';
        defaults = { proyectoId: task.proyectoId };
      } else if (groupBy === 'assignee') {
        const firstId = Array.isArray(task.assigneeIds) && task.assigneeIds.length > 0 ? String(task.assigneeIds[0]) : 'unassigned';
        const member = membersById.get(firstId);
        key = firstId;
        label = member ? member.name : 'Sin Responsable';
        color = member ? '#38bdf8' : '#64748b';
        defaults = firstId !== 'unassigned' ? { assigneeIds: [firstId] } : {};
      } else if (groupBy === 'priority') {
        const pMeta = PRIORITY_MAP[task.priority] || PRIORITY_MAP.media;
        key = pMeta.id;
        label = pMeta.label;
        color = pMeta.color;
        defaults = { priority: pMeta.id };
      } else if (groupBy === 'dueDate') {
        if (!task.dueDate) {
          key = 'no_date';
          label = 'Sin Fecha Límite';
          color = '#64748b';
        } else if (isTaskOverdue(task)) {
          key = 'overdue';
          label = 'Vencidas';
          color = '#ef4444';
        } else {
          key = String(task.dueDate).slice(0, 10);
          label = formatShortDate(key);
          color = '#f59e0b';
          defaults = { dueDate: key };
        }
      }

      const grp = ensureGroup(key, label, color, defaults);
      grp.items.push(task);
    }

    return Array.from(groupsMap.values());
  }, [groupBy, topLevelTasks, activeList, listsById, projectsById, membersById]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectGroup = (items) => {
    const ids = items.map((i) => i.id);
    const allSelected = ids.length > 0 && ids.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
    }
  };

  const handleQuickCreate = async (group) => {
    const title = String(quickDrafts[group.key] || '').trim();
    if (!title) {
      onOpenNewTaskModal?.(group.defaults || {});
      return;
    }
    if (!onCreateTask) return;
    await onCreateTask({
      title,
      ...group.defaults
    });
    setQuickDrafts((prev) => ({ ...prev, [group.key]: '' }));
  };

  const handleQuickSubtask = async (parentTask) => {
    const title = String(subtaskDrafts[parentTask.id] || '').trim();
    if (!title || !onCreateTask) return;
    await onCreateTask({
      title,
      parentTaskId: parentTask.id,
      listId: parentTask.listId,
      proyectoId: parentTask.proyectoId,
      clientVisible: false
    });
    setSubtaskDrafts((prev) => ({ ...prev, [parentTask.id]: '' }));
  };

  const handleToggleAssignee = (task, memberId) => {
    const current = Array.isArray(task.assigneeIds) ? task.assigneeIds.map(String) : [];
    const next = current.includes(String(memberId))
      ? current.filter((id) => id !== String(memberId))
      : [...current, String(memberId)];
    onUpdateTask?.(task, { assigneeIds: next });
  };

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#0c1017] border border-slate-800">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-orange-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 text-pretty">
            Vista Lista Operativa ({topLevelTasks.length} tareas)
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 font-mono">Agrupar por:</span>
          <div className="flex flex-wrap items-center gap-2">
            {GROUP_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setGroupBy(opt.id)}
                className={`px-2 py-2 rounded-lg text-xs font-semibold leading-none border transition-colors ${
                  groupBy === opt.id
                    ? 'bg-orange-600 text-white border-orange-500'
                    : 'bg-[#0f1422] text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {groupedSections.length === 0 && (
        <div className="p-8 rounded-xl bg-[#0c1017] border border-slate-800 text-center text-xs text-slate-400">
          No hay tareas que coincidan con los filtros actuales.
        </div>
      )}

      <div className="space-y-4">
        {groupedSections.map((group) => {
          const isCollapsed = Boolean(collapsedGroups[group.key]);
          const allGroupSelected =
            group.items.length > 0 && group.items.every((t) => selectedIds.includes(t.id));
          const totalEst = group.items.reduce((acc, t) => acc + (Number(t.estimatedHours) || 0), 0);

          return (
            <section
              key={group.key}
              className="rounded-xl bg-[#0c1017] border border-slate-800 overflow-visible"
            >
              <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[#0f1422] border-b border-slate-800 rounded-t-xl">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={allGroupSelected}
                    onChange={() => toggleSelectGroup(group.items)}
                    aria-label={`Seleccionar grupo ${group.label}`}
                    className="w-4 h-4 accent-orange-500 rounded cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedGroups((prev) => ({ ...prev, [group.key]: !prev[group.key] }))
                    }
                    className="flex items-center gap-2 text-left"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: group.color }}
                    />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100 text-pretty">
                      {group.label}
                    </h3>
                  </button>
                  <span className="px-2 py-2 rounded bg-slate-800 text-slate-300 text-xs font-mono leading-none">
                    {group.items.length}
                  </span>
                </div>
                <span className="text-xs font-mono text-slate-400">
                  Est: {totalEst.toFixed(1)}h
                </span>
              </header>

              {!isCollapsed && (
                <div className="divide-y divide-slate-800">
                  {group.items.map((task) => {
                    const listObj = listsById.get(task.listId);
                    const statusOptions =
                      Array.isArray(listObj?.statuses) && listObj.statuses.length > 0
                        ? listObj.statuses
                        : Object.values(STATUS_CATEGORIES).map((c) => ({
                            id: c.id,
                            label: c.label,
                            category: c.id,
                            color: c.id === 'done' ? '#10b981' : c.id === 'active' ? '#f59e0b' : '#64748b'
                          }));
                    const statusMeta = resolveTaskStatusMeta(task, listsById);
                    const subtasks = subtasksByParent.get(task.id) || [];
                    const checklistStats = getTaskChecklistStats(task);
                    const blocking = getBlockingTasks(task, allTasks);
                    const overdue = isTaskOverdue(task);
                    const trackedMins = getTaskTrackedMinutes(task);
                    const isTimerRunning = activeTimerTaskId === task.id;
                    const proj = projectsById.get(task.proyectoId);
                    const isSelected = selectedIds.includes(task.id);
                    const isExpanded = Boolean(expandedSubtasks[task.id]);
                    const typeMeta = TASK_TYPE_MAP[task.type] || TASK_TYPE_MAP.task;

                    return (
                      <div key={task.id} className="bg-[#0c1017] hover:bg-[#0f1422] transition-colors">
                        <article className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 px-4 py-2">
                          {/* Left: Checkbox + Subtask toggle + Title & badges */}
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(task.id)}
                              aria-label={`Seleccionar ${task.title}`}
                              className="w-4 h-4 accent-orange-500 rounded shrink-0 cursor-pointer"
                            />
                            {subtasks.length > 0 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedSubtasks((prev) => ({ ...prev, [task.id]: !prev[task.id] }))
                                }
                                className="p-2 rounded text-slate-400 hover:text-white shrink-0"
                                title="Mostrar/ocultar subtareas"
                              >
                                {isExpanded ? (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5" />
                                )}
                              </button>
                            ) : (
                              <span className="w-4 shrink-0" />
                            )}

                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2 py-2 rounded bg-slate-900 border border-slate-800 text-slate-400 text-[10px] font-mono leading-none shrink-0">
                                  {typeMeta.label}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onSelectTask?.(task)}
                                  className={`text-left text-xs font-semibold hover:text-orange-400 transition-colors truncate max-w-2xl ${
                                    isTaskCompleted(task) ? 'line-through text-slate-500' : 'text-slate-100'
                                  }`}
                                >
                                  {task.title}
                                </button>
                                {proj && (
                                  <span className="px-2 py-2 rounded bg-slate-900 border border-slate-800 text-slate-400 text-[10px] leading-none">
                                    {proj.cliente?.empresa || proj.nombre}
                                  </span>
                                )}
                              </div>

                              {(checklistStats.total > 0 || blocking.length > 0 || subtasks.length > 0) && (
                                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                  {subtasks.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedSubtasks((prev) => ({
                                          ...prev,
                                          [task.id]: !prev[task.id]
                                        }))
                                      }
                                      className="px-2 py-2 rounded bg-slate-900 border border-slate-800 text-slate-300 font-mono leading-none"
                                    >
                                      Subtareas: {subtasks.filter(isTaskCompleted).length}/{subtasks.length}
                                    </button>
                                  )}
                                  {checklistStats.total > 0 && (
                                    <span className="inline-flex items-center gap-2 px-2 py-2 rounded bg-slate-900 border border-slate-800 text-slate-300 font-mono leading-none">
                                      <CheckSquare className="w-3 h-3 text-emerald-400" />
                                      <span>
                                        {checklistStats.done}/{checklistStats.total}
                                      </span>
                                    </span>
                                  )}
                                  {blocking.length > 0 && (
                                    <span
                                      title={blocking.map((b) => b.title).join(', ')}
                                      className="inline-flex items-center gap-2 px-2 py-2 rounded bg-rose-950/40 border border-rose-500/40 text-rose-300 leading-none"
                                    >
                                      <Lock className="w-3 h-3" />
                                      <span>
                                        Bloqueada por {blocking[0].title.slice(0, 26)}
                                        {blocking.length > 1 ? ` (+${blocking.length - 1})` : ''}
                                      </span>
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Right: Inline controls */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {/* Status inline select */}
                            <select
                              value={task.statusId || statusMeta.id}
                              onChange={(e) => {
                                const nextSt = statusOptions.find((s) => s.id === e.target.value);
                                onUpdateTask?.(task, {
                                  statusId: e.target.value,
                                  statusCategory: nextSt?.category || task.statusCategory || 'active'
                                });
                              }}
                              aria-label="Cambiar estado"
                              className="px-2 py-2 rounded-lg bg-[#080b11] border border-slate-700 text-xs font-semibold text-slate-200 focus:outline-none focus:border-orange-500"
                              style={{ borderLeftColor: statusMeta.color, borderLeftWidth: '3px' }}
                            >
                              {statusOptions.map((st) => (
                                <option key={st.id} value={st.id} className="bg-slate-900 text-slate-200">
                                  {st.label}
                                </option>
                              ))}
                            </select>

                            {/* Assignee inline picker */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenAssigneeMenuId((prev) => (prev === task.id ? null : task.id))
                                }
                                className="inline-flex items-center gap-2 px-2 py-2 rounded-lg bg-[#080b11] border border-slate-800 hover:border-slate-700 text-xs text-slate-300 leading-none"
                                title="Asignar responsables"
                              >
                                {Array.isArray(task.assigneeIds) && task.assigneeIds.length > 0 ? (
                                  <span className="font-mono font-bold text-orange-300">
                                    {task.assigneeIds
                                      .slice(0, 2)
                                      .map((id) => getInitials(membersById.get(String(id))?.name || id))
                                      .join(', ')}
                                    {task.assigneeIds.length > 2 ? ` +${task.assigneeIds.length - 2}` : ''}
                                  </span>
                                ) : (
                                  <UserPlus className="w-3.5 h-3.5 text-slate-500" />
                                )}
                              </button>

                              {openAssigneeMenuId === task.id && (
                                <div className="absolute right-0 z-30 mt-2 w-56 rounded-xl bg-[#0f1422] border border-slate-700 p-2 space-y-2">
                                  <div className="flex items-center justify-between px-2 py-2 border-b border-slate-800">
                                    <span className="text-[11px] font-bold text-slate-300">Responsables</span>
                                    <button
                                      type="button"
                                      onClick={() => setOpenAssigneeMenuId(null)}
                                      className="text-xs text-slate-400 hover:text-white"
                                    >
                                      Cerrar
                                    </button>
                                  </div>
                                  <div className="max-h-48 overflow-y-auto space-y-2">
                                    {teamMembers.map((m) => {
                                      const checked = (task.assigneeIds || []).map(String).includes(String(m.id));
                                      return (
                                        <button
                                          key={m.id}
                                          type="button"
                                          onClick={() => handleToggleAssignee(task, m.id)}
                                          className="w-full flex items-center justify-between px-2 py-2 rounded-lg text-xs text-left hover:bg-slate-800 text-slate-200"
                                        >
                                          <span className="truncate">{m.name}</span>
                                          {checked && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Due Date inline input */}
                            <input
                              type="date"
                              value={task.dueDate ? String(task.dueDate).slice(0, 10) : ''}
                              onChange={(e) => onUpdateTask?.(task, { dueDate: e.target.value || null })}
                              aria-label="Fecha límite"
                              className={`px-2 py-2 rounded-lg bg-[#080b11] border text-xs font-mono leading-none focus:outline-none focus:border-orange-500 ${
                                overdue
                                  ? 'border-rose-500/60 text-rose-300'
                                  : 'border-slate-800 text-slate-300'
                              }`}
                            />

                            {/* Priority inline select */}
                            <select
                              value={toUiPriority(task.priority)}
                              onChange={(e) => onUpdateTask?.(task, { priority: e.target.value })}
                              aria-label="Prioridad"
                              className="px-2 py-2 rounded-lg bg-[#080b11] border border-slate-800 text-xs font-semibold text-slate-200 focus:outline-none focus:border-orange-500"
                            >
                              {PRIORITIES.map((p) => (
                                <option key={p.id} value={p.id} className="bg-slate-900 text-slate-200">
                                  {p.label}
                                </option>
                              ))}
                            </select>

                            {/* Client visible eye toggle */}
                            <button
                              type="button"
                              onClick={() => onUpdateTask?.(task, { clientVisible: !task.clientVisible })}
                              className={`p-2 rounded-lg border transition-colors ${
                                task.clientVisible
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : 'bg-[#080b11] border-slate-800 text-slate-500 hover:text-slate-300'
                              }`}
                              title={
                                task.clientVisible
                                  ? 'Visible en Portal del Cliente'
                                  : 'Oculta al cliente (solo equipo)'
                              }
                            >
                              {task.clientVisible ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>

                            {/* Hours + Timer */}
                            <span className="text-xs font-mono text-slate-400 px-2">
                              {formatMinutesAsHours(trackedMins)} / {Number(task.estimatedHours || 0).toFixed(1)}h
                            </span>
                            <button
                              type="button"
                              onClick={() => onToggleTimer?.(task)}
                              className={`inline-flex items-center gap-2 px-2 py-2 rounded-lg border text-xs font-bold leading-none transition-colors ${
                                isTimerRunning
                                  ? 'bg-rose-600 border-rose-500 text-white'
                                  : 'bg-[#080b11] border-slate-800 hover:border-emerald-500/50 text-emerald-400'
                              }`}
                              title={isTimerRunning ? 'Detener cronómetro' : 'Iniciar cronómetro'}
                            >
                              {isTimerRunning ? (
                                <>
                                  <Square className="w-3 h-3 fill-current" />
                                  <span>{timerLabel}</span>
                                </>
                              ) : (
                                <Play className="w-3 h-3 fill-current" />
                              )}
                            </button>
                          </div>
                        </article>

                        {/* Subtasks expandable 1-level */}
                        {isExpanded && (
                          <div className="pl-8 pr-4 pb-4 pt-2 space-y-2 bg-[#080b11] border-t border-slate-800">
                            {subtasks.map((sub) => {
                              const subDone = isTaskCompleted(sub);
                              return (
                                <div
                                  key={sub.id}
                                  className="flex items-center justify-between gap-2 px-2 py-2 rounded-lg bg-[#0c1017] border border-slate-800"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={subDone}
                                      onChange={() =>
                                        onUpdateTask?.(sub, {
                                          statusId: subDone ? 'backlog' : 'completado',
                                          statusCategory: subDone ? 'not_started' : 'done'
                                        })
                                      }
                                      className="w-4 h-4 accent-emerald-500 cursor-pointer"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => onSelectTask?.(sub)}
                                      className={`text-xs text-left truncate hover:text-orange-400 ${
                                        subDone ? 'line-through text-slate-500' : 'text-slate-200'
                                      }`}
                                    >
                                      {sub.title}
                                    </button>
                                  </div>
                                  <span className="text-[11px] font-mono text-slate-500">
                                    {formatShortDate(sub.dueDate)}
                                  </span>
                                </div>
                              );
                            })}
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                placeholder="+ Añadir subtarea..."
                                value={subtaskDrafts[task.id] || ''}
                                onChange={(e) =>
                                  setSubtaskDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleQuickSubtask(task);
                                  }
                                }}
                                className="flex-1 bg-[#0c1017] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500"
                              />
                              <button
                                type="button"
                                onClick={() => handleQuickSubtask(task)}
                                className="px-2 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 font-semibold leading-none"
                              >
                                Añadir
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Quick "+ Nueva tarea" row per group */}
                  <div className="flex items-center gap-2 px-4 py-2 bg-[#080b11] rounded-b-xl">
                    <Plus className="w-4 h-4 text-orange-400 shrink-0" />
                    <input
                      type="text"
                      placeholder={`+ Nueva tarea en ${group.label}...`}
                      value={quickDrafts[group.key] || ''}
                      onChange={(e) =>
                        setQuickDrafts((prev) => ({ ...prev, [group.key]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleQuickCreate(group);
                        }
                      }}
                      className="flex-1 bg-transparent text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none py-2"
                    />
                    <button
                      type="button"
                      onClick={() => handleQuickCreate(group)}
                      className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold leading-none"
                    >
                      Crear
                    </button>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Floating bottom Multitask Bulk Toolbar */}
      {selectedIds.length > 0 && (
        <aside className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center gap-2 p-4 rounded-xl bg-[#0f1422] border border-orange-500/50">
          <span className="px-2 py-2 rounded bg-orange-500/20 text-orange-300 text-xs font-bold font-mono leading-none">
            {selectedIds.length} seleccionadas
          </span>

          <select
            defaultValue=""
            onChange={(e) => {
              if (!e.target.value) return;
              const cat = STATUS_CATEGORIES[e.target.value];
              onBulkUpdateTasks?.(selectedIds, {
                statusCategory: e.target.value,
                statusId: e.target.value === 'done' ? 'completado' : e.target.value === 'active' ? 'en_progreso' : 'backlog'
              }, cat);
              e.target.value = '';
            }}
            className="px-2 py-2 rounded-lg bg-[#080b11] border border-slate-700 text-xs text-slate-200"
          >
            <option value="">Cambiar Estado...</option>
            {Object.values(STATUS_CATEGORIES).map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            defaultValue=""
            onChange={(e) => {
              if (!e.target.value) return;
              onBulkUpdateTasks?.(selectedIds, { assigneeIds: [e.target.value] });
              e.target.value = '';
            }}
            className="px-2 py-2 rounded-lg bg-[#080b11] border border-slate-700 text-xs text-slate-200"
          >
            <option value="">Asignar a...</option>
            {teamMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            defaultValue=""
            onChange={(e) => {
              if (!e.target.value) return;
              onBulkUpdateTasks?.(selectedIds, { priority: e.target.value });
              e.target.value = '';
            }}
            className="px-2 py-2 rounded-lg bg-[#080b11] border border-slate-700 text-xs text-slate-200"
          >
            <option value="">Prioridad...</option>
            {PRIORITIES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onBulkUpdateTasks?.(selectedIds, { clientVisible: true })}
            className="px-2 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold leading-none"
          >
            Visible Cliente
          </button>

          <button
            type="button"
            onClick={() => onBulkUpdateTasks?.(selectedIds, { clientVisible: false })}
            className="px-2 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold leading-none"
          >
            Ocultar Cliente
          </button>

          <button
            type="button"
            onClick={async () => {
              await onArchiveTasks?.(selectedIds);
              setSelectedIds([]);
            }}
            className="inline-flex items-center gap-2 px-2 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold leading-none"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Archivar</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="px-2 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs leading-none"
          >
            Limpiar
          </button>
        </aside>
      )}
    </section>
  );
}

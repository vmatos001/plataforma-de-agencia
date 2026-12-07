import React, { useEffect, useMemo, useState } from 'react';
import {
  Globe,
  Building2,
  Plus,
  Layers,
  Repeat,
  List as ListIcon,
  Kanban,
  Calendar as CalendarIcon,
  Users,
  Search,
  Clock,
  Square,
  X,
  Eye,
  AlertTriangle
} from 'lucide-react';
import { PRIORITIES, STATUS_CATEGORIES } from '../../constants/workTemplates';
import { findDueRecurringTasks } from '../../services/workEngineService';
import {
  archiveWorkTaskCloud,
  saveWorkListCloud,
  saveWorkTaskCloud,
  saveWorkTasksBatchCloud
} from '../../services/firestoreSyncService';
import { formatSecondsCountdown } from '../../services/timerNotificationService';
import WorkListView from './WorkListView';
import WorkBoardView from './WorkBoardView';
import WorkCalendarView from './WorkCalendarView';
import WorkWorkloadView from './WorkWorkloadView';
import TaskDetailDrawer from './TaskDetailDrawer';
import TemplateGalleryModal from './TemplateGalleryModal';
import RecurrencesPanelModal from './RecurrencesPanelModal';
import { computeWorkKpis, filterWorkTasks, getAllTaskTags, toRulePriority } from './workUtils';

const VIEW_TABS = [
  { id: 'list', label: 'Lista', icon: ListIcon },
  { id: 'board', label: 'Tablero', icon: Kanban },
  { id: 'calendar', label: 'Calendario', icon: CalendarIcon },
  { id: 'workload', label: 'Equipo', icon: Users }
];

export default function WorkHubContainer({
  proyectos = [],
  selectedProyectoId = '',
  onSelectProyectoId,
  workLists = [],
  workTasks = [],
  customTemplates = [],
  teamMembers = [],
  currentUser = null,
  sprintTimer = null,
  timerSeconds = 0,
  onStartTimer,
  onStopTimer,
  onExtendTimer,
  onProjectWorkSync,
  openTemplatesTrigger = 0
}) {
  const [scopeMode, setScopeMode] = useState('project'); // 'project' | 'all'
  const [activeListId, setActiveListId] = useState('all');
  const [activeView, setActiveView] = useState('list'); // 'list' | 'board' | 'calendar' | 'workload'

  // Filters
  const [filters, setFilters] = useState({
    search: '',
    assigneeId: 'all',
    priority: 'all',
    statusCategory: 'all',
    tag: 'all',
    onlyOverdue: false,
    onlyClientVisible: false
  });

  // Modals / Drawers
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showRecurrencesModal, setShowRecurrencesModal] = useState(false);
  const [showNewListModal, setShowNewListModal] = useState(false);
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [workFeedback, setWorkFeedback] = useState(null); // { type: 'ok'|'err', msg: string }
  const [newTaskForm, setNewTaskForm] = useState({
    title: '',
    description: '',
    priority: 'media',
    dueDate: '',
    estimatedHours: 1,
    assigneeId: '',
    clientVisible: false,
    defaults: {}
  });
  const [newListForm, setNewListForm] = useState({
    name: '',
    description: '',
    defaultView: 'list'
  });

  const showToast = (msg, type = 'ok') => {
    setWorkFeedback({ type, msg });
    setTimeout(() => setWorkFeedback((prev) => (prev?.msg === msg ? null : prev)), 4000);
  };

  const openNewTaskModal = (defaults = {}) => {
    setNewTaskForm({
      title: '',
      description: '',
      priority: defaults.priority || 'media',
      dueDate: defaults.dueDate || '',
      estimatedHours: 1,
      assigneeId: Array.isArray(defaults.assigneeIds) && defaults.assigneeIds[0] ? String(defaults.assigneeIds[0]) : '',
      clientVisible: false,
      defaults
    });
    setShowNewTaskModal(true);
  };

  // Respond to external openTemplatesTrigger from CentroDesarrolloPrdModule / ContratosOnboardingModule
  useEffect(() => {
    if (openTemplatesTrigger > 0) {
      setScopeMode('project');
      setShowTemplateModal(true);
    }
  }, [openTemplatesTrigger]);

  const projectsById = useMemo(
    () => new Map((proyectos || []).map((p) => [p.id, p])),
    [proyectos]
  );

  const listsById = useMemo(
    () => new Map((workLists || []).map((l) => [l.id, l])),
    [workLists]
  );

  const projectLists = useMemo(() => {
    if (!selectedProyectoId) return [];
    return workLists.filter((l) => l.proyectoId === selectedProyectoId);
  }, [workLists, selectedProyectoId]);

  // Keep activeListId valid when switching projects or adding lists
  useEffect(() => {
    if (scopeMode === 'all') {
      setActiveListId('all');
      return;
    }
    if (projectLists.length === 1) {
      setActiveListId(projectLists[0].id);
    } else if (
      activeListId !== 'all' &&
      !projectLists.some((l) => l.id === activeListId)
    ) {
      setActiveListId(projectLists[0]?.id || 'all');
    }
  }, [scopeMode, selectedProyectoId, projectLists]);

  const activeList = useMemo(() => {
    if (scopeMode !== 'project' || activeListId === 'all') return null;
    return projectLists.find((l) => l.id === activeListId) || null;
  }, [scopeMode, activeListId, projectLists]);

  // Tasks in current scope (before filters)
  const scopedTasks = useMemo(() => {
    if (scopeMode === 'all') return workTasks;
    const byProj = workTasks.filter((t) => t.proyectoId === selectedProyectoId);
    if (activeListId !== 'all') {
      return byProj.filter((t) => t.listId === activeListId);
    }
    return byProj;
  }, [scopeMode, workTasks, selectedProyectoId, activeListId]);

  const availableTags = useMemo(() => getAllTaskTags(scopedTasks), [scopedTasks]);

  const filteredTasks = useMemo(
    () => filterWorkTasks(scopedTasks, filters, listsById),
    [scopedTasks, filters, listsById]
  );

  const kpis = useMemo(
    () => computeWorkKpis(scopedTasks, listsById),
    [scopedTasks, listsById]
  );

  const dueRecurringCount = useMemo(() => {
    const activeRec = scopedTasks.filter((t) => !t.recurrence?.paused);
    return findDueRecurringTasks(activeRec).length;
  }, [scopedTasks]);

  const selectedTask = useMemo(
    () => workTasks.find((t) => t.id === selectedTaskId) || null,
    [workTasks, selectedTaskId]
  );

  const runningTimerTask = useMemo(() => {
    if (!sprintTimer?.isRunning || !sprintTimer?.taskId) return null;
    return workTasks.find((t) => t.id === sprintTimer.taskId) || null;
  }, [sprintTimer, workTasks]);

  const hasActiveFilters =
    Boolean(filters.search) ||
    filters.assigneeId !== 'all' ||
    filters.priority !== 'all' ||
    filters.statusCategory !== 'all' ||
    filters.tag !== 'all' ||
    filters.onlyOverdue ||
    filters.onlyClientVisible;

  const resetFilters = () =>
    setFilters({
      search: '',
      assigneeId: 'all',
      priority: 'all',
      statusCategory: 'all',
      tag: 'all',
      onlyOverdue: false,
      onlyClientVisible: false
    });

  // CRUD handlers
  const handleUpdateTask = async (task, patch) => {
    if (!task?.id) return;
    const normalizedPatch = {
      ...patch,
      ...(patch.priority !== undefined ? { priority: toRulePriority(patch.priority) } : {})
    };
    const updated = {
      ...task,
      ...normalizedPatch,
      priority: toRulePriority(normalizedPatch.priority ?? task.priority)
    };
    await saveWorkTaskCloud(updated);
    const nextTasks = workTasks.map((t) => (t.id === updated.id ? updated : t));
    await onProjectWorkSync?.(updated.proyectoId, nextTasks, workLists);
  };

  const handleCreateTask = async (draft = {}) => {
    try {
      const targetProyectoId =
        draft.proyectoId ||
        selectedProyectoId ||
        proyectos[0]?.id ||
        'proj-default';
      let targetList =
        listsById.get(draft.listId) ||
        activeList ||
        workLists.find((l) => l.proyectoId === targetProyectoId) ||
        null;

      // Auto-create a default list if project has none yet
      let nextLists = workLists;
      if (!targetList) {
        const projObj = projectsById.get(targetProyectoId);
        targetList = {
          id: `wl-${targetProyectoId}-general-${Date.now()}`,
          proyectoId: targetProyectoId,
          proyectoNombre: projObj?.cliente?.empresa || projObj?.nombre || '',
          name: 'Operación General',
          description: 'Lista operativa del proyecto',
          category: 'custom',
          serviceCategory: 'custom',
          isLegacyDevSync: false,
          defaultView: 'list',
          statuses: [
            { id: 'backlog', label: 'Pendiente', category: 'not_started', color: '#64748b', order: 0 },
            { id: 'en_progreso', label: 'En Progreso', category: 'active', color: '#3b82f6', order: 1 },
            { id: 'revision', label: 'En Revisión', category: 'active', color: '#f59e0b', order: 2 },
            { id: 'completado', label: 'Completado', category: 'done', color: '#10b981', order: 3 }
          ],
          customFields: [],
          order: 0,
          archived: false
        };
        await saveWorkListCloud(targetList);
        nextLists = [...workLists, targetList];
      }

      const defaultStatus =
        targetList.statuses?.find((s) => s.id === draft.statusId) ||
        targetList.statuses?.find((s) => s.category === draft.statusCategory) ||
        targetList.statuses?.[0] || { id: 'backlog', category: 'not_started' };

      const newTask = {
        id: `wt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        listId: targetList.id,
        proyectoId: targetProyectoId,
        title: draft.title || 'Nueva tarea',
        description: draft.description || '',
        statusId: defaultStatus.id,
        statusCategory: defaultStatus.category || 'not_started',
        priority: toRulePriority(draft.priority || 'media'),
        type: draft.type || 'task',
        estimatedHours: Number(draft.estimatedHours) || 1.0,
        loggedHours: 0,
        trackedMinutes: 0,
        dueDate: draft.dueDate || null,
        assigneeIds: Array.isArray(draft.assigneeIds) ? draft.assigneeIds : [],
        clientVisible: Boolean(draft.clientVisible),
        parentTaskId: draft.parentTaskId || null,
        dependsOnTaskIds: [],
        checklist: [],
        tags: [],
        customFieldValues: {},
        order: workTasks.length,
        archived: false,
        createdAt: new Date().toISOString()
      };

      await saveWorkTaskCloud(newTask);
      await onProjectWorkSync?.(targetProyectoId, [...workTasks, newTask], nextLists);
      showToast(`Tarea "${newTask.title}" creada correctamente.`);
    } catch (err) {
      console.error('[WorkHub] Error creando tarea:', err);
      showToast(`No se pudo guardar la tarea: ${err?.message || 'Error de permisos o red'}`, 'err');
    }
  };

  const handleSubmitNewTaskModal = async (e) => {
    e.preventDefault();
    const cleanTitle = String(newTaskForm.title || '').trim();
    if (!cleanTitle) return;
    await handleCreateTask({
      ...(newTaskForm.defaults || {}),
      title: cleanTitle,
      description: newTaskForm.description.trim(),
      priority: newTaskForm.priority,
      dueDate: newTaskForm.dueDate || null,
      estimatedHours: Number(newTaskForm.estimatedHours) || 1,
      assigneeIds: newTaskForm.assigneeId ? [String(newTaskForm.assigneeId)] : [],
      clientVisible: Boolean(newTaskForm.clientVisible)
    });
    setShowNewTaskModal(false);
  };

  const handleBulkUpdateTasks = async (taskIds = [], patch = {}) => {
    const idSet = new Set(taskIds);
    const updatedList = [];
    const affectedProjects = new Set();

    const nextTasks = workTasks.map((t) => {
      if (!idSet.has(t.id)) return t;
      let resolvedPatch = {
        ...patch,
        ...(patch.priority !== undefined ? { priority: toRulePriority(patch.priority) } : {})
      };
      if (patch.statusCategory && !patch.statusId) {
        const lObj = listsById.get(t.listId);
        const matchSt = lObj?.statuses?.find((s) => s.category === patch.statusCategory);
        if (matchSt) resolvedPatch.statusId = matchSt.id;
      }
      const nextT = {
        ...t,
        ...resolvedPatch,
        priority: toRulePriority(resolvedPatch.priority ?? t.priority)
      };
      updatedList.push(nextT);
      if (t.proyectoId) affectedProjects.add(t.proyectoId);
      return nextT;
    });

    if (updatedList.length > 0) {
      await saveWorkTasksBatchCloud(updatedList);
      for (const pid of affectedProjects) {
        await onProjectWorkSync?.(pid, nextTasks, workLists);
      }
    }
  };

  const handleArchiveTasks = async (taskIds = []) => {
    const ids = Array.isArray(taskIds) ? taskIds : [taskIds];
    const affectedProjects = new Set();
    for (const id of ids) {
      const t = workTasks.find((x) => x.id === id);
      if (t?.proyectoId) affectedProjects.add(t.proyectoId);
      await archiveWorkTaskCloud(id);
    }
    const idSet = new Set(ids);
    const nextTasks = workTasks.filter((t) => !idSet.has(t.id));
    for (const pid of affectedProjects) {
      await onProjectWorkSync?.(pid, nextTasks, workLists);
    }
  };

  const handleCreateList = async (e) => {
    e.preventDefault();
    if (!newListForm.name.trim() || !selectedProyectoId) return;
    const projObj = projectsById.get(selectedProyectoId);
    const listPayload = {
      id: `wl-${selectedProyectoId}-${Date.now()}`,
      proyectoId: selectedProyectoId,
      proyectoNombre: projObj?.cliente?.empresa || projObj?.nombre || '',
      name: newListForm.name.trim(),
      description: newListForm.description.trim(),
      category: 'custom',
      serviceCategory: 'custom',
      isLegacyDevSync: false,
      defaultView: newListForm.defaultView || 'list',
      statuses: [
        { id: 'backlog', label: 'Pendiente', category: 'not_started', color: '#64748b', order: 0 },
        { id: 'en_progreso', label: 'En Progreso', category: 'active', color: '#3b82f6', order: 1 },
        { id: 'revision', label: 'En Revisión', category: 'active', color: '#f59e0b', order: 2 },
        { id: 'completado', label: 'Completado', category: 'done', color: '#10b981', order: 3 }
      ],
      customFields: [],
      order: projectLists.length,
      archived: false
    };
    await saveWorkListCloud(listPayload);
    setActiveListId(listPayload.id);
    setActiveView(listPayload.defaultView);
    setNewListForm({ name: '', description: '', defaultView: 'list' });
    setShowNewListModal(false);
  };

  const handleToggleTimer = (task) => {
    if (!task) return;
    if (sprintTimer?.isRunning && sprintTimer.taskId === task.id) {
      onStopTimer?.(task.id);
    } else {
      onStartTimer?.(task);
    }
  };

  const activeTimerLabel = formatSecondsCountdown(timerSeconds);

  return (
    <section className="space-y-4">
      {/* ACTIVE PER-USER TIMER BANNER */}
      {sprintTimer?.isRunning && sprintTimer?.taskId && (
        <aside className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#0c1017] border border-emerald-500/50">
          <div className="flex flex-wrap items-center gap-4 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span className="px-2 py-2 rounded bg-[#080b11] border border-emerald-500/40 text-sm font-mono font-bold text-white leading-none">
                {activeTimerLabel}
              </span>
            </div>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => setSelectedTaskId(sprintTimer.taskId)}
                className="text-xs font-bold text-emerald-300 hover:text-white truncate text-left block"
              >
                {runningTimerTask?.title || 'Tarea en progreso'}
              </button>
              <span className="text-[11px] font-mono text-slate-400">
                {projectsById.get(runningTimerTask?.proyectoId || sprintTimer.proyectoId)?.cliente?.empresa || 'Proyecto'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onExtendTimer?.(15)}
              className="px-4 py-2 rounded-lg bg-[#0f1422] border border-emerald-500/40 text-emerald-300 text-xs font-bold leading-none"
            >
              +15m
            </button>
            <button
              type="button"
              onClick={() => onStopTimer?.(sprintTimer.taskId)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold leading-none"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Detener & Guardar</span>
            </button>
          </div>
        </aside>
      )}

      {/* DUAL SCOPE HEADER & LIST TABS */}
      <header className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <nav className="flex items-center gap-2 p-2 rounded-xl bg-[#080b11] border border-slate-800">
              <button
                type="button"
                onClick={() => setScopeMode('all')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold leading-none transition-colors ${
                  scopeMode === 'all'
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Todas las Operaciones</span>
              </button>
              <button
                type="button"
                onClick={() => setScopeMode('project')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold leading-none transition-colors ${
                  scopeMode === 'project'
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Proyecto Actual</span>
              </button>
            </nav>

            {scopeMode === 'project' && (
              <select
                value={selectedProyectoId}
                onChange={(e) => onSelectProyectoId?.(e.target.value)}
                aria-label="Seleccionar proyecto"
                className="px-4 py-2 rounded-xl bg-[#080b11] border border-slate-700 text-xs font-semibold text-slate-100 focus:outline-none focus:border-orange-500"
              >
                {proyectos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.codigo || p.presupuestoCodigo || 'PROY'} · {p.cliente?.empresa || p.nombre || 'Cliente'}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openNewTaskModal()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold leading-none shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nueva Tarea</span>
            </button>

            {scopeMode === 'project' && (
              <button
                type="button"
                onClick={() => setShowNewListModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0f1422] border border-slate-700 hover:border-slate-600 text-xs font-semibold text-slate-200 leading-none"
              >
                <Plus className="w-3.5 h-3.5 text-orange-400" />
                <span>+ Nueva Lista</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowTemplateModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold leading-none"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>+ Aplicar Plantilla</span>
            </button>
          </div>
        </div>

        {workFeedback && (
          <div
            className={`px-3 py-2 rounded-lg text-xs font-medium border flex items-center justify-between gap-2 ${
              workFeedback.type === 'err'
                ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
            }`}
          >
            <span>{workFeedback.msg}</span>
            <button type="button" onClick={() => setWorkFeedback(null)} className="text-slate-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Project Lists Pills */}
        {scopeMode === 'project' && (
          <nav className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
            {projectLists.length > 1 && (
              <button
                type="button"
                onClick={() => setActiveListId('all')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold leading-none border ${
                  activeListId === 'all'
                    ? 'bg-slate-800 border-orange-500 text-white'
                    : 'bg-[#080b11] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Todas las listas ({projectLists.length})
              </button>
            )}

            {projectLists.map((list) => {
              const count = workTasks.filter(
                (t) => t.proyectoId === selectedProyectoId && t.listId === list.id && !t.parentTaskId
              ).length;
              const isSelected = activeListId === list.id;
              return (
                <button
                  key={list.id}
                  type="button"
                  onClick={() => {
                    setActiveListId(list.id);
                    if (list.defaultView && ['list', 'board', 'calendar'].includes(list.defaultView)) {
                      setActiveView(list.defaultView);
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold leading-none border ${
                    isSelected
                      ? 'bg-orange-600/20 border-orange-500 text-orange-200'
                      : 'bg-[#080b11] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>{list.name}</span>
                  <span className="px-2 py-2 rounded bg-slate-800 text-slate-300 text-[10px] font-mono leading-none">
                    {count}
                  </span>
                </button>
              );
            })}

            {projectLists.length === 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span>Este proyecto aún no tiene listas de trabajo.</span>
                <button
                  type="button"
                  onClick={() => setShowTemplateModal(true)}
                  className="text-orange-400 font-bold hover:underline"
                >
                  Aplicar Plantilla Ahora
                </button>
              </div>
            )}
          </nav>
        )}
      </header>

      {/* COMPACT KPI BAR */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
        <article className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-2">
          <span className="text-[11px] font-mono uppercase text-slate-400 block">Total</span>
          <p className="text-lg font-bold font-mono text-white">{kpis.total}</p>
        </article>
        <article className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-2">
          <span className="text-[11px] font-mono uppercase text-slate-400 block">En Progreso</span>
          <p className="text-lg font-bold font-mono text-amber-400">{kpis.inProgress}</p>
        </article>
        <article className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-2">
          <span className="text-[11px] font-mono uppercase text-slate-400 block">Vencidas</span>
          <p className="text-lg font-bold font-mono text-rose-400">{kpis.overdue}</p>
        </article>
        <article className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-2">
          <span className="text-[11px] font-mono uppercase text-slate-400 block">Esperando Cliente</span>
          <p className="text-lg font-bold font-mono text-cyan-400">{kpis.waitingClient}</p>
        </article>
        <article className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-2">
          <span className="text-[11px] font-mono uppercase text-slate-400 block">Completadas</span>
          <p className="text-lg font-bold font-mono text-emerald-400">{kpis.completed}</p>
        </article>
        <article className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-2">
          <span className="text-[11px] font-mono uppercase text-slate-400 block">% Avance</span>
          <p className="text-lg font-bold font-mono text-orange-400">{kpis.progressPercent}%</p>
        </article>
      </section>

      {/* FILTER BAR + VIEW SWITCHER + RECURRENCES */}
      <section className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <nav className="flex items-center gap-2 p-2 rounded-xl bg-[#080b11] border border-slate-800">
            {VIEW_TABS.map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setActiveView(v.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold leading-none transition-colors ${
                    activeView === v.id
                      ? 'bg-orange-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{v.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowRecurrencesModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0f1422] border border-slate-700 hover:border-orange-500 text-xs font-bold text-slate-200 leading-none"
            >
              <Repeat className="w-3.5 h-3.5 text-orange-400" />
              <span>Recurrencias</span>
              {dueRecurringCount > 0 && (
                <span className="px-2 py-2 rounded bg-amber-500 text-black text-[10px] font-mono font-bold leading-none">
                  {dueRecurringCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar tarea, descripción o tag..."
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
              className="w-full bg-[#080b11] border border-slate-800 rounded-lg pl-8 pr-2 py-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500"
            />
          </div>

          <select
            value={filters.assigneeId}
            onChange={(e) => setFilters((p) => ({ ...p, assigneeId: e.target.value }))}
            className="bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
          >
            <option value="all">Responsable: Todos</option>
            <option value="unassigned">Sin asignar</option>
            {teamMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            value={filters.priority}
            onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value }))}
            className="bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
          >
            <option value="all">Prioridad: Todas</option>
            {PRIORITIES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>

          <select
            value={filters.statusCategory}
            onChange={(e) => setFilters((p) => ({ ...p, statusCategory: e.target.value }))}
            className="bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
          >
            <option value="all">Categoría: Todas</option>
            {Object.values(STATUS_CATEGORIES).map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={filters.tag}
            onChange={(e) => setFilters((p) => ({ ...p, tag: e.target.value }))}
            className="bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
          >
            <option value="all">Etiqueta: Todas</option>
            {availableTags.map((tg) => (
              <option key={tg} value={tg}>
                {tg}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setFilters((p) => ({ ...p, onlyOverdue: !p.onlyOverdue }))}
            className={`inline-flex items-center gap-2 px-2 py-2 rounded-lg border text-xs font-semibold leading-none ${
              filters.onlyOverdue
                ? 'bg-rose-950/50 border-rose-500/60 text-rose-200'
                : 'bg-[#080b11] border-slate-800 text-slate-400'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Solo Vencidas</span>
          </button>

          <button
            type="button"
            onClick={() => setFilters((p) => ({ ...p, onlyClientVisible: !p.onlyClientVisible }))}
            className={`inline-flex items-center gap-2 px-2 py-2 rounded-lg border text-xs font-semibold leading-none ${
              filters.onlyClientVisible
                ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                : 'bg-[#080b11] border-slate-800 text-slate-400'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Solo Visibles Cliente</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-2 py-2 rounded-lg bg-slate-800 text-xs text-slate-200 leading-none"
            >
              Limpiar
            </button>
          )}
        </div>
      </section>

      {/* ACTIVE VIEW */}
      {activeView === 'list' && (
        <WorkListView
          tasks={filteredTasks}
          allTasks={workTasks}
          lists={workLists}
          activeList={activeList}
          projectsById={projectsById}
          teamMembers={teamMembers}
          activeTimerTaskId={sprintTimer?.isRunning ? sprintTimer.taskId : null}
          timerLabel={activeTimerLabel}
          onSelectTask={(t) => setSelectedTaskId(t.id)}
          onUpdateTask={handleUpdateTask}
          onCreateTask={handleCreateTask}
          onOpenNewTaskModal={openNewTaskModal}
          onArchiveTasks={handleArchiveTasks}
          onBulkUpdateTasks={handleBulkUpdateTasks}
          onToggleTimer={handleToggleTimer}
        />
      )}

      {activeView === 'board' && (
        <WorkBoardView
          tasks={filteredTasks}
          allTasks={workTasks}
          lists={workLists}
          activeList={activeList}
          projectsById={projectsById}
          teamMembers={teamMembers}
          activeTimerTaskId={sprintTimer?.isRunning ? sprintTimer.taskId : null}
          timerLabel={activeTimerLabel}
          onSelectTask={(t) => setSelectedTaskId(t.id)}
          onUpdateTask={handleUpdateTask}
          onCreateTask={handleCreateTask}
          onOpenNewTaskModal={openNewTaskModal}
          onToggleTimer={handleToggleTimer}
        />
      )}

      {activeView === 'calendar' && (
        <WorkCalendarView
          tasks={filteredTasks}
          lists={workLists}
          projectsById={projectsById}
          onSelectTask={(t) => setSelectedTaskId(t.id)}
          onUpdateTask={handleUpdateTask}
        />
      )}

      {activeView === 'workload' && (
        <WorkWorkloadView
          tasks={filteredTasks}
          teamMembers={teamMembers}
          projectsById={projectsById}
          onSelectTask={(t) => setSelectedTaskId(t.id)}
          onUpdateTask={handleUpdateTask}
        />
      )}

      {/* TASK DETAIL DRAWER */}
      {selectedTask && (
        <TaskDetailDrawer
          task={selectedTask}
          list={listsById.get(selectedTask.listId) || null}
          project={projectsById.get(selectedTask.proyectoId) || null}
          allTasks={workTasks}
          teamMembers={teamMembers}
          currentUser={currentUser}
          activeTimerTaskId={sprintTimer?.isRunning ? sprintTimer.taskId : null}
          timerLabel={activeTimerLabel}
          onClose={() => setSelectedTaskId(null)}
          onUpdateTask={handleUpdateTask}
          onCreateTask={handleCreateTask}
          onArchiveTask={(id) => handleArchiveTasks([id])}
          onSelectTask={(t) => setSelectedTaskId(t.id)}
          onToggleTimer={handleToggleTimer}
          onTimeLogged={async (t) => {
            await onProjectWorkSync?.(t.proyectoId, workTasks, workLists);
          }}
          onCommentsUpdated={async (t, latestComments) => {
            await onProjectWorkSync?.(t.proyectoId, workTasks, workLists, latestComments);
          }}
        />
      )}

      {/* TEMPLATE GALLERY MODAL */}
      {showTemplateModal && (
        <TemplateGalleryModal
          proyectos={proyectos}
          initialProyectoId={selectedProyectoId}
          customTemplates={customTemplates}
          teamMembers={teamMembers}
          onClose={() => setShowTemplateModal(false)}
          onApplied={async (createdLists, createdTasks, targetPid) => {
            const mergedLists = [...workLists, ...createdLists];
            const mergedTasks = [...workTasks, ...createdTasks];
            if (targetPid && targetPid !== selectedProyectoId) {
              onSelectProyectoId?.(targetPid);
            }
            if (createdLists[0]?.id) {
              setActiveListId(createdLists[0].id);
            }
            await onProjectWorkSync?.(targetPid, mergedTasks, mergedLists);
          }}
        />
      )}

      {/* RECURRENCES PANEL MODAL */}
      {showRecurrencesModal && (
        <RecurrencesPanelModal
          tasks={scopedTasks}
          lists={workLists}
          projectsById={projectsById}
          onClose={() => setShowRecurrencesModal(false)}
          onRecurrenceSpawned={async (nextInstance, sourceTask) => {
            const nextTasks = [
              ...workTasks.map((t) =>
                t.id === sourceTask.id ? { ...t, recurrenceSpawned: true } : t
              ),
              nextInstance
            ];
            await onProjectWorkSync?.(nextInstance.proyectoId, nextTasks, workLists);
          }}
        />
      )}

      {/* NEW TASK MODAL */}
      {showNewTaskModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <section className="w-full max-w-lg bg-[#0f1422] border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl">
            <header className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white">Nueva Tarea Operativa</h3>
              <button
                type="button"
                onClick={() => setShowNewTaskModal(false)}
                className="p-2 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <form onSubmit={handleSubmitNewTaskModal} className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400 block">Título de la Tarea *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newTaskForm.title}
                  onChange={(e) => setNewTaskForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Ej. Configurar formulario de contacto y Honeypot..."
                  className="w-full bg-[#080b11] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-slate-400 block">Descripción / Instrucciones</label>
                <textarea
                  rows={3}
                  value={newTaskForm.description}
                  onChange={(e) => setNewTaskForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Detalles técnicos, criterios de aceptación o enlaces de referencia..."
                  className="w-full bg-[#080b11] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-slate-400 block">Prioridad</label>
                  <select
                    value={newTaskForm.priority}
                    onChange={(e) => setNewTaskForm((p) => ({ ...p, priority: e.target.value }))}
                    className="w-full bg-[#080b11] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-200"
                  >
                    <option value="baja">Baja</option>
                    <option value="media">Media</option>
                    <option value="alta">Alta</option>
                    <option value="urgente">Urgente</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-slate-400 block">Fecha Límite</label>
                  <input
                    type="date"
                    value={newTaskForm.dueDate}
                    onChange={(e) => setNewTaskForm((p) => ({ ...p, dueDate: e.target.value }))}
                    className="w-full bg-[#080b11] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-200"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-slate-400 block">Horas Estimadas</label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={newTaskForm.estimatedHours}
                    onChange={(e) => setNewTaskForm((p) => ({ ...p, estimatedHours: e.target.value }))}
                    className="w-full bg-[#080b11] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-slate-400 block">Responsable (Equipo)</label>
                  <select
                    value={newTaskForm.assigneeId}
                    onChange={(e) => setNewTaskForm((p) => ({ ...p, assigneeId: e.target.value }))}
                    className="w-full bg-[#080b11] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-200"
                  >
                    <option value="">Sin asignar</option>
                    {teamMembers.map((m) => (
                      <option key={m.id} value={m.id}>{m.nombre || m.email}</option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-300 pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newTaskForm.clientVisible}
                    onChange={(e) => setNewTaskForm((p) => ({ ...p, clientVisible: e.target.checked }))}
                    className="rounded border-slate-600 bg-[#080b11]"
                  />
                  <span>Visible en Portal Cliente</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowNewTaskModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-xs text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold"
                >
                  Crear Tarea
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* NEW LIST MODAL */}
      {showNewListModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <section className="w-full max-w-md bg-[#0f1422] border border-slate-800 rounded-2xl p-6 space-y-4">
            <header className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white text-pretty">Nueva Lista de Trabajo</h3>
              <button
                type="button"
                onClick={() => setShowNewListModal(false)}
                className="p-2 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <form onSubmit={handleCreateList} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-mono text-slate-400 block">Nombre de Lista</label>
                <input
                  type="text"
                  required
                  value={newListForm.name}
                  onChange={(e) => setNewListForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Ej. Entregables Abril / Sprint 2"
                  className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono text-slate-400 block">Descripción</label>
                <textarea
                  rows={2}
                  value={newListForm.description}
                  onChange={(e) => setNewListForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full bg-[#080b11] border border-slate-800 rounded-lg p-2 text-xs text-slate-200"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono text-slate-400 block">Vista Predeterminada</label>
                <select
                  value={newListForm.defaultView}
                  onChange={(e) => setNewListForm((p) => ({ ...p, defaultView: e.target.value }))}
                  className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                >
                  <option value="list">Lista</option>
                  <option value="board">Tablero</option>
                  <option value="calendar">Calendario</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowNewListModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-xs text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold"
                >
                  Crear Lista
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

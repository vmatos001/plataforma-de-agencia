import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Maximize2,
  Minimize2,
  ArrowRight,
  Play,
  Square,
  Clock,
  Eye,
  EyeOff,
  Lock,
  AlertTriangle,
  Plus,
  Trash2,
  CheckSquare,
  BookOpen,
  MessageSquare,
  Send,
  Repeat,
  Tag,
  Check
} from 'lucide-react';
import { PRIORITIES, STATUS_CATEGORIES, TASK_TYPES } from '../../constants/workTemplates';
import { DEFAULT_AGENCY_PLAYBOOKS, PLAYBOOK_DOC_ID } from '../../constants/defaultAgencyPlaybooks';
import { auth } from '../../services/firebase';
import {
  addWorkCommentCloud,
  addWorkTimeEntryCloud,
  getAppStateCloud,
  subscribeWorkCommentsCloud,
  updateWorkCommentCloud
} from '../../services/firestoreSyncService';
import {
  getBlockingTasks,
  getTaskTrackedMinutes,
  getTodayISO,
  isTaskCompleted,
  toUiPriority
} from './workUtils';

export default function TaskDetailDrawer({
  task,
  list = null,
  project = null,
  allTasks = [],
  teamMembers = [],
  currentUser = null,
  activeTimerTaskId = null,
  timerLabel = '00:00',
  onClose,
  onUpdateTask,
  onCreateTask,
  onArchiveTask,
  onSelectTask,
  onToggleTimer,
  onTimeLogged,
  onCommentsUpdated
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [titleDraft, setTitleDraft] = useState(task?.title || '');
  const [descDraft, setDescDraft] = useState(task?.description || '');
  const [tagInput, setTagInput] = useState('');
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [checklistDraft, setChecklistDraft] = useState('');
  const [manualMinutes, setManualMinutes] = useState(30);
  const [manualNote, setManualNote] = useState('');
  const [savingTime, setSavingTime] = useState(false);

  // Comments state
  const [comments, setComments] = useState([]);
  const [commentTab, setCommentTab] = useState('internal'); // 'internal' | 'client'
  const [commentBody, setCommentBody] = useState('');
  const [commentAssigneeId, setCommentAssigneeId] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  // Playbook viewer state
  const [playbooks, setPlaybooks] = useState(DEFAULT_AGENCY_PLAYBOOKS);
  const [showPlaybookReader, setShowPlaybookReader] = useState(false);

  useEffect(() => {
    setTitleDraft(task?.title || '');
    setDescDraft(task?.description || '');
  }, [task?.id, task?.title, task?.description]);

  useEffect(() => {
    if (!task?.id) return undefined;
    const unsub = subscribeWorkCommentsCloud(task.id, (listData) => {
      setComments(listData);
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [task?.id]);

  useEffect(() => {
    let mounted = true;
    getAppStateCloud(PLAYBOOK_DOC_ID)
      .then((payload) => {
        if (!mounted || !payload) return;
        const docs = Array.isArray(payload) ? payload : payload.playbooks;
        if (Array.isArray(docs) && docs.length > 0) {
          setPlaybooks(docs);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const statusOptions = useMemo(() => {
    if (Array.isArray(list?.statuses) && list.statuses.length > 0) {
      return list.statuses.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }
    return Object.values(STATUS_CATEGORIES).map((c) => ({
      id: c.id,
      label: c.label,
      category: c.id,
      color: c.id === 'done' ? '#10b981' : c.id === 'active' ? '#f59e0b' : '#64748b'
    }));
  }, [list]);

  const currentStatusIdx = statusOptions.findIndex((s) => s.id === task?.statusId);
  const nextStatus =
    currentStatusIdx >= 0 && currentStatusIdx < statusOptions.length - 1
      ? statusOptions[currentStatusIdx + 1]
      : null;

  const subtasks = useMemo(
    () => (allTasks || []).filter((t) => t && t.archived !== true && t.parentTaskId === task?.id),
    [allTasks, task?.id]
  );

  const projectTasksCandidates = useMemo(
    () =>
      (allTasks || []).filter(
        (t) => t && t.archived !== true && t.id !== task?.id && t.proyectoId === task?.proyectoId
      ),
    [allTasks, task?.id, task?.proyectoId]
  );

  const blockingTasks = useMemo(() => getBlockingTasks(task, allTasks), [task, allTasks]);
  const linkedPlaybook = useMemo(
    () => playbooks.find((p) => p.slug === task?.linkedPlaybookSlug) || null,
    [playbooks, task?.linkedPlaybookSlug]
  );

  if (!task) return null;

  const trackedMins = getTaskTrackedMinutes(task);
  const isTimerRunning = activeTimerTaskId === task.id;
  const effectiveUserId = currentUser?.id || currentUser?.uid || 'agency-user';
  const effectiveUserName = currentUser?.nombre || currentUser?.name || 'Equipo Agencia';
  const matchedMember = teamMembers.find((m) => String(m.id) === String(effectiveUserId));
  const hourlyCost = Number(
    currentUser?.costoPorHora ?? matchedMember?.costoPorHora ?? 30
  );

  const handleSaveTitle = () => {
    const clean = titleDraft.trim();
    if (clean && clean !== task.title) {
      onUpdateTask?.(task, { title: clean });
    }
  };

  const handleSaveDesc = () => {
    if (descDraft !== (task.description || '')) {
      onUpdateTask?.(task, { description: descDraft });
    }
  };

  const handleToggleAssignee = (memberId) => {
    const curr = Array.isArray(task.assigneeIds) ? task.assigneeIds.map(String) : [];
    const next = curr.includes(String(memberId))
      ? curr.filter((x) => x !== String(memberId))
      : [...curr, String(memberId)];
    onUpdateTask?.(task, { assigneeIds: next });
  };

  const handleAddTag = () => {
    const clean = tagInput.trim();
    if (!clean) return;
    const curr = Array.isArray(task.tags) ? task.tags : [];
    if (!curr.includes(clean)) {
      onUpdateTask?.(task, { tags: [...curr, clean] });
    }
    setTagInput('');
  };

  const handleRemoveTag = (tg) => {
    const curr = Array.isArray(task.tags) ? task.tags : [];
    onUpdateTask?.(task, { tags: curr.filter((x) => x !== tg) });
  };

  const handleAddManualTime = async (e) => {
    e.preventDefault();
    const mins = Math.max(1, Math.round(Number(manualMinutes) || 0));
    if (mins <= 0) return;
    setSavingTime(true);
    try {
      const horas = Number((mins / 60).toFixed(2));
      const newTrackedMinutes = trackedMins + mins;
      const newLoggedHours = Number((newTrackedMinutes / 60).toFixed(2));

      const authUid = auth?.currentUser?.uid || String(effectiveUserId);
      await addWorkTimeEntryCloud({
        proyectoId: task.proyectoId,
        listId: task.listId,
        taskId: task.id,
        taskTitle: task.title,
        cliente: project?.cliente?.empresa || project?.nombre || 'Cliente de Agencia',
        userId: authUid,
        memberId: String(effectiveUserId),
        userName: effectiveUserName,
        responsable: effectiveUserName,
        minutes: mins,
        horas,
        costoPorHora: hourlyCost,
        costoHora: hourlyCost,
        hourlyCostSnapshot: hourlyCost,
        costoTotal: Number((horas * hourlyCost).toFixed(2)),
        moneda: 'USD',
        source: 'manual',
        note: manualNote.trim() || task.title,
        notes: manualNote.trim(),
        date: getTodayISO()
      });

      await onUpdateTask?.(task, {
        trackedMinutes: newTrackedMinutes,
        loggedHours: newLoggedHours
      });
      onTimeLogged?.(task, mins);
      setManualNote('');
    } finally {
      setSavingTime(false);
    }
  };

  const handleToggleDep = (depId) => {
    const curr = Array.isArray(task.dependsOnTaskIds) ? task.dependsOnTaskIds : [];
    const next = curr.includes(depId) ? curr.filter((x) => x !== depId) : [...curr, depId];
    onUpdateTask?.(task, { dependsOnTaskIds: next });
  };

  const handleAddSubtask = async () => {
    const clean = subtaskDraft.trim();
    if (!clean) return;
    await onCreateTask?.({
      title: clean,
      parentTaskId: task.id,
      listId: task.listId,
      proyectoId: task.proyectoId,
      clientVisible: false
    });
    setSubtaskDraft('');
  };

  const handleAddChecklistItem = () => {
    const clean = checklistDraft.trim();
    if (!clean) return;
    const curr = Array.isArray(task.checklist) ? task.checklist : [];
    onUpdateTask?.(task, {
      checklist: [...curr, { id: `chk-${Date.now()}`, text: clean, done: false }]
    });
    setChecklistDraft('');
  };

  const handleToggleChecklistItem = (itemId) => {
    const curr = Array.isArray(task.checklist) ? task.checklist : [];
    onUpdateTask?.(task, {
      checklist: curr.map((item) =>
        item.id === itemId ? { ...item, done: !item.done } : item
      )
    });
  };

  const handleDeleteChecklistItem = (itemId) => {
    const curr = Array.isArray(task.checklist) ? task.checklist : [];
    onUpdateTask?.(task, {
      checklist: curr.filter((item) => item.id !== itemId)
    });
  };

  const handleUpdateRecurrence = (patch) => {
    if (patch === null) {
      onUpdateTask?.(task, { recurrence: null });
      return;
    }
    const base = task.recurrence || {
      trigger: 'on_schedule',
      mode: 'create_new',
      frequency: 'monthly',
      dayOfMonth: 15,
      shiftWeekendTo: 'next_business_day',
      paused: false
    };
    onUpdateTask?.(task, { recurrence: { ...base, ...patch } });
  };

  const handleSendComment = async (e) => {
    e.preventDefault();
    const clean = commentBody.trim();
    if (!clean) return;
    setSendingComment(true);
    try {
      const assignedMember = teamMembers.find(
        (m) => String(m.id) === String(commentAssigneeId)
      );
      const isInternal = commentTab === 'internal';
      const authUid = auth?.currentUser?.uid || String(effectiveUserId);
      const created = await addWorkCommentCloud({
        taskId: task.id,
        proyectoId: task.proyectoId,
        listId: task.listId,
        authorId: authUid,
        authorMemberId: String(effectiveUserId),
        authorName: effectiveUserName,
        authorRole: currentUser?.rol || 'agency',
        isInternal,
        visibility: isInternal ? 'internal' : 'client',
        body: clean,
        assignedToId: assignedMember ? String(assignedMember.id) : null,
        assignedToName: assignedMember ? assignedMember.name : null,
        resolved: false
      });
      setCommentBody('');
      setCommentAssigneeId('');
      if (!isInternal && created) {
        onCommentsUpdated?.(task, [...comments, created]);
      }
    } finally {
      setSendingComment(false);
    }
  };

  const handleToggleResolveComment = async (comment) => {
    const updated = await updateWorkCommentCloud({
      ...comment,
      resolved: !comment.resolved
    });
    if (!comment.isInternal && updated) {
      onCommentsUpdated?.(
        task,
        comments.map((c) => (c.id === comment.id ? updated : c))
      );
    }
  };

  const filteredComments = comments.filter((c) =>
    commentTab === 'internal' ? c.isInternal === true : c.isInternal !== true
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex justify-end">
      <aside
        className={`bg-[#080b11] border-l border-slate-800 h-full flex flex-col overflow-hidden ${
          isExpanded ? 'w-full max-w-6xl mx-auto border-r' : 'w-full max-w-4xl'
        }`}
      >
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 bg-[#0c1017] border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400 min-w-0">
            <span className="text-orange-400 font-bold truncate">
              {project?.cliente?.empresa || project?.nombre || 'Proyecto'}
            </span>
            <span>&gt;</span>
            <span className="truncate">{list?.name || 'Lista'}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              className="p-2 rounded-lg bg-[#0f1422] border border-slate-800 hover:border-slate-700 text-slate-300"
              title={isExpanded ? 'Modo panel lateral' : 'Expandir a modal amplio'}
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={async () => {
                await onArchiveTask?.(task.id);
                onClose?.();
              }}
              className="p-2 rounded-lg bg-[#0f1422] border border-slate-800 hover:border-rose-500/60 text-slate-400 hover:text-rose-400"
              title="Archivar tarea"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#0f1422] border border-slate-800 hover:border-slate-700 text-slate-300"
              title="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* 2-Pane Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
          {/* LEFT PANE (3 cols) */}
          <div className="lg:col-span-3 p-6 space-y-6 overflow-y-auto">
            {/* Title + Status + Next Status */}
            <div className="space-y-4">
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={handleSaveTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSaveTitle();
                  }
                }}
                className="w-full bg-transparent border border-transparent focus:border-slate-700 focus:bg-[#0c1017] rounded-xl px-2 py-2 text-lg font-bold text-slate-100 focus:outline-none"
              />

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={task.statusId || statusOptions[0]?.id || 'backlog'}
                  onChange={(e) => {
                    const st = statusOptions.find((s) => s.id === e.target.value);
                    onUpdateTask?.(task, {
                      statusId: e.target.value,
                      statusCategory: st?.category || task.statusCategory || 'active'
                    });
                  }}
                  className="px-4 py-2 rounded-lg bg-[#0c1017] border border-slate-700 text-xs font-bold text-slate-100 focus:outline-none focus:border-orange-500"
                >
                  {statusOptions.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.label}
                    </option>
                  ))}
                </select>

                {nextStatus && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTask?.(task, {
                        statusId: nextStatus.id,
                        statusCategory: nextStatus.category
                      })
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold leading-none"
                  >
                    <span>Avanzar a {nextStatus.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                <select
                  value={task.type || 'task'}
                  onChange={(e) => onUpdateTask?.(task, { type: e.target.value })}
                  className="px-2 py-2 rounded-lg bg-[#0c1017] border border-slate-800 text-xs text-slate-300"
                >
                  {TASK_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => onUpdateTask?.(task, { clientVisible: !task.clientVisible })}
                  className={`inline-flex items-center gap-2 px-2 py-2 rounded-lg border text-xs font-semibold leading-none ${
                    task.clientVisible
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#0c1017] border-slate-800 text-slate-400'
                  }`}
                >
                  {task.clientVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{task.clientVisible ? 'Visible para Cliente' : 'Solo Equipo'}</span>
                </button>
              </div>
            </div>

            {/* Dependency Warning Banner */}
            {blockingTasks.length > 0 && (
              <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/40 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <div className="space-y-2 text-xs text-rose-200">
                  <p className="font-bold">Tarea bloqueada por dependencias pendientes:</p>
                  <ul className="space-y-2">
                    {blockingTasks.map((b) => (
                      <li key={b.id} className="font-mono text-[11px]">
                        • {b.title}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Metadata Grid */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-[#0c1017] border border-slate-800">
              {/* Assignees */}
              <div className="md:col-span-2 space-y-2">
                <span className="text-[11px] font-mono uppercase text-slate-400 block">
                  Responsables Asignados
                </span>
                <div className="flex flex-wrap gap-2">
                  {teamMembers.map((m) => {
                    const selected = (task.assigneeIds || []).map(String).includes(String(m.id));
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleToggleAssignee(m.id)}
                        className={`inline-flex items-center gap-2 px-2 py-2 rounded-lg border text-xs leading-none ${
                          selected
                            ? 'bg-orange-600/20 border-orange-500 text-orange-200 font-semibold'
                            : 'bg-[#080b11] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3 text-orange-400" />}
                        <span>{m.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Start Date */}
              <div className="space-y-2">
                <label className="text-[11px] font-mono uppercase text-slate-400 block">
                  Fecha Inicio
                </label>
                <input
                  type="date"
                  value={task.startDate ? String(task.startDate).slice(0, 10) : ''}
                  onChange={(e) => onUpdateTask?.(task, { startDate: e.target.value || null })}
                  className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs font-mono text-slate-200"
                />
              </div>

              {/* Due Date */}
              <div className="space-y-2">
                <label className="text-[11px] font-mono uppercase text-slate-400 block">
                  Fecha Límite
                </label>
                <input
                  type="date"
                  value={task.dueDate ? String(task.dueDate).slice(0, 10) : ''}
                  onChange={(e) => onUpdateTask?.(task, { dueDate: e.target.value || null })}
                  className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs font-mono text-slate-200"
                />
              </div>

              {/* Priority */}
              <div className="space-y-2">
                <label className="text-[11px] font-mono uppercase text-slate-400 block">
                  Prioridad
                </label>
                <select
                  value={toUiPriority(task.priority)}
                  onChange={(e) => onUpdateTask?.(task, { priority: e.target.value })}
                  className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Estimated Hours */}
              <div className="space-y-2">
                <label className="text-[11px] font-mono uppercase text-slate-400 block">
                  Horas Estimadas
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={Number(task.estimatedHours || 0)}
                  onChange={(e) =>
                    onUpdateTask?.(task, { estimatedHours: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs font-mono text-slate-200"
                />
              </div>

              {/* Time Tracking + Manual Entry */}
              <div className="md:col-span-2 p-4 rounded-xl bg-[#080b11] border border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <Clock className="w-4 h-4 text-emerald-400" />
                    <span className="font-bold text-slate-200">
                      Tiempo Registrado: {trackedMins} min ({(trackedMins / 60).toFixed(2)}h)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleTimer?.(task)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold leading-none ${
                      isTimerRunning
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {isTimerRunning ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>Detener & Guardar ({timerLabel})</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Iniciar Cronómetro</span>
                      </>
                    )}
                  </button>
                </div>

                <form onSubmit={handleAddManualTime} className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="1440"
                    value={manualMinutes}
                    onChange={(e) => setManualMinutes(e.target.value)}
                    className="w-24 bg-[#0c1017] border border-slate-800 rounded-lg px-2 py-2 text-xs font-mono text-slate-200"
                    aria-label="Minutos manuales"
                  />
                  <span className="text-xs font-mono text-slate-400">min</span>
                  <input
                    type="text"
                    placeholder="Detalle del trabajo realizado..."
                    value={manualNote}
                    onChange={(e) => setManualNote(e.target.value)}
                    className="flex-1 min-w-[160px] bg-[#0c1017] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                  />
                  <button
                    type="submit"
                    disabled={savingTime}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-100 leading-none"
                  >
                    {savingTime ? 'Guardando...' : '+ Registrar Tiempo'}
                  </button>
                </form>
              </div>

              {/* Tags */}
              <div className="md:col-span-2 space-y-2">
                <span className="text-[11px] font-mono uppercase text-slate-400 flex items-center gap-2">
                  <Tag className="w-3.5 h-3.5" />
                  <span>Etiquetas</span>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {(task.tags || []).map((tg) => (
                    <span
                      key={tg}
                      className="inline-flex items-center gap-2 px-2 py-2 rounded-lg bg-[#080b11] border border-slate-700 text-xs text-slate-200 leading-none"
                    >
                      <span>{tg}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tg)}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    placeholder="Añadir tag + Enter"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    className="bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200 w-40"
                  />
                </div>
              </div>

              {/* Linked Playbook / SOP */}
              <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <BookOpen className="w-4 h-4 text-orange-400 shrink-0" />
                  <select
                    value={task.linkedPlaybookSlug || ''}
                    onChange={(e) =>
                      onUpdateTask?.(task, { linkedPlaybookSlug: e.target.value || null })
                    }
                    className="flex-1 bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                  >
                    <option value="">Vincular Playbook / SOP...</option>
                    {playbooks.map((pb) => (
                      <option key={pb.slug} value={pb.slug}>
                        {pb.titulo}
                      </option>
                    ))}
                  </select>
                </div>
                {linkedPlaybook && (
                  <button
                    type="button"
                    onClick={() => setShowPlaybookReader((v) => !v)}
                    className="px-4 py-2 rounded-lg bg-orange-600/20 border border-orange-500/40 text-orange-300 text-xs font-bold leading-none"
                  >
                    {showPlaybookReader ? 'Ocultar SOP' : 'Ver Playbook / SOP'}
                  </button>
                )}
              </div>

              {showPlaybookReader && linkedPlaybook && (
                <div className="md:col-span-2 p-4 rounded-xl bg-[#080b11] border border-orange-500/30 space-y-2 max-h-64 overflow-y-auto">
                  <h4 className="text-xs font-bold text-orange-300">{linkedPlaybook.titulo}</h4>
                  <pre className="text-xs text-slate-300 whitespace-pre-wrap font-sans max-w-prose">
                    {linkedPlaybook.contenidoMarkdown}
                  </pre>
                </div>
              )}
            </section>

            {/* Description */}
            <section className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 text-pretty">
                Descripción & Criterios
              </h3>
              <textarea
                rows={4}
                value={descDraft}
                onChange={(e) => setDescDraft(e.target.value)}
                onBlur={handleSaveDesc}
                placeholder="Detalles de ejecución, enlaces o criterios de aceptación..."
                className="w-full max-w-prose bg-[#0c1017] border border-slate-800 rounded-xl p-4 text-xs text-slate-200 focus:outline-none focus:border-orange-500 leading-relaxed"
              />
            </section>

            {/* Custom Fields */}
            {Array.isArray(list?.customFields) && list.customFields.length > 0 && (
              <section className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 text-pretty">
                  Campos Personalizados
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {list.customFields.map((cf) => {
                    const val = task.customFieldValues?.[cf.id] ?? '';
                    const setVal = (nextVal) =>
                      onUpdateTask?.(task, {
                        customFieldValues: { ...(task.customFieldValues || {}), [cf.id]: nextVal }
                      });
                    return (
                      <div key={cf.id} className="space-y-2">
                        <label className="text-[11px] font-mono text-slate-400 block">
                          {cf.label}
                        </label>
                        {cf.type === 'select' && Array.isArray(cf.options) ? (
                          <select
                            value={val}
                            onChange={(e) => setVal(e.target.value)}
                            className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                          >
                            <option value="">Seleccionar...</option>
                            {cf.options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={cf.type === 'currency' ? 'number' : cf.type === 'url' ? 'url' : 'text'}
                            value={val}
                            onChange={(e) => setVal(e.target.value)}
                            className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Recurrence Editor */}
            <section className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2 text-pretty">
                  <Repeat className="w-4 h-4 text-orange-400" />
                  <span>Recurrencia Automática</span>
                </h3>
                {task.recurrence ? (
                  <button
                    type="button"
                    onClick={() => handleUpdateRecurrence(null)}
                    className="px-2 py-2 rounded-lg bg-slate-800 text-xs text-rose-300 leading-none"
                  >
                    Quitar Recurrencia
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleUpdateRecurrence({ frequency: 'monthly' })}
                    className="px-2 py-2 rounded-lg bg-orange-600 text-xs font-bold text-white leading-none"
                  >
                    Activar Recurrencia
                  </button>
                )}
              </div>

              {task.recurrence && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-[11px] font-mono text-slate-400 block">Frecuencia</label>
                    <select
                      value={task.recurrence.frequency || 'monthly'}
                      onChange={(e) => handleUpdateRecurrence({ frequency: e.target.value })}
                      className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                    >
                      <option value="weekly">Semanal</option>
                      <option value="biweekly">Quincenal</option>
                      <option value="monthly">Mensual</option>
                      <option value="yearly">Anual</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-mono text-slate-400 block">Disparador</label>
                    <select
                      value={task.recurrence.trigger || 'on_schedule'}
                      onChange={(e) => handleUpdateRecurrence({ trigger: e.target.value })}
                      className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                    >
                      <option value="on_schedule">Por Fecha Programada</option>
                      <option value="on_complete">Al Completar</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-mono text-slate-400 block">Fines de Semana</label>
                    <select
                      value={task.recurrence.shiftWeekendTo || 'next_business_day'}
                      onChange={(e) => handleUpdateRecurrence({ shiftWeekendTo: e.target.value })}
                      className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                    >
                      <option value="next_business_day">Siguiente Día Hábil</option>
                      <option value="prev_business_day">Día Hábil Anterior</option>
                      <option value="none">Sin Ajuste</option>
                    </select>
                  </div>
                </div>
              )}
            </section>

            {/* Dependencies (waiting_on) */}
            <section className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2 text-pretty">
                <Lock className="w-4 h-4 text-rose-400" />
                <span>Dependencias (Esperando a...)</span>
              </h3>
              <div className="max-h-40 overflow-y-auto space-y-2">
                {projectTasksCandidates.map((cand) => {
                  const checked = (task.dependsOnTaskIds || []).includes(cand.id);
                  return (
                    <label
                      key={cand.id}
                      className="flex items-center gap-2 px-2 py-2 rounded-lg bg-[#080b11] border border-slate-800 text-xs text-slate-200 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleDep(cand.id)}
                        className="w-4 h-4 accent-orange-500"
                      />
                      <span className="truncate">{cand.title}</span>
                    </label>
                  );
                })}
                {projectTasksCandidates.length === 0 && (
                  <p className="text-xs text-slate-500">No hay otras tareas en este proyecto.</p>
                )}
              </div>
            </section>

            {/* Subtasks */}
            {!task.parentTaskId && (
              <section className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 text-pretty">
                  Subtareas ({subtasks.filter(isTaskCompleted).length}/{subtasks.length})
                </h3>
                <div className="space-y-2">
                  {subtasks.map((sub) => {
                    const done = isTaskCompleted(sub);
                    return (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between gap-2 px-2 py-2 rounded-lg bg-[#080b11] border border-slate-800"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={done}
                            onChange={() =>
                              onUpdateTask?.(sub, {
                                statusId: done ? 'backlog' : 'completado',
                                statusCategory: done ? 'not_started' : 'done'
                              })
                            }
                            className="w-4 h-4 accent-emerald-500"
                          />
                          <button
                            type="button"
                            onClick={() => onSelectTask?.(sub)}
                            className={`text-xs text-left truncate hover:text-orange-400 ${
                              done ? 'line-through text-slate-500' : 'text-slate-200'
                            }`}
                          >
                            {sub.title}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Nueva subtarea..."
                      value={subtaskDraft}
                      onChange={(e) => setSubtaskDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSubtask();
                        }
                      }}
                      className="flex-1 bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                    />
                    <button
                      type="button"
                      onClick={handleAddSubtask}
                      className="px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-bold leading-none"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Checklists */}
            <section className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2 text-pretty">
                <CheckSquare className="w-4 h-4 text-emerald-400" />
                <span>Checklist</span>
              </h3>
              <div className="space-y-2">
                {(task.checklist || []).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 px-2 py-2 rounded-lg bg-[#080b11] border border-slate-800"
                  >
                    <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={Boolean(item.done)}
                        onChange={() => handleToggleChecklistItem(item.id)}
                        className="w-4 h-4 accent-emerald-500 shrink-0"
                      />
                      <span className={item.done ? 'line-through text-slate-500' : ''}>
                        {item.text}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleDeleteChecklistItem(item.id)}
                      className="text-slate-500 hover:text-rose-400 p-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Añadir ítem de checklist..."
                    value={checklistDraft}
                    onChange={(e) => setChecklistDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddChecklistItem();
                      }
                    }}
                    className="flex-1 bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                  />
                  <button
                    type="button"
                    onClick={handleAddChecklistItem}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 leading-none"
                  >
                    Añadir
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT PANE: Activity & Comments (2 cols) */}
          <div className="lg:col-span-2 p-6 flex flex-col justify-between bg-[#0c1017] gap-4">
            <div className="space-y-4 flex-1 overflow-y-auto">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2 text-pretty">
                  <MessageSquare className="w-4 h-4 text-orange-400" />
                  <span>Actividad & Comentarios</span>
                </h3>
              </div>

              {/* Explicit Channel Tabs */}
              <nav className="grid grid-cols-2 gap-2 p-2 rounded-xl bg-[#080b11] border border-slate-800">
                <button
                  type="button"
                  onClick={() => setCommentTab('internal')}
                  className={`px-2 py-2 rounded-lg text-xs font-bold leading-none transition-colors ${
                    commentTab === 'internal'
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Nota Interna (solo equipo)
                </button>
                <button
                  type="button"
                  onClick={() => setCommentTab('client')}
                  className={`px-2 py-2 rounded-lg text-xs font-bold leading-none transition-colors ${
                    commentTab === 'client'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Comentario Cliente (visible en portal)
                </button>
              </nav>

              <p className="text-[11px] text-slate-400 max-w-prose">
                {commentTab === 'internal'
                  ? 'Las notas internas nunca se muestran en el Portal del Cliente.'
                  : 'Estos comentarios son visibles para el cliente en su portal en tiempo real.'}
              </p>

              {/* Stream */}
              <div className="space-y-2">
                {filteredComments.map((c) => (
                  <article
                    key={c.id}
                    className={`p-4 rounded-xl border space-y-2 ${
                      c.resolved
                        ? 'bg-[#080b11] border-slate-800 opacity-70'
                        : c.isInternal
                        ? 'bg-[#0f1422] border-amber-500/30'
                        : 'bg-[#0f1422] border-emerald-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-200">{c.authorName || 'Equipo'}</span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {c.createdAt ? String(c.createdAt).slice(0, 16).replace('T', ' ') : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 whitespace-pre-wrap max-w-prose">
                      {c.body}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                      {c.assignedToName ? (
                        <span className="px-2 py-2 rounded bg-slate-800 text-[10px] font-mono text-orange-300 leading-none">
                          @{c.assignedToName}
                        </span>
                      ) : (
                        <span />
                      )}
                      <label className="inline-flex items-center gap-2 text-[11px] text-slate-400 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(c.resolved)}
                          onChange={() => handleToggleResolveComment(c)}
                          className="w-4 h-4 accent-emerald-500"
                        />
                        <span>{c.resolved ? 'Resuelto' : 'Resolver'}</span>
                      </label>
                    </div>
                  </article>
                ))}
                {filteredComments.length === 0 && (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    Sin mensajes en este canal todavía.
                  </p>
                )}
              </div>
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSendComment}
              className="p-4 rounded-xl bg-[#080b11] border border-slate-800 space-y-2 shrink-0"
            >
              <textarea
                rows={3}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder={
                  commentTab === 'internal'
                    ? 'Escribir nota interna del equipo...'
                    : 'Escribir actualización visible al cliente...'
                }
                className="w-full bg-[#0c1017] border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <select
                  value={commentAssigneeId}
                  onChange={(e) => setCommentAssigneeId(e.target.value)}
                  className="bg-[#0c1017] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-300"
                >
                  <option value="">@asignar comentario...</option>
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      @{m.name}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  disabled={sendingComment || !commentBody.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white text-xs font-bold leading-none"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sendingComment ? 'Enviando...' : 'Publicar'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </aside>
    </div>
  );
}

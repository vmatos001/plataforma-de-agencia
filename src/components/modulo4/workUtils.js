import { PRIORITIES, STATUS_CATEGORIES, TASK_TYPES } from '../../constants/workTemplates';

const SPANISH_TO_RULE_PRIORITY = {
  urgente: 'urgent',
  alta: 'high',
  media: 'normal',
  baja: 'low',
  urgent: 'urgent',
  high: 'high',
  normal: 'normal',
  low: 'low',
  none: 'none'
};

const RULE_TO_SPANISH_PRIORITY = {
  urgent: 'urgente',
  high: 'alta',
  normal: 'media',
  low: 'baja',
  none: 'baja',
  urgente: 'urgente',
  alta: 'alta',
  media: 'media',
  baja: 'baja'
};

export function toRulePriority(priority = 'media') {
  return SPANISH_TO_RULE_PRIORITY[String(priority || '').toLowerCase().trim()] || 'normal';
}

export function toUiPriority(priority = 'media') {
  return RULE_TO_SPANISH_PRIORITY[String(priority || '').toLowerCase().trim()] || 'media';
}

export const PRIORITY_MAP = {
  ...Object.fromEntries(PRIORITIES.map((p) => [p.id, p])),
  urgent: PRIORITIES[0],
  high: PRIORITIES[1],
  normal: PRIORITIES[2],
  low: PRIORITIES[3],
  none: { id: 'none', label: 'Sin prioridad', color: '#64748b', order: 4 }
};
export const TASK_TYPE_MAP = Object.fromEntries(TASK_TYPES.map((t) => [t.id, t]));

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isTaskCompleted(task) {
  return task?.statusCategory === 'done' || task?.statusCategory === 'closed';
}

export function isTaskOverdue(task, todayISO = getTodayISO()) {
  if (!task || !task.dueDate || isTaskCompleted(task)) return false;
  return String(task.dueDate).slice(0, 10) < todayISO;
}

export function isWaitingClientTask(task, listsById = new Map()) {
  if (!task || isTaskCompleted(task)) return false;
  const sid = String(task.statusId || '').toLowerCase();
  if (sid.includes('cliente') || sid.includes('aprobacion') || sid.includes('waiting')) return true;
  const list = listsById.get(task.listId);
  const st = list?.statuses?.find((s) => s.id === task.statusId);
  const label = String(st?.label || '').toLowerCase();
  if (label.includes('cliente') || label.includes('aprobación') || label.includes('aprobacion')) return true;
  if (Array.isArray(task.tags) && task.tags.some((tg) => String(tg).toLowerCase().includes('cliente'))) {
    return true;
  }
  return false;
}

export function formatShortDate(isoDate) {
  if (!isoDate) return 'Sin fecha';
  const clean = String(isoDate).slice(0, 10);
  const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return clean;
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const mIdx = Math.max(0, Math.min(11, Number(match[2]) - 1));
  return `${Number(match[3])} ${months[mIdx]}`;
}

export function getTaskTrackedMinutes(task) {
  if (!task) return 0;
  if (task.trackedMinutes !== undefined && task.trackedMinutes !== null) {
    return Math.max(0, Math.round(Number(task.trackedMinutes) || 0));
  }
  return Math.max(0, Math.round((Number(task.loggedHours) || 0) * 60));
}

export function formatMinutesAsHours(minutes) {
  const mins = Math.max(0, Number(minutes) || 0);
  const hrs = mins / 60;
  return `${hrs.toFixed(1)}h`;
}

export function getTaskChecklistStats(task) {
  const list = Array.isArray(task?.checklist) ? task.checklist : [];
  const done = list.filter((item) => Boolean(item?.done)).length;
  return { total: list.length, done };
}

export function getBlockingTasks(task, allTasks = []) {
  if (!task || !Array.isArray(task.dependsOnTaskIds) || task.dependsOnTaskIds.length === 0) {
    return [];
  }
  const byId = new Map((allTasks || []).map((t) => [t.id, t]));
  return task.dependsOnTaskIds
    .map((depId) => byId.get(depId))
    .filter((dep) => dep && dep.archived !== true && !isTaskCompleted(dep));
}

export function resolveTaskStatusMeta(task, listsById = new Map()) {
  const list = listsById.get(task?.listId);
  const matched = list?.statuses?.find((s) => s.id === task?.statusId);
  if (matched) return matched;
  const cat = STATUS_CATEGORIES[task?.statusCategory] || STATUS_CATEGORIES.not_started;
  return {
    id: task?.statusId || cat.id,
    label: cat.label,
    category: cat.id,
    color: cat.id === 'done' ? '#10b981' : cat.id === 'active' ? '#f59e0b' : '#64748b'
  };
}

export function normalizeTeamMembers(usersList = [], cloudMembers = [], currentUser = null) {
  const map = new Map();
  const addRaw = (raw) => {
    if (!raw) return;
    const id = String(raw.id || raw.uid || raw.email || '').trim();
    if (!id) return;
    const existing = map.get(id) || {};
    const name = raw.name || raw.nombre || existing.name || 'Colaborador';
    const role = raw.role || raw.rol || existing.role || 'member';
    const capacity = Number(raw.capacidadSemanalHoras ?? raw.capacityHoursPerWeek ?? raw.weeklyCapacityHours ?? existing.capacityHoursPerWeek ?? 40);
    const costoPorHora = Number(raw.costoPorHora ?? raw.costoHora ?? raw.hourlyCost ?? existing.costoPorHora ?? 30);
    map.set(id, {
      ...existing,
      ...raw,
      id,
      name,
      nombre: name,
      role,
      rol: role,
      capacityHoursPerWeek: capacity > 0 ? capacity : 40,
      capacidadSemanalHoras: capacity > 0 ? capacity : 40,
      costoPorHora: costoPorHora >= 0 ? costoPorHora : 30
    });
  };

  (Array.isArray(usersList) ? usersList : []).forEach(addRaw);
  (Array.isArray(cloudMembers) ? cloudMembers : []).forEach(addRaw);
  if (currentUser) addRaw(currentUser);

  if (map.size === 0) {
    addRaw({
      id: 'agency-lead',
      name: 'Equipo Agencia',
      role: 'admin',
      capacityHoursPerWeek: 40,
      costoPorHora: 30
    });
  }
  return Array.from(map.values());
}

export function getInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EQ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getAllTaskTags(tasks = []) {
  const set = new Set();
  for (const t of tasks || []) {
    if (Array.isArray(t?.tags)) {
      t.tags.forEach((tg) => {
        const clean = String(tg || '').trim();
        if (clean) set.add(clean);
      });
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function filterWorkTasks(tasks = [], filters = {}, listsById = new Map()) {
  const todayISO = getTodayISO();
  const q = String(filters.search || '').trim().toLowerCase();
  const assignee = filters.assigneeId || 'all';
  const priority = filters.priority || 'all';
  const statusCategory = filters.statusCategory || 'all';
  const tag = filters.tag || 'all';
  const onlyOverdue = Boolean(filters.onlyOverdue);
  const onlyClientVisible = Boolean(filters.onlyClientVisible);

  return (tasks || []).filter((task) => {
    if (!task || task.archived === true) return false;
    if (q) {
      const hay = `${task.title || ''} ${task.description || ''} ${(task.tags || []).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (assignee !== 'all') {
      if (assignee === 'unassigned') {
        if (Array.isArray(task.assigneeIds) && task.assigneeIds.length > 0) return false;
      } else if (!Array.isArray(task.assigneeIds) || !task.assigneeIds.map(String).includes(String(assignee))) {
        return false;
      }
    }
    if (priority !== 'all' && toUiPriority(task.priority) !== toUiPriority(priority)) return false;
    if (statusCategory !== 'all') {
      const stMeta = resolveTaskStatusMeta(task, listsById);
      if (stMeta.category !== statusCategory) return false;
    }
    if (tag !== 'all') {
      if (!Array.isArray(task.tags) || !task.tags.includes(tag)) return false;
    }
    if (onlyOverdue && !isTaskOverdue(task, todayISO)) return false;
    if (onlyClientVisible && task.clientVisible !== true) return false;
    return true;
  });
}

export function computeWorkKpis(tasks = [], listsById = new Map()) {
  const todayISO = getTodayISO();
  const active = (tasks || []).filter((t) => t && t.archived !== true && !t.parentTaskId);
  const total = active.length;
  let inProgress = 0;
  let overdue = 0;
  let waitingClient = 0;
  let completed = 0;

  for (const t of active) {
    if (isTaskCompleted(t)) {
      completed += 1;
    } else {
      if (t.statusCategory === 'active') inProgress += 1;
      if (isTaskOverdue(t, todayISO)) overdue += 1;
      if (isWaitingClientTask(t, listsById)) waitingClient += 1;
    }
  }

  const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, inProgress, overdue, waitingClient, completed, progressPercent };
}

export function extractRolePlaceholders(templates = []) {
  const roles = new Set();
  for (const tpl of templates || []) {
    for (const t of tpl?.tasks || []) {
      if (t?.defaultRole) roles.add(String(t.defaultRole));
    }
  }
  return Array.from(roles);
}

export const ROLE_LABELS = {
  dev: 'Desarrollador / Tech Lead',
  seo: 'Especialista SEO & GEO',
  social: 'Social Media & Copy',
  design: 'Diseño Gráfico / Video',
  media_buyer: 'Media Buyer (Ads)',
  accountant: 'Contador / Fiscalista',
  partner: 'Socio / Director',
  lead: 'Líder de Proyecto',
  specialist: 'Especialista Operativo'
};

export function getMondayOfWeekISO(offsetWeeks = 0) {
  const now = new Date();
  const utc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dow = utc.getUTCDay();
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  utc.setUTCDate(utc.getUTCDate() + diffToMonday + offsetWeeks * 7);
  return utc.toISOString().slice(0, 10);
}

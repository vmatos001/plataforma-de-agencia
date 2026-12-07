/**
 * Motor Determinístico de Trabajo, Recurrencias, Calendario Fiscal y Proyecciones
 * Cero dependencias de React o Firebase runtime: 100% puro y testeable en Node.
 */

import { PLAYBOOK_12_FASES_CANONICAL, SYSTEM_WORK_TEMPLATES } from '../constants/workTemplates.js';

const SPANISH_SHORT_MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const SPANISH_FULL_MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const INTERNAL_FIELDS_TO_STRIP = [
  'internalNotes',
  'costRate',
  'hourlyCost',
  'internalCost',
  'margin',
  'profitMargin',
  'assigneeCosts',
  'privateMetadata',
  'budgetCost',
  'costPerHour'
];

function toUTCDate(input = new Date()) {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return new Date(Date.UTC(2026, 0, 1));
    return new Date(Date.UTC(input.getUTCFullYear(), input.getUTCMonth(), input.getUTCDate()));
  }
  if (typeof input === 'string') {
    const trimmed = input.trim();
    const dateOnlyMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnlyMatch) {
      const y = Number(dateOnlyMatch[1]);
      const m = Number(dateOnlyMatch[2]) - 1;
      const d = Number(dateOnlyMatch[3]);
      return new Date(Date.UTC(y, m, d));
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
    }
  }
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function toISODate(date) {
  const d = toUTCDate(date);
  return d.toISOString().slice(0, 10);
}

function addDaysUTC(date, days) {
  const d = toUTCDate(date);
  d.setUTCDate(d.getUTCDate() + Number(days || 0));
  return d;
}

function getDaysInMonthUTC(year, monthIndex) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function addMonthsClampedUTC(date, months) {
  const d = toUTCDate(date);
  const targetMonthTotal = d.getUTCFullYear() * 12 + d.getUTCMonth() + Number(months || 0);
  const targetYear = Math.floor(targetMonthTotal / 12);
  const targetMonth = ((targetMonthTotal % 12) + 12) % 12;
  const maxDay = getDaysInMonthUTC(targetYear, targetMonth);
  const day = Math.min(d.getUTCDate(), maxDay);
  return new Date(Date.UTC(targetYear, targetMonth, day));
}

function slugToken(value = '') {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/**
 * Ajusta una fecha al día hábil anterior o siguiente si cae en sábado o domingo.
 *
 * @param {Date|string} date
 * @param {'next_business_day'|'prev_business_day'|'none'} rule
 * @returns {Date}
 */
export function shiftToBusinessDay(date, rule = 'next_business_day') {
  const d = toUTCDate(date);
  if (!rule || rule === 'none') return d;

  const dow = d.getUTCDay(); // 0 = Domingo, 6 = Sábado
  if (dow !== 0 && dow !== 6) return d;

  if (rule === 'next_business_day') {
    const delta = dow === 6 ? 2 : 1;
    return addDaysUTC(d, delta);
  }
  if (rule === 'prev_business_day') {
    const delta = dow === 6 ? -1 : -2;
    return addDaysUTC(d, delta);
  }
  return d;
}

/**
 * Calcula la fecha del N-ésimo día hábil (Lunes-Viernes) de un mes dado.
 *
 * @param {number} year - Ej. 2026
 * @param {number} monthIndex - Índice de mes base 0 (0 = Enero, 11 = Diciembre)
 * @param {number} n - 1-based (Ej. 3 = 3er día hábil)
 * @returns {Date}
 */
export function computeNthBusinessDay(year, monthIndex, n) {
  const targetN = Math.max(1, Number(n) || 1);
  const totalDays = getDaysInMonthUTC(year, monthIndex);
  let count = 0;
  let lastBusinessDate = new Date(Date.UTC(year, monthIndex, 1));

  for (let day = 1; day <= totalDays; day += 1) {
    const candidate = new Date(Date.UTC(year, monthIndex, day));
    const dow = candidate.getUTCDay();
    if (dow >= 1 && dow <= 5) {
      count += 1;
      lastBusinessDate = candidate;
      if (count === targetN) {
        return candidate;
      }
    }
  }
  return lastBusinessDate;
}

/**
 * Calcula la fecha de vencimiento a partir de una regla declarativa y una fecha de referencia.
 *
 * @param {object} dueRule
 * @param {Date|string} referenceDate
 * @returns {Date}
 */
export function computeDueDateFromRule(dueRule = {}, referenceDate = new Date()) {
  const ref = toUTCDate(referenceDate);
  if (!dueRule || typeof dueRule !== 'object') return ref;

  const shiftRule = dueRule.shiftWeekendTo || 'none';

  switch (dueRule.type) {
    case 'relative_days': {
      const target = addDaysUTC(ref, Number(dueRule.offsetDays) || 0);
      return shiftToBusinessDay(target, shiftRule);
    }

    case 'monthly_day': {
      const year = ref.getUTCFullYear();
      const monthIndex = ref.getUTCMonth();
      const maxDay = getDaysInMonthUTC(year, monthIndex);
      const day = Math.min(Math.max(1, Number(dueRule.day) || 1), maxDay);
      const target = new Date(Date.UTC(year, monthIndex, day));
      return shiftToBusinessDay(target, shiftRule);
    }

    case 'monthly_nth_business_day': {
      const year = ref.getUTCFullYear();
      const monthIndex = ref.getUTCMonth();
      return computeNthBusinessDay(year, monthIndex, Number(dueRule.nth) || 1);
    }

    case 'weekly_day': {
      const targetDow = ((Number(dueRule.dayOfWeek) || 1) % 7 + 7) % 7;
      const currentDow = ref.getUTCDay();
      let diff = targetDow - currentDow;
      if (diff < 0) diff += 7;
      return addDaysUTC(ref, diff);
    }

    case 'fixed_date': {
      return shiftToBusinessDay(toUTCDate(dueRule.date || ref), shiftRule);
    }

    default:
      return shiftToBusinessDay(ref, shiftRule);
  }
}

/**
 * Formatea tokens de período en cadenas de plantilla (ej. {{period:MMM YYYY}} -> "Dic 2026").
 *
 * @param {string} templateStr
 * @param {Date|string} date
 * @returns {string}
 */
export function formatPeriodTokens(templateStr = '', date = new Date()) {
  if (typeof templateStr !== 'string' || !templateStr) return '';
  const d = toUTCDate(date);
  const year = String(d.getUTCFullYear());
  const monthIdx = d.getUTCMonth();
  const shortMonth = SPANISH_SHORT_MONTHS[monthIdx];
  const fullMonth = SPANISH_FULL_MONTHS[monthIdx];
  const mm = String(monthIdx + 1).padStart(2, '0');

  return templateStr
    .replace(/\{\{period:MMM YYYY\}\}/g, `${shortMonth} ${year}`)
    .replace(/\{\{period:MMMM YYYY\}\}/g, `${fullMonth} ${year}`)
    .replace(/\{\{period:MM\/YYYY\}\}/g, `${mm}/${year}`)
    .replace(/\{\{period:YYYY\}\}/g, year);
}

function buildStatusLookup(statuses = []) {
  const byId = new Map();
  for (const st of statuses) {
    if (st && st.id) byId.set(st.id, st);
  }
  return byId;
}

/**
 * Instancia una plantilla de trabajo completa para un proyecto, generando una lista
 * (`work_lists`) y sus tareas iniciales (`work_tasks`) con fechas, dependencias y asignaciones.
 *
 * @param {object} params
 * @returns {{ list: object, tasks: object[] }}
 */
export function instantiateTemplateForProject({
  template,
  proyecto,
  roleAssignments = {},
  startDate = new Date(),
  periodDate = startDate
} = {}) {
  if (!template) {
    throw new Error('instantiateTemplateForProject requires a template');
  }
  const proyectoId = String(proyecto?.id || proyecto?.proyectoId || 'proj-default');
  const startUTC = toUTCDate(startDate);
  const periodUTC = toUTCDate(periodDate || startUTC);
  const periodSlug = `${periodUTC.getUTCFullYear()}-${String(periodUTC.getUTCMonth() + 1).padStart(2, '0')}`;
  const isRecurringTemplate = (template.tasks || []).some(t => Boolean(t.recurrence));

  const listId = `wl-${slugToken(proyectoId)}-${slugToken(template.id)}`;
  const statuses = Array.isArray(template.statuses) && template.statuses.length > 0
    ? template.statuses.map(s => ({ ...s }))
    : [
        { id: 'backlog', label: 'Pendiente', category: 'not_started', color: '#64748b', order: 0 },
        { id: 'en_progreso', label: 'En Progreso', category: 'active', color: '#3b82f6', order: 1 },
        { id: 'completado', label: 'Completado', category: 'done', color: '#10b981', order: 2 }
      ];

  const statusMap = buildStatusLookup(statuses);
  const fallbackStatus = statuses.find(s => s.category === 'not_started') || statuses[0];

  const list = {
    id: listId,
    proyectoId,
    proyectoNombre: proyecto?.cliente?.empresa || proyecto?.nombre || '',
    name: formatPeriodTokens(template.name, periodUTC),
    description: template.description || '',
    templateId: template.id,
    category: template.category || 'custom',
    serviceCategory: template.serviceCategory || template.category || template.niche || 'custom',
    isLegacyDevSync: Boolean(template.isLegacyDevSync),
    defaultView: template.defaultView || 'list',
    statuses,
    customFields: Array.isArray(template.customFields) ? template.customFields.map(f => ({ ...f })) : [],
    order: 0,
    archived: false,
    createdAt: startUTC.toISOString(),
    updatedAt: startUTC.toISOString()
  };

  // Pre-computar IDs por templateTaskId para resolver dependencias internas
  const templateTaskIdToTaskId = new Map();
  const templateTasks = Array.isArray(template.tasks) ? template.tasks : [];

  templateTasks.forEach((tplTask, idx) => {
    const key = tplTask.templateTaskId || `item-${idx + 1}`;
    const suffix = isRecurringTemplate && tplTask.recurrence ? `-${periodSlug}` : '';
    const taskId = `wt-${slugToken(proyectoId)}-${slugToken(template.id)}-${slugToken(key)}${suffix}`;
    templateTaskIdToTaskId.set(key, taskId);
  });

  const tasks = templateTasks.map((tplTask, idx) => {
    const key = tplTask.templateTaskId || `item-${idx + 1}`;
    const taskId = templateTaskIdToTaskId.get(key);
    const resolvedStatus = statusMap.get(tplTask.statusId) || fallbackStatus;
    const refForDue = (tplTask.dueRule?.type === 'relative_days') ? startUTC : periodUTC;
    const dueDateObj = tplTask.dueRule ? computeDueDateFromRule(tplTask.dueRule, refForDue) : null;

    const rawAssign = tplTask.defaultRole ? roleAssignments?.[tplTask.defaultRole] : null;
    const assigneeIds = Array.isArray(rawAssign)
      ? rawAssign.filter(Boolean).map(String)
      : (rawAssign ? [String(rawAssign)] : []);

    const dependsOnTaskIds = Array.isArray(tplTask.dependsOnTemplateTaskIds)
      ? tplTask.dependsOnTemplateTaskIds
          .map(depKey => templateTaskIdToTaskId.get(depKey))
          .filter(Boolean)
      : [];

    const blocksTaskIds = Array.isArray(tplTask.blocksTemplateTaskIds)
      ? tplTask.blocksTemplateTaskIds
          .map(blkKey => templateTaskIdToTaskId.get(blkKey))
          .filter(Boolean)
      : [];

    const hasPeriodTokens = /\{\{period:[^}]+\}\}/.test(tplTask.title || '') || /\{\{period:[^}]+\}\}/.test(tplTask.description || '');

    return {
      id: taskId,
      listId,
      proyectoId,
      templateId: template.id,
      templateTaskId: key,
      legacyPhaseIndex: tplTask.legacyPhaseIndex ?? null,
      title: formatPeriodTokens(tplTask.title || '', periodUTC),
      description: formatPeriodTokens(tplTask.description || '', periodUTC),
      ...(hasPeriodTokens ? {
        titleTemplate: tplTask.title || '',
        descriptionTemplate: tplTask.description || ''
      } : {}),
      statusId: resolvedStatus.id,
      statusCategory: resolvedStatus.category,
      priority: tplTask.priority || 'media',
      type: tplTask.type || 'task',
      estimatedHours: Number(tplTask.estimatedHours) || 0,
      loggedHours: 0,
      dueDate: dueDateObj ? toISODate(dueDateObj) : null,
      dueRule: tplTask.dueRule ? { ...tplTask.dueRule } : null,
      assigneeIds,
      clientVisible: Boolean(tplTask.clientVisible),
      dependsOnTaskIds,
      blocksTaskIds,
      recurrence: tplTask.recurrence ? { ...tplTask.recurrence } : null,
      recurrencePeriod: tplTask.recurrence ? periodSlug : null,
      recurrenceSpawned: false,
      customFieldValues: tplTask.customFieldDefaults ? { ...tplTask.customFieldDefaults } : {},
      order: tplTask.order ?? idx,
      archived: false,
      createdAt: startUTC.toISOString(),
      updatedAt: startUTC.toISOString()
    };
  });

  return { list, tasks };
}

/**
 * Calcula la siguiente fecha base de recurrencia a partir de una tarea y su fecha de referencia.
 */
function computeNextPeriodReferenceDate(task, referenceDate) {
  const base = toUTCDate(referenceDate || task.dueDate || new Date());
  const freq = task?.recurrence?.frequency || 'monthly';

  if (freq === 'weekly') {
    return addDaysUTC(base, 7);
  }
  if (freq === 'biweekly') {
    return addDaysUTC(base, Number(task.recurrence?.intervalDays) || 14);
  }
  if (freq === 'yearly') {
    return addMonthsClampedUTC(base, 12);
  }
  // monthly por defecto
  return addMonthsClampedUTC(base, 1);
}

/**
 * Genera la siguiente instancia de una tarea recurrente respetando reglas de días hábiles
 * y tokens de período (`{{period:MMM YYYY}}`).
 *
 * @param {object} task
 * @param {object|null} list
 * @param {Date|string} referenceDate
 * @returns {object} Nueva instancia `work_task` lista para persistir
 */
export function spawnNextRecurrenceInstance(task, list = null, referenceDate = null) {
  if (!task) throw new Error('spawnNextRecurrenceInstance requires a task');

  const refInput = referenceDate || task.dueDate || new Date();
  const nextPeriodRef = computeNextPeriodReferenceDate(task, refInput);

  let effectiveDueRule = task.dueRule ? { ...task.dueRule } : null;
  if (!effectiveDueRule && task.recurrence) {
    if (task.recurrence.nthBusinessDay) {
      effectiveDueRule = { type: 'monthly_nth_business_day', nth: task.recurrence.nthBusinessDay };
    } else if (task.recurrence.dayOfMonth) {
      effectiveDueRule = {
        type: 'monthly_day',
        day: task.recurrence.dayOfMonth,
        shiftWeekendTo: task.recurrence.shiftWeekendTo || 'next_business_day'
      };
    } else if (task.recurrence.dayOfWeek !== undefined) {
      effectiveDueRule = { type: 'weekly_day', dayOfWeek: task.recurrence.dayOfWeek };
    }
  }

  const nextDueDateObj = effectiveDueRule
    ? computeDueDateFromRule(effectiveDueRule, nextPeriodRef)
    : shiftToBusinessDay(nextPeriodRef, task.recurrence?.shiftWeekendTo || 'none');

  const nextDueISO = toISODate(nextDueDateObj);
  const periodSlug = (task.recurrence?.frequency === 'weekly' || task.recurrence?.frequency === 'biweekly')
    ? nextDueISO
    : `${nextPeriodRef.getUTCFullYear()}-${String(nextPeriodRef.getUTCMonth() + 1).padStart(2, '0')}`;

  const statuses = Array.isArray(list?.statuses) ? list.statuses : [];
  const initialStatus = statuses.find(s => s.category === 'not_started') || statuses[0] || {
    id: 'pendiente',
    category: 'not_started'
  };

  const titleSrc = task.titleTemplate || task.title || '';
  const descSrc = task.descriptionTemplate || task.description || '';
  const baseKey = task.templateTaskId || task.id;
  const newId = `wt-${slugToken(task.proyectoId || 'proj')}-${slugToken(task.templateId || 'rec')}-${slugToken(baseKey)}-${periodSlug}`;

  const nextOccurrence = (Number(task.recurrenceOccurrence) || 1) + 1;

  return {
    ...task,
    id: newId,
    title: formatPeriodTokens(titleSrc, nextPeriodRef),
    description: formatPeriodTokens(descSrc, nextPeriodRef),
    statusId: initialStatus.id,
    statusCategory: initialStatus.category || 'not_started',
    loggedHours: 0,
    dueDate: nextDueISO,
    recurrencePeriod: periodSlug,
    recurrenceOccurrence: nextOccurrence,
    recurrenceSpawned: false,
    previousInstanceId: task.id,
    archived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

/**
 * Identifica tareas recurrentes que ya deben generar su próxima instancia.
 *
 * @param {object[]} tasks
 * @param {Date|string} nowDate
 * @returns {object[]}
 */
export function findDueRecurringTasks(tasks = [], nowDate = new Date()) {
  if (!Array.isArray(tasks) || tasks.length === 0) return [];
  const todayISO = toISODate(nowDate);
  const previousIdsAlreadySpawned = new Set(
    tasks.map(t => t?.previousInstanceId).filter(Boolean)
  );

  return tasks.filter((task) => {
    if (!task || task.archived === true || !task.recurrence) return false;
    if (task.recurrenceSpawned === true || previousIdsAlreadySpawned.has(task.id)) return false;

    const trigger = task.recurrence.trigger || 'on_schedule';
    if (trigger === 'on_complete') {
      return task.statusCategory === 'done' || task.statusCategory === 'closed';
    }
    if (trigger === 'on_schedule') {
      const scheduledTriggerDate = task.nextSpawnAt
        ? toISODate(task.nextSpawnAt)
        : (task.dueDate ? toISODate(task.dueDate) : null);
      if (!scheduledTriggerDate) return false;
      return scheduledTriggerDate <= todayISO;
    }
    return false;
  });
}

function mapLegacyColumnaToStatus(columna = 'backlog') {
  const norm = String(columna || 'backlog').toLowerCase().trim();
  if (norm === 'completado' || norm === 'done') {
    return { statusId: 'completado', statusCategory: 'done' };
  }
  if (norm === 'revision' || norm === 'qa_staging' || norm === 'qa') {
    return { statusId: 'qa_staging', statusCategory: 'active' };
  }
  if (norm === 'progreso' || norm === 'en_progreso' || norm === 'en_desarrollo') {
    return { statusId: 'en_desarrollo', statusCategory: 'active' };
  }
  return { statusId: 'backlog', statusCategory: 'not_started' };
}

/**
 * Hidrata tareas heredadas (`sprint_tasks` de 12 Fases o personalizadas) al modelo
 * `work_lists` + `work_tasks`, PRESERVANDO títulos y descripciones editados por el equipo.
 *
 * @param {object} proyecto
 * @param {object[]} legacyTasks
 * @returns {{ list: object, tasks: object[] }}
 */
export function hydrateLegacySprintTasksToWorkList(proyecto, legacyTasks = []) {
  const proyectoId = String(proyecto?.id || 'proj-legacy');
  const webTpl = SYSTEM_WORK_TEMPLATES.find(t => t.id === 'tpl_web_dev_12_fases');
  const statuses = webTpl?.statuses
    ? webTpl.statuses.map(s => ({ ...s }))
    : [
        { id: 'backlog', label: 'Backlog', category: 'not_started', color: '#64748b', order: 0 },
        { id: 'en_desarrollo', label: 'En Desarrollo', category: 'active', color: '#3b82f6', order: 1 },
        { id: 'qa_staging', label: 'QA / Staging', category: 'active', color: '#f59e0b', order: 2 },
        { id: 'completado', label: 'Completado', category: 'done', color: '#10b981', order: 3 }
      ];

  const listId = `wl-${slugToken(proyectoId)}-legacy-12-fases`;
  const list = {
    id: listId,
    proyectoId,
    proyectoNombre: proyecto?.cliente?.empresa || proyecto?.nombre || '',
    name: webTpl?.name || 'Desarrollo Web 12 Fases (Playbook Maestro)',
    templateId: 'tpl_web_dev_12_fases',
    category: 'web_dev',
    serviceCategory: 'dev',
    isLegacyDevSync: true,
    defaultView: 'board',
    statuses,
    customFields: [],
    order: 0,
    archived: false
  };

  const canonicalMap = new Map(PLAYBOOK_12_FASES_CANONICAL.map((p, idx) => [p.id, { ...p, index: idx + 1 }]));
  const sourceTasks = Array.isArray(legacyTasks) && legacyTasks.length > 0
    ? legacyTasks
    : PLAYBOOK_12_FASES_CANONICAL;

  const tasks = sourceTasks.map((legacy, idx) => {
    const legacyId = String(legacy.id || `task-${idx + 1}`);
    const canonical = canonicalMap.get(legacyId);
    const phaseMatch = legacyId.match(/^fase-(\d+)$/);
    const legacyPhaseIndex = canonical
      ? canonical.index
      : (phaseMatch ? Number(phaseMatch[1]) : null);

    const { statusId, statusCategory } = mapLegacyColumnaToStatus(legacy.columna);

    // IMPORTANTE: Nunca sobrescribir título ni descripción si ya fueron editados/definidos en legacyTasks
    const preservedTitle = (legacy.titulo !== undefined && legacy.titulo !== null && String(legacy.titulo).trim() !== '')
      ? String(legacy.titulo)
      : (legacy.title || canonical?.titulo || `Tarea ${idx + 1}`);

    const preservedDescription = (legacy.descripcion !== undefined && legacy.descripcion !== null)
      ? String(legacy.descripcion)
      : (legacy.description ?? canonical?.descripcion ?? '');

    return {
      id: `wt-${slugToken(proyectoId)}-${slugToken(legacyId)}`,
      legacyTaskId: legacyId,
      listId,
      proyectoId,
      templateId: 'tpl_web_dev_12_fases',
      templateTaskId: legacyId,
      legacyPhaseIndex,
      title: preservedTitle,
      description: preservedDescription,
      statusId,
      statusCategory,
      priority: legacy.prioridad || canonical?.prioridad || 'media',
      type: legacyPhaseIndex === 12 ? 'milestone' : 'task',
      estimatedHours: legacy.horasEstimadas !== undefined ? Number(legacy.horasEstimadas) : (canonical?.horasEstimadas || 0),
      loggedHours: legacy.horasRegistradas !== undefined ? Number(legacy.horasRegistradas) : 0,
      assigneeIds: Array.isArray(legacy.assigneeIds) ? [...legacy.assigneeIds] : [],
      clientVisible: legacy.clientVisible !== undefined ? Boolean(legacy.clientVisible) : true,
      order: idx,
      archived: false
    };
  });

  return { list, tasks };
}

/**
 * Proyecta tareas `work_tasks` hacia el formato espejo `sprint_tasks` legacy para
 * mantener compatibilidad con `evaluateProjectMilestones` y vistas SOW existentes.
 *
 * @param {object[]} tasks
 * @param {object[]} lists
 * @returns {object[]}
 */
export function mapWorkTasksToLegacySprintMirror(tasks = [], lists = []) {
  if (!Array.isArray(tasks) || tasks.length === 0) return [];

  const legacyListIds = new Set(
    (Array.isArray(lists) ? lists : [])
      .filter(l => l && !l.archived && l.isLegacyDevSync)
      .map(l => l.id)
  );

  const relevantTasks = legacyListIds.size > 0
    ? tasks.filter(t => t && !t.archived && (legacyListIds.has(t.listId) || t.legacyPhaseIndex != null))
    : tasks.filter(t => t && !t.archived);

  return relevantTasks
    .slice()
    .sort((a, b) => {
      const idxA = a.legacyPhaseIndex ?? (Number(a.order) + 100);
      const idxB = b.legacyPhaseIndex ?? (Number(b.order) + 100);
      return idxA - idxB;
    })
    .map((task) => {
      let columna = 'backlog';
      if (task.statusCategory === 'done' || task.statusCategory === 'closed') {
        columna = 'completado';
      } else if (task.statusId === 'qa_staging' || task.statusId === 'revision') {
        columna = 'revision';
      } else if (task.statusCategory === 'active') {
        columna = 'progreso';
      }

      const legacyId = task.legacyTaskId
        || (task.legacyPhaseIndex ? `fase-${task.legacyPhaseIndex}` : (task.templateTaskId || task.id));

      return {
        id: legacyId,
        titulo: task.title || '',
        descripcion: task.description || '',
        columna,
        horasEstimadas: Number(task.estimatedHours) || 0,
        horasRegistradas: Number(task.loggedHours) || 0,
        prioridad: task.priority || 'media'
      };
    });
}

/**
 * Calcula métricas agregadas de progreso y horas de un proyecto a partir de sus `work_tasks`.
 *
 * @param {object[]} tasks
 * @returns {object}
 */
export function calculateProjectProgressFromWorkTasks(tasks = []) {
  const activeList = (Array.isArray(tasks) ? tasks : []).filter(t => t && t.archived !== true);
  const totalTasks = activeList.length;

  if (totalTasks === 0) {
    return {
      totalTasks: 0,
      completedTasks: 0,
      activeTasks: 0,
      notStartedTasks: 0,
      progressPercent: 0,
      totalEstimatedHours: 0,
      totalLoggedHours: 0
    };
  }

  let completedTasks = 0;
  let activeTasks = 0;
  let notStartedTasks = 0;
  let totalEstimatedHours = 0;
  let totalLoggedHours = 0;

  for (const t of activeList) {
    if (t.statusCategory === 'done' || t.statusCategory === 'closed') {
      completedTasks += 1;
    } else if (t.statusCategory === 'active') {
      activeTasks += 1;
    } else {
      notStartedTasks += 1;
    }
    totalEstimatedHours += Number(t.estimatedHours) || 0;
    totalLoggedHours += Number(t.loggedHours) || 0;
  }

  const progressPercent = Math.round((completedTasks / totalTasks) * 100);

  return {
    totalTasks,
    completedTasks,
    activeTasks,
    notStartedTasks,
    progressPercent,
    totalEstimatedHours: Number(totalEstimatedHours.toFixed(2)),
    totalLoggedHours: Number(totalLoggedHours.toFixed(2))
  };
}

/**
 * Construye una proyección segura para el Portal del Cliente, excluyendo tareas ocultas,
 * comentarios internos y campos sensibles de costos/márgenes.
 *
 * @param {object[]} tasks
 * @param {object[]} lists
 * @param {object[]} comments
 * @returns {object[]}
 */
export function buildClientVisibleTasksProjection(tasks = [], lists = [], comments = []) {
  const listMap = new Map();
  for (const list of (Array.isArray(lists) ? lists : [])) {
    if (list && list.id && list.archived !== true) {
      listMap.set(list.id, list);
    }
  }

  const publicCommentsByTask = new Map();
  for (const c of (Array.isArray(comments) ? comments : [])) {
    if (!c || !c.taskId) continue;
    if (c.isInternal === true || c.visibility === 'internal') continue;
    const arr = publicCommentsByTask.get(c.taskId) || [];
    arr.push({
      id: c.id,
      taskId: c.taskId,
      authorName: c.authorName || 'Equipo',
      authorRole: c.authorRole || 'agency',
      body: c.body || c.text || '',
      createdAt: c.createdAt || null
    });
    publicCommentsByTask.set(c.taskId, arr);
  }

  return (Array.isArray(tasks) ? tasks : [])
    .filter((task) => {
      if (!task || task.archived === true || task.clientVisible !== true) return false;
      if (task.listId && listMap.size > 0 && !listMap.has(task.listId)) return false;
      return true;
    })
    .map((task) => {
      const list = listMap.get(task.listId);
      const statusMeta = list?.statuses?.find(s => s.id === task.statusId);
      const sanitized = { ...task };
      for (const field of INTERNAL_FIELDS_TO_STRIP) {
        delete sanitized[field];
      }
      return {
        id: sanitized.id,
        listId: sanitized.listId,
        listName: list?.name || '',
        proyectoId: sanitized.proyectoId,
        title: sanitized.title,
        description: sanitized.description || '',
        statusId: sanitized.statusId,
        statusLabel: statusMeta?.label || sanitized.statusId,
        statusCategory: sanitized.statusCategory,
        priority: sanitized.priority || 'media',
        type: sanitized.type || 'task',
        dueDate: sanitized.dueDate || null,
        customFieldValues: sanitized.customFieldValues || {},
        comments: publicCommentsByTask.get(sanitized.id) || [],
        order: sanitized.order ?? 0
      };
    });
}

/**
 * Calcula la carga de trabajo semanal por miembro del equipo (capacidad vs horas asignadas).
 *
 * @param {object[]} tasks
 * @param {object[]} teamMembers
 * @param {Date|string} weekStartDate
 * @returns {object}
 */
export function computeTeamWorkload(tasks = [], teamMembers = [], weekStartDate = new Date()) {
  const startUTC = toUTCDate(weekStartDate);
  const endUTC = addDaysUTC(startUTC, 6);
  const startISO = toISODate(startUTC);
  const endISO = toISODate(endUTC);

  const openTasks = (Array.isArray(tasks) ? tasks : []).filter(
    t => t && t.archived !== true && t.statusCategory !== 'done' && t.statusCategory !== 'closed'
  );

  const members = (Array.isArray(teamMembers) ? teamMembers : []).map((member) => {
    const memberId = String(member.id);
    const capacityHoursPerWeek = Number(member.capacityHoursPerWeek ?? member.weeklyCapacityHours ?? 40);

    const memberTasks = openTasks.filter(
      t => Array.isArray(t.assigneeIds) && t.assigneeIds.map(String).includes(memberId)
    );

    let assignedHours = 0;
    let overdueCount = 0;
    const tasksInWeek = [];

    for (const t of memberTasks) {
      const shareCount = Math.max(1, t.assigneeIds.length);
      const taskHours = (Number(t.estimatedHours) || 0) / shareCount;
      const isInWeek = !t.dueDate || (t.dueDate >= startISO && t.dueDate <= endISO);
      const isOverdue = Boolean(t.dueDate && t.dueDate < startISO);

      if (isOverdue) overdueCount += 1;
      if (isInWeek || isOverdue) {
        assignedHours += taskHours;
        tasksInWeek.push(t);
      }
    }

    const roundedAssigned = Number(assignedHours.toFixed(2));
    const utilizationPercent = capacityHoursPerWeek > 0
      ? Math.round((roundedAssigned / capacityHoursPerWeek) * 100)
      : 0;

    return {
      memberId,
      name: member.name || member.nombre || 'Colaborador',
      role: member.role || member.rol || 'member',
      capacityHoursPerWeek,
      assignedHours: roundedAssigned,
      taskCount: tasksInWeek.length,
      totalOpenTasks: memberTasks.length,
      overdueCount,
      utilizationPercent,
      isOverloaded: roundedAssigned > capacityHoursPerWeek,
      tasksInWeek
    };
  });

  const unassignedTasks = openTasks.filter(
    t => !Array.isArray(t.assigneeIds) || t.assigneeIds.length === 0
  );

  return {
    weekStart: startISO,
    weekEnd: endISO,
    members,
    unassignedCount: unassignedTasks.length,
    unassignedTasks
  };
}

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  shiftToBusinessDay,
  computeNthBusinessDay,
  computeDueDateFromRule,
  formatPeriodTokens,
  instantiateTemplateForProject,
  spawnNextRecurrenceInstance,
  findDueRecurringTasks,
  hydrateLegacySprintTasksToWorkList,
  mapWorkTasksToLegacySprintMirror,
  calculateProjectProgressFromWorkTasks,
  buildClientVisibleTasksProjection,
  computeTeamWorkload
} from '../src/services/workEngineService.js';

import {
  SYSTEM_WORK_TEMPLATES,
  PLAYBOOK_12_FASES_CANONICAL,
  STATUS_CATEGORIES,
  TASK_TYPES,
  PRIORITIES,
  parsePlaybookMarkdownToTemplate
} from '../src/constants/workTemplates.js';

import {
  AGENCY_PRESETS,
  DEFAULT_MODULES_CONFIG,
  resolveAgencyPresetConfig
} from '../src/constants/agencyPresets.js';

const iso = (d) => d.toISOString().slice(0, 10);

test('shiftToBusinessDay shifts weekends accurately for next, prev, and none', () => {
  // 2026-12-19 is Saturday, 2026-12-20 is Sunday, 2026-12-21 is Monday, 2026-12-18 is Friday
  assert.equal(iso(shiftToBusinessDay('2026-12-19', 'next_business_day')), '2026-12-21');
  assert.equal(iso(shiftToBusinessDay('2026-12-20', 'next_business_day')), '2026-12-21');
  assert.equal(iso(shiftToBusinessDay('2026-12-19', 'prev_business_day')), '2026-12-18');
  assert.equal(iso(shiftToBusinessDay('2026-12-20', 'prev_business_day')), '2026-12-18');
  assert.equal(iso(shiftToBusinessDay('2026-12-16', 'next_business_day')), '2026-12-16');
  assert.equal(iso(shiftToBusinessDay('2026-12-20', 'none')), '2026-12-20');
});

test('computeNthBusinessDay computes exact Nth weekday in a month', () => {
  // Dec 2026: Dec 1 is Tue (1), Dec 2 Wed (2), Dec 3 Thu (3)
  assert.equal(iso(computeNthBusinessDay(2026, 11, 3)), '2026-12-03');
  // Jan 2027: Jan 1 is Fri (1), Jan 2 Sat, Jan 3 Sun, Jan 4 Mon (2), Jan 5 Tue (3)
  assert.equal(iso(computeNthBusinessDay(2027, 0, 3)), '2027-01-05');
  // Nov 2026: Nov 1 is Sun, Nov 2 Mon (1), Nov 3 Tue (2), Nov 4 Wed (3)
  assert.equal(iso(computeNthBusinessDay(2026, 10, 3)), '2026-11-04');
});

test('computeDueDateFromRule handles relative, monthly_day with clamping/shift, monthly_nth_business_day, weekly_day, fixed_date', () => {
  assert.equal(
    iso(computeDueDateFromRule({ type: 'relative_days', offsetDays: 5 }, '2026-12-01')),
    '2026-12-06'
  );
  // Dec 20, 2026 is Sunday -> shifts to Monday Dec 21 for IT-1
  assert.equal(
    iso(computeDueDateFromRule({ type: 'monthly_day', day: 20, shiftWeekendTo: 'next_business_day' }, '2026-12-01')),
    '2026-12-21'
  );
  // Clamping day 31 in Feb 2027 (non-leap year -> Feb 28 is Sunday -> shifts to Mar 1 if next_business_day, or Feb 28 if none)
  assert.equal(
    iso(computeDueDateFromRule({ type: 'monthly_day', day: 31, shiftWeekendTo: 'none' }, '2027-02-01')),
    '2027-02-28'
  );
  assert.equal(
    iso(computeDueDateFromRule({ type: 'monthly_nth_business_day', nth: 3 }, '2027-01-01')),
    '2027-01-05'
  );
  // 2026-12-02 is Wednesday (3). Next Monday (1) is 2026-12-07
  assert.equal(
    iso(computeDueDateFromRule({ type: 'weekly_day', dayOfWeek: 1 }, '2026-12-02')),
    '2026-12-07'
  );
  assert.equal(
    iso(computeDueDateFromRule({ type: 'fixed_date', date: '2026-12-25' }, '2026-12-01')),
    '2026-12-25'
  );
});

test('formatPeriodTokens replaces Spanish month and year tokens cleanly', () => {
  assert.equal(
    formatPeriodTokens('Declaración IT-1 — {{period:MMM YYYY}} ({{period:YYYY}})', '2026-12-10'),
    'Declaración IT-1 — Dic 2026 (2026)'
  );
  assert.equal(
    formatPeriodTokens('Cierre {{period:MMM YYYY}}', '2027-01-15'),
    'Cierre Ene 2027'
  );
});

test('PLAYBOOK_12_FASES_CANONICAL preserves 12 phases and 20.0h total', () => {
  assert.equal(PLAYBOOK_12_FASES_CANONICAL.length, 12);
  const totalHours = PLAYBOOK_12_FASES_CANONICAL.reduce((sum, f) => sum + f.horasEstimadas, 0);
  assert.equal(totalHours, 20);
  assert.equal(PLAYBOOK_12_FASES_CANONICAL[0].id, 'fase-1');
  assert.equal(PLAYBOOK_12_FASES_CANONICAL[11].id, 'fase-12');
});

test('instantiateTemplateForProject builds DR accounting monthly tasks with dependencies, DGII fields, and weekend shifts', () => {
  const tpl = SYSTEM_WORK_TEMPLATES.find(t => t.id === 'tpl_accounting_dr_monthly');
  assert.ok(tpl);
  assert.equal(tpl.tasks.length, 9);

  const { list, tasks } = instantiateTemplateForProject({
    template: tpl,
    proyecto: { id: 'proj-cont-1', cliente: { empresa: 'Empresa Caribe SRL' } },
    roleAssignments: { accountant: 'user-cont-1', partner: ['user-socio-1'] },
    startDate: '2026-12-01',
    periodDate: '2026-12-01'
  });

  assert.equal(list.proyectoId, 'proj-cont-1');
  assert.equal(list.customFields.length, 3);
  assert.equal(tasks.length, 9);

  const t1 = tasks.find(t => t.templateTaskId === 'acc-dr-1');
  const t2 = tasks.find(t => t.templateTaskId === 'acc-dr-2');
  const t4 = tasks.find(t => t.templateTaskId === 'acc-dr-4');
  const t5 = tasks.find(t => t.templateTaskId === 'acc-dr-5');
  const t7 = tasks.find(t => t.templateTaskId === 'acc-dr-7');
  const t9 = tasks.find(t => t.templateTaskId === 'acc-dr-9');

  assert.equal(t1.clientVisible, true);
  assert.equal(t9.clientVisible, true);
  assert.equal(t7.clientVisible, false);
  assert.match(t7.title, /Dic 2026/);
  // Dec 20, 2026 is Sunday -> shifted to Dec 21
  assert.equal(t7.dueDate, '2026-12-21');
  // TSS 3rd business day of Dec 2026 -> Dec 3
  assert.equal(t2.dueDate, '2026-12-03');
  // Dependencies resolved to real task IDs
  assert.deepEqual(t4.dependsOnTaskIds, [t2.id]);
  assert.deepEqual(t7.dependsOnTaskIds, [t5.id]);
  assert.deepEqual(t2.assigneeIds, ['user-cont-1']);
  assert.deepEqual(t9.assigneeIds, ['user-socio-1']);
  assert.equal(t7.customFieldValues.formulario_fiscal, 'IT-1');
});

test('spawnNextRecurrenceInstance and findDueRecurringTasks handle monthly and weekly rollovers', () => {
  const tpl = SYSTEM_WORK_TEMPLATES.find(t => t.id === 'tpl_accounting_dr_monthly');
  const { list, tasks } = instantiateTemplateForProject({
    template: tpl,
    proyecto: { id: 'proj-rec-1' },
    startDate: '2026-12-01',
    periodDate: '2026-12-01'
  });

  const it1Dec = tasks.find(t => t.templateTaskId === 'acc-dr-7');
  it1Dec.statusId = 'presentado';
  it1Dec.statusCategory = 'done';
  it1Dec.loggedHours = 2.5;

  const due = findDueRecurringTasks(tasks, '2026-12-21');
  assert.ok(due.some(t => t.id === it1Dec.id));

  const it1Jan = spawnNextRecurrenceInstance(it1Dec, list, '2026-12-21');
  assert.notEqual(it1Jan.id, it1Dec.id);
  assert.match(it1Jan.title, /Ene 2027/);
  assert.equal(it1Jan.dueDate, '2027-01-20'); // Jan 20, 2027 is Wednesday
  assert.equal(it1Jan.statusCategory, 'not_started');
  assert.equal(it1Jan.loggedHours, 0);
  assert.equal(it1Jan.previousInstanceId, it1Dec.id);

  // Should not spawn again once next instance exists in array
  const dueAfter = findDueRecurringTasks([...tasks, it1Jan], '2026-12-22');
  assert.equal(dueAfter.some(t => t.id === it1Dec.id), false);
});

test('hydrateLegacySprintTasksToWorkList preserves edited titles/descriptions and round-trips via mapWorkTasksToLegacySprintMirror', () => {
  const editedLegacy = [
    {
      id: 'fase-1',
      titulo: 'Fase 1 Custom: Setup Repo Privado Cliente VIP',
      descripcion: 'Descripción personalizada editada por el lead dev.',
      columna: 'completado',
      horasEstimadas: 2.0,
      horasRegistradas: 1.75,
      prioridad: 'alta'
    },
    {
      id: 'fase-2',
      titulo: 'Fase 2 Custom: DNS Cloudflare',
      descripcion: 'Configuración DNS personalizada.',
      columna: 'revision',
      horasEstimadas: 1.5,
      horasRegistradas: 1.0,
      prioridad: 'media'
    }
  ];

  const { list, tasks } = hydrateLegacySprintTasksToWorkList(
    { id: 'proj-web-99', cliente: { empresa: 'Cliente VIP' } },
    editedLegacy
  );

  assert.equal(list.isLegacyDevSync, true);
  assert.equal(tasks.length, 2);
  assert.equal(tasks[0].title, 'Fase 1 Custom: Setup Repo Privado Cliente VIP');
  assert.equal(tasks[0].description, 'Descripción personalizada editada por el lead dev.');
  assert.equal(tasks[0].statusCategory, 'done');
  assert.equal(tasks[0].legacyPhaseIndex, 1);
  assert.equal(tasks[1].statusId, 'qa_staging');
  assert.equal(tasks[1].statusCategory, 'active');

  const mirror = mapWorkTasksToLegacySprintMirror(tasks, [list]);
  assert.equal(mirror.length, 2);
  assert.equal(mirror[0].id, 'fase-1');
  assert.equal(mirror[0].titulo, 'Fase 1 Custom: Setup Repo Privado Cliente VIP');
  assert.equal(mirror[0].columna, 'completado');
  assert.equal(mirror[0].horasRegistradas, 1.75);
  assert.equal(mirror[1].columna, 'revision');
});

test('calculateProjectProgressFromWorkTasks ignores archived tasks and aggregates hours', () => {
  const progress = calculateProjectProgressFromWorkTasks([
    { id: '1', statusCategory: 'done', estimatedHours: 2, loggedHours: 1.5, archived: false },
    { id: '2', statusCategory: 'active', estimatedHours: 3, loggedHours: 1.0, archived: false },
    { id: '3', statusCategory: 'not_started', estimatedHours: 5, loggedHours: 0, archived: false },
    { id: '4', statusCategory: 'done', estimatedHours: 10, loggedHours: 10, archived: true }
  ]);

  assert.equal(progress.totalTasks, 3);
  assert.equal(progress.completedTasks, 1);
  assert.equal(progress.activeTasks, 1);
  assert.equal(progress.notStartedTasks, 1);
  assert.equal(progress.progressPercent, 33);
  assert.equal(progress.totalEstimatedHours, 10);
  assert.equal(progress.totalLoggedHours, 2.5);
});

test('buildClientVisibleTasksProjection strips internal comments and sensitive cost fields', () => {
  const lists = [
    {
      id: 'wl-1',
      name: 'Iguala Mensual',
      archived: false,
      statuses: [{ id: 'en_proceso', label: 'En Proceso', category: 'active' }]
    }
  ];
  const tasks = [
    {
      id: 't-pub',
      listId: 'wl-1',
      proyectoId: 'p-1',
      title: 'Entrega Paquete Financiero',
      description: 'Resumen mensual',
      statusId: 'en_proceso',
      statusCategory: 'active',
      clientVisible: true,
      archived: false,
      internalNotes: 'Margen alto, no compartir',
      hourlyCost: 45,
      costRate: 60,
      margin: 0.55
    },
    {
      id: 't-priv',
      listId: 'wl-1',
      proyectoId: 'p-1',
      title: 'Revisión interna de auditoría',
      statusId: 'en_proceso',
      statusCategory: 'active',
      clientVisible: false,
      archived: false
    }
  ];
  const comments = [
    { id: 'c1', taskId: 't-pub', authorName: 'Ana', body: 'Ya subimos el borrador', isInternal: false },
    { id: 'c2', taskId: 't-pub', authorName: 'Socio', body: 'Ojo con el costo interno', isInternal: true },
    { id: 'c3', taskId: 't-pub', authorName: 'Socio', body: 'Nota privada', visibility: 'internal' }
  ];

  const projection = buildClientVisibleTasksProjection(tasks, lists, comments);
  assert.equal(projection.length, 1);
  assert.equal(projection[0].id, 't-pub');
  assert.equal(projection[0].statusLabel, 'En Proceso');
  assert.equal(projection[0].internalNotes, undefined);
  assert.equal(projection[0].hourlyCost, undefined);
  assert.equal(projection[0].costRate, undefined);
  assert.equal(projection[0].margin, undefined);
  assert.equal(projection[0].comments.length, 1);
  assert.equal(projection[0].comments[0].id, 'c1');
});

test('computeTeamWorkload calculates weekly utilization, overload, and unassigned tasks', () => {
  const teamMembers = [
    { id: 'u1', name: 'Carlos', role: 'accountant', capacityHoursPerWeek: 10 },
    { id: 'u2', name: 'Laura', role: 'media_buyer', capacityHoursPerWeek: 20 }
  ];
  const tasks = [
    { id: 't1', statusCategory: 'active', estimatedHours: 8, dueDate: '2026-12-09', assigneeIds: ['u1'], archived: false },
    { id: 't2', statusCategory: 'not_started', estimatedHours: 8, dueDate: '2026-12-10', assigneeIds: ['u1', 'u2'], archived: false },
    { id: 't3', statusCategory: 'done', estimatedHours: 20, dueDate: '2026-12-08', assigneeIds: ['u1'], archived: false },
    { id: 't4', statusCategory: 'not_started', estimatedHours: 5, dueDate: '2026-12-11', assigneeIds: [], archived: false }
  ];

  const workload = computeTeamWorkload(tasks, teamMembers, '2026-12-07');
  assert.equal(workload.weekStart, '2026-12-07');
  assert.equal(workload.weekEnd, '2026-12-13');
  assert.equal(workload.unassignedCount, 1);

  const carlos = workload.members.find(m => m.memberId === 'u1');
  const laura = workload.members.find(m => m.memberId === 'u2');
  assert.equal(carlos.assignedHours, 12); // 8 + 8/2
  assert.equal(carlos.utilizationPercent, 120);
  assert.equal(carlos.isOverloaded, true);
  assert.equal(laura.assignedHours, 4);
  assert.equal(laura.isOverloaded, false);
});

test('agencyPresets and parsePlaybookMarkdownToTemplate export complete structures', () => {
  assert.ok(STATUS_CATEGORIES.not_started && STATUS_CATEGORIES.active && STATUS_CATEGORIES.done && STATUS_CATEGORIES.closed);
  assert.ok(TASK_TYPES.length >= 4);
  assert.ok(PRIORITIES.length === 4);
  assert.ok(DEFAULT_MODULES_CONFIG.desarrollo_prd);

  for (const key of ['web_dev', 'accounting_retainer', 'ads_social', 'seo_agency', 'hybrid_accounting_ads', 'custom']) {
    assert.ok(AGENCY_PRESETS[key], `Missing preset ${key}`);
    const resolved = resolveAgencyPresetConfig({ presetId: key });
    assert.equal(resolved.presetId, key);
    assert.ok(resolved.terminology.projectSingular);
    assert.ok(resolved.starterServices.length >= 1);
  }

  const parsed = parsePlaybookMarkdownToTemplate({
    slug: 'sop-test',
    titulo: 'SOP Test',
    categoria: 'operaciones',
    contenidoMarkdown: '## Paso 1\n- [ ] Validar dominio\n- [ ] Configurar DNS\n'
  });
  assert.equal(parsed.id, 'tpl_pb_sop-test');
  assert.equal(parsed.tasks.length, 2);
});

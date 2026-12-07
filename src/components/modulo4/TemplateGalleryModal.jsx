import React, { useEffect, useMemo, useState } from 'react';
import { X, Layers, Sparkles, BookOpen, Plus, Trash2, Check } from 'lucide-react';
import {
  PRIORITIES,
  SYSTEM_WORK_TEMPLATES,
  TASK_TYPES,
  parsePlaybookMarkdownToTemplate
} from '../../constants/workTemplates';
import { DEFAULT_AGENCY_PLAYBOOKS, PLAYBOOK_DOC_ID } from '../../constants/defaultAgencyPlaybooks';
import { instantiateTemplateForProject } from '../../services/workEngineService';
import {
  deleteWorkTemplateCloud,
  getAppStateCloud,
  saveWorkListCloud,
  saveWorkTasksBatchCloud,
  saveWorkTemplateCloud
} from '../../services/firestoreSyncService';
import { ROLE_LABELS, extractRolePlaceholders, getTodayISO, toRulePriority } from './workUtils';

const NICHE_FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'web_dev', label: 'Desarrollo Web' },
  { id: 'seo', label: 'SEO' },
  { id: 'ads_social', label: 'Publicidad / Redes' },
  { id: 'accounting', label: 'Igualas Contables RD' },
  { id: 'custom', label: 'Consultoría' }
];

const DEFAULT_CUSTOM_TEMPLATE_FORM = {
  id: '',
  name: '',
  description: '',
  category: 'custom',
  niche: 'custom',
  serviceCategory: 'custom',
  defaultView: 'list',
  customFields: [],
  tasks: [
    {
      templateTaskId: 'custom-1',
      title: 'Kickoff & Planificación',
      description: '',
      statusId: 'backlog',
      priority: 'alta',
      type: 'milestone',
      estimatedHours: 1.5,
      clientVisible: true,
      dueRule: { type: 'relative_days', offsetDays: 2 },
      defaultRole: 'lead',
      order: 0
    }
  ]
};

export default function TemplateGalleryModal({
  proyectos = [],
  initialProyectoId = '',
  customTemplates = [],
  teamMembers = [],
  onClose,
  onApplied
}) {
  const [activeTab, setActiveTab] = useState('gallery'); // 'gallery' | 'builder' | 'playbook'
  const [nicheFilter, setNicheFilter] = useState('all');
  const [selectedTemplateIds, setSelectedTemplateIds] = useState([]);
  const [targetProyectoId, setTargetProyectoId] = useState(
    initialProyectoId || proyectos[0]?.id || ''
  );
  const [startDate, setStartDate] = useState(getTodayISO());
  const [periodDate, setPeriodDate] = useState(getTodayISO());
  const [roleAssignments, setRoleAssignments] = useState({});
  const [applying, setApplying] = useState(false);

  // Builder state
  const [tplForm, setTplForm] = useState(DEFAULT_CUSTOM_TEMPLATE_FORM);
  const [savingTpl, setSavingTpl] = useState(false);

  // Playbook importer state
  const [playbooks, setPlaybooks] = useState(DEFAULT_AGENCY_PLAYBOOKS);
  const [selectedPlaybookSlug, setSelectedPlaybookSlug] = useState(
    DEFAULT_AGENCY_PLAYBOOKS[0]?.slug || ''
  );

  useEffect(() => {
    getAppStateCloud(PLAYBOOK_DOC_ID)
      .then((payload) => {
        if (!payload) return;
        const docs = Array.isArray(payload) ? payload : payload.playbooks;
        if (Array.isArray(docs) && docs.length > 0) {
          setPlaybooks(docs);
          setSelectedPlaybookSlug((prev) => prev || docs[0].slug);
        }
      })
      .catch(() => {});
  }, []);

  const allTemplates = useMemo(() => {
    const map = new Map();
    SYSTEM_WORK_TEMPLATES.forEach((t) => map.set(t.id, t));
    (customTemplates || []).forEach((t) => {
      if (t?.id) map.set(t.id, t);
    });
    return Array.from(map.values());
  }, [customTemplates]);

  const filteredTemplates = useMemo(() => {
    if (nicheFilter === 'all') return allTemplates;
    return allTemplates.filter((t) => t.category === nicheFilter);
  }, [allTemplates, nicheFilter]);

  const selectedTemplates = useMemo(
    () => allTemplates.filter((t) => selectedTemplateIds.includes(t.id)),
    [allTemplates, selectedTemplateIds]
  );

  const requiredRoles = useMemo(
    () => extractRolePlaceholders(selectedTemplates),
    [selectedTemplates]
  );

  const targetProyecto = useMemo(
    () => proyectos.find((p) => p.id === targetProyectoId) || proyectos[0] || { id: 'proj-default', nombre: 'Proyecto' },
    [proyectos, targetProyectoId]
  );

  const previewInstantiations = useMemo(() => {
    if (selectedTemplates.length === 0 || !targetProyecto) return [];
    return selectedTemplates.map((tpl) =>
      instantiateTemplateForProject({
        template: tpl,
        proyecto: targetProyecto,
        roleAssignments,
        startDate,
        periodDate
      })
    );
  }, [selectedTemplates, targetProyecto, roleAssignments, startDate, periodDate]);

  const toggleSelectTemplate = (id) => {
    setSelectedTemplateIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleApplyTemplates = async () => {
    if (previewInstantiations.length === 0 || !targetProyectoId) return;
    setApplying(true);
    try {
      const createdLists = [];
      const createdTasks = [];
      for (let i = 0; i < previewInstantiations.length; i += 1) {
        const inst = previewInstantiations[i];
        const listPayload = {
          ...inst.list,
          serviceCategory: inst.list.serviceCategory || inst.list.category || 'custom',
          order: i
        };
        const normalizedTasks = inst.tasks.map((t) => ({
          ...t,
          priority: toRulePriority(t.priority)
        }));
        await saveWorkListCloud(listPayload);
        await saveWorkTasksBatchCloud(normalizedTasks);
        createdLists.push(listPayload);
        createdTasks.push(...normalizedTasks);
      }
      await onApplied?.(createdLists, createdTasks, targetProyectoId);
      onClose?.();
    } finally {
      setApplying(false);
    }
  };

  const handleSaveCustomTemplate = async (e) => {
    e.preventDefault();
    if (!tplForm.name.trim()) return;
    setSavingTpl(true);
    try {
      const id = tplForm.id || `tpl_custom_${Date.now()}`;
      const payload = {
        ...tplForm,
        id,
        niche: tplForm.niche || tplForm.category || 'custom',
        serviceCategory: tplForm.serviceCategory || tplForm.category || 'custom',
        isSystem: false,
        isLegacyDevSync: false,
        statuses: [
          { id: 'backlog', label: 'Pendiente', category: 'not_started', color: '#64748b', order: 0 },
          { id: 'en_progreso', label: 'En Progreso', category: 'active', color: '#3b82f6', order: 1 },
          { id: 'revision', label: 'En Revisión', category: 'active', color: '#f59e0b', order: 2 },
          { id: 'completado', label: 'Completado', category: 'done', color: '#10b981', order: 3 }
        ]
      };
      await saveWorkTemplateCloud(payload);
      setSelectedTemplateIds((prev) => Array.from(new Set([...prev, id])));
      setActiveTab('gallery');
      setTplForm(DEFAULT_CUSTOM_TEMPLATE_FORM);
    } finally {
      setSavingTpl(false);
    }
  };

  const selectedPlaybook = useMemo(
    () => playbooks.find((p) => p.slug === selectedPlaybookSlug) || playbooks[0] || null,
    [playbooks, selectedPlaybookSlug]
  );

  const playbookPreviewTemplate = useMemo(
    () => (selectedPlaybook ? parsePlaybookMarkdownToTemplate(selectedPlaybook) : null),
    [selectedPlaybook]
  );

  const handleSavePlaybookAsTemplate = async (applyNow = false) => {
    if (!playbookPreviewTemplate) return;
    setSavingTpl(true);
    try {
      const templatePayload = {
        ...playbookPreviewTemplate,
        niche: playbookPreviewTemplate.niche || playbookPreviewTemplate.category || 'custom',
        serviceCategory:
          playbookPreviewTemplate.serviceCategory || playbookPreviewTemplate.category || 'custom'
      };
      await saveWorkTemplateCloud(templatePayload);
      if (applyNow && targetProyectoId) {
        const inst = instantiateTemplateForProject({
          template: templatePayload,
          proyecto: targetProyecto,
          roleAssignments,
          startDate,
          periodDate
        });
        const listPayload = {
          ...inst.list,
          serviceCategory: inst.list.serviceCategory || inst.list.category || 'custom'
        };
        const normalizedTasks = inst.tasks.map((t) => ({
          ...t,
          priority: toRulePriority(t.priority)
        }));
        await saveWorkListCloud(listPayload);
        await saveWorkTasksBatchCloud(normalizedTasks);
        await onApplied?.([listPayload], normalizedTasks, targetProyectoId);
        onClose?.();
        return;
      }
      setSelectedTemplateIds((prev) => Array.from(new Set([...prev, templatePayload.id])));
      setActiveTab('gallery');
    } finally {
      setSavingTpl(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
      <section className="w-full max-w-6xl max-h-[90vh] bg-[#080b11] border border-slate-800 rounded-2xl flex flex-col overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 bg-[#0c1017] border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-orange-400" />
            <h2 className="text-sm font-bold text-white text-pretty">
              Centro de Plantillas Operativas & Playbooks
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <nav className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('gallery')}
                className={`px-4 py-2 rounded-lg text-xs font-bold leading-none ${
                  activeTab === 'gallery'
                    ? 'bg-orange-600 text-white'
                    : 'bg-[#0f1422] text-slate-400 border border-slate-800'
                }`}
              >
                Galería de Plantillas
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('builder')}
                className={`px-4 py-2 rounded-lg text-xs font-bold leading-none ${
                  activeTab === 'builder'
                    ? 'bg-orange-600 text-white'
                    : 'bg-[#0f1422] text-slate-400 border border-slate-800'
                }`}
              >
                Crear / Editar Plantilla
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('playbook')}
                className={`px-4 py-2 rounded-lg text-xs font-bold leading-none ${
                  activeTab === 'playbook'
                    ? 'bg-orange-600 text-white'
                    : 'bg-[#0f1422] text-slate-400 border border-slate-800'
                }`}
              >
                Importar desde Playbook
              </button>
            </nav>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#0f1422] border border-slate-800 text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'gallery' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Templates list */}
              <div className="lg:col-span-2 space-y-4">
                <div className="flex flex-wrap gap-2">
                  {NICHE_FILTERS.map((nf) => (
                    <button
                      key={nf.id}
                      type="button"
                      onClick={() => setNicheFilter(nf.id)}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold leading-none border ${
                        nicheFilter === nf.id
                          ? 'bg-orange-600 text-white border-orange-500'
                          : 'bg-[#0c1017] text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {nf.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredTemplates.map((tpl) => {
                    const selected = selectedTemplateIds.includes(tpl.id);
                    return (
                      <article
                        key={tpl.id}
                        onClick={() => toggleSelectTemplate(tpl.id)}
                        className={`p-4 rounded-xl border cursor-pointer space-y-2 transition-colors ${
                          selected
                            ? 'bg-orange-500/10 border-orange-500'
                            : 'bg-[#0c1017] border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-xs font-bold text-slate-100 text-pretty">
                            {tpl.name}
                          </h3>
                          <span
                            className={`p-2 rounded-lg border leading-none ${
                              selected
                                ? 'bg-orange-600 border-orange-500 text-white'
                                : 'bg-[#080b11] border-slate-700 text-slate-500'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 max-w-prose">{tpl.description}</p>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-400">
                          <span>{(tpl.tasks || []).length} tareas</span>
                          <div className="flex items-center gap-2">
                            {!tpl.isSystem && (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setTplForm(tpl);
                                    setActiveTab('builder');
                                  }}
                                  className="text-orange-400 hover:underline"
                                >
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteWorkTemplateCloud(tpl.id);
                                  }}
                                  className="text-rose-400 hover:underline"
                                >
                                  Eliminar
                                </button>
                              </>
                            )}
                            <span>{tpl.isSystem ? 'Sistema' : 'Personalizada'}</span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>

              {/* Provisioning panel */}
              <aside className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4 h-fit">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 text-pretty">
                  Configurar & Previsualizar ({selectedTemplates.length})
                </h3>

                <div className="space-y-2">
                  <label className="text-[11px] font-mono text-slate-400 block">
                    Proyecto / Cliente Destino
                  </label>
                  <select
                    value={targetProyectoId}
                    onChange={(e) => setTargetProyectoId(e.target.value)}
                    className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                  >
                    {proyectos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.codigo || 'PROY'} · {p.cliente?.empresa || p.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <label className="text-[11px] font-mono text-slate-400 block">Fecha Inicio</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs font-mono text-slate-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-mono text-slate-400 block">Período Fiscal</label>
                    <input
                      type="date"
                      value={periodDate}
                      onChange={(e) => setPeriodDate(e.target.value)}
                      className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs font-mono text-slate-200"
                    />
                  </div>
                </div>

                {requiredRoles.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <span className="text-[11px] font-mono text-slate-400 block">
                      Mapeo de Roles al Equipo
                    </span>
                    {requiredRoles.map((roleKey) => (
                      <div key={roleKey} className="space-y-2">
                        <label className="text-[11px] text-slate-300 block">
                          {ROLE_LABELS[roleKey] || roleKey}
                        </label>
                        <select
                          value={roleAssignments[roleKey] || ''}
                          onChange={(e) =>
                            setRoleAssignments((prev) => ({ ...prev, [roleKey]: e.target.value }))
                          }
                          className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                        >
                          <option value="">Sin asignar automáticamente</option>
                          {teamMembers.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} ({m.role})
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                )}

                {previewInstantiations.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-800 max-h-56 overflow-y-auto">
                    <span className="text-[11px] font-mono text-slate-400 block">
                      Vista Previa de Tareas Generadas
                    </span>
                    {previewInstantiations.map((inst) => (
                      <div
                        key={inst.list.id}
                        className="p-2 rounded-lg bg-[#080b11] border border-slate-800 space-y-2"
                      >
                        <p className="text-xs font-bold text-orange-300">{inst.list.name}</p>
                        <ul className="space-y-2">
                          {inst.tasks.slice(0, 6).map((t) => (
                            <li
                              key={t.id}
                              className="flex items-center justify-between gap-2 text-[11px] text-slate-300"
                            >
                              <span className="truncate">{t.title}</span>
                              <span className="font-mono text-slate-500 shrink-0">
                                {t.dueDate || '—'}
                              </span>
                            </li>
                          ))}
                          {inst.tasks.length > 6 && (
                            <li className="text-[10px] font-mono text-slate-500">
                              +{inst.tasks.length - 6} tareas adicionales
                            </li>
                          )}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  disabled={applying || selectedTemplates.length === 0 || !targetProyectoId}
                  onClick={handleApplyTemplates}
                  className="w-full py-2 px-4 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {applying
                      ? 'Creando Listas y Tareas...'
                      : `Aplicar ${selectedTemplates.length} Plantilla(s) al Proyecto`}
                  </span>
                </button>
              </aside>
            </div>
          )}

          {activeTab === 'builder' && (
            <form onSubmit={handleSaveCustomTemplate} className="space-y-4 max-w-4xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-[#0c1017] border border-slate-800">
                <div className="space-y-2">
                  <label className="text-xs font-mono text-slate-400 block">Nombre de Plantilla</label>
                  <input
                    type="text"
                    required
                    value={tplForm.name}
                    onChange={(e) => setTplForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Ej. Onboarding E-Commerce Shopify"
                    className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono text-slate-400 block">Nicho / Categoría</label>
                  <select
                    value={tplForm.category}
                    onChange={(e) => setTplForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full bg-[#080b11] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                  >
                    {NICHE_FILTERS.filter((n) => n.id !== 'all').map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2 space-y-2">
                  <label className="text-xs font-mono text-slate-400 block">Descripción</label>
                  <textarea
                    rows={2}
                    value={tplForm.description}
                    onChange={(e) => setTplForm((p) => ({ ...p, description: e.target.value }))}
                    className="w-full bg-[#080b11] border border-slate-800 rounded-lg p-2 text-xs text-slate-200"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 text-pretty">
                    Tareas de la Plantilla ({tplForm.tasks.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setTplForm((p) => ({
                        ...p,
                        tasks: [
                          ...p.tasks,
                          {
                            templateTaskId: `custom-${p.tasks.length + 1}`,
                            title: '',
                            description: '',
                            statusId: 'backlog',
                            priority: 'media',
                            type: 'task',
                            estimatedHours: 1.0,
                            clientVisible: false,
                            dueRule: { type: 'relative_days', offsetDays: p.tasks.length + 2 },
                            order: p.tasks.length
                          }
                        ]
                      }))
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 text-xs font-bold text-slate-200 leading-none"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar Tarea</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {tplForm.tasks.map((t, idx) => (
                    <div
                      key={t.templateTaskId || idx}
                      className="grid grid-cols-1 md:grid-cols-12 gap-2 p-2 rounded-lg bg-[#080b11] border border-slate-800 items-center"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Título de la tarea..."
                        value={t.title}
                        onChange={(e) => {
                          const next = [...tplForm.tasks];
                          next[idx] = { ...next[idx], title: e.target.value };
                          setTplForm((p) => ({ ...p, tasks: next }));
                        }}
                        className="md:col-span-5 bg-[#0c1017] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                      />
                      <select
                        value={t.priority}
                        onChange={(e) => {
                          const next = [...tplForm.tasks];
                          next[idx] = { ...next[idx], priority: e.target.value };
                          setTplForm((p) => ({ ...p, tasks: next }));
                        }}
                        className="md:col-span-2 bg-[#0c1017] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                      <select
                        value={t.type}
                        onChange={(e) => {
                          const next = [...tplForm.tasks];
                          next[idx] = { ...next[idx], type: e.target.value };
                          setTplForm((p) => ({ ...p, tasks: next }));
                        }}
                        className="md:col-span-2 bg-[#0c1017] border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200"
                      >
                        {TASK_TYPES.map((tp) => (
                          <option key={tp.id} value={tp.id}>
                            {tp.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        step="0.5"
                        value={t.estimatedHours}
                        onChange={(e) => {
                          const next = [...tplForm.tasks];
                          next[idx] = { ...next[idx], estimatedHours: Number(e.target.value) || 0 };
                          setTplForm((p) => ({ ...p, tasks: next }));
                        }}
                        className="md:col-span-1 bg-[#0c1017] border border-slate-800 rounded-lg px-2 py-2 text-xs font-mono text-slate-200"
                      />
                      <label className="md:col-span-1 flex items-center gap-2 text-[11px] text-slate-300">
                        <input
                          type="checkbox"
                          checked={Boolean(t.clientVisible)}
                          onChange={(e) => {
                            const next = [...tplForm.tasks];
                            next[idx] = { ...next[idx], clientVisible: e.target.checked };
                            setTplForm((p) => ({ ...p, tasks: next }));
                          }}
                          className="w-4 h-4 accent-emerald-500"
                        />
                        <span>Vis.</span>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setTplForm((p) => ({
                            ...p,
                            tasks: p.tasks.filter((_, i) => i !== idx)
                          }))
                        }
                        className="md:col-span-1 p-2 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTplForm(DEFAULT_CUSTOM_TEMPLATE_FORM)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-xs text-slate-300"
                >
                  Reiniciar
                </button>
                <button
                  type="submit"
                  disabled={savingTpl}
                  className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold"
                >
                  {savingTpl ? 'Guardando...' : 'Guardar Plantilla en Biblioteca'}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'playbook' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-orange-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 text-pretty">
                    Seleccionar Playbook de Agencia
                  </h3>
                </div>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {playbooks.map((pb) => (
                    <button
                      key={pb.slug}
                      type="button"
                      onClick={() => setSelectedPlaybookSlug(pb.slug)}
                      className={`w-full text-left p-4 rounded-xl border space-y-2 ${
                        selectedPlaybookSlug === pb.slug
                          ? 'bg-orange-500/10 border-orange-500'
                          : 'bg-[#080b11] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-100">{pb.titulo}</p>
                      <p className="text-[11px] text-slate-400 max-w-prose">{pb.resumen}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 text-pretty">
                  Tareas Extraídas ({playbookPreviewTemplate?.tasks?.length || 0})
                </h3>
                {playbookPreviewTemplate && (
                  <>
                    <div className="space-y-2 max-h-80 overflow-y-auto">
                      {playbookPreviewTemplate.tasks.map((t, idx) => (
                        <div
                          key={t.templateTaskId || idx}
                          className="p-2 rounded-lg bg-[#080b11] border border-slate-800 text-xs text-slate-200"
                        >
                          <p className="font-semibold">{t.title}</p>
                          {t.description && (
                            <p className="text-[11px] text-slate-400">{t.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
                      <button
                        type="button"
                        disabled={savingTpl}
                        onClick={() => handleSavePlaybookAsTemplate(false)}
                        className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
                      >
                        Guardar en Biblioteca
                      </button>
                      <button
                        type="button"
                        disabled={savingTpl || !targetProyectoId}
                        onClick={() => handleSavePlaybookAsTemplate(true)}
                        className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold"
                      >
                        Guardar & Aplicar a {targetProyecto?.cliente?.empresa || 'Proyecto'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

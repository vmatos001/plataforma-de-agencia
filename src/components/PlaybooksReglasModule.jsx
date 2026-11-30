import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  BookOpen,
  Plus,
  Upload,
  Download,
  Search,
  ShieldAlert,
  Sparkles,
  Save,
  Archive,
  RotateCcw,
  Edit3,
  Eye,
  CheckCircle2,
  Cloud,
  Tag,
  Layers,
  Copy,
  Check
} from 'lucide-react';
import {
  PLAYBOOK_DOC_ID,
  PLAYBOOK_MODULE_NAME,
  PLAYBOOK_CATEGORIES,
  PLAYBOOK_SERVICES,
  DEFAULT_AGENCY_PLAYBOOKS,
  slugifyPlaybook
} from '../constants/defaultAgencyPlaybooks';
import {
  getAppStateCloud,
  saveAppStateCloud,
  subscribeAppStateCloud
} from '../services/firestoreSyncService';

const BADGE_STYLES = {
  amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  orange: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  sky: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  indigo: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  rose: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  violet: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  slate: 'bg-slate-500/15 text-slate-300 border-slate-500/30'
};

function getCategoryMeta(catId) {
  return PLAYBOOK_CATEGORIES.find(c => c.id === catId) || PLAYBOOK_CATEGORIES[1];
}

function renderInlineMarkdown(text) {
  const parts = String(text || '').split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-800/90 text-orange-300 font-mono text-[11px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function MarkdownPreview({ content }) {
  const lines = String(content || '').split('\n');
  return (
    <div className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed === '---') {
          return <hr key={i} className="border-slate-800 my-3" />;
        }
        if (trimmed.startsWith('### ')) {
          return (
            <h3 key={i} className="text-sm font-bold text-orange-300 pt-2">
              {renderInlineMarkdown(trimmed.slice(4))}
            </h3>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h2 key={i} className="text-base font-bold text-white pt-3 pb-1 border-b border-slate-800/80">
              {renderInlineMarkdown(trimmed.slice(3))}
            </h2>
          );
        }
        if (trimmed.startsWith('# ')) {
          return (
            <h1 key={i} className="text-lg font-extrabold text-white pb-1">
              {renderInlineMarkdown(trimmed.slice(2))}
            </h1>
          );
        }
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote
              key={i}
              className="pl-3 py-1.5 border-l-2 border-orange-500/70 bg-orange-500/5 text-slate-200 italic rounded-r-lg text-xs"
            >
              {renderInlineMarkdown(trimmed.slice(2))}
            </blockquote>
          );
        }
        if (trimmed.startsWith('- [ ] ') || trimmed.startsWith('- [x] ')) {
          const checked = trimmed.startsWith('- [x] ');
          return (
            <div key={i} className="flex items-start gap-2 pl-2 text-xs">
              <span className={`mt-0.5 inline-block w-3.5 h-3.5 rounded border text-center leading-3 ${
                checked
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                  : 'border-slate-600 text-transparent'
              }`}>
                ✓
              </span>
              <span>{renderInlineMarkdown(trimmed.slice(6))}</span>
            </div>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={i} className="flex items-start gap-2 pl-2">
              <span className="text-orange-400 mt-1">•</span>
              <span>{renderInlineMarkdown(trimmed.slice(2))}</span>
            </div>
          );
        }
        const numbered = trimmed.match(/^(\d+)\.\s+(.*)$/);
        if (numbered) {
          return (
            <div key={i} className="flex items-start gap-2 pl-2">
              <span className="text-orange-400 font-mono text-xs mt-0.5">{numbered[1]}.</span>
              <span>{renderInlineMarkdown(numbered[2])}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineMarkdown(trimmed)}</p>;
      })}
    </div>
  );
}

export default function PlaybooksReglasModule({ currentUser }) {
  const [playbooks, setPlaybooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const [selectedSlug, setSelectedSlug] = useState(null);
  const [mode, setMode] = useState('view'); // 'view' | 'edit'
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [onlyMandatory, setOnlyMandatory] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState(false);

  const [draft, setDraft] = useState(null);
  const fileInputRef = useRef(null);

  const showToast = (message, tone = 'success') => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    let mounted = true;

    async function initCloud() {
      try {
        const payload = await getAppStateCloud(PLAYBOOK_DOC_ID);
        if (!mounted) return;

        if (payload && Array.isArray(payload.playbooks) && payload.playbooks.length > 0) {
          setPlaybooks(payload.playbooks);
          setSelectedSlug(prev => prev || payload.playbooks[0].slug);
        } else {
          // Inicializar catálogo fundacional en Cloud Firestore
          const seeded = DEFAULT_AGENCY_PLAYBOOKS.map(p => ({ ...p }));
          setPlaybooks(seeded);
          setSelectedSlug(seeded[0].slug);
          await saveAppStateCloud(PLAYBOOK_DOC_ID, PLAYBOOK_MODULE_NAME, {
            versionSchema: 1,
            playbooks: seeded
          });
        }
      } catch (err) {
        console.warn('[PlaybooksReglasModule] Error cargando desde Firestore:', err);
        setPlaybooks(DEFAULT_AGENCY_PLAYBOOKS);
        setSelectedSlug(DEFAULT_AGENCY_PLAYBOOKS[0].slug);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initCloud();

    const unsub = subscribeAppStateCloud(PLAYBOOK_DOC_ID, (payload) => {
      if (payload && Array.isArray(payload.playbooks)) {
        setPlaybooks(payload.playbooks);
      }
    });

    return () => {
      mounted = false;
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  const persistPlaybooks = async (nextList, successMsg) => {
    setSaving(true);
    try {
      await saveAppStateCloud(PLAYBOOK_DOC_ID, PLAYBOOK_MODULE_NAME, {
        versionSchema: 1,
        playbooks: nextList
      });
      setPlaybooks(nextList);
      if (successMsg) showToast(successMsg, 'success');
      return true;
    } catch (err) {
      console.error('[PlaybooksReglasModule] Error guardando en Firestore:', err);
      showToast('Error guardando en Cloud Firestore', 'error');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const filteredPlaybooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return playbooks.filter(p => {
      if (!showArchived && p.activo === false) return false;
      if (onlyMandatory && !p.obligatorio) return false;
      if (categoryFilter !== 'ALL' && p.categoria !== categoryFilter) return false;
      if (q) {
        const haystack = [
          p.titulo,
          p.slug,
          p.resumen,
          p.servicio,
          ...(Array.isArray(p.tags) ? p.tags : [])
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [playbooks, searchQuery, categoryFilter, onlyMandatory, showArchived]);

  const selectedPlaybook = useMemo(
    () => playbooks.find(p => p.slug === selectedSlug) || filteredPlaybooks[0] || null,
    [playbooks, selectedSlug, filteredPlaybooks]
  );

  const stats = useMemo(() => {
    const active = playbooks.filter(p => p.activo !== false);
    const mandatory = active.filter(p => p.obligatorio);
    const servicesCount = new Set(active.map(p => p.servicio || 'General')).size;
    return { totalActivos: active.length, obligatorios: mandatory.length, servicios: servicesCount };
  }, [playbooks]);

  const handleStartNew = (useServiceTemplate = false) => {
    const template = playbooks.find(p => p.slug === 'plantilla-playbook-nuevo-servicio');
    const newDraft = {
      isNew: true,
      slug: '',
      titulo: useServiceTemplate ? 'Playbook de Servicio: Paid Media / SEO' : '',
      categoria: useServiceTemplate ? 'paid_media' : 'kaizen',
      servicio: useServiceTemplate ? 'Paid Media (Ads)' : 'General',
      resumen: '',
      obligatorio: !useServiceTemplate,
      activo: true,
      origen: 'crm',
      tagsInput: useServiceTemplate ? 'paid-media, sop, servicio' : 'kaizen, regla',
      contenidoMarkdown: useServiceTemplate && template
        ? template.contenidoMarkdown
        : '# Título del Playbook o Regla\n\n## 1. Objetivo\n-\n\n## 2. Reglas Operativas\n-\n\n## 3. Checklist de Validación\n- [ ] \n'
    };
    setDraft(newDraft);
    setMode('edit');
  };

  const handleStartEdit = (pb) => {
    if (!pb) return;
    setDraft({
      isNew: false,
      originalSlug: pb.slug,
      slug: pb.slug,
      titulo: pb.titulo,
      categoria: pb.categoria || 'operaciones',
      servicio: pb.servicio || 'General',
      resumen: pb.resumen || '',
      obligatorio: Boolean(pb.obligatorio),
      activo: pb.activo !== false,
      origen: pb.origen || 'crm',
      tagsInput: Array.isArray(pb.tags) ? pb.tags.join(', ') : '',
      contenidoMarkdown: pb.contenidoMarkdown || ''
    });
    setMode('edit');
  };

  const handleSaveDraft = async () => {
    if (!draft || !draft.titulo.trim()) {
      showToast('El título es obligatorio', 'error');
      return;
    }

    const now = new Date().toISOString();
    const targetSlug = slugifyPlaybook(draft.slug || draft.titulo);
    const tags = String(draft.tagsInput || '')
      .split(',')
      .map(t => t.trim().toLowerCase())
      .filter(Boolean);

    const existingIdx = playbooks.findIndex(
      p => p.slug === (draft.isNew ? targetSlug : draft.originalSlug)
    );
    const existing = existingIdx >= 0 ? playbooks[existingIdx] : null;

    const record = {
      slug: targetSlug,
      titulo: draft.titulo.trim(),
      categoria: draft.categoria || 'operaciones',
      servicio: draft.servicio || 'General',
      resumen: draft.resumen.trim(),
      obligatorio: Boolean(draft.obligatorio),
      activo: draft.activo !== false,
      version: existing ? (Number(existing.version) || 1) + 1 : 1,
      origen: draft.origen || existing?.origen || 'crm',
      tags: Array.from(new Set(tags)),
      contenidoMarkdown: draft.contenidoMarkdown || '',
      creadoEn: existing?.creadoEn || now,
      actualizadoEn: now,
      actualizadoPor: currentUser?.nombre || 'Víctor Matos'
    };

    const nextList = [...playbooks];
    if (existingIdx >= 0) {
      nextList[existingIdx] = record;
    } else {
      nextList.unshift(record);
    }

    const ok = await persistPlaybooks(
      nextList,
      existing ? `Playbook actualizado a v${record.version} en Cloud` : 'Nuevo playbook guardado en Cloud'
    );
    if (ok) {
      setSelectedSlug(record.slug);
      setMode('view');
      setDraft(null);
    }
  };

  const handleToggleArchive = async (pb) => {
    if (!pb) return;
    const nextActive = pb.activo === false;
    const nextList = playbooks.map(item =>
      item.slug === pb.slug
        ? {
            ...item,
            activo: nextActive,
            actualizadoEn: new Date().toISOString(),
            actualizadoPor: currentUser?.nombre || 'Víctor Matos'
          }
        : item
    );
    await persistPlaybooks(
      nextList,
      nextActive ? 'Playbook reactivado' : 'Playbook archivado'
    );
  };

  const handleImportMarkdownFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    const now = new Date().toISOString();
    const nextList = [...playbooks];
    let importedCount = 0;
    let lastSlug = selectedSlug;

    for (const file of files) {
      const text = await file.text();
      const baseName = file.name.replace(/\.(md|markdown|txt)$/i, '').trim();
      const firstHeading = text.match(/^#\s+(.+)$/m)?.[1]?.trim();
      const titulo = firstHeading || baseName;
      const slug = slugifyPlaybook(baseName || titulo);
      const idx = nextList.findIndex(p => p.slug === slug);
      const existing = idx >= 0 ? nextList[idx] : null;

      const record = {
        slug,
        titulo,
        categoria: existing?.categoria || 'operaciones',
        servicio: existing?.servicio || 'General',
        resumen: existing?.resumen || `Importado desde ${file.name} (Segundo Cerebro / Markdown).`,
        obligatorio: existing ? Boolean(existing.obligatorio) : false,
        activo: true,
        version: existing ? (Number(existing.version) || 1) + 1 : 1,
        origen: 'segundo_cerebro',
        tags: existing?.tags || ['importado', 'playbook'],
        contenidoMarkdown: text,
        creadoEn: existing?.creadoEn || now,
        actualizadoEn: now,
        actualizadoPor: currentUser?.nombre || 'Víctor Matos'
      };

      if (idx >= 0) {
        nextList[idx] = record;
      } else {
        nextList.unshift(record);
      }
      lastSlug = slug;
      importedCount += 1;
    }

    event.target.value = '';
    const ok = await persistPlaybooks(
      nextList,
      `${importedCount} playbook(s) importado(s) a Cloud Firestore`
    );
    if (ok && lastSlug) {
      setSelectedSlug(lastSlug);
      setMode('view');
    }
  };

  const handleExportMarkdown = (pb) => {
    if (!pb) return;
    const blob = new Blob([pb.contenidoMarkdown || ''], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pb.slug}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySlug = (slug) => {
    if (!slug) return;
    navigator.clipboard?.writeText(slug).catch(() => {});
    setCopiedSlug(true);
    setTimeout(() => setCopiedSlug(false), 1800);
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* TOAST */}
      {toast && (
        <div className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl border text-xs font-semibold shadow-2xl flex items-center gap-2 ${
          toast.tone === 'error'
            ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
            : 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
        }`}>
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* HEADER EJECUTIVO */}
      <div className="rounded-2xl bg-[#0f1422] border border-slate-800/90 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">
                Manual Operativo, Playbooks & Mejora Continua (Kaizen)
              </h1>
              <p className="text-xs text-slate-400">
                Fuente Única de la Verdad en Cloud Firestore para alinear a todos los agentes de IA y escalar nuevos servicios (Web, SEO, Paid Media, IA).
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
              <Cloud className="w-3.5 h-3.5 text-emerald-400" />
              <span>{stats.totalActivos} activos en Cloud</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>{stats.obligatorios} obligatorios para Agentes IA</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-400 font-mono">
              <Sparkles className="w-3 h-3 text-orange-400" />
              <span>MCP: list_agency_playbooks · get_agency_playbook</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.markdown,.txt"
            multiple
            onChange={handleImportMarkdownFiles}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={saving}
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Importar archivos .md desde Segundo Cerebro / Obsidian"
          >
            <Upload className="w-3.5 h-3.5 text-orange-400" />
            <span>Importar .md</span>
          </button>
          <button
            onClick={() => handleStartNew(true)}
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span>Nuevo Servicio</span>
          </button>
          <button
            onClick={() => handleStartNew(false)}
            className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-orange-600/20 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nueva Regla / Playbook</span>
          </button>
        </div>
      </div>

      {/* BARRA DE FILTROS */}
      <div className="rounded-2xl bg-[#0f1422] border border-slate-800/80 p-3 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por título, servicio, tag o slug..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#080b11] border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-orange-500/60"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#080b11] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-orange-500/60"
          >
            <option value="ALL">Todas las categorías</option>
            {PLAYBOOK_CATEGORIES.map(c => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>

          <button
            onClick={() => setOnlyMandatory(v => !v)}
            className={`px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
              onlyMandatory
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                : 'bg-[#080b11] border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Solo Obligatorios
          </button>

          <button
            onClick={() => setShowArchived(v => !v)}
            className={`px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
              showArchived
                ? 'bg-slate-700/40 border-slate-600 text-slate-200'
                : 'bg-[#080b11] border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Ver Archivados
          </button>
        </div>
      </div>

      {/* GRID PRINCIPAL: LISTA + VISOR/EDITOR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* COLUMNA IZQUIERDA: ÍNDICE */}
        <div className="lg:col-span-4 space-y-2.5">
          {loading ? (
            <div className="p-6 rounded-2xl bg-[#0f1422] border border-slate-800 text-center text-xs text-slate-400">
              Sincronizando playbooks desde Cloud Firestore...
            </div>
          ) : filteredPlaybooks.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#0f1422] border border-slate-800 text-center text-xs text-slate-400">
              No hay playbooks que coincidan con los filtros actuales.
            </div>
          ) : (
            filteredPlaybooks.map(pb => {
              const cat = getCategoryMeta(pb.categoria);
              const isSelected = mode === 'view' && selectedPlaybook?.slug === pb.slug;
              return (
                <button
                  key={pb.slug}
                  onClick={() => {
                    setSelectedSlug(pb.slug);
                    setMode('view');
                    setDraft(null);
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-orange-500/10 border-orange-500/40 shadow-lg shadow-orange-950/20'
                      : 'bg-[#0f1422] border-slate-800/80 hover:border-slate-700'
                  } ${pb.activo === false ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${BADGE_STYLES[cat.badge]}`}>
                      {cat.label}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {pb.obligatorio && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold uppercase tracking-wider">
                          Obligatorio
                        </span>
                      )}
                      <span className="text-[10px] font-mono text-slate-500">v{pb.version || 1}</span>
                    </div>
                  </div>

                  <div className="text-xs font-bold text-white leading-snug">
                    {pb.titulo}
                  </div>

                  {pb.resumen && (
                    <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                      {pb.resumen}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                    <span>{pb.servicio || 'General'}</span>
                    <span className="font-mono">{pb.origen === 'segundo_cerebro' ? 'Segundo Cerebro' : pb.origen}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* COLUMNA DERECHA: VISOR O EDITOR */}
        <div className="lg:col-span-8">
          {mode === 'edit' && draft ? (
            <div className="rounded-2xl bg-[#0f1422] border border-slate-800 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-orange-400" />
                  <span>{draft.isNew ? 'Crear Nuevo Playbook / Regla' : `Editando: ${draft.titulo}`}</span>
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setMode('view');
                      setDraft(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleSaveDraft}
                    disabled={saving}
                    className="px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'Guardando...' : 'Guardar en Cloud'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Título *</label>
                  <input
                    type="text"
                    value={draft.titulo}
                    onChange={(e) => setDraft(d => ({ ...d, titulo: e.target.value }))}
                    placeholder="Ej. Playbook Paid Media Meta & Google Ads"
                    className="w-full px-3 py-2 rounded-xl bg-[#080b11] border border-slate-800 text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Slug MCP (opcional, auto-generado)</label>
                  <input
                    type="text"
                    value={draft.slug}
                    onChange={(e) => setDraft(d => ({ ...d, slug: e.target.value }))}
                    placeholder={slugifyPlaybook(draft.titulo) || 'playbook-ejemplo'}
                    className="w-full px-3 py-2 rounded-xl bg-[#080b11] border border-slate-800 text-xs font-mono text-slate-300 focus:outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Categoría</label>
                  <select
                    value={draft.categoria}
                    onChange={(e) => setDraft(d => ({ ...d, categoria: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#080b11] border border-slate-800 text-xs text-white focus:outline-none focus:border-orange-500"
                  >
                    {PLAYBOOK_CATEGORIES.map(c => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Línea de Servicio</label>
                  <input
                    list="goglite-services-list"
                    value={draft.servicio}
                    onChange={(e) => setDraft(d => ({ ...d, servicio: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#080b11] border border-slate-800 text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                  <datalist id="goglite-services-list">
                    {PLAYBOOK_SERVICES.map(s => <option key={s} value={s} />)}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Resumen ejecutivo (para índice MCP)</label>
                <input
                  type="text"
                  value={draft.resumen}
                  onChange={(e) => setDraft(d => ({ ...d, resumen: e.target.value }))}
                  placeholder="Descripción breve de 1-2 líneas sobre cuándo aplicar este playbook"
                  className="w-full px-3 py-2 rounded-xl bg-[#080b11] border border-slate-800 text-xs text-white focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Tags (separados por coma)</label>
                  <input
                    type="text"
                    value={draft.tagsInput}
                    onChange={(e) => setDraft(d => ({ ...d, tagsInput: e.target.value }))}
                    placeholder="kaizen, onboarding, paid-media"
                    className="w-full px-3 py-2 rounded-xl bg-[#080b11] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-orange-500"
                  />
                </div>
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 cursor-pointer mt-4 md:mt-0">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.obligatorio)}
                    onChange={(e) => setDraft(d => ({ ...d, obligatorio: e.target.checked }))}
                    className="accent-orange-500"
                  />
                  <span className="text-xs text-amber-200 font-medium">
                    Lectura obligatoria para todo Agente IA (ALL_MANDATORY)
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Contenido en Markdown (nunca guardar contraseñas en texto plano)
                </label>
                <textarea
                  rows={16}
                  value={draft.contenidoMarkdown}
                  onChange={(e) => setDraft(d => ({ ...d, contenidoMarkdown: e.target.value }))}
                  className="w-full p-3.5 rounded-xl bg-[#080b11] border border-slate-800 text-xs font-mono text-slate-200 leading-relaxed focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>
          ) : selectedPlaybook ? (
            <div className="rounded-2xl bg-[#0f1422] border border-slate-800 p-6 space-y-5">
              {/* CABECERA DEL DOCUMENTO */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                      BADGE_STYLES[getCategoryMeta(selectedPlaybook.categoria).badge]
                    }`}>
                      {getCategoryMeta(selectedPlaybook.categoria).label}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-300">
                      {selectedPlaybook.servicio || 'General'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-400">
                      v{selectedPlaybook.version || 1}
                    </span>
                    {selectedPlaybook.obligatorio && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-[10px] font-bold text-amber-300">
                        Obligatorio MCP
                      </span>
                    )}
                    {selectedPlaybook.activo === false && (
                      <span className="px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/30 text-[10px] font-bold text-rose-300">
                        Archivado
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-bold text-white">{selectedPlaybook.titulo}</h2>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                    <button
                      onClick={() => handleCopySlug(selectedPlaybook.slug)}
                      className="inline-flex items-center gap-1 font-mono text-slate-400 hover:text-orange-400 transition-colors cursor-pointer"
                      title="Copiar slug para consulta MCP"
                    >
                      <span>slug: {selectedPlaybook.slug}</span>
                      {copiedSlug ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                    <span>·</span>
                    <span>Actualizado por {selectedPlaybook.actualizadoPor || 'Goglite'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleExportMarkdown(selectedPlaybook)}
                    className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 transition-colors cursor-pointer"
                    title="Descargar .md"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleToggleArchive(selectedPlaybook)}
                    className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 transition-colors cursor-pointer"
                    title={selectedPlaybook.activo === false ? 'Reactivar playbook' : 'Archivar playbook'}
                  >
                    {selectedPlaybook.activo === false ? (
                      <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Archive className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </button>
                  <button
                    onClick={() => handleStartEdit(selectedPlaybook)}
                    className="px-3 py-2 rounded-xl bg-orange-600/20 hover:bg-orange-600/30 border border-orange-500/40 text-orange-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>
                </div>
              </div>

              {/* TAGS */}
              {Array.isArray(selectedPlaybook.tags) && selectedPlaybook.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <Tag className="w-3 h-3 text-slate-500" />
                  {selectedPlaybook.tags.map(tag => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-[10px] text-slate-400 font-mono"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {/* CONTENIDO MARKDOWN */}
              <div className="p-5 rounded-xl bg-[#080b11] border border-slate-800/80">
                <MarkdownPreview content={selectedPlaybook.contenidoMarkdown} />
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#0f1422] border border-slate-800 p-10 text-center space-y-3">
              <Eye className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400">
                Selecciona un playbook de la izquierda o crea uno nuevo para comenzar.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

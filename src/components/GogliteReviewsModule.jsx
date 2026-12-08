import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Plus,
  QrCode,
  ExternalLink,
  Pencil,
  Trash2,
  MessageSquareLock,
  Building2,
  CheckCircle2,
  AlertTriangle,
  Star,
  Sparkles,
  X,
  FileText,
  FileSpreadsheet,
  FileDown,
  Upload,
  RefreshCw,
  Import,
  Globe,
  ArrowUp,
  ArrowDown,
  Lock,
  ListChecks
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { DEFAULT_AGENCY_BRANDING } from '../constants/defaultAgencyBranding';
import {
  getCrmLeadsCloud,
  getReviewBusinessesCloud,
  saveReviewBusinessCloud,
  deleteReviewBusinessCloud,
  getAllReviewSubmissionsCloud
} from '../services/firestoreSyncService';
import ReviewsQrStudioModal from './ReviewsQrStudioModal.jsx';
import {
  computeReviewsReportMetrics,
  exportReviewsReportExcelCsv,
  exportReviewsReportMarkdown,
  exportReviewsReportPdf
} from '../utils/reviewsReportExporter.js';

const FALLBACK_PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    defaultMonthlyAiLimit: 100,
    summary: '100 borradores IA/mes · Enlaces QR y WhatsApp · Bandeja de feedback interno.'
  },
  {
    id: 'pro',
    name: 'Pro',
    defaultMonthlyAiLimit: 300,
    summary: '300 borradores IA/mes · Todo lo de Starter + Widget Botón/Pop-up web + Colores y logo.'
  },
  {
    id: 'agency',
    name: 'Agency',
    defaultMonthlyAiLimit: 1000,
    summary: '1,000 borradores IA/mes · Todo lo de Pro + Marca blanca (oculta el pie Goglite Reviews).'
  }
];

const MAX_QUESTIONS = 5;

const DEFAULT_REVIEW_QUESTIONS = [
  {
    id: 'liked_most',
    label: '¿Qué fue lo que más te gustó de tu experiencia?',
    placeholder: 'Ej. La claridad al explicarme todo, la calidad del trabajo...',
    helperText: '',
    isInternalOnly: false,
    required: true
  },
  {
    id: 'improvement',
    label: '¿Hay algo en lo que podamos mejorar?',
    placeholder: 'Opcional — esta respuesta es privada para nuestro equipo.',
    helperText: 'Solo uso interno para mejorar nuestro servicio. No se incluye en el borrador público.',
    isInternalOnly: true,
    required: false
  },
  {
    id: 'staff_service',
    label: '¿Cómo fue la atención de nuestro equipo?',
    placeholder: 'Ej. Muy amables, atentos y profesionales.',
    helperText: '',
    isInternalOnly: false,
    required: false
  },
  {
    id: 'wait_time',
    label: '¿El tiempo de respuesta o entrega fue el adecuado?',
    placeholder: 'Ej. Sí, cumplieron a tiempo y fue muy ágil.',
    helperText: '',
    isInternalOnly: false,
    required: false
  }
];

const QUESTION_TEMPLATES = {
  servicios: {
    label: 'Servicios / Agencia',
    questions: DEFAULT_REVIEW_QUESTIONS
  },
  salud: {
    label: 'Clínica / Salud',
    questions: [
      {
        id: 'liked_most',
        label: '¿Qué fue lo que más valoraste de tu consulta o tratamiento?',
        placeholder: 'Ej. La paciencia del doctor, la limpieza, la explicación clara...',
        helperText: '',
        isInternalOnly: false,
        required: true
      },
      {
        id: 'improvement',
        label: '¿Hay algo en lo que podamos mejorar en tu próxima visita?',
        placeholder: 'Opcional — solo lo verá nuestro equipo interno.',
        helperText: 'Solo uso interno. No se incluye en el borrador público.',
        isInternalOnly: true,
        required: false
      },
      {
        id: 'staff_service',
        label: '¿Cómo fue el trato del personal y especialistas?',
        placeholder: 'Ej. Muy atentos, amables y profesionales.',
        helperText: '',
        isInternalOnly: false,
        required: false
      },
      {
        id: 'wait_time',
        label: '¿Cómo fue la puntualidad y comodidad de las instalaciones?',
        placeholder: 'Ej. Me atendieron a tiempo y todo muy cómodo.',
        helperText: '',
        isInternalOnly: false,
        required: false
      }
    ]
  },
  restaurante: {
    label: 'Restaurante / Café',
    questions: [
      {
        id: 'liked_most',
        label: '¿Qué plato, bebida o detalle te gustó más?',
        placeholder: 'Ej. El sabor de la comida, las porciones, el café...',
        helperText: '',
        isInternalOnly: false,
        required: true
      },
      {
        id: 'improvement',
        label: '¿Algo que podamos mejorar en cocina o servicio?',
        placeholder: 'Opcional — comentario privado para gerencia.',
        helperText: 'Solo uso interno. No se incluye en el borrador público.',
        isInternalOnly: true,
        required: false
      },
      {
        id: 'staff_service',
        label: '¿Cómo te atendió nuestro equipo?',
        placeholder: 'Ej. Meseros súper atentos y rápidos.',
        helperText: '',
        isInternalOnly: false,
        required: false
      },
      {
        id: 'ambiance',
        label: '¿Qué te pareció el ambiente y tiempo de entrega?',
        placeholder: 'Ej. Lugar agradable y la comida salió rápido.',
        helperText: '',
        isInternalOnly: false,
        required: false
      }
    ]
  },
  turismo: {
    label: 'Transporte / Turismo',
    questions: [
      {
        id: 'liked_most',
        label: '¿Qué fue lo mejor de tu traslado o excursión?',
        placeholder: 'Ej. Puntualidad en el aeropuerto, vehículo impecable...',
        helperText: '',
        isInternalOnly: false,
        required: true
      },
      {
        id: 'improvement',
        label: '¿Hay algún detalle que podamos mejorar?',
        placeholder: 'Opcional — feedback privado para nuestro equipo.',
        helperText: 'Solo uso interno. No se incluye en el borrador público.',
        isInternalOnly: true,
        required: false
      },
      {
        id: 'driver_service',
        label: '¿Cómo fue la atención del conductor o guía?',
        placeholder: 'Ej. Muy amable, seguro al conducir y servicial.',
        helperText: '',
        isInternalOnly: false,
        required: false
      },
      {
        id: 'comfort',
        label: '¿El vehículo y la puntualidad cumplieron tus expectativas?',
        placeholder: 'Ej. Sí, cómodo, con aire acondicionado y a tiempo.',
        helperText: '',
        isInternalOnly: false,
        required: false
      }
    ]
  },
  comercio: {
    label: 'Tienda / Comercio',
    questions: [
      {
        id: 'liked_most',
        label: '¿Qué fue lo que más te gustó del producto o compra?',
        placeholder: 'Ej. La calidad, buen precio, variedad...',
        helperText: '',
        isInternalOnly: false,
        required: true
      },
      {
        id: 'improvement',
        label: '¿En qué podemos mejorar tu experiencia de compra?',
        placeholder: 'Opcional — comentario privado para nuestro equipo.',
        helperText: 'Solo uso interno. No se incluye en el borrador público.',
        isInternalOnly: true,
        required: false
      },
      {
        id: 'staff_service',
        label: '¿Cómo fue la asesoría y atención recibida?',
        placeholder: 'Ej. Me ayudaron rápido a elegir lo que necesitaba.',
        helperText: '',
        isInternalOnly: false,
        required: false
      }
    ]
  }
};

const EMPTY_FORM = {
  id: null,
  name: '',
  slug: '',
  category: '',
  tone: 'cercano, natural y profesional',
  locale: 'es-DO',
  googlePlaceId: '',
  googleReviewFallbackUrl: '',
  cmsSlug: '',
  crmLeadId: '',
  aiEnabled: true,
  monthlyAiLimit: 100,
  plan: 'starter',
  notifyEmail: '',
  isActive: true,
  questions: DEFAULT_REVIEW_QUESTIONS,
  branding: {
    primaryColor: '#0f172a',
    accentColor: '#2563eb',
    logoUrl: '',
    ogImageUrl: ''
  }
};

const GOGLITE_AGENCY_SEED = {
  id: 'biz_goglite',
  slug: 'goglite',
  name: 'Goglite',
  category: 'Agencia de diseño web, automatización e inteligencia artificial',
  tone: 'profesional, cercano y auténtico',
  locale: 'es-DO',
  googlePlaceId: 'ChIJ-WJJx3mJr44RoQQMEycchts',
  googleReviewFallbackUrl: '',
  cmsSlug: 'goglite',
  crmLeadId: '',
  branding: {
    primaryColor: '#0f172a',
    accentColor: '#ff6b00',
    logoUrl: '',
    ogImageUrl: ''
  },
  aiEnabled: true,
  monthlyAiLimit: 1000,
  usageByMonth: {},
  notifyEmail: 'info@goglite.com',
  plan: 'agency',
  planFeatures: { webWidget: true, customBranding: true, whiteLabel: true },
  isActive: true,
  stats: {
    aiUsedThisMonth: 0,
    monthlyAiLimit: 1000,
    totalSubmissions: 0,
    internalFeedbackCount: 0,
    googleClicks: 0
  }
};

function stripDerivedForFirestore(biz) {
  if (!biz || typeof biz !== 'object') return biz;
  const { stats, planFeatures, googleReviewUrl, ...clean } = biz;
  return clean;
}

async function apiJson(method, endpoint, body) {
  const res =
    body !== undefined
      ? await apiClient[method](endpoint, body)
      : await apiClient[method](endpoint);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(data?.error || `HTTP ${res.status}`);
  }
  return data;
}

function slugifyLocal(raw = '') {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export default function GogliteReviewsModule({ agencySettings = null }) {
  const [tab, setTab] = useState('businesses');
  const [status, setStatus] = useState(null);
  const [businesses, setBusinesses] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [filterBusinessId, setFilterBusinessId] = useState('');
  const [filterDays, setFilterDays] = useState('30');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [qrBusiness, setQrBusiness] = useState(null);
  const [editingForm, setEditingForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Catálogo para importar desde CRM / CMS
  const [crmClients, setCrmClients] = useState([]);
  const [cmsSites, setCmsSites] = useState([]);
  const [loadingSources, setLoadingSources] = useState(false);

  const agencyLogoUrl = agencySettings?.logoUrl || DEFAULT_AGENCY_BRANDING.logoUrl || '';
  const plans = status?.plans?.length ? status.plans : FALLBACK_PLANS;
  const publicBaseUrl =
    status?.publicBaseUrl ||
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_REVIEWS_PUBLIC_URL) ||
    'https://review.goglite.com';

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const subParams = new URLSearchParams();
      if (filterBusinessId) subParams.set('businessId', filterBusinessId);
      if (filterDays) subParams.set('days', filterDays);
      const subQuery = subParams.toString() ? `?${subParams.toString()}` : '';

      // 1. Estado de OpenRouter y configuración (con fallback público sin secretos)
      let stData = null;
      try {
        stData = await apiJson('get', '/api/reviews/status');
      } catch {
        try {
          stData = await apiJson('get', '/api/public/reviews/status');
        } catch {
          stData = null;
        }
      }
      setStatus(stData || null);

      // 2. Negocios y respuestas: primero API (Neon PostgreSQL), con respaldo Cloud Firestore
      let loadedBusinesses = null;
      let loadedSubmissions = null;
      try {
        const [bizData, subData] = await Promise.all([
          apiJson('get', '/api/reviews/businesses'),
          apiJson('get', `/api/reviews/submissions${subQuery}`)
        ]);
        loadedBusinesses = Array.isArray(bizData?.businesses) ? bizData.businesses : [];
        loadedSubmissions = Array.isArray(subData?.submissions) ? subData.submissions : [];
        // Espejo silencioso a Firestore para ClientCmsPortal
        if (loadedBusinesses.length > 0) {
          loadedBusinesses.forEach((b) => saveReviewBusinessCloud(stripDerivedForFirestore(b)));
        }
      } catch {
        const [cloudBiz, cloudSubs] = await Promise.all([
          getReviewBusinessesCloud(),
          getAllReviewSubmissionsCloud(filterBusinessId, filterDays)
        ]);
        if (cloudBiz.length === 0) {
          const seed = {
            ...GOGLITE_AGENCY_SEED,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          await saveReviewBusinessCloud(stripDerivedForFirestore(seed));
          loadedBusinesses = [seed];
        } else {
          loadedBusinesses = cloudBiz;
        }
        loadedSubmissions = cloudSubs;
      }

      // Auto-sincronizar logo oficial de la agencia en la ficha de Goglite si aún no tiene logo
      const normalizedBusinesses = (loadedBusinesses || []).map((b) => {
        if ((b.id === 'biz_goglite' || b.slug === 'goglite') && !b.branding?.logoUrl && agencyLogoUrl) {
          const withLogo = {
            ...b,
            branding: {
              ...(b.branding || {}),
              logoUrl: agencyLogoUrl
            }
          };
          apiJson('put', `/api/reviews/businesses/${encodeURIComponent(b.id)}`, {
            branding: withLogo.branding
          }).catch(() => {});
          saveReviewBusinessCloud(stripDerivedForFirestore(withLogo)).catch(() => {});
          return withLogo;
        }
        return b;
      });

      setBusinesses(normalizedBusinesses);
      setSubmissions(loadedSubmissions || []);
    } catch (err) {
      setLoadError(err?.message || 'No se pudo conectar con el servidor de Goglite Reviews.');
    } finally {
      setLoading(false);
    }
  }, [filterBusinessId, filterDays, agencyLogoUrl]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const loadImportSources = useCallback(async () => {
    setLoadingSources(true);
    try {
      const [leadsRes, cmsRes] = await Promise.allSettled([
        getCrmLeadsCloud(),
        apiJson('get', '/api/cms/sites')
      ]);
      if (leadsRes.status === 'fulfilled' && Array.isArray(leadsRes.value)) {
        setCrmClients(leadsRes.value);
      }
      if (cmsRes.status === 'fulfilled') {
        const list = Array.isArray(cmsRes.value)
          ? cmsRes.value
          : Array.isArray(cmsRes.value?.sites)
            ? cmsRes.value.sites
            : [];
        setCmsSites(list);
      }
    } catch {
      // Silencioso: la importación es opcional
    } finally {
      setLoadingSources(false);
    }
  }, []);

  const openNewBusinessModal = () => {
    setFormError('');
    setEditingForm({
      ...EMPTY_FORM,
      questions: DEFAULT_REVIEW_QUESTIONS.map((q) => ({ ...q })),
      branding: { ...EMPTY_FORM.branding }
    });
    if (crmClients.length === 0 && cmsSites.length === 0) {
      loadImportSources();
    }
  };

  const openEditBusinessModal = (biz) => {
    setFormError('');
    const existingQuestions =
      Array.isArray(biz.questions) && biz.questions.length > 0
        ? biz.questions.slice(0, MAX_QUESTIONS).map((q) => ({ ...q }))
        : DEFAULT_REVIEW_QUESTIONS.map((q) => ({ ...q }));
    setEditingForm({
      ...EMPTY_FORM,
      ...biz,
      cmsSlug: biz.cmsSlug || '',
      crmLeadId: biz.crmLeadId || '',
      questions: existingQuestions,
      branding: {
        ...EMPTY_FORM.branding,
        ...(biz.branding || {})
      }
    });
    if (crmClients.length === 0 && cmsSites.length === 0) {
      loadImportSources();
    }
  };

  const handleQuestionChange = (index, field, value) => {
    setEditingForm((prev) => {
      if (!prev) return prev;
      const next = [...(prev.questions || [])];
      const current = { ...next[index], [field]: value };
      if (field === 'isInternalOnly' && value && !current.helperText) {
        current.helperText = 'Solo uso interno para mejorar nuestro servicio. No se incluye en el borrador público.';
      }
      next[index] = current;
      return { ...prev, questions: next };
    });
  };

  const handleAddQuestion = () => {
    setEditingForm((prev) => {
      if (!prev) return prev;
      const list = prev.questions || [];
      if (list.length >= MAX_QUESTIONS) return prev;
      return {
        ...prev,
        questions: [
          ...list,
          {
            id: `q_${Date.now().toString(36).slice(-4)}`,
            label: '',
            placeholder: 'Escribe una breve respuesta...',
            helperText: '',
            isInternalOnly: false,
            required: false
          }
        ]
      };
    });
  };

  const handleRemoveQuestion = (index) => {
    setEditingForm((prev) => {
      if (!prev || (prev.questions || []).length <= 1) return prev;
      return {
        ...prev,
        questions: prev.questions.filter((_, i) => i !== index)
      };
    });
  };

  const handleMoveQuestion = (index, direction) => {
    setEditingForm((prev) => {
      if (!prev) return prev;
      const list = [...(prev.questions || [])];
      const target = index + direction;
      if (target < 0 || target >= list.length) return prev;
      [list[index], list[target]] = [list[target], list[index]];
      return { ...prev, questions: list };
    });
  };

  const applyQuestionTemplate = (templateKey) => {
    const tpl = QUESTION_TEMPLATES[templateKey];
    if (!tpl) return;
    setEditingForm((prev) =>
      prev ? { ...prev, questions: tpl.questions.map((q) => ({ ...q })) } : prev
    );
  };

  const applyImportFromCmsSite = (slug) => {
    const site = cmsSites.find((s) => s.slug === slug);
    if (!site || !editingForm) return;
    const brand = site.contenido?.branding || {};
    const detectedLogo =
      brand.logoUrl ||
      brand.logo ||
      site.branding?.logoUrl ||
      site.logoUrl ||
      (site.slug === 'goglite' ? agencyLogoUrl : '') ||
      '';
    setEditingForm((prev) => ({
      ...prev,
      name: brand.nombreMarca || site.nombre || prev.name,
      slug: prev.id ? prev.slug : slugifyLocal(site.slug || brand.nombreMarca || site.nombre),
      category: brand.categoriaNegocio || prev.category || 'Servicios profesionales',
      locale: site.pais === 'DO' ? 'es-DO' : site.pais === 'SV' ? 'es-SV' : prev.locale,
      notifyEmail: site.cliente?.email || prev.notifyEmail,
      cmsSlug: site.slug,
      branding: {
        ...prev.branding,
        accentColor: brand.colorPrimario || prev.branding.accentColor,
        logoUrl: detectedLogo || prev.branding.logoUrl
      }
    }));
  };

  const applyImportFromCrmLead = (leadId) => {
    const lead = crmClients.find((l) => l.id === leadId);
    if (!lead || !editingForm) return;
    const detectedLogo =
      lead.portalConfig?.logoUrl ||
      lead.portalConfig?.clientLogoUrl ||
      lead.logoUrl ||
      '';
    setEditingForm((prev) => ({
      ...prev,
      name: lead.empresa || prev.name,
      slug: prev.id ? prev.slug : slugifyLocal(lead.empresa),
      locale: lead.pais === 'DO' ? 'es-DO' : lead.pais === 'SV' ? 'es-SV' : prev.locale,
      notifyEmail: lead.email || prev.notifyEmail,
      crmLeadId: lead.id,
      branding: {
        ...prev.branding,
        logoUrl: detectedLogo || prev.branding.logoUrl
      }
    }));
  };

  const handlePlanChange = (planId) => {
    const selectedPlan = plans.find((p) => p.id === planId) || FALLBACK_PLANS[0];
    setEditingForm((prev) => ({
      ...prev,
      plan: selectedPlan.id,
      monthlyAiLimit: selectedPlan.defaultMonthlyAiLimit
    }));
  };

  const handleLogoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 110 * 1024) {
      setFormError('El logo debe pesar menos de 110 KB (usa PNG o WebP optimizado).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setEditingForm((prev) => ({
        ...prev,
        branding: { ...prev.branding, logoUrl: String(reader.result || '') }
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBusiness = async (e) => {
    e.preventDefault();
    if (!editingForm) return;
    setSaving(true);
    setFormError('');
    try {
      const cleanedQuestions = (editingForm.questions || [])
        .map((q, idx) => ({
          id: slugifyLocal(q.id || `q_${idx + 1}`) || `q_${idx + 1}`,
          label: String(q.label || '').trim(),
          placeholder: String(q.placeholder || '').trim(),
          helperText: String(q.helperText || '').trim(),
          isInternalOnly: Boolean(q.isInternalOnly),
          required: Boolean(q.required)
        }))
        .filter((q) => q.label.length > 0)
        .slice(0, MAX_QUESTIONS);

      if (cleanedQuestions.length === 0) {
        setFormError('Debes definir al menos 1 pregunta válida para la encuesta.');
        setSaving(false);
        return;
      }

      const payload = {
        name: editingForm.name,
        slug: editingForm.slug,
        category: editingForm.category,
        tone: editingForm.tone,
        locale: editingForm.locale,
        googlePlaceId: editingForm.googlePlaceId,
        googleReviewFallbackUrl: editingForm.googleReviewFallbackUrl,
        cmsSlug: editingForm.cmsSlug,
        crmLeadId: editingForm.crmLeadId,
        aiEnabled: editingForm.aiEnabled,
        monthlyAiLimit: Number(editingForm.monthlyAiLimit) || 100,
        plan: editingForm.plan,
        notifyEmail: editingForm.notifyEmail,
        isActive: editingForm.isActive,
        questions: cleanedQuestions,
        branding: editingForm.branding
      };

      let savedBiz = null;
      try {
        if (editingForm.id) {
          const resp = await apiJson('put', `/api/reviews/businesses/${encodeURIComponent(editingForm.id)}`, payload);
          savedBiz = resp?.business || { ...editingForm, ...payload };
        } else {
          const resp = await apiJson('post', '/api/reviews/businesses', payload);
          savedBiz = resp?.business || null;
        }
      } catch {
        // Respaldo Cloud Firestore si la sesión Express no está activa
        const nowIso = new Date().toISOString();
        savedBiz = {
          ...payload,
          id: editingForm.id || `biz_${Date.now().toString(36)}`,
          slug: slugifyLocal(payload.slug || payload.name),
          createdAt: editingForm.createdAt || nowIso,
          updatedAt: nowIso
        };
      }
      if (savedBiz?.id) {
        await saveReviewBusinessCloud(stripDerivedForFirestore(savedBiz));
      }
      setEditingForm(null);
      await loadAll();
    } catch (err) {
      setFormError(err?.message || 'Error guardando el negocio.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBusiness = async (biz) => {
    if (!window.confirm(`¿Eliminar "${biz.name}" de Goglite Reviews? Sus enlaces públicos dejarán de funcionar.`)) {
      return;
    }
    try {
      try {
        await apiJson('delete', `/api/reviews/businesses/${encodeURIComponent(biz.id)}`);
      } catch {
        // continuar con eliminación en Firestore
      }
      await deleteReviewBusinessCloud(biz.id);
      await loadAll();
    } catch (err) {
      alert(err?.message || 'No se pudo eliminar el negocio.');
    }
  };

  const metrics = useMemo(() => computeReviewsReportMetrics(submissions), [submissions]);
  const selectedBusinessName = useMemo(() => {
    if (!filterBusinessId) return 'Todos los clientes';
    return businesses.find((b) => b.id === filterBusinessId)?.name || 'Cliente';
  }, [businesses, filterBusinessId]);

  const totalAiUsed = useMemo(
    () => businesses.reduce((acc, b) => acc + (Number(b.stats?.aiUsedThisMonth) || 0), 0),
    [businesses]
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#0f1422] border border-slate-800 rounded-2xl p-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-300 text-[11px] font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Goglite Reviews · Arquitectura Híbrida Cloud
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">
            Motor Multi-Cliente de Reseñas IA & Feedback Interno
          </h1>
          <p className="text-xs text-slate-400">
            Administra clientes, planes, cuotas IA y feedback privado desde el CRM. Encuestas públicas servidas en{' '}
            <a
              href={publicBaseUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sky-400 hover:underline font-mono"
            >
              {publicBaseUrl}
            </a>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium ${
              status?.openRouter?.configured
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
          >
            {status?.openRouter?.configured ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5" />
            )}
            <span>
              OpenRouter: {status?.openRouter?.configured ? status.openRouter.defaultModel : 'No configurado'}
            </span>
          </div>

          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>

          <button
            type="button"
            onClick={openNewBusinessModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold shadow-lg shadow-orange-950/40"
          >
            <Plus className="w-4 h-4" />
            Nuevo Negocio
          </button>
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-4 text-xs text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{loadError}</span>
        </div>
      )}

      {/* KPIs Globales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#0f1422] border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Negocios Activos</div>
          <div className="text-2xl font-bold text-white mt-1">
            {businesses.filter((b) => b.isActive).length}
            <span className="text-xs font-normal text-slate-500 ml-1">/ {businesses.length}</span>
          </div>
        </div>
        <div className="bg-[#0f1422] border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Encuestas ({filterDays ? `${filterDays}d` : 'Total'})</div>
          <div className="text-2xl font-bold text-white mt-1">
            {metrics.total}
            {metrics.avgRating !== null && (
              <span className="text-xs font-semibold text-amber-400 ml-2">{metrics.avgRating} ★</span>
            )}
          </div>
        </div>
        <div className="bg-[#0f1422] border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Clics a Google Maps</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">
            {metrics.googleClicks}
            <span className="text-xs font-normal text-slate-400 ml-1.5">({metrics.conversionRate}%)</span>
          </div>
        </div>
        <div className="bg-[#0f1422] border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Borradores IA (Mes)</div>
          <div className="text-2xl font-bold text-sky-400 mt-1">{totalAiUsed}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          type="button"
          onClick={() => setTab('businesses')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
            tab === 'businesses'
              ? 'bg-orange-600 text-white'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Negocios y Planes ({businesses.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('submissions')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
            tab === 'submissions'
              ? 'bg-orange-600 text-white'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <MessageSquareLock className="w-4 h-4" />
          Feedback Interno y Reportes ({submissions.length})
        </button>
      </div>

      {/* TAB 1: NEGOCIOS */}
      {tab === 'businesses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {loading && businesses.length === 0 ? (
            <div className="col-span-full py-12 text-center text-xs text-slate-400">
              Cargando negocios desde Firestore...
            </div>
          ) : businesses.length === 0 ? (
            <div className="col-span-full py-12 text-center bg-[#0f1422] border border-slate-800 rounded-2xl space-y-3">
              <p className="text-sm text-slate-300">Aún no hay negocios registrados en Goglite Reviews.</p>
              <button
                type="button"
                onClick={openNewBusinessModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                Crear primer negocio
              </button>
            </div>
          ) : (
            businesses.map((biz) => {
              const used = biz.stats?.aiUsedThisMonth || 0;
              const limit = biz.stats?.monthlyAiLimit || biz.monthlyAiLimit || 100;
              const pct = Math.min(100, Math.round((used / Math.max(1, limit)) * 100));
              const publicUrl = `${publicBaseUrl}/${biz.slug}`;

              return (
                <div
                  key={biz.id}
                  className="bg-[#0f1422] border border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-4 hover:border-slate-700 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {biz.branding?.logoUrl ? (
                          <img
                            src={biz.branding.logoUrl}
                            alt={biz.name}
                            className="w-9 h-9 rounded-lg object-contain bg-white p-1 shrink-0"
                          />
                        ) : (
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0"
                            style={{ backgroundColor: biz.branding?.accentColor || '#2563eb' }}
                          >
                            {biz.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-white truncate">{biz.name}</h3>
                          <p className="text-[11px] text-slate-400 font-mono truncate">/{biz.slug}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-sky-500/15 text-sky-300 border border-sky-500/30">
                          {biz.plan || 'starter'}
                        </span>
                        <span
                          className={`w-2 h-2 rounded-full ${biz.isActive ? 'bg-emerald-400' : 'bg-slate-600'}`}
                          title={biz.isActive ? 'Activo' : 'Inactivo'}
                        />
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2">{biz.category || 'Sin categoría'}</p>

                    {biz.cmsSlug && (
                      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-300">
                        <Globe className="w-3 h-3" />
                        Vinculado a Portal CMS: <span className="font-mono">{biz.cmsSlug}</span>
                      </div>
                    )}

                    {/* Barra de cuota IA */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Cuota IA mensual</span>
                        <span className="font-mono text-slate-200">
                          {used} / {limit}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${pct >= 90 ? 'bg-rose-500' : 'bg-sky-500'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                      <div className="rounded-lg bg-slate-900/70 border border-slate-800 p-2">
                        <div className="text-xs font-bold text-white">{biz.stats?.totalSubmissions || 0}</div>
                        <div className="text-[10px] text-slate-500">Envíos</div>
                      </div>
                      <div className="rounded-lg bg-slate-900/70 border border-slate-800 p-2">
                        <div className="text-xs font-bold text-emerald-400">{biz.stats?.googleClicks || 0}</div>
                        <div className="text-[10px] text-slate-500">Google</div>
                      </div>
                      <div className="rounded-lg bg-slate-900/70 border border-slate-800 p-2">
                        <div className="text-xs font-bold text-amber-400">{biz.stats?.internalFeedbackCount || 0}</div>
                        <div className="text-[10px] text-slate-500">Interno</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setQrBusiness(biz)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
                    >
                      <QrCode className="w-3.5 h-3.5 text-orange-400" />
                      QR y Widget
                    </button>

                    <div className="flex items-center gap-1">
                      <a
                        href={publicUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-slate-800"
                        title="Abrir encuesta pública"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => openEditBusinessModal(biz)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                        title="Editar negocio"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBusiness(biz)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                        title="Eliminar negocio"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: FEEDBACK INTERNO Y REPORTES */}
      {tab === 'submissions' && (
        <div className="space-y-4">
          <div className="bg-[#0f1422] border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterBusinessId}
                onChange={(e) => setFilterBusinessId(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200"
              >
                <option value="">Todos los negocios</option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              <select
                value={filterDays}
                onChange={(e) => setFilterDays(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200"
              >
                <option value="7">Últimos 7 días</option>
                <option value="30">Últimos 30 días</option>
                <option value="90">Últimos 90 días</option>
                <option value="">Todo el histórico</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  exportReviewsReportExcelCsv({
                    submissions,
                    businessName: selectedBusinessName,
                    days: filterDays
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-600/30 text-xs font-semibold"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Excel (CSV)
              </button>
              <button
                type="button"
                onClick={() =>
                  exportReviewsReportMarkdown({
                    submissions,
                    businessName: selectedBusinessName,
                    days: filterDays
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700 text-xs font-semibold"
              >
                <FileText className="w-3.5 h-3.5" />
                Markdown
              </button>
              <button
                type="button"
                onClick={() =>
                  exportReviewsReportPdf({
                    submissions,
                    businessName: selectedBusinessName,
                    days: filterDays
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold"
              >
                <FileDown className="w-3.5 h-3.5" />
                Reporte PDF
              </button>
            </div>
          </div>

          {submissions.length === 0 ? (
            <div className="bg-[#0f1422] border border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-400">
              No hay encuestas registradas para los filtros seleccionados.
            </div>
          ) : (
            <div className="space-y-3">
              {submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="bg-[#0f1422] border border-slate-800 rounded-2xl p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{sub.businessName}</span>
                      {sub.rating && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[11px] font-bold">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {sub.rating}/5
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-mono">
                        {sub.source || 'direct'}
                      </span>
                      {sub.clickedAction && sub.clickedAction !== 'none' && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                          {sub.clickedAction === 'copy_and_open'
                            ? 'Copió y abrió Google'
                            : sub.clickedAction === 'direct_google'
                              ? 'Fue directo a Google'
                              : sub.clickedAction}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500">
                      {sub.createdAt ? new Date(sub.createdAt).toLocaleString() : ''}
                    </span>
                  </div>

                  {sub.internalImprovement && (
                    <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-100">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400 mb-1">
                        Feedback Interno Privado (No enviado a Google)
                      </div>
                      {sub.internalImprovement}
                    </div>
                  )}

                  {sub.generatedReview && (
                    <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 text-xs text-slate-300">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400 mb-1">
                        Borrador sugerido por IA ({sub.modelUsed || 'OpenRouter'})
                      </div>
                      {sub.generatedReview}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL CREAR / EDITAR NEGOCIO */}
      {editingForm && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-[#0f1422] border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
              <h2 className="text-base font-bold text-white">
                {editingForm.id ? `Editar — ${editingForm.name}` : 'Nuevo Negocio en Goglite Reviews'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingForm(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBusiness} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
              {/* Importador desde CRM / CMS */}
              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-sky-300 inline-flex items-center gap-1.5">
                    <Import className="w-3.5 h-3.5" />
                    Importar datos desde Cliente CRM / Headless CMS
                  </span>
                  {loadingSources && <span className="text-[11px] text-slate-500">Cargando clientes...</span>}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    defaultValue=""
                    onChange={(e) => applyImportFromCmsSite(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                  >
                    <option value="">Importar desde Sitio CMS ({cmsSites.length})...</option>
                    {cmsSites.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.nombre || s.slug} (/{s.slug})
                      </option>
                    ))}
                  </select>
                  <select
                    defaultValue=""
                    onChange={(e) => applyImportFromCrmLead(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                  >
                    <option value="">Importar desde Lead CRM ({crmClients.length})...</option>
                    {crmClients.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.empresa || l.contacto} {l.etapa ? `(${l.etapa})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {formError && (
                <div className="rounded-lg bg-rose-500/15 border border-rose-500/30 p-3 text-xs text-rose-200">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre del negocio *</label>
                  <input
                    type="text"
                    required
                    value={editingForm.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingForm((prev) => ({
                        ...prev,
                        name: val,
                        slug: prev.id ? prev.slug : slugifyLocal(val)
                      }));
                    }}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Slug público *</label>
                  <input
                    type="text"
                    required
                    value={editingForm.slug}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, slug: slugifyLocal(e.target.value) }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Rubro / Categoría</label>
                  <input
                    type="text"
                    value={editingForm.category}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, category: e.target.value }))}
                    placeholder="Ej. Clínica dental, Transporte turístico..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Idioma / Región</label>
                  <select
                    value={editingForm.locale}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, locale: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="es-DO">Español (República Dominicana)</option>
                    <option value="es-SV">Español (El Salvador)</option>
                    <option value="es-419">Español (Latinoamérica)</option>
                    <option value="en">Inglés (English)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Google Place ID (ChIJ...) o enlace directo de reseña (g.page/r/.../review)
                </label>
                <input
                  type="text"
                  value={editingForm.googlePlaceId}
                  onChange={(e) => setEditingForm((prev) => ({ ...prev, googlePlaceId: e.target.value }))}
                  placeholder="ChIJ... o https://g.page/r/.../review"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white"
                />
              </div>

              {/* Plan y Cuota */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Plan</label>
                  <select
                    value={editingForm.plan}
                    onChange={(e) => handlePlanChange(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.defaultMonthlyAiLimit} IA/mes)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Límite IA mensual</label>
                  <input
                    type="number"
                    min={10}
                    max={50000}
                    value={editingForm.monthlyAiLimit}
                    onChange={(e) =>
                      setEditingForm((prev) => ({ ...prev, monthlyAiLimit: Number(e.target.value) || 100 }))
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Slug Portal CMS (opcional)</label>
                  <input
                    type="text"
                    value={editingForm.cmsSlug}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, cmsSlug: slugifyLocal(e.target.value) }))}
                    placeholder="Para mostrar en /cms-cliente/:slug"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
              </div>

              {/* Branding */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Color Primario</label>
                    <input
                      type="color"
                      value={editingForm.branding.primaryColor}
                      onChange={(e) =>
                        setEditingForm((prev) => ({
                          ...prev,
                          branding: { ...prev.branding, primaryColor: e.target.value }
                        }))
                      }
                      className="w-full h-9 rounded-lg bg-slate-900 border border-slate-700 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Color Acento</label>
                    <input
                      type="color"
                      value={editingForm.branding.accentColor}
                      onChange={(e) =>
                        setEditingForm((prev) => ({
                          ...prev,
                          branding: { ...prev.branding, accentColor: e.target.value }
                        }))
                      }
                      className="w-full h-9 rounded-lg bg-slate-900 border border-slate-700 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Subir archivo (&lt;110KB)</label>
                    <label className="inline-flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-xs text-slate-200 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {editingForm.branding.logoUrl ? 'Cambiar archivo' : 'Subir logo'}
                      <input type="file" accept="image/*" onChange={handleLogoFileChange} className="hidden" />
                    </label>
                  </div>
                </div>

                {/* URL directa del logo + vista previa */}
                <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 flex flex-col sm:flex-row sm:items-center gap-3">
                  {editingForm.branding.logoUrl ? (
                    <img
                      src={editingForm.branding.logoUrl}
                      alt="Vista previa logo"
                      className="w-12 h-12 rounded-lg object-contain bg-white p-1 border border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] text-slate-500 shrink-0">
                      Sin logo
                    </div>
                  )}
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] font-semibold text-slate-300">
                        URL del logo (o sincronizado automáticamente desde CMS/CRM)
                      </label>
                      <div className="flex items-center gap-2">
                        {agencyLogoUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingForm((prev) => ({
                                ...prev,
                                branding: { ...prev.branding, logoUrl: agencyLogoUrl }
                              }))
                            }
                            className="text-[10px] font-semibold text-sky-400 hover:text-sky-300"
                          >
                            Usar logo agencia
                          </button>
                        )}
                        {editingForm.branding.logoUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingForm((prev) => ({
                                ...prev,
                                branding: { ...prev.branding, logoUrl: '' }
                              }))
                            }
                            className="text-[10px] font-semibold text-rose-400 hover:text-rose-300"
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="text"
                      value={
                        editingForm.branding.logoUrl?.startsWith('data:image/')
                          ? ''
                          : editingForm.branding.logoUrl || ''
                      }
                      onChange={(e) =>
                        setEditingForm((prev) => ({
                          ...prev,
                          branding: { ...prev.branding, logoUrl: e.target.value.trim() }
                        }))
                      }
                      placeholder={
                        editingForm.branding.logoUrl?.startsWith('data:image/')
                          ? 'Logo incrustado cargado (pega aquí una URL https:// si prefieres reemplazarlo)'
                          : 'https://tu-cliente.com/logo.png'
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
                    />
                  </div>
                </div>
              </div>

              {/* Editor de Preguntas de la Encuesta (máx. 5) */}
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white inline-flex items-center gap-1.5">
                      <ListChecks className="w-4 h-4 text-orange-400" />
                      Preguntas de la Encuesta
                      <span className="ml-1 px-2 py-0.5 rounded-full bg-slate-800 text-[10px] font-mono text-slate-300">
                        {(editingForm.questions || []).length} / {MAX_QUESTIONS} máx.
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Personaliza según el rubro del cliente. Tope de {MAX_QUESTIONS} preguntas para mantener la encuesta en menos de 30 segundos.
                    </p>
                  </div>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) applyQuestionTemplate(e.target.value);
                      e.target.value = '';
                    }}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-sky-300 font-semibold"
                  >
                    <option value="">Cargar plantilla por rubro...</option>
                    {Object.entries(QUESTION_TEMPLATES).map(([key, tpl]) => (
                      <option key={key} value={key}>
                        {tpl.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2.5">
                  {(editingForm.questions || []).map((q, idx) => (
                    <div
                      key={`${q.id}-${idx}`}
                      className={`rounded-xl border p-3 space-y-2 ${
                        q.isInternalOnly
                          ? 'bg-amber-500/5 border-amber-500/30'
                          : 'bg-slate-950/70 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                            #{idx + 1}
                          </span>
                          {q.isInternalOnly && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-semibold">
                              <Lock className="w-2.5 h-2.5" />
                              Privada (no va a Google)
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveQuestion(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30"
                            title="Subir"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveQuestion(idx, 1)}
                            disabled={idx === (editingForm.questions || []).length - 1}
                            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30"
                            title="Bajar"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveQuestion(idx)}
                            disabled={(editingForm.questions || []).length <= 1}
                            className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 disabled:opacity-30"
                            title="Eliminar pregunta"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <input
                        type="text"
                        required
                        value={q.label}
                        onChange={(e) => handleQuestionChange(idx, 'label', e.target.value)}
                        placeholder="Escribe la pregunta para el cliente..."
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />

                      <input
                        type="text"
                        value={q.placeholder || ''}
                        onChange={(e) => handleQuestionChange(idx, 'placeholder', e.target.value)}
                        placeholder="Texto de ejemplo (placeholder)..."
                        className="w-full bg-slate-900/70 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-300"
                      />

                      <div className="flex flex-wrap items-center gap-4 pt-0.5">
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(q.required)}
                            onChange={(e) => handleQuestionChange(idx, 'required', e.target.checked)}
                            className="rounded border-slate-600"
                          />
                          Obligatoria
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-amber-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(q.isInternalOnly)}
                            onChange={(e) => handleQuestionChange(idx, 'isInternalOnly', e.target.checked)}
                            className="rounded border-slate-600"
                          />
                          Solo feedback interno privado (no se incluye en la reseña IA)
                        </label>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleAddQuestion}
                  disabled={(editingForm.questions || []).length >= MAX_QUESTIONS}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-slate-700 hover:border-orange-500/60 hover:bg-orange-500/5 text-xs font-semibold text-slate-300 hover:text-orange-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {(editingForm.questions || []).length >= MAX_QUESTIONS
                    ? `Tope alcanzado (${MAX_QUESTIONS} preguntas máximo)`
                    : 'Agregar pregunta personalizada'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingForm.aiEnabled}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, aiEnabled: e.target.checked }))}
                    className="rounded border-slate-600"
                  />
                  Generación de borrador IA activa
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingForm.isActive}
                    onChange={(e) => setEditingForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                    className="rounded border-slate-600"
                  />
                  Negocio activo (encuesta pública habilitada)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingForm(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold disabled:opacity-50"
                >
                  {saving ? 'Guardando...' : editingForm.id ? 'Guardar Cambios' : 'Crear Negocio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {qrBusiness && (
        <ReviewsQrStudioModal
          business={qrBusiness}
          publicBaseUrl={publicBaseUrl}
          onClose={() => setQrBusiness(null)}
        />
      )}
    </div>
  );
}

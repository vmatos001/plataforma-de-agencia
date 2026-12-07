import React, { useState, useEffect, useRef, useMemo, Suspense, lazy } from 'react';
import { 
  Search, 
  Sparkles, 
  Users, 
  Settings as SettingsIcon, 
  Zap, 
  ChevronRight, 
  ExternalLink, 
  Trash2,
  FileText,
  Layout,
  Kanban,
  DollarSign,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  Globe,
  ShieldCheck,
  LogOut,
  AlertCircle,
  BookOpen,
  Palette,
  Check,
  Star,
  QrCode
} from 'lucide-react';
import AgencyWhiteLabelSettingsModal from './components/AgencyWhiteLabelSettingsModal';
import { DEFAULT_AGENCY_BRANDING } from './constants/defaultAgencyBranding';
import { MODULE_IDS, resolveAgencyPresetConfig } from './constants/agencyPresets';
import {
  APPEARANCE_THEMES,
  getSavedThemeId,
  applyAppearanceTheme
} from './constants/appearanceThemes';
import UserProfileModal from './components/UserProfileModal';
import LoginGatekeeper from './components/LoginGatekeeper';
const MobileWhatsAppApp = lazy(() => import('./components/MobileWhatsAppApp'));
import { signOutUser } from './services/firebase';
import {
  getPublicBrandingCloud,
  getWorkspaceSettingsCloud,
  getTeamMembersCloud,
  subscribeTeamMembersCloud,
  saveTeamMemberCloud,
  deleteTeamMemberCloud
} from './services/firestoreSyncService';
import { apiClient, clearSessionToken, getSessionToken, subscribeToPlatformEvents } from './services/apiClient';
import {
  STORAGE_KEYS,
  getLocalItem,
  setLocalItem,
  clearAllPlatformData
} from './services/localStore';

// Code-Splitting (React.lazy) para carga ultrarrápida en dispositivos móviles
const PresupuestosContratosModule = lazy(() => import('./components/PresupuestosContratosModule'));
const MotorSeoQaModule = lazy(() => import('./components/MotorSeoQaModule'));
const CrmPortalModule = lazy(() => import('./components/CrmPortalModule'));
const GestionRentabilidadModule = lazy(() => import('./components/GestionRentabilidadModule'));
const HeadlessCmsHubModule = lazy(() => import('./components/HeadlessCmsHubModule'));
const CentroDesarrolloPrdModule = lazy(() => import('./components/CentroDesarrolloPrdModule'));
const PublicClientPortal = lazy(() => import('./components/PublicClientPortal'));
const ClientCmsPortal = lazy(() => import('./components/ClientCmsPortal'));
const ProspectorModule = lazy(() => import('./components/ProspectorModule'));
const PlaybooksReglasModule = lazy(() => import('./components/PlaybooksReglasModule'));
const GogliteReviewsModule = lazy(() => import('./components/GogliteReviewsModule'));

function ModuleLoadingFallback({ label = 'Cargando módulo...' }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-slate-300">
      <div className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center animate-pulse mb-3">
        <Zap className="w-5 h-5 text-orange-400" />
      </div>
      <span className="text-xs font-mono text-slate-400">{label}</span>
    </div>
  );
}

function Module4MountNotifier({ onMounted }) {
  useEffect(() => {
    if (typeof onMounted === 'function') {
      onMounted();
    }
  }, [onMounted]);
  return null;
}

const EXCLUDED_USER_IDS = new Set(['user-colab-carlos', 'user-colab-sofia']);

function normalizeUserProfile(u) {
  if (!u || typeof u !== 'object') return null;
  const id = String(u.id || u.uid || u.email || `user-${Date.now()}`).trim();
  if (!id || EXCLUDED_USER_IDS.has(id)) return null;
  const nombre = u.nombre || u.name || u.displayName || 'Colaborador';
  const rol = u.rol || u.role || 'colaborador';
  const costoPorHora = Number(u.costoPorHora ?? u.hourlyRate ?? 25);
  const capacidadSemanalHoras = Number(u.capacidadSemanalHoras ?? u.capacityHoursPerWeek ?? 40);
  const safeCost = Number.isFinite(costoPorHora) && costoPorHora >= 0 ? costoPorHora : 25;
  const safeCap = Number.isFinite(capacidadSemanalHoras) && capacidadSemanalHoras > 0 ? capacidadSemanalHoras : 40;
  return {
    ...u,
    id,
    nombre,
    name: nombre,
    rol,
    role: rol,
    cargo: u.cargo || (rol === 'admin' ? 'Director & Estratega Digital' : 'Colaborador de Agencia'),
    costoPorHora: safeCost,
    hourlyRate: safeCost,
    capacidadSemanalHoras: safeCap,
    capacityHoursPerWeek: safeCap,
    permisos: Array.isArray(u.permisos) ? u.permisos : [],
    avatar: u.avatar || nombre.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'U'
  };
}

function mergeUsersLists(backendUsers = [], cloudUsers = []) {
  const byKey = new Map();
  const addOrMerge = (raw, preferIncoming = false) => {
    const norm = normalizeUserProfile(raw);
    if (!norm) return;
    const emailKey = norm.email ? norm.email.toLowerCase().trim() : '';
    const existing = byKey.get(norm.id) || (emailKey ? byKey.get(`email:${emailKey}`) : null);
    if (!existing) {
      byKey.set(norm.id, norm);
      if (emailKey) byKey.set(`email:${emailKey}`, norm);
      return;
    }
    const merged = preferIncoming
      ? {
          ...existing,
          ...norm,
          id: existing.id || norm.id,
          permisos: Array.isArray(norm.permisos) && norm.permisos.length > 0 ? norm.permisos : existing.permisos,
          mfaActivo: existing.mfaActivo ?? norm.mfaActivo
        }
      : {
          ...norm,
          ...existing,
          id: existing.id || norm.id,
          permisos: Array.isArray(existing.permisos) && existing.permisos.length > 0 ? existing.permisos : norm.permisos,
          mfaActivo: existing.mfaActivo ?? norm.mfaActivo
        };
    byKey.set(merged.id, merged);
    if (emailKey) byKey.set(`email:${emailKey}`, merged);
  };

  (Array.isArray(backendUsers) ? backendUsers : []).forEach(u => addOrMerge(u, false));
  (Array.isArray(cloudUsers) ? cloudUsers : []).forEach(u => addOrMerge(u, true));

  const unique = new Map();
  for (const val of byKey.values()) {
    if (val && val.id) unique.set(val.id, val);
  }
  return Array.from(unique.values());
}

const SIDEBAR_MODULE_META = {
  lead_scrapper: { navId: 'lead_scrapper', icon: Zap, title: 'Lead Scrapper (Outbound)' },
  crm_portal: { navId: 'crm_portal', icon: Kanban, title: 'CRM & WhatsApp Web' },
  presupuestos: { navId: 'presupuestos', icon: FileText, title: 'Presupuestos & Contratos SOW' },
  desarrollo_prd: { navId: 'desarrollo_prd', icon: Layout, title: 'Centro Desarrollo & PRD' },
  seo_motor: { navId: 'seo_motor', icon: ShieldCheck, title: 'Launch QA & Control de Calidad' },
  headless_cms: { navId: 'headless_cms', icon: Globe, title: 'Hub Headless CMS' },
  goglite_reviews: { navId: 'goglite_reviews', icon: Star, title: 'Goglite Reviews & Calidad IA' },
  playbooks_manual: { navId: 'playbooks_manual', icon: BookOpen, title: 'Manual Operativo, Playbooks & Kaizen' },
  finanzas: { navId: 'gestion_rentabilidad', icon: DollarSign, title: 'Rentabilidad & P&L (Exclusivo Admin)' }
};

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary caught error]:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080b11] text-slate-200 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mb-4 text-rose-500">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">No se pudo cargar la vista</h2>
          <p className="text-xs text-slate-400 max-w-md mb-4 font-mono">
            {this.state.error?.message || 'Error inesperado al renderizar el componente.'}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-medium text-xs transition-all shadow-lg shadow-orange-500/20"
          >
            Recargar Página
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [clientPortalToken, setClientPortalToken] = useState(() => {
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/^\/portal\/([a-zA-Z0-9_-]+)/);
      if (match) return match[1];
      const params = new URLSearchParams(window.location.search);
      const qToken = params.get('token') || params.get('portal');
      if (qToken) {
        try {
          window.history.replaceState({}, '', `/portal/${qToken}`);
        } catch {}
        return qToken;
      }
    }
    return null;
  });

  const [clientCmsToken, setClientCmsToken] = useState(() => {
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/^\/cms-cliente\/([a-zA-Z0-9_-]+)/);
      if (match) return match[1];
      const params = new URLSearchParams(window.location.search);
      const qCms = params.get('cms') || params.get('cmsSlug');
      if (qCms) {
        try {
          window.history.replaceState({}, '', `/cms-cliente/${qCms}`);
        } catch {}
        return qCms;
      }
    }
    return null;
  });

  const [isMobileWaMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return /^\/wa(\/|$)/.test(window.location.pathname);
    }
    return false;
  });

  const [activeModule, setActiveModule] = useState(() => {
    const saved = getLocalItem(STORAGE_KEYS.ACTIVE_MODULE);
    if (saved === 'contratos_onboarding') return 'presupuestos';
    if (saved === 'wireframes_storybrand') return 'desarrollo_prd';
    if (saved === 'seo_geo' || saved === 'seo_qa') return 'seo_motor';
    if (saved) return saved;
    return 'crm_portal';
  });

  const [prospectorSubTab, setProspectorSubTab] = useState('buscar');
  const [selectedCountry, setSelectedCountry] = useState('SV'); // 'SV' | 'DO' (controlado por presetConfig.enabledCountries)
  const [appearanceTheme, setAppearanceTheme] = useState(() => getSavedThemeId());
  const [showThemeMenu, setShowThemeMenu] = useState(false);

  useEffect(() => {
    applyAppearanceTheme(appearanceTheme);
  }, [appearanceTheme]);
  const [presupuestosInitialTab, setPresupuestosInitialTab] = useState('presupuestos');
  const [seoInitialTab, setSeoInitialTab] = useState('seo_geo');
  const [leadForPresupuesto, setLeadForPresupuesto] = useState(null);
  const [presupuestoForFactura, setPresupuestoForFactura] = useState(null);

  useEffect(() => {
    setLocalItem(STORAGE_KEYS.ACTIVE_MODULE, activeModule);
  }, [activeModule]);

  // White-Label Agency Settings State
  const [agencySettings, setAgencySettings] = useState(() => {
    const defaultSettings = {
      ...DEFAULT_AGENCY_BRANDING
    };

    const stored = getLocalItem(STORAGE_KEYS.AGENCY_SETTINGS, null);
    const storedLogo = typeof window !== 'undefined' ? localStorage.getItem('goglite_agency_logo') : null;
    const storedLogoDocs = typeof window !== 'undefined' ? localStorage.getItem('goglite_agency_logo_docs') : null;

    if (stored && typeof stored === 'object') {
      return {
        ...defaultSettings,
        ...stored,
        logoUrl: stored.logoUrl || storedLogo || defaultSettings.logoUrl,
        logoDocumentosUrl: stored.logoDocumentosUrl || storedLogoDocs || defaultSettings.logoDocumentosUrl || ''
      };
    }

    if (storedLogo || storedLogoDocs) {
      if (storedLogo) defaultSettings.logoUrl = storedLogo;
      if (storedLogoDocs) defaultSettings.logoDocumentosUrl = storedLogoDocs;
      return defaultSettings;
    }
    return defaultSettings;
  });
  const [showAgencySettingsModal, setShowAgencySettingsModal] = useState(false);

  // Users & Role-Based Authentication State (RBAC) - Verificado por servidor (C-04)
  const [currentUser, setCurrentUser] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const backendUsersRef = useRef([]);
  const cloudUsersRef = useRef([]);
  const pendingModule4OpenRef = useRef(null);

  const presetConfig = useMemo(() => resolveAgencyPresetConfig(agencySettings), [agencySettings]);

  // Mantener selectedCountry sincronizado con los países habilitados en configuración/preset
  useEffect(() => {
    const allowed = presetConfig.enabledCountries || ['SV', 'DO'];
    if (!allowed.includes(selectedCountry)) {
      setSelectedCountry(presetConfig.defaultCountry || allowed[0] || 'SV');
    }
  }, [presetConfig.enabledCountries, presetConfig.defaultCountry, selectedCountry]);

  const visibleSidebarModules = useMemo(() => {
    const isAdminUser = currentUser?.rol === 'admin';
    const userPerms = Array.isArray(currentUser?.permisos) ? currentUser.permisos : null;

    return MODULE_IDS.reduce((acc, modId) => {
      const modConf = presetConfig.modules?.[modId] || { enabled: true, customLabel: modId };
      if (modConf.enabled === false) return acc;

      const meta = SIDEBAR_MODULE_META[modId];
      if (!meta) return acc;

      // Rol no-admin: nunca ve finanzas y respeta permisos explícitos
      if (!isAdminUser) {
        if (modId === 'finanzas') return acc;
        if (userPerms && !userPerms.includes(modId)) return acc;
      }

      acc.push({
        id: modId,
        navId: meta.navId,
        icon: meta.icon,
        title: meta.title,
        label: modConf.customLabel || meta.title
      });
      return acc;
    }, []);
  }, [presetConfig, currentUser]);

  // Protocolo de Seguridad de Sesiones (NIST SP 800-63B / OWASP)
  const SESSION_POLICIES = {
    ABSOLUTE_LIFETIME_MS: 8 * 60 * 60 * 1000, // 8 horas máximas continuas
    IDLE_TIMEOUT_ADMIN_MS: 15 * 60 * 1000,    // 15 minutos sin actividad para Administrador
    IDLE_TIMEOUT_COLAB_MS: 30 * 60 * 1000,    // 30 minutos sin actividad para Colaboradores
    ACTIVITY_THROTTLE_MS: 15 * 1000,          // Throttling de registro de actividad (15s)
    CHECK_INTERVAL_MS: 10 * 1000              // Intervalo de evaluación de estado (10s)
  };

  const [sessionExpiredNotice, setSessionExpiredNotice] = useState('');
  const [isAuthenticatedSession, setIsAuthenticatedSession] = useState(false);

  // C-04: Verificar sesión firmada contra el backend al montar
  useEffect(() => {
    let active = true;
    const checkServerSession = async () => {
      try {
        const res = await apiClient.get('/api/auth/me');
        if (!active) return;
        if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
          const data = await res.json();
          if (data?.authenticated && data?.user) {
            setCurrentUser(data.user);
            setIsAuthenticatedSession(true);
            return;
          }
        }
        clearSessionToken();
        setCurrentUser(null);
        setIsAuthenticatedSession(false);
      } catch {
        if (!active) return;
        setIsAuthenticatedSession(false);
      }
    };

    if (!clientPortalToken && !clientCmsToken) {
      checkServerSession();
    } else {
      fetchPublicBranding();
    }

    return () => {
      active = false;
    };
  }, [clientPortalToken, clientCmsToken]);

  const handleLoginSuccess = (user) => {
    setSessionExpiredNotice('');
    const sanitizedUser = { ...user };
    delete sanitizedUser.totpKeySecret;
    delete sanitizedUser.password;
    delete sanitizedUser.passwordHash;
    setCurrentUser(sanitizedUser);
    setLocalItem(STORAGE_KEYS.CURRENT_USER, sanitizedUser);
    setIsAuthenticatedSession(true);
  };

  const handleLogout = async (expiredMessage = '') => {
    try {
      await apiClient.post('/api/auth/logout');
    } catch {}
    try {
      await signOutUser();
    } catch {}
    clearSessionToken();
    if (expiredMessage) {
      setSessionExpiredNotice(expiredMessage);
    }
    setCurrentUser(null);
    setIsAuthenticatedSession(false);
  };

  // Protocolo de Sesión Activa: Auditoría de Inactividad y Duración Absoluta
  useEffect(() => {
    if (!isAuthenticatedSession || !currentUser) return;

    const isAdmin = currentUser?.rol === 'admin';
    const idleLimit = isAdmin ? SESSION_POLICIES.IDLE_TIMEOUT_ADMIN_MS : SESSION_POLICIES.IDLE_TIMEOUT_COLAB_MS;
    const idleMinutes = isAdmin ? 15 : 30;

    const loginTime = Date.now();
    let lastRecordedActivity = Date.now();

    const handleUserInteraction = () => {
      lastRecordedActivity = Date.now();
    };

    const isAnyTimerRunning = () => {
      try {
        const sprintTimerStr = localStorage.getItem('goglite_active_sprint_timer_state');
        if (sprintTimerStr) {
          const t = JSON.parse(sprintTimerStr);
          if (t && t.isRunning && t.startTime) {
            // Protección activa: mientras el cronómetro esté corriendo en desarrollo, mantiene la sesión viva
            // Tope de jornada máxima de 12 horas consecutivas para evitar sesiones huérfanas
            const maxSessionLifeMs = 12 * 60 * 60 * 1000;
            if (Date.now() - t.startTime > maxSessionLifeMs) {
              return false;
            }
            return true;
          }
        }
        const finTimerStr = localStorage.getItem('goglite_live_timer_v1');
        if (finTimerStr) {
          const t = JSON.parse(finTimerStr);
          if (t && t.isRunning && !t.isPaused && t.startTime) return true;
        }
      } catch {}
      return false;
    };

    const handleTimerHeartbeat = () => {
      lastRecordedActivity = Date.now();
    };

    const monitoredEvents = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    monitoredEvents.forEach(evt => window.addEventListener(evt, handleUserInteraction, { passive: true }));
    window.addEventListener('goglite_timer_heartbeat', handleTimerHeartbeat);

    const sessionWatcher = setInterval(() => {
      const now = Date.now();

      // 1. Verificación de Duración Absoluta (8 Horas)
      if (now - loginTime > SESSION_POLICIES.ABSOLUTE_LIFETIME_MS) {
        handleLogout('Tu jornada de sesión segura (8 horas) ha concluido. Por favor, inicia sesión nuevamente.');
        return;
      }

      // 2. Verificación de Inactividad (15 min Admin / 30 min Colaborador)
      // Si el usuario tiene un cronómetro de trabajo/sprint activo, está en desarrollo y la sesión se mantiene activa
      if (isAnyTimerRunning()) {
        lastRecordedActivity = now;
      } else if (now - lastRecordedActivity > idleLimit) {
        handleLogout(`Sesión suspendida por inactividad (${idleMinutes} minutos sin interacción). Valida tus credenciales para continuar.`);
        return;
      }
    }, SESSION_POLICIES.CHECK_INTERVAL_MS);

    return () => {
      monitoredEvents.forEach(evt => window.removeEventListener(evt, handleUserInteraction));
      window.removeEventListener('goglite_timer_heartbeat', handleTimerHeartbeat);
      clearInterval(sessionWatcher);
    };
  }, [isAuthenticatedSession, currentUser]);

  // Sidebar Collapsed State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return getLocalItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, false);
  });

  const toggleSidebar = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      setLocalItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, next);
      return next;
    });
  };

  const activeModuleRef = useRef(activeModule);
  useEffect(() => {
    activeModuleRef.current = activeModule;
  }, [activeModule]);

  useEffect(() => {
    if (!isAuthenticatedSession || visibleSidebarModules.length === 0) return;
    const isAllowed = visibleSidebarModules.some(m => m.navId === activeModule);
    if (!isAllowed && activeModule !== 'gestion_rentabilidad') {
      const preferred = visibleSidebarModules.find(m => m.navId === 'desarrollo_prd') || visibleSidebarModules[0];
      if (preferred) setActiveModule(preferred.navId);
    }
  }, [isAuthenticatedSession, visibleSidebarModules, activeModule]);

  useEffect(() => {
    if (!isAuthenticatedSession) return;

    fetchAgencySettings();
    fetchUsers();

    const unsubscribeTeam = subscribeTeamMembersCloud((cloudMembers) => {
      cloudUsersRef.current = Array.isArray(cloudMembers) ? cloudMembers : [];
      setUsersList(mergeUsersLists(backendUsersRef.current, cloudUsersRef.current));
    });

    // Suscripción al Canal SSE en Tiempo Real (Server-Sent Events autenticado - M-06)
    const unsubscribeSSE = subscribeToPlatformEvents((event) => {
      if (!event || !event.type) return;

      if (event.type === 'budget:created' || event.type === 'budget:updated') {
        window.dispatchEvent(new CustomEvent('goglite_presupuestos_updated', { detail: event.payload }));
      }

      if (event.type === 'crm:created' || event.type === 'crm:updated' || event.type === 'crm:deleted') {
        window.dispatchEvent(new CustomEvent('goglite_crm_updated', { detail: event.payload }));
      }
    });

    // Sincronización reactiva en tiempo real al actualizar ajustes
    const handleSettingsUpdated = (e) => {
      if (e.detail && typeof e.detail === 'object') {
        setAgencySettings(prev => ({
          ...prev,
          ...e.detail,
          logoUrl: e.detail.logoUrl || e.detail.logoInlineDataUrl || prev.logoUrl
        }));
      }
    };

    // Navegación programática entre módulos (ej. Contratos -> Módulo 4 Aprovisionamiento)
    const handleNavigateModule = (e) => {
      const detail = e?.detail || {};
      const targetModule = detail.moduleId || detail.module;
      if (!targetModule) return;

      if (detail.initialTab && targetModule === 'presupuestos') {
        setPresupuestosInitialTab(detail.initialTab);
      }
      if (detail.initialTab && targetModule === 'seo_motor') {
        setSeoInitialTab(detail.initialTab);
      }

      if (targetModule === 'desarrollo_prd' && (detail.proyectoId || detail.openTemplatesModal)) {
        const openPayload = {
          proyectoId: detail.proyectoId || null,
          openTemplatesModal: Boolean(detail.openTemplatesModal),
          templateId: detail.templateId || null,
          timestamp: Date.now()
        };
        if (activeModuleRef.current === 'desarrollo_prd') {
          window.dispatchEvent(new CustomEvent('goglite_open_module4_project', { detail: openPayload }));
        } else {
          pendingModule4OpenRef.current = openPayload;
        }
      }

      setActiveModule(targetModule);
    };

    window.addEventListener('goglite_agency_settings_updated', handleSettingsUpdated);
    window.addEventListener('goglite_navigate_module', handleNavigateModule);
    return () => {
      unsubscribeTeam();
      unsubscribeSSE();
      window.removeEventListener('goglite_agency_settings_updated', handleSettingsUpdated);
      window.removeEventListener('goglite_navigate_module', handleNavigateModule);
    };
  }, [isAuthenticatedSession]);

  const fetchPublicBranding = async () => {
    try {
      const cloudBranding = await getPublicBrandingCloud().catch(() => null);
      if (cloudBranding && typeof cloudBranding === 'object') {
        const storedLogo = localStorage.getItem('goglite_agency_logo');
        const storedLogoDocs = localStorage.getItem('goglite_agency_logo_docs');
        setAgencySettings(prev => ({
          ...prev,
          ...cloudBranding,
          logoUrl: cloudBranding.logoUrl || cloudBranding.logoInlineDataUrl || prev.logoUrl || storedLogo || DEFAULT_AGENCY_BRANDING.logoUrl,
          logoDocumentosUrl: cloudBranding.logoDocumentosUrl || prev.logoDocumentosUrl || storedLogoDocs || ''
        }));
      }
    } catch {}
    try {
      const res = await apiClient.get('/api/agency/branding');
      const cType = res.headers.get('content-type') || '';
      if (res.ok && cType.includes('application/json')) {
        const data = await res.json();
        if (data && typeof data === 'object') {
          setAgencySettings(prev => ({
            ...prev,
            ...data,
            logoUrl: data.logoUrl || prev.logoUrl
          }));
        }
      }
    } catch {}
  };

  const fetchAgencySettings = async () => {
    const storedLogo = localStorage.getItem('goglite_agency_logo');
    const storedLogoDocs = localStorage.getItem('goglite_agency_logo_docs');
    let cloudSettings = null;

    try {
      const [wsSettings, pubBranding] = await Promise.all([
        getWorkspaceSettingsCloud().catch(() => null),
        getPublicBrandingCloud().catch(() => null)
      ]);
      if (pubBranding || wsSettings) {
        cloudSettings = {
          ...(pubBranding || {}),
          ...(wsSettings || {})
        };
      }
    } catch {}

    let backendSettings = null;
    try {
      const res = await apiClient.get('/api/agency/settings');
      const cType = res.headers.get('content-type') || '';
      if (res.ok && cType.includes('application/json')) {
        const data = await res.json();
        if (data && typeof data === 'object') {
          backendSettings = data;
        }
      }
    } catch {
      console.warn('[App] Usando configuración de agencia local/cloud persistida');
    }

    if (cloudSettings || backendSettings) {
      const merged = {
        ...DEFAULT_AGENCY_BRANDING,
        ...(backendSettings || {}),
        ...(cloudSettings || {}),
        logoUrl:
          cloudSettings?.logoUrl ||
          cloudSettings?.logoInlineDataUrl ||
          backendSettings?.logoUrl ||
          storedLogo ||
          DEFAULT_AGENCY_BRANDING.logoUrl,
        logoDocumentosUrl:
          cloudSettings?.logoDocumentosUrl ||
          backendSettings?.logoDocumentosUrl ||
          storedLogoDocs ||
          ''
      };
      setAgencySettings(merged);
      setLocalItem(STORAGE_KEYS.AGENCY_SETTINGS, merged);
    }
  };

  const fetchUsers = async () => {
    try {
      const [backendRes, cloudMembers] = await Promise.all([
        apiClient.get('/api/users').catch(() => null),
        getTeamMembersCloud().catch(() => [])
      ]);

      let backendData = [];
      if (backendRes && backendRes.ok && (backendRes.headers.get('content-type') || '').includes('application/json')) {
        const parsed = await backendRes.json().catch(() => []);
        if (Array.isArray(parsed)) backendData = parsed;
      }

      backendUsersRef.current = backendData;
      cloudUsersRef.current = Array.isArray(cloudMembers) ? cloudMembers : [];
      const merged = mergeUsersLists(backendUsersRef.current, cloudUsersRef.current);
      if (merged.length > 0) {
        setUsersList(merged);
      }
    } catch {
      console.warn('[App] Usando lista de usuarios local persistida');
    }
  };

  const handleSaveAgencySettings = async (newSettings) => {
    try {
      setAgencySettings(newSettings);
      setLocalItem(STORAGE_KEYS.AGENCY_SETTINGS, newSettings);
      if (newSettings?.logoUrl) {
        try {
          localStorage.setItem('goglite_agency_logo', newSettings.logoUrl);
        } catch (e) {
          console.warn('[App] Error guardando logo en clave dedicada:', e);
        }
      }
      if (newSettings?.logoDocumentosUrl) {
        try {
          localStorage.setItem('goglite_agency_logo_docs', newSettings.logoDocumentosUrl);
        } catch (e) {
          console.warn('[App] Error guardando logo documentos en clave dedicada:', e);
        }
      }
      try {
        await apiClient.post('/api/agency/settings', newSettings);
      } catch {}
    } catch (err) {
      console.warn('[App] Guardado de ajustes local:', err.message);
    }
  };

  const handleSwitchUser = (user) => {
    setCurrentUser(user);
    setLocalItem(STORAGE_KEYS.CURRENT_USER, user);
    if (user.rol === 'colaborador' && activeModule === 'gestion_rentabilidad') {
      setActiveModule('desarrollo_prd');
    }
  };

  const handleCreateCollaborator = async (colabData) => {
    let createdUser = null;
    try {
      const res = await apiClient.post('/api/users/collaborator', colabData);
      if (res.ok) {
        const result = await res.json();
        if (result.user) {
          createdUser = result.user;
        }
      }
    } catch (err) {
      console.warn('Create colab error:', err);
    }

    const normalized = normalizeUserProfile(
      createdUser || {
        ...colabData,
        id: `colab-${Date.now()}`,
        rol: colabData.rol || 'colaborador'
      }
    );

    if (normalized) {
      await saveTeamMemberCloud({
        id: normalized.id,
        name: normalized.nombre,
        displayName: normalized.nombre,
        nombre: normalized.nombre,
        email: normalized.email || '',
        role: normalized.rol,
        rol: normalized.rol,
        cargo: normalized.cargo,
        hourlyRate: normalized.costoPorHora,
        costoPorHora: normalized.costoPorHora,
        capacidadSemanalHoras: normalized.capacidadSemanalHoras,
        capacityHoursPerWeek: normalized.capacidadSemanalHoras,
        capacityMinutesPerDay: Math.round((normalized.capacidadSemanalHoras / 5) * 60),
        permisos: normalized.permisos,
        avatar: normalized.avatar,
        active: true
      }).catch(() => {});

      setUsersList(prev => mergeUsersLists(prev, [normalized]));
    }
  };

  const handleDeleteCollaborator = async (userId) => {
    try {
      setUsersList(prev => prev.filter(u => u.id !== userId));
      backendUsersRef.current = backendUsersRef.current.filter(u => u.id !== userId);
      cloudUsersRef.current = cloudUsersRef.current.filter(u => u.id !== userId);
      await Promise.allSettled([
        apiClient.delete(`/api/users/${userId}`),
        deleteTeamMemberCloud(userId)
      ]);
    } catch (err) {
      console.warn('Delete colab local fallback:', err);
    }
  };

  const handleUpdateCurrentUser = async (updates) => {
    const updated = normalizeUserProfile({ ...currentUser, ...updates });
    if (!updated) return;
    setCurrentUser(updated);
    setLocalItem(STORAGE_KEYS.CURRENT_USER, updated);
    setUsersList(prev => prev.map(u => u.id === updated.id ? { ...u, ...updated } : u));
    try {
      await Promise.allSettled([
        apiClient.patch(`/api/users/${updated.id}`, updates),
        saveTeamMemberCloud({
          id: updated.id,
          name: updated.nombre,
          displayName: updated.nombre,
          nombre: updated.nombre,
          email: updated.email || '',
          role: updated.rol,
          rol: updated.rol,
          cargo: updated.cargo,
          hourlyRate: updated.costoPorHora,
          costoPorHora: updated.costoPorHora,
          capacidadSemanalHoras: updated.capacidadSemanalHoras,
          capacityHoursPerWeek: updated.capacidadSemanalHoras,
          permisos: updated.permisos,
          avatar: updated.avatar,
          active: true
        })
      ]);
    } catch (err) {
      console.warn('Update user profile local save:', err);
    }
  };

  // Botón Maestro: Limpieza integral de datos de prueba para Fases 1 a 7 (H-03: requiere código TOTP)
  const handleResetAllPlatformData = async () => {
    if (!window.confirm('¿Deseas LIMPIAR TODOS LOS DATOS de prueba de las Fases 1 a 7?\n\n' +
      '• Fase 1: Limpiará leads y búsquedas del Scrapper.\n' +
      '• Fase 2: Limpiará leads, contactos y chats del CRM.\n' +
      '• Fase 3: Limpiará presupuestos y contratos SOW.\n' +
      '• Fase 4: Limpiará tareas de desarrollo y repositorios PRD.\n' +
      '• Fase 5: Limpiará auditorías SEO/GEO y reportes Launch QA.\n' +
      '• Fase 6: Limpiará sitios del Hub Headless CMS.\n' +
      '• Fase 7: Limpiará facturas, gastos y registros de horas de Finanzas.\n\n' +
      '(Tus ajustes institucionales de marca blanca, perfil de usuario y claves API se mantendrán a salvo).')) {
      return;
    }

    const totpCode = window.prompt('Por seguridad, ingresa tu código actual de 6 dígitos de Google Authenticator para confirmar el borrado masivo:');
    if (!totpCode || totpCode.trim().length !== 6) {
      alert('Operación cancelada: Se requiere el código de 6 dígitos de Google Authenticator.');
      return;
    }

    try {
      const res = await apiClient.post('/api/system/reset', {
        confirm: 'RESET-CONFIRMED',
        totpCode: totpCode.trim()
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        alert(`No se pudo resetear el sistema: ${errData.error || 'Error de autorización'}`);
        return;
      }

      clearAllPlatformData();
      setLeadForPresupuesto(null);
      setPresupuestoForFactura(null);

      alert('✓ Plataforma reseteada con éxito. Se reiniciará en la Fase 1 (Lead Scrapper) con un entorno limpio.');
      window.location.reload();
    } catch (e) {
      console.error('Error al resetear plataforma:', e);
    }
  };

  if (clientCmsToken) {
    return (
      <ErrorBoundary>
        <Suspense fallback={<ModuleLoadingFallback label="Cargando Panel CMS del Sitio Web..." />}>
          <ClientCmsPortal token={clientCmsToken} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (clientPortalToken) {
    return (
      <ErrorBoundary>
        <Suspense fallback={<ModuleLoadingFallback label="Cargando Portal del Cliente..." />}>
          <PublicClientPortal
            token={clientPortalToken}
            agencySettings={agencySettings}
            onBackToAdmin={() => {
              window.history.pushState({}, '', '/');
              setClientPortalToken(null);
            }}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  const handleUpdateUserMfa = (userId, mfaState = true) => {
    setUsersList(prev => prev.map(u => u.id === userId ? { ...u, mfaActivo: mfaState } : u));
  };

  // Gatekeeper de Seguridad: Bloqueo de Acceso hasta validar Google OAuth + MFA Authenticator en el servidor
  if (!isAuthenticatedSession || !currentUser) {
    return (
      <LoginGatekeeper
        agencySettings={agencySettings}
        onLoginSuccess={handleLoginSuccess}
        onUpdateUserMfa={handleUpdateUserMfa}
        sessionExpiredNotice={sessionExpiredNotice}
      />
    );
  }

  // Modo App Móvil WhatsApp Standalone (/wa) — PWA ligera a pantalla completa
  if (isMobileWaMode) {
    return (
      <ErrorBoundary>
        <Suspense
          fallback={
            <div className="h-[100dvh] bg-[#111b21] text-[#8696a0] flex items-center justify-center text-sm">
              Cargando WhatsApp CRM...
            </div>
          }
        >
          <MobileWhatsAppApp />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#080b11] text-slate-100 flex flex-col selection:bg-orange-600 selection:text-white">
      {/* 1. TOP NAVIGATION BAR */}
      <header className="no-print h-16 border-b border-slate-800/80 bg-[#0c1017]/90 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-4">
          {/* Logo Badge Dinámico de Marca Blanca */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#090d16] border border-slate-700 flex items-center justify-center shrink-0 overflow-hidden shadow-glow-sm">
              {agencySettings.logoUrl ? (
                <img src={agencySettings.logoUrl} alt={agencySettings.nombreAgencia} className="max-w-full max-h-full object-contain p-0.5" />
              ) : (
                <span 
                  className="w-full h-full flex items-center justify-center font-black text-white text-base shadow-sm"
                  style={{ backgroundColor: agencySettings.colorPrimario || '#FF6B00' }}
                >
                  {(agencySettings.nombreAgencia || 'G')[0].toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                {agencySettings.nombreAgencia || 'Goglite'}
              </span>
            </div>
          </div>

        </div>

        {/* Right Header Options */}
        <div className="flex items-center gap-3">
          {/* Appearance Theme Switcher (4 temas oficiales) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowThemeMenu((v) => !v)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#131926] border border-slate-800 hover:border-slate-700 text-xs text-slate-300 transition-colors cursor-pointer"
              title="Cambiar tema de apariencia (4 temas)"
            >
              <Palette className="w-3.5 h-3.5 text-orange-400" />
              <span className="hidden sm:inline font-medium">
                {APPEARANCE_THEMES.find((t) => t.id === appearanceTheme)?.name || 'Tema'}
              </span>
            </button>

            {showThemeMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowThemeMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-64 rounded-xl bg-[#0f1422] border border-slate-700/80 shadow-2xl p-2 z-50 space-y-1">
                  <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Tema de Apariencia
                  </div>
                  {APPEARANCE_THEMES.map((theme) => {
                    const active = appearanceTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => {
                          setAppearanceTheme(theme.id);
                          setShowThemeMenu(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors ${
                          active
                            ? 'bg-orange-600/20 border border-orange-500/40'
                            : 'hover:bg-slate-800/60 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex items-center -space-x-1 shrink-0">
                            {theme.swatches.map((hex, i) => (
                              <span
                                key={i}
                                className="w-3.5 h-3.5 rounded-full border border-slate-600"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-100 truncate">{theme.name}</div>
                            <div className="text-[10px] text-slate-400 truncate">{theme.subtitle}</div>
                          </div>
                        </div>
                        {active && <Check className="w-3.5 h-3.5 text-orange-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Country Selector (respeta presetConfig.enabledCountries; editable en Ajustes) */}
          <div className="flex items-center bg-[#131926] border border-slate-800 rounded-lg p-0.5 text-xs">
            {(presetConfig.enabledCountries || ['SV', 'DO']).includes('SV') && (
              <button
                onClick={() => setSelectedCountry('SV')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition-all ${
                  selectedCountry === 'SV' ? 'bg-orange-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>🇸🇻</span>
                <span>El Salvador</span>
              </button>
            )}
            {(presetConfig.enabledCountries || ['SV', 'DO']).includes('DO') && (
              <button
                onClick={() => setSelectedCountry('DO')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition-all ${
                  selectedCountry === 'DO' ? 'bg-orange-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>🇩🇴</span>
                <span>Rep. Dominicana</span>
              </button>
            )}
          </div>

          {/* User Profile & Security */}
          <button
            onClick={() => setShowAuthModal(true)}
            className="flex items-center gap-2 pl-2 border-l border-slate-800 hover:opacity-90 transition-opacity text-left cursor-pointer"
            title="Mi Perfil, Contraseña & Google Authenticator 2FA"
          >
            <div className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-bold ${
              currentUser.rol === 'admin' 
                ? 'bg-orange-500/20 border-orange-500 text-orange-400' 
                : 'bg-blue-500/20 border-blue-500 text-blue-400'
            }`}>
              {currentUser.avatar || 'VM'}
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-xs font-semibold leading-tight text-slate-200 flex items-center gap-1.5">
                <span>{currentUser.nombre || 'Víctor Matos'}</span>
                <span className={`text-[8px] font-mono px-1 py-0.2 rounded font-bold uppercase ${
                  currentUser.rol === 'admin' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                }`}>
                  {currentUser.rol}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 leading-tight">
                {currentUser.email || 'sitesgoglite@gmail.com'}
              </div>
            </div>
          </button>

          {/* Botón Cerrar Sesión */}
          <button
            type="button"
            onClick={handleLogout}
            className="p-1.5 rounded-lg bg-[#101522] hover:bg-rose-500/15 border border-slate-800 hover:border-rose-500/30 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
            title="Cerrar Sesión Segura"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* 2. BODY LAYOUT: SIDEBAR + MAIN CONTENT */}
      <div className="flex flex-1 overflow-hidden">
        {/* SIDEBAR COLAPSABLE */}
        <aside className={`no-print ${isSidebarCollapsed ? 'w-16 p-2' : 'w-56 p-3'} border-r border-slate-800/80 bg-[#0b0e16] flex flex-col justify-between shrink-0 transition-all duration-300 ease-in-out`}>
          <div className="space-y-3">
            <div className={`flex items-center pb-2 border-b border-slate-800/80 ${isSidebarCollapsed ? 'justify-center' : 'justify-between px-1'}`}>
              {!isSidebarCollapsed && (
                <div className="text-[10px] uppercase font-mono tracking-wider text-slate-500" title={presetConfig.label}>
                  {visibleSidebarModules.length} Módulos Activos
                </div>
              )}
              <button
                onClick={toggleSidebar}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                title={isSidebarCollapsed ? "Expandir menú lateral" : "Ocultar menú lateral"}
              >
                {isSidebarCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4 text-orange-400" />
                ) : (
                  <PanelLeftClose className="w-4 h-4 text-slate-400" />
                )}
              </button>
            </div>

            {/* Selector de Fases Dinámico según Preset & Permisos */}
            <div className="space-y-1">
              {visibleSidebarModules.map((mod) => {
                const Icon = mod.icon;
                const isActive = activeModule === mod.navId;
                return (
                  <button
                    key={mod.id}
                    onClick={() => {
                      setActiveModule(mod.navId);
                      if (mod.navId === 'presupuestos') {
                        setPresupuestosInitialTab('presupuestos');
                      }
                    }}
                    title={mod.title}
                    className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-2' : 'justify-between px-2.5 py-1.5'} rounded-lg text-xs font-semibold transition-all relative ${
                      isActive
                        ? 'bg-orange-600/20 text-orange-400 border border-orange-500/30'
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      {!isSidebarCollapsed && <span className="truncate">{mod.label}</span>}
                    </div>
                  </button>
                );
              })}

              <a
                href="https://qr.goglite.com/"
                target="_blank"
                rel="noreferrer"
                title="Generador de Códigos QR (qr.goglite.com)"
                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center p-2' : 'justify-between px-2.5 py-1.5'} rounded-lg text-xs font-semibold transition-all text-slate-400 hover:bg-slate-800/50 hover:text-slate-200`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <QrCode className="w-3.5 h-3.5 shrink-0 text-sky-400" />
                  {!isSidebarCollapsed && <span className="truncate">Generador QR</span>}
                </div>
                {!isSidebarCollapsed && <ExternalLink className="w-3 h-3 shrink-0 text-slate-500" />}
              </a>
            </div>

            {/* Sub-nav for Lead Scrapper (cuando expandido) */}
            {!isSidebarCollapsed && activeModule === 'lead_scrapper' && (
              <nav className="space-y-1 pt-2 border-t border-slate-800/80">
                <div className="text-[10px] uppercase font-mono tracking-wider text-slate-500 px-1 mb-1">Scrapper Nav</div>
                <button
                  onClick={() => setProspectorSubTab('buscar')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    prospectorSubTab === 'buscar' 
                      ? 'bg-orange-600/15 text-orange-400 border border-orange-500/30' 
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                  }`}
                >
                  <Search className="w-4 h-4" />
                  <span>Buscar</span>
                </button>

                <button
                  onClick={() => setProspectorSubTab('sugerencias')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    prospectorSubTab === 'sugerencias' 
                      ? 'bg-orange-600/15 text-orange-400 border border-orange-500/30' 
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Sugerencias Nichos</span>
                </button>

                <button
                  onClick={() => setProspectorSubTab('leads')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    prospectorSubTab === 'leads' 
                      ? 'bg-orange-600/15 text-orange-400 border border-orange-500/30' 
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Users className="w-4 h-4" />
                    <span>Leads Guardados</span>
                  </div>
                </button>
              </nav>
            )}
          </div>

          {/* PARTE INFERIOR DEL SIDEBAR */}
          <div className="pt-2 border-t border-slate-800/80 space-y-2">
            {currentUser?.rol === 'admin' && (
              isSidebarCollapsed ? (
                <button
                  onClick={() => setShowAgencySettingsModal(true)}
                  className="w-10 h-10 mx-auto rounded-xl bg-slate-900/90 hover:bg-orange-500/15 text-orange-400 border border-slate-800 hover:border-orange-500/50 flex items-center justify-center transition-all shadow-sm"
                  title="Ajustes Globales de la Agencia (Solo Administrador)"
                >
                  <SettingsIcon className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={() => setShowAgencySettingsModal(true)}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl bg-slate-900/90 hover:bg-orange-500/15 text-slate-300 hover:text-white border border-slate-800 hover:border-orange-500/50 text-xs font-semibold transition-all shadow-sm group"
                  title="Ajustes Globales de la Agencia (Solo Administrador)"
                >
                  <div className="flex items-center gap-2">
                    <SettingsIcon className="w-4 h-4 text-orange-400 group-hover:rotate-45 transition-transform" />
                    <span>Ajustes</span>
                  </div>
                  <span className="text-[9px] font-mono bg-orange-500/20 text-orange-400 border border-orange-500/30 px-1.5 py-0.2 rounded font-bold">
                    Admin
                  </span>
                </button>
              )
            )}

            <button
              onClick={toggleSidebar}
              className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center py-2' : 'gap-2 px-2.5 py-1.5'} rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800/50 text-[11px] font-medium transition-colors`}
              title={isSidebarCollapsed ? "Expandir menú lateral" : "Ocultar menú lateral"}
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4 text-slate-400" />
              ) : (
                <>
                  <PanelLeftClose className="w-3.5 h-3.5 text-slate-500" />
                  <span>Ocultar menú</span>
                </>
              )}
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 overflow-y-auto p-6 bg-[#080b11]">
          <Suspense fallback={<ModuleLoadingFallback />}>
            {activeModule === 'presupuestos' ? (
              <PresupuestosContratosModule 
                selectedCountry={selectedCountry}
                leadToConvert={leadForPresupuesto}
                onClearLeadConvert={() => setLeadForPresupuesto(null)}
                initialTab={presupuestosInitialTab}
                agencySettings={agencySettings}
                onConvertToFactura={(presupuesto) => {
                  setPresupuestoForFactura(presupuesto);
                  setActiveModule('gestion_rentabilidad');
                }}
              />
            ) : activeModule === 'crm_portal' ? (
              <CrmPortalModule
                enabledCountries={presetConfig.enabledCountries}
                defaultCountry={presetConfig.defaultCountry}
                onConvertToPresupuesto={(lead) => {
                  setLeadForPresupuesto({
                    id: lead.id,
                    leadId: lead.leadId || lead.id,
                    portalToken: lead.portalToken,
                    presupuestoId: lead.presupuestoId,
                    nombreEmpresa: lead.empresa,
                    responsable: lead.contacto,
                    cargo: lead.cargo,
                    email: lead.email,
                    telefono: lead.telefono,
                    pais: lead.pais,
                    dominio: lead.dominio,
                    valorEstimado: lead.valorEstimado
                  });
                  setPresupuestosInitialTab('presupuestos');
                  setActiveModule('presupuestos');
                }}
              />
            ) : activeModule === 'desarrollo_prd' ? (
              <>
                <CentroDesarrolloPrdModule
                  selectedCountry={selectedCountry}
                  currentUser={currentUser}
                  usersList={usersList}
                  agencySettings={agencySettings}
                />
                <Module4MountNotifier
                  onMounted={() => {
                    if (pendingModule4OpenRef.current) {
                      const payload = pendingModule4OpenRef.current;
                      pendingModule4OpenRef.current = null;
                      setTimeout(() => {
                        window.dispatchEvent(new CustomEvent('goglite_open_module4_project', { detail: payload }));
                      }, 0);
                    }
                  }}
                />
              </>
            ) : activeModule === 'seo_motor' ? (
              <MotorSeoQaModule
                selectedCountry={selectedCountry}
                initialTab={seoInitialTab}
              />
            ) : activeModule === 'headless_cms' ? (
              <HeadlessCmsHubModule
                onOpenInvoiceModal={(sub) => {
                  setActiveModule('gestion_rentabilidad');
                }}
              />
            ) : activeModule === 'goglite_reviews' ? (
              <GogliteReviewsModule agencySettings={agencySettings} />
            ) : activeModule === 'playbooks_manual' ? (
              <PlaybooksReglasModule currentUser={currentUser} />
            ) : activeModule === 'gestion_rentabilidad' ? (
              currentUser?.rol !== 'admin' ? (
                <div className="p-8 max-w-2xl mx-auto my-12 text-center rounded-2xl bg-[#0f1422] border border-slate-800 space-y-4 shadow-2xl">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
                    <Lock className="w-8 h-8" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-100">Acceso Restringido a Finanzas & Rentabilidad</h2>
                  <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                    El Módulo de Rentabilidad, P&L, Cuentas Bancarias y Nómina está reservado exclusivamente para usuarios con rol de <strong>Administrador (Víctor Matos)</strong>.
                  </p>
                  <div className="pt-2">
                    <button
                      onClick={() => setActiveModule('desarrollo_prd')}
                      className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs shadow-md transition-all"
                    >
                      Volver a Centro de Desarrollo & PRD
                    </button>
                  </div>
                </div>
              ) : (
                <GestionRentabilidadModule
                  selectedCountry={selectedCountry}
                  enabledCountries={presetConfig.enabledCountries}
                  agencySettings={agencySettings}
                  presupuestoToBill={presupuestoForFactura}
                  onClearPresupuestoToBill={() => setPresupuestoForFactura(null)}
                  onNavigateToPresupuestos={() => {
                    setPresupuestosInitialTab('presupuestos');
                    setActiveModule('presupuestos');
                  }}
                />
              )
            ) : (
              <ProspectorModule
                selectedCountry={selectedCountry}
                activeSubTab={prospectorSubTab}
                onSubTabChange={(tab) => setProspectorSubTab(tab)}
                onConvertToPresupuesto={(lead) => {
                  setLeadForPresupuesto(lead);
                  setPresupuestosInitialTab('presupuestos');
                  setActiveModule('presupuestos');
                }}
                onNavigateToCrm={() => setActiveModule('crm_portal')}
                onNavigateToPresupuestos={() => {
                  setPresupuestosInitialTab('presupuestos');
                  setActiveModule('presupuestos');
                }}
              />
            )}
          </Suspense>
        </main>
      </div>

      {/* 4. MODALES GLOBALES DE AJUSTES DE AGENCIA Y PERFIL / SEGURIDAD */}
      <AgencyWhiteLabelSettingsModal
        isOpen={showAgencySettingsModal}
        onClose={() => setShowAgencySettingsModal(false)}
        agencySettings={agencySettings}
        onSaveAgencySettings={handleSaveAgencySettings}
        usersList={usersList}
        onCreateCollaborator={handleCreateCollaborator}
        onDeleteCollaborator={handleDeleteCollaborator}
      />

      <UserProfileModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        currentUser={currentUser}
        usersList={usersList}
        onSwitchUser={handleSwitchUser}
        onUpdateCurrentUser={handleUpdateCurrentUser}
        onLogout={handleLogout}
      />
    </div>
  </ErrorBoundary>
  );
}

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Layout,
  FileCode,
  Kanban,
  GitBranch,
  Clock,
  Copy,
  Check,
  Save,
  Sparkles,
  ShieldCheck,
  Zap,
  Globe,
  FolderGit2,
  Building2,
  Layers,
  RefreshCw,
  Share2,
  Terminal,
  ExternalLink,
  Sliders
} from 'lucide-react';
import WireframesStoryBrandModule from './WireframesStoryBrandModule';
import WorkHubContainer from './modulo4/WorkHubContainer';
import { getTaskTrackedMinutes, normalizeTeamMembers, toRulePriority } from './modulo4/workUtils';
import { auth } from '../services/firebase';
import apiClient from '../services/apiClient';
import { evaluateProjectMilestones } from '../services/projectMilestoneSync';
import { buildProyectoFromPresupuesto } from '../services/contractGenerator';
import { resolveAgencyPresetConfig } from '../constants/agencyPresets';
import {
  buildClientVisibleTasksProjection,
  hydrateLegacySprintTasksToWorkList,
  mapWorkTasksToLegacySprintMirror
} from '../services/workEngineService';
import {
  requestNotificationPermission,
  sendTimerNotification,
  playTimerChime
} from '../services/timerNotificationService';
import {
  getAppStateCloud,
  saveAppStateCloud,
  getProyectosCloud,
  saveProyectoCloud,
  getPresupuestosCloud,
  getPortalCloud,
  savePortalCloud,
  isExcludedProyecto,
  getWorkspaceSettingsCloud,
  subscribeTeamMembersCloud,
  subscribeWorkListsCloud,
  subscribeWorkTasksCloud,
  subscribeWorkTemplatesCloud,
  saveWorkListCloud,
  saveWorkTaskCloud,
  saveWorkTasksBatchCloud,
  addWorkTimeEntryCloud,
  getUserSprintTimerCloud,
  saveUserSprintTimerCloud
} from '../services/firestoreSyncService';

// Generador dinámico de PRD Técnico adaptado al proyecto específico (Playbook Maestro 2026)
export function generatePrdForProyecto(proyecto, defaultCountry = 'DO') {
  const empresa =
    proyecto?.cliente?.empresa ||
    (defaultCountry === 'DO' ? 'L&M Tours Punta Cana' : 'Grúas Andrea San Salvador');
  const nombreContacto = proyecto?.cliente?.nombre || 'Víctor Matos';
  const actividad =
    proyecto?.cliente?.actividad ||
    (defaultCountry === 'DO'
      ? 'Transporte Turístico & Excursiones Punta Cana'
      : 'Grúas Plataforma y Auxilio Vial 24 Horas');
  const telefono =
    proyecto?.cliente?.telefono ||
    (defaultCountry === 'DO' ? '+1 (829) 528-4713' : '+503 7756-9828');
  const ubicacion =
    proyecto?.cliente?.ubicacion ||
    (defaultCountry === 'DO'
      ? 'Punta Cana, República Dominicana'
      : 'San Salvador, El Salvador');
  const codigo = proyecto?.codigo || 'PRD-2026-001';
  const totalInversion = proyecto?.contrato?.totalInversion || 300;
  const modulos = proyecto?.contrato?.modulos || [];

  const paginas = [];
  if (modulos.length > 0) {
    modulos.forEach((m, idx) => {
      const tit = (m.titulo || '')
        .replace(/\s*\(\$\s*[\d,]+(?:\.\d+)?\s*USD\)/gi, '')
        .replace(/\s*\(\$\s*[\d,]+(?:\.\d+)?\)/gi, '')
        .trim();
      const num = m.numero || `MÓDULO ${idx + 1}`;
      paginas.push({
        nombre: `${num}: ${tit}`,
        descripcion: `Especificación y maquetación de ${tit.toLowerCase()} con arquitectura limpia sin WordPress para ${empresa}.`,
        completado: idx === 0
      });
    });
  } else {
    paginas.push(
      {
        nombre: 'Inicio (Hero + Cotizador en 4 Pasos)',
        descripcion: `Hero de alta conversión con cotizador directo a WhatsApp para ${empresa}.`,
        completado: true
      },
      {
        nombre: 'Servicios Especializados & Catálogo',
        descripcion: `Páginas dedicadas para ${actividad} con cotizadores individuales.`,
        completado: false
      }
    );
  }

  paginas.push(
    {
      nombre: 'Silos Locales & Landings de Cobertura (/zonas/...)',
      descripcion: `Landings satélite por municipio/barrio con cobertura geográfica, tiempos y tarifas locales en ${ubicacion}.`,
      completado: false
    },
    {
      nombre: 'Páginas Ancla de Confianza IA (/about, /contact, /privacy)',
      descripcion: `Las 3 anclas obligatorias auditables por agentes de IA (> 500 caracteres) con datos oficiales de ${empresa}.`,
      completado: true
    },
    {
      nombre: 'Google Maps Local, Iframe Embebido & Testimonios 5.0★',
      descripcion: `Integración de ficha local en ${ubicacion}, mapa embebido oficial y captación de reseñas semánticas.`,
      completado: false
    },
    {
      nombre: 'Rutas Legales & 404 Personalizado',
      descripcion: '/terminos-de-servicio, /aviso-de-privacidad y 404.astro con retorno seguro.',
      completado: true
    }
  );

  return {
    proyectoId: proyecto?.id || 'demo-proj-1',
    clienteEmpresa: empresa,
    clienteContacto: nombreContacto,
    clienteTelefono: telefono,
    clienteUbicacion: ubicacion,
    actividad,
    codigo,
    totalInversion,
    stack: {
      frontend: 'Astro 5 SSG / HTML5 Semántico + Tailwind CSS v4 (Sin WordPress)',
      bundler: 'Vite v8 / Rollup ultra-ligero con compresión Brotli',
      hosting: 'Firebase Hosting Plan Spark ($0 Servidores con CDN Google Edge)',
      cms: 'Headless CMS Goglite API JSON + Cloud Firestore Realtime'
    },
    metasRendimiento: {
      lcp: '< 0.8s en 4G Móvil (Hero WebP < 40 KB con doble preload condicional)',
      fid: '< 50ms (First Input Delay / TBT = 0 ms)',
      cls: '0.00 (Dimensiones explícitas width/height)',
      pageSpeedMobile: '90+ a 98 / 100 en Móvil Garantizado',
      pesoTotal: '< 350 KB inicial'
    },
    preparacionAgentica: {
      auditScore: '80+ / 100 en is-agentic.com y 3/3 en Agentic Browsing',
      trustAnchors: [
        {
          ruta: '/about',
          descripcion: `Historia corporativa de ${empresa}, actividad en ${ubicacion} (> 500 chars).`
        },
        {
          ruta: '/contact',
          descripcion: `Horarios de atención, teléfono oficial (${telefono}), correo y dirección.`
        },
        {
          ruta: '/privacy',
          descripcion: 'Términos de protección de datos personales conforme a ley.'
        }
      ],
      schema: `LocalBusiness con contactPoint, hasMap de Google Maps en ${ubicacion}`
    },
    seguridadHoneypot: {
      tipo: 'Honeypot Universal Silencioso (Cero reCAPTCHA pesado para preservar PageSpeed)',
      campos: ['_hp_security_check', '_website_protection_trap', '_honey'],
      intercepcion: 'Aborto silencioso en cliente y servidor ante bots'
    },
    paginasRequeridas: paginas,
    integraciones: [
      {
        nombre: `Cotizador a WhatsApp (${telefono})`,
        detalle: `Flujo interactivo directo al número oficial de ${empresa} en < 2 min.`,
        activo: true
      },
      {
        nombre: 'Botón Flotante WhatsApp Business & Click-to-Call',
        detalle: 'Llamada telefónica en 1 toque para emergencias y chat comercial.',
        activo: true
      },
      {
        nombre: `Google Maps Ficha, Iframe Embebido & Schema (${ubicacion})`,
        detalle: 'Vínculo bidireccional entre la ficha de Google, iframe en la web y schema local.',
        activo: true
      },
      {
        nombre: 'Citaciones Tier 1 & Consistencia NAP',
        detalle: 'Presencia canónica en Apple Maps, Bing Places, Waze y directorios de máxima autoridad.',
        activo: true
      },
      {
        nombre: 'Google Tag Manager & GA4',
        detalle: 'Eventos de clic, cotizaciones y conversiones sin bloquear el hilo principal.',
        activo: true
      },
      {
        nombre: 'Schema.org LocalBusiness JSON-LD con contactPoint',
        detalle: 'Indexación estructurada para Google y motores agénticos de IA.',
        activo: true
      }
    ],
    seguridad: [
      'Blindaje Anti-Spam Honeypot Universal (trampa invisible en 100% de formularios)',
      'Cabeceras inmutables en firebase.json (Cache-Control: public, max-age=31536000)',
      'Cero costo por servidor ($0 Hosting Spark garantizado contra Billing Attacks)',
      "Certificado SSL automático de Firebase Let's Encrypt y redirección HTTPS forzada",
      'Exclusión estricta de credenciales y variables confidenciales'
    ]
  };
}

const DEFAULT_PRD_CONFIG = generatePrdForProyecto(null);
const SPRINT_TIMER_STORAGE_KEY = 'goglite_active_sprint_timer_state';

const DEFAULT_SPRINT_TIMER = {
  isRunning: false,
  taskId: null,
  proyectoId: null,
  userId: null,
  startTime: null,
  accumulatedSeconds: 0,
  targetDurationSeconds: 45 * 60,
  targetMinutes: 45,
  warned5Min: false
};

function getSprintTimerFromStorage() {
  if (typeof window === 'undefined') return DEFAULT_SPRINT_TIMER;
  try {
    const raw = localStorage.getItem(SPRINT_TIMER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return { ...DEFAULT_SPRINT_TIMER, ...parsed };
    }
  } catch {}
  return DEFAULT_SPRINT_TIMER;
}

function calculateElapsedSprintSeconds(timer) {
  if (!timer || !timer.isRunning) return Number(timer?.accumulatedSeconds) || 0;
  let secs = Number(timer.accumulatedSeconds) || 0;
  if (timer.startTime) {
    const delta = Math.floor((Date.now() - timer.startTime) / 1000);
    secs += Math.max(0, delta);
  }
  return Math.max(0, secs);
}

export default function CentroDesarrolloPrdModule({
  selectedCountry = 'SV',
  currentUser = null,
  usersList = [],
  agencySettings = null
}) {
  const [activeTab, setActiveTab] = useState('operaciones_clickup');
  const [showTechTabsOverride, setShowTechTabsOverride] = useState(false);
  const [openTemplatesTrigger, setOpenTemplatesTrigger] = useState(0);

  // Proyectos & Configuración de Agencia
  const [proyectos, setProyectos] = useState([]);
  const [selectedProyectoId, setSelectedProyectoId] = useState('');
  const [loading, setLoading] = useState(true);
  const [cloudWorkspaceSettings, setCloudWorkspaceSettings] = useState(null);

  // Estado Work Engine (ClickUp Module 4)
  const [workLists, setWorkLists] = useState([]);
  const [workListsLoaded, setWorkListsLoaded] = useState(false);
  const [workTasks, setWorkTasks] = useState([]);
  const [customTemplates, setCustomTemplates] = useState([]);
  const [cloudTeamMembers, setCloudTeamMembers] = useState([]);

  // Estado PRD, Legacy Maps y Bóveda
  const [prdConfig, setPrdConfig] = useState(DEFAULT_PRD_CONFIG);
  const [copiedPrdMarkdown, setCopiedPrdMarkdown] = useState(false);
  const [savedPrdNotice, setSavedPrdNotice] = useState(false);
  const [prdByProjMap, setPrdByProjMap] = useState({});
  const [sprintTasksByProjMap, setSprintTasksByProjMap] = useState({});
  const [repoVaultByProjMap, setRepoVaultByProjMap] = useState({});
  const [isCloudLoaded, setIsCloudLoaded] = useState(false);
  const activeLoadedProjRef = useRef(null);
  const hydratedProjectsRef = useRef(new Set());

  // Timer por usuario
  const effectiveUserId = String(currentUser?.id || currentUser?.uid || 'agency-default');
  const effectiveUserName = currentUser?.nombre || currentUser?.name || 'Equipo Agencia';
  const [sprintTimer, setSprintTimer] = useState(() => getSprintTimerFromStorage());
  const [timerSeconds, setTimerSeconds] = useState(() =>
    calculateElapsedSprintSeconds(getSprintTimerFromStorage())
  );

  // Bóveda de Repositorios
  const [repoVault, setRepoVault] = useState({
    googleStitchUrl: '',
    driveAssets: '',
    stagingUrl: '',
    githubRepo: '',
    productionUrl: ''
  });
  const [copiedField, setCopiedField] = useState(null);
  const [savedVaultNotice, setSavedVaultNotice] = useState(false);
  const [creatingDriveVault, setCreatingDriveVault] = useState(false);

  const effectiveAgencySettings = agencySettings || cloudWorkspaceSettings;
  const presetConfig = useMemo(
    () => resolveAgencyPresetConfig(effectiveAgencySettings),
    [effectiveAgencySettings]
  );

  const teamMembers = useMemo(
    () => normalizeTeamMembers(usersList, cloudTeamMembers, currentUser),
    [usersList, cloudTeamMembers, currentUser]
  );

  const hasHiddenExtensions =
    !presetConfig.module4Extensions.prdTecnico ||
    !presetConfig.module4Extensions.storybrand ||
    !presetConfig.module4Extensions.bovedaRepos;

  const showPrdTab = presetConfig.module4Extensions.prdTecnico || showTechTabsOverride;
  const showStoryBrandTab = presetConfig.module4Extensions.storybrand || showTechTabsOverride;
  const showReposTab = presetConfig.module4Extensions.bovedaRepos || showTechTabsOverride;

  // Cargar workspace settings si no vino como prop + escuchar cambios
  useEffect(() => {
    if (!agencySettings) {
      getWorkspaceSettingsCloud()
        .then((ws) => {
          if (ws) setCloudWorkspaceSettings(ws);
        })
        .catch(() => {});
    }
    const handleSettingsUpdated = (e) => {
      if (e?.detail && typeof e.detail === 'object') {
        setCloudWorkspaceSettings((prev) => ({ ...(prev || {}), ...e.detail }));
      }
    };
    window.addEventListener('goglite_agency_settings_updated', handleSettingsUpdated);
    return () =>
      window.removeEventListener('goglite_agency_settings_updated', handleSettingsUpdated);
  }, [agencySettings]);

  // Suscripciones en tiempo real a Work Engine + Team Members
  useEffect(() => {
    const unsubLists = subscribeWorkListsCloud(null, (listData) => {
      setWorkLists(listData);
      setWorkListsLoaded(true);
    });
    const unsubTasks = subscribeWorkTasksCloud(null, (taskData) => {
      setWorkTasks(taskData);
    });
    const unsubTemplates = subscribeWorkTemplatesCloud((tplData) => {
      setCustomTemplates(tplData);
    });
    const unsubTeam = subscribeTeamMembersCloud((membersData) => {
      setCloudTeamMembers(membersData);
    });

    return () => {
      if (typeof unsubLists === 'function') unsubLists();
      if (typeof unsubTasks === 'function') unsubTasks();
      if (typeof unsubTemplates === 'function') unsubTemplates();
      if (typeof unsubTeam === 'function') unsubTeam();
    };
  }, []);

  // Escuchar evento externo 'goglite_open_module4_project' (desde ContratosOnboardingModule u otros módulos)
  useEffect(() => {
    const handleOpenProjectEvent = (e) => {
      const { proyectoId, openTemplatesModal } = e?.detail || {};
      setActiveTab('operaciones_clickup');
      if (proyectoId) {
        setSelectedProyectoId(proyectoId);
      }
      if (openTemplatesModal) {
        setOpenTemplatesTrigger((n) => n + 1);
      }
    };
    window.addEventListener('goglite_open_module4_project', handleOpenProjectEvent);
    return () =>
      window.removeEventListener('goglite_open_module4_project', handleOpenProjectEvent);
  }, []);

  // Cargar proyectos y estado inicial desde Firestore
  useEffect(() => {
    fetchProyectos();
    (async () => {
      try {
        const [cloudPrd, cloudTasks, cloudVault] = await Promise.all([
          getAppStateCloud('prd_by_project'),
          getAppStateCloud('sprint_tasks_by_project'),
          getAppStateCloud('repo_vault_by_project')
        ]);
        if (cloudPrd && typeof cloudPrd === 'object') {
          setPrdByProjMap((prev) => ({ ...prev, ...cloudPrd }));
        }
        if (cloudTasks && typeof cloudTasks === 'object') {
          setSprintTasksByProjMap((prev) => ({ ...prev, ...cloudTasks }));
        }
        if (cloudVault && typeof cloudVault === 'object') {
          setRepoVaultByProjMap((prev) => ({ ...prev, ...cloudVault }));
        }
      } catch (e) {
        console.warn('Error cargando estado inicial cloud:', e);
      } finally {
        setIsCloudLoaded(true);
      }
    })();

    const handleStorageChange = () => fetchProyectos();
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('goglite_presupuestos_updated', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('goglite_presupuestos_updated', handleStorageChange);
    };
  }, []);

  const fetchProyectos = async () => {
    try {
      const [cloudProjs, cloudProps] = await Promise.all([
        getProyectosCloud().catch(() => []),
        getPresupuestosCloud().catch(() => [])
      ]);

      let list = Array.isArray(cloudProjs) ? [...cloudProjs] : [];

      list = list.map((p) => {
        if (!p.cliente || !p.cliente.empresa) {
          const matchedProp = (cloudProps || []).find(
            (pr) =>
              pr.id === p.presupuestoId ||
              pr.codigo === p.presupuestoCodigo ||
              pr.leadId === p.leadId ||
              pr.leadId === p.id ||
              pr.id === p.id ||
              (p.nombre &&
                pr.cliente?.empresa &&
                p.nombre.toLowerCase().includes(pr.cliente.empresa.toLowerCase()))
          );
          if (matchedProp && matchedProp.cliente) {
            return {
              ...p,
              codigo: p.codigo || matchedProp.codigo || 'P-2026',
              presupuestoId: p.presupuestoId || matchedProp.id,
              presupuestoCodigo: p.presupuestoCodigo || matchedProp.codigo,
              portalToken: p.portalToken || matchedProp.portalToken,
              pais: p.pais || matchedProp.pais || 'DO',
              cliente: {
                empresa: matchedProp.cliente.empresa,
                nombre: matchedProp.cliente.nombre,
                telefono: matchedProp.cliente.telefono,
                email: matchedProp.cliente.email,
                ubicacion: matchedProp.cliente.ubicacion,
                actividad: matchedProp.cliente.actividad
              },
              contrato: {
                ...(p.contrato || {}),
                totalInversion:
                  p.contrato?.totalInversion || Number(matchedProp.inversion?.precioTotal) || 300
              }
            };
          }
        }
        return p;
      });

      if (Array.isArray(cloudProps) && cloudProps.length > 0) {
        cloudProps.forEach((prop) => {
          if (!prop || !prop.id) return;
          const targetEmp = (prop.cliente?.empresa || '').toLowerCase().trim();
          const exists = list.some(
            (p) =>
              p.id === prop.id ||
              p.presupuestoId === prop.id ||
              p.codigo === prop.codigo ||
              p.presupuestoCodigo === prop.codigo ||
              (targetEmp &&
                p.cliente?.empresa &&
                p.cliente.empresa.toLowerCase().trim() === targetEmp)
          );
          if (!exists) {
            const built = buildProyectoFromPresupuesto(prop, list);
            if (
              built &&
              !isExcludedProyecto(
                built.cliente?.empresa,
                built.id,
                built.codigo,
                built.presupuestoId,
                built.presupuestoCodigo
              )
            ) {
              list.push(built);
            }
          }
        });
      }

      try {
        const res = await fetch('/api/proyectos');
        const cType = res.headers.get('content-type') || '';
        if (res.ok && cType.includes('application/json')) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            const map = new Map();
            [...list, ...data].forEach((p) => {
              if (p?.id && !map.has(p.id)) map.set(p.id, p);
            });
            list = Array.from(map.values());
          }
        }
      } catch {}

      list = list.filter(
        (p) =>
          p &&
          !isExcludedProyecto(
            p.cliente?.empresa || p.cliente?.nombre,
            p.id,
            p.codigo,
            p.presupuestoId,
            p.presupuestoCodigo,
            p._firestoreDocId
          )
      );

      setProyectos(list);
      if (list.length > 0) {
        setSelectedProyectoId((prev) => {
          if (prev && list.some((p) => p.id === prev)) return prev;
          const matchCountry = list.find((p) => p.pais === selectedCountry);
          return matchCountry ? matchCountry.id : list[0].id;
        });
      }
    } catch (err) {
      console.warn('Error fetching proyectos in PRD:', err);
    } finally {
      setLoading(false);
    }
  };

  // Hidratación transparente de proyectos legacy 12 fases desde sprint_tasks_by_project
  useEffect(() => {
    if (!selectedProyectoId || !isCloudLoaded || !workListsLoaded || loading) return;
    if (hydratedProjectsRef.current.has(selectedProyectoId)) return;

    const existingProjLists = workLists.filter((l) => l.proyectoId === selectedProyectoId);
    if (existingProjLists.length > 0) {
      hydratedProjectsRef.current.add(selectedProyectoId);
      return;
    }

    const legacyTasks = sprintTasksByProjMap[selectedProyectoId];
    if (!Array.isArray(legacyTasks) || legacyTasks.length === 0) return;

    const proj = proyectos.find((p) => p.id === selectedProyectoId);
    if (!proj) return;

    hydratedProjectsRef.current.add(selectedProyectoId);
    const { list, tasks } = hydrateLegacySprintTasksToWorkList(proj, legacyTasks);

    const registroHoras = Array.isArray(proj?.seguimiento?.registroHoras)
      ? proj.seguimiento.registroHoras
      : [];
    const enrichedTasks = tasks.map((t) => {
      let loggedHours = Number(t.loggedHours) || 0;
      if (loggedHours === 0 && registroHoras.length > 0 && t.legacyTaskId) {
        const phaseNum = String(t.legacyTaskId).replace('fase-', '');
        const matched = registroHoras.filter((r) => {
          const f = String(r.fase || '').toLowerCase();
          return (
            f.includes(t.legacyTaskId) ||
            f.includes(`fase ${phaseNum}`) ||
            f.includes(`fase-${phaseNum}`)
          );
        });
        if (matched.length > 0) {
          loggedHours = Number(
            matched.reduce((acc, item) => acc + (Number(item.horas) || 0), 0).toFixed(2)
          );
        }
      }
      return {
        ...t,
        priority: toRulePriority(t.priority),
        loggedHours,
        trackedMinutes: Math.round(loggedHours * 60)
      };
    });

    const normalizedList = {
      ...list,
      serviceCategory: list.serviceCategory || list.category || 'web_dev'
    };

    (async () => {
      await saveWorkListCloud(normalizedList);
      await saveWorkTasksBatchCloud(enrichedTasks);
    })().catch((err) => console.warn('Error hidratando proyecto legacy:', err));
  }, [
    selectedProyectoId,
    isCloudLoaded,
    workListsLoaded,
    loading,
    workLists,
    sprintTasksByProjMap,
    proyectos
  ]);

  // Sincronizar PRD Técnico y Bóveda de Repositorios cuando cambia proyecto seleccionado
  useEffect(() => {
    if (!selectedProyectoId || !isCloudLoaded || loading) return;
    if (activeLoadedProjRef.current === selectedProyectoId) return;
    activeLoadedProjRef.current = selectedProyectoId;

    try {
      const proj = proyectos.find((p) => p.id === selectedProyectoId);
      const boveda = proj?.bovedaRepos || proj?.repoVault || {};
      const baseVault = {
        googleStitchUrl: boveda.googleStitchUrl || '',
        driveAssets:
          boveda.driveAssets ||
          proj?.portalConfig?.driveVaultUrl ||
          proj?.portalConfig?.enlaceDriveArchivos ||
          proj?.onboarding?.driveFolderUrl ||
          '',
        stagingUrl: boveda.stagingUrl || '',
        githubRepo: boveda.githubRepo || '',
        productionUrl: boveda.urlProduccion || boveda.productionUrl || ''
      };

      const mapVault = repoVaultByProjMap[selectedProyectoId] || {};
      const pVault = {
        googleStitchUrl: (mapVault.googleStitchUrl || baseVault.googleStitchUrl || '').trim(),
        driveAssets: (mapVault.driveAssets || baseVault.driveAssets || '').trim(),
        stagingUrl: (mapVault.stagingUrl || baseVault.stagingUrl || '').trim(),
        githubRepo: (mapVault.githubRepo || baseVault.githubRepo || '').trim(),
        productionUrl: (mapVault.productionUrl || baseVault.productionUrl || '').trim()
      };
      if (pVault.githubRepo === 'https://github.com/goglite-agency/cliente-web-platform') pVault.githubRepo = '';
      if (pVault.stagingUrl === 'https://goglite-client-staging.web.app') pVault.stagingUrl = '';
      if (pVault.productionUrl === 'https://www.gruasandreasv.com') pVault.productionUrl = '';
      if (pVault.driveAssets === 'https://drive.google.com/drive/folders/goglite-client-assets') {
        pVault.driveAssets = '';
      }
      setRepoVault(pVault);

      if (prdByProjMap[selectedProyectoId]) {
        const savedPrd = prdByProjMap[selectedProyectoId];
        setPrdConfig({
          ...savedPrd,
          clienteEmpresa: proj?.cliente?.empresa || savedPrd.clienteEmpresa,
          codigo: proj?.codigo || savedPrd.codigo,
          clienteContacto: proj?.cliente?.nombre || savedPrd.clienteContacto,
          clienteTelefono: proj?.cliente?.telefono || savedPrd.clienteTelefono,
          clienteUbicacion: proj?.cliente?.ubicacion || savedPrd.clienteUbicacion,
          actividad: proj?.cliente?.actividad || savedPrd.actividad,
          totalInversion: proj?.contrato?.totalInversion || savedPrd.totalInversion || 300
        });
      } else if (proj) {
        const fresh = generatePrdForProyecto(proj, selectedCountry);
        setPrdConfig(fresh);
        setPrdByProjMap((prev) => {
          const updated = { ...prev, [selectedProyectoId]: fresh };
          saveAppStateCloud('prd_by_project', 'prd', updated).catch(() => {});
          return updated;
        });
      } else {
        setPrdConfig(generatePrdForProyecto(null, selectedCountry));
      }
    } catch (e) {
      console.warn('Error en sincronización de proyecto:', e);
    }
  }, [selectedProyectoId, isCloudLoaded, loading, proyectos, prdByProjMap, repoVaultByProjMap, selectedCountry]);

  // Sincronizar PRD updater
  const updatePrdConfig = (updater) => {
    setPrdConfig((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (selectedProyectoId) {
        setPrdByProjMap((m) => {
          const updated = { ...m, [selectedProyectoId]: next };
          saveAppStateCloud('prd_by_project', 'prd', updated).catch(() => {});
          return updated;
        });
      }
      return next;
    });
  };

  // Sincronización centralizada de hitos, mirror legacy y portal del cliente
  const syncProjectFromWorkEngine = useCallback(
    async (
      proyectoId,
      tasksOverride = null,
      listsOverride = null,
      updatedTaskComments = null
    ) => {
      if (!proyectoId) return;
      const allT = tasksOverride || workTasks;
      const allL = listsOverride || workLists;
      const projLists = allL.filter((l) => l.proyectoId === proyectoId && l.archived !== true);
      const projTasks = allT.filter((t) => t.proyectoId === proyectoId && t.archived !== true);

      const proj = proyectos.find((p) => p.id === proyectoId);
      if (!proj) return;

      // 1. Legacy Sprint Mirror & Milestone evaluation
      const legacyMirror = mapWorkTasksToLegacySprintMirror(projTasks, projLists);
      const hasLegacyList = projLists.some((l) => l.isLegacyDevSync);
      if (hasLegacyList || legacyMirror.length > 0) {
        setSprintTasksByProjMap((prev) => {
          const nextMap = { ...prev, [proyectoId]: legacyMirror };
          saveAppStateCloud('sprint_tasks_by_project', 'sprint_tasks', nextMap).catch(() => {});
          return nextMap;
        });
      }

      const evaluatedProj = evaluateProjectMilestones(proj, legacyMirror);

      // 2. Proyección de Portal del Cliente (clientVisibleTasks)
      const portalToken = proj.portalToken || proj.presupuestoId || null;
      let existingPortal = null;
      if (portalToken) {
        existingPortal = await getPortalCloud(portalToken).catch(() => null);
      }

      // Preservar comentarios públicos previos de otras tareas en el portal cuando se actualiza 1 tarea
      const prevClientTasks = existingPortal?.portalConfig?.clientVisibleTasks || proj?.portalConfig?.clientVisibleTasks || [];
      const mergedPublicComments = [];
      const updatedTaskIds = new Set(
        (Array.isArray(updatedTaskComments) ? updatedTaskComments : []).map((c) => c.taskId)
      );
      for (const prevTask of prevClientTasks) {
        if (!prevTask?.id || updatedTaskIds.has(prevTask.id)) continue;
        if (Array.isArray(prevTask.comments)) {
          prevTask.comments.forEach((c) => mergedPublicComments.push(c));
        }
      }
      if (Array.isArray(updatedTaskComments)) {
        updatedTaskComments.forEach((c) => mergedPublicComments.push(c));
      }

      const clientVisibleTasks = buildClientVisibleTasksProjection(
        projTasks,
        projLists,
        mergedPublicComments
      );

      const finalProj = {
        ...evaluatedProj,
        portalConfig: {
          ...(evaluatedProj.portalConfig || {}),
          clientVisibleTasks
        }
      };

      setProyectos((prev) => prev.map((p) => (p.id === proyectoId ? finalProj : p)));
      await saveProyectoCloud(finalProj).catch(() => {});

      if (portalToken && existingPortal) {
        await savePortalCloud(portalToken, {
          ...existingPortal,
          proyecto: finalProj,
          portalConfig: {
            ...(existingPortal.portalConfig || {}),
            ...(finalProj.portalConfig || {}),
            clientVisibleTasks
          }
        }).catch(() => {});
      }

      window.dispatchEvent(new CustomEvent('goglite_tasks_updated'));
      window.dispatchEvent(new CustomEvent('goglite_proyectos_synced'));
    },
    [proyectos, workLists, workTasks]
  );

  // Manejo del temporizador por usuario al montar
  useEffect(() => {
    (async () => {
      try {
        const cloudTimer = await getUserSprintTimerCloud(effectiveUserId);
        const localTimer = getSprintTimerFromStorage();
        const chosen =
          cloudTimer &&
          cloudTimer.isRunning &&
          (!localTimer.isRunning || cloudTimer.startTime > (localTimer.startTime || 0))
            ? cloudTimer
            : localTimer;

        if (chosen && chosen.isRunning && chosen.startTime) {
          const elapsed = calculateElapsedSprintSeconds(chosen);
          setSprintTimer(chosen);
          setTimerSeconds(elapsed);
          localStorage.setItem(SPRINT_TIMER_STORAGE_KEY, JSON.stringify(chosen));
          window.dispatchEvent(new CustomEvent('goglite_timer_heartbeat', { detail: chosen }));
        }
      } catch (err) {
        console.warn('Error sincronizando temporizador por usuario:', err);
      }
    })();
  }, [effectiveUserId]);

  // Ticking continuo y heartbeat cada 15s
  useEffect(() => {
    if (!sprintTimer.isRunning) {
      setTimerSeconds(0);
      return;
    }

    setTimerSeconds(calculateElapsedSprintSeconds(sprintTimer));

    const interval = setInterval(() => {
      const elapsed = calculateElapsedSprintSeconds(sprintTimer);
      setTimerSeconds(elapsed);

      const tareaActual = workTasks.find((t) => t.id === sprintTimer.taskId);
      const taskTitle = tareaActual ? tareaActual.title : 'Tarea Operativa';
      const targetSecs =
        sprintTimer.targetDurationSeconds ||
        (sprintTimer.targetMinutes ? sprintTimer.targetMinutes * 60 : 45 * 60);

      if (elapsed >= targetSecs && !sprintTimer.warned5Min) {
        setSprintTimer((prev) => {
          const updated = { ...prev, warned5Min: true };
          localStorage.setItem(SPRINT_TIMER_STORAGE_KEY, JSON.stringify(updated));
          return updated;
        });
        playTimerChime('warning');
        sendTimerNotification(
          '⏰ Goglite · Meta de Tiempo Cumplida',
          `Has alcanzado los ${sprintTimer.targetMinutes || 45} min en "${taskTitle}". El cronómetro sigue activo.`,
          'timer-goal-met'
        );
      }
    }, 1000);

    const heartbeat = setInterval(() => {
      try {
        const updated = {
          ...sprintTimer,
          accumulatedSeconds: calculateElapsedSprintSeconds(sprintTimer),
          lastHeartbeat: Date.now()
        };
        localStorage.setItem(SPRINT_TIMER_STORAGE_KEY, JSON.stringify(updated));
        saveUserSprintTimerCloud(effectiveUserId, updated).catch(() => {});
        window.dispatchEvent(new CustomEvent('goglite_timer_heartbeat', { detail: updated }));
      } catch {}
    }, 15000);

    return () => {
      clearInterval(interval);
      clearInterval(heartbeat);
    };
  }, [sprintTimer, workTasks, effectiveUserId]);

  const handleCommitTimer = async (taskId) => {
    const targetTaskId = taskId || sprintTimer.taskId;
    if (!targetTaskId) return;

    let totalSecs = calculateElapsedSprintSeconds(sprintTimer);
    if (totalSecs < 60) totalSecs = 60;
    const durationMinutes = Math.max(1, Math.round(totalSecs / 60));
    const horasIncremento = Math.max(0.02, Number((durationMinutes / 60).toFixed(2)));

    // 1. Detener timer persistente por usuario
    const stoppedTimer = { ...DEFAULT_SPRINT_TIMER, userId: effectiveUserId };
    setSprintTimer(stoppedTimer);
    setTimerSeconds(0);
    try {
      localStorage.removeItem(SPRINT_TIMER_STORAGE_KEY);
      saveUserSprintTimerCloud(effectiveUserId, stoppedTimer).catch(() => {});
      window.dispatchEvent(new CustomEvent('goglite_timer_heartbeat', { detail: stoppedTimer }));
    } catch {}

    // 2. Actualizar tarea en /work_tasks con trackedMinutes y loggedHours
    const targetTask = workTasks.find((t) => t.id === targetTaskId);
    const targetProyectoId = targetTask?.proyectoId || sprintTimer.proyectoId || selectedProyectoId;
    const proj = proyectos.find((p) => p.id === targetProyectoId);

    const matchedMember = teamMembers.find((m) => String(m.id) === String(effectiveUserId));
    const hourlyCost = Number(currentUser?.costoPorHora ?? matchedMember?.costoPorHora ?? 30);
    const fechaHoy = new Date().toISOString().split('T')[0];

    // 3. Registrar entrada en /work_time_entries (sin escribir a finanzas_v1 admin-only)
    const authUid = auth?.currentUser?.uid || effectiveUserId;
    await addWorkTimeEntryCloud({
      proyectoId: targetProyectoId,
      listId: targetTask?.listId || null,
      taskId: targetTaskId,
      taskTitle: targetTask?.title || 'Tarea de Proyecto',
      cliente: proj?.cliente?.empresa || proj?.nombre || 'Cliente de Agencia',
      userId: authUid,
      memberId: effectiveUserId,
      userName: effectiveUserName,
      responsable: effectiveUserName,
      minutes: durationMinutes,
      horas: horasIncremento,
      costoPorHora: hourlyCost,
      costoHora: hourlyCost,
      hourlyCostSnapshot: hourlyCost,
      costoTotal: Number((horasIncremento * hourlyCost).toFixed(2)),
      moneda: 'USD',
      source: 'timer',
      note: targetTask?.title || `Sesión de trabajo (${durationMinutes} min)`,
      notes: `Sesión registrada desde cronómetro (${durationMinutes} min)`,
      date: fechaHoy
    }).catch(() => {});

    let nextTasks = workTasks;
    if (targetTask) {
      const prevMins = getTaskTrackedMinutes(targetTask);
      const nextMins = prevMins + durationMinutes;
      const nextLoggedHours = Number((nextMins / 60).toFixed(2));
      const listObj = workLists.find((l) => l.id === targetTask.listId);
      const activeStatus = listObj?.statuses?.find((s) => s.category === 'active');

      const updatedTask = {
        ...targetTask,
        trackedMinutes: nextMins,
        loggedHours: nextLoggedHours,
        ...(targetTask.statusCategory === 'not_started' && activeStatus
          ? { statusId: activeStatus.id, statusCategory: activeStatus.category }
          : {})
      };
      await saveWorkTaskCloud(updatedTask);
      nextTasks = workTasks.map((t) => (t.id === updatedTask.id ? updatedTask : t));
    }

    // 4. Actualizar seguimiento.registroHoras del proyecto y sincronizar hitos + portal
    if (proj) {
      const prevReg = Array.isArray(proj.seguimiento?.registroHoras)
        ? proj.seguimiento.registroHoras
        : [];
      const newReg = [
        ...prevReg,
        {
          fecha: fechaHoy,
          fase: targetTask?.title || 'Sesión de trabajo',
          detalle: `Sesión registrada en vivo (${durationMinutes} min / ${horasIncremento} hrs).`,
          horas: horasIncremento,
          responsable: effectiveUserName
        }
      ];
      const newTotal = Number(
        newReg.reduce((acc, curr) => acc + (Number(curr.horas) || 0), 0).toFixed(2)
      );
      const projWithHours = {
        ...proj,
        seguimiento: {
          ...(proj.seguimiento || {}),
          registroHoras: newReg,
          totalHorasRegistradas: newTotal
        }
      };
      setProyectos((prev) => prev.map((p) => (p.id === proj.id ? projWithHours : p)));
      await saveProyectoCloud(projWithHours).catch(() => {});
    }

    await syncProjectFromWorkEngine(targetProyectoId, nextTasks, workLists);
  };

  const handleStartTimer = async (task, minutes = 45) => {
    if (!task?.id) return;
    requestNotificationPermission().catch(() => {});

    if (sprintTimer.isRunning && sprintTimer.taskId && sprintTimer.taskId !== task.id) {
      await handleCommitTimer(sprintTimer.taskId);
    }

    const now = Date.now();
    const newTimer = {
      isRunning: true,
      taskId: task.id,
      proyectoId: task.proyectoId || selectedProyectoId || null,
      userId: effectiveUserId,
      startTime: now,
      accumulatedSeconds: 0,
      targetDurationSeconds: minutes * 60,
      targetMinutes: minutes,
      warned5Min: false,
      lastHeartbeat: now
    };

    setSprintTimer(newTimer);
    setTimerSeconds(0);
    try {
      localStorage.setItem(SPRINT_TIMER_STORAGE_KEY, JSON.stringify(newTimer));
      saveUserSprintTimerCloud(effectiveUserId, newTimer).catch(() => {});
      window.dispatchEvent(new CustomEvent('goglite_timer_heartbeat', { detail: newTimer }));
    } catch {}
  };

  const handleExtendTimer = (extraMinutes = 15) => {
    const updated = {
      ...sprintTimer,
      targetDurationSeconds: (sprintTimer.targetDurationSeconds || 0) + extraMinutes * 60,
      targetMinutes: (sprintTimer.targetMinutes || 0) + extraMinutes,
      warned5Min: false,
      lastHeartbeat: Date.now()
    };
    setSprintTimer(updated);
    try {
      localStorage.setItem(SPRINT_TIMER_STORAGE_KEY, JSON.stringify(updated));
      saveUserSprintTimerCloud(effectiveUserId, updated).catch(() => {});
      window.dispatchEvent(new CustomEvent('goglite_timer_heartbeat', { detail: updated }));
    } catch {}
  };

  const rawProyectoActivo = proyectos.find((p) => p.id === selectedProyectoId) || proyectos[0] || null;
  const proyectoActivo = rawProyectoActivo
    ? {
        ...rawProyectoActivo,
        codigo: rawProyectoActivo.codigo || rawProyectoActivo.presupuestoCodigo || 'PRD-ACTIVO',
        cliente: {
          empresa:
            rawProyectoActivo.cliente?.empresa ||
            rawProyectoActivo.nombre?.split(' - ')?.[0] ||
            (selectedCountry === 'DO' ? 'L&M Tours Punta Cana' : 'Grúas Andrea San Salvador'),
          nombre: rawProyectoActivo.cliente?.nombre || 'Representante Autorizado',
          actividad:
            rawProyectoActivo.cliente?.actividad ||
            (selectedCountry === 'DO'
              ? 'Transporte Turístico & Excursiones'
              : 'Grúas Plataforma y Auxilio Vial 24 Horas'),
          telefono:
            rawProyectoActivo.cliente?.telefono ||
            (selectedCountry === 'DO' ? '+1 (829) 528-4713' : '+503 7756-9828'),
          ubicacion:
            rawProyectoActivo.cliente?.ubicacion ||
            (selectedCountry === 'DO' ? 'Punta Cana, República Dominicana' : 'San Salvador, El Salvador')
        }
      }
    : {
        id: 'demo-proj-1',
        codigo: 'PRD-2026-001',
        cliente: {
          empresa: selectedCountry === 'DO' ? 'L&M Tours Punta Cana' : 'Grúas Andrea San Salvador',
          nombre: 'Víctor Matos',
          actividad:
            selectedCountry === 'DO'
              ? 'Transporte Turístico & Excursiones'
              : 'Grúas Plataforma y Auxilio Vial 24 Horas',
          telefono: selectedCountry === 'DO' ? '+1 (829) 528-4713' : '+503 7756-9828',
          ubicacion:
            selectedCountry === 'DO' ? 'Punta Cana, República Dominicana' : 'San Salvador, El Salvador'
        }
      };

  const handleSaveVault = () => {
    try {
      if (selectedProyectoId) {
        setRepoVaultByProjMap((prev) => {
          const updated = { ...prev, [selectedProyectoId]: repoVault };
          saveAppStateCloud('repo_vault_by_project', 'repo_vault', updated).catch(() => {});
          return updated;
        });

        const bovedaData = {
          googleStitchUrl: repoVault.googleStitchUrl || '',
          driveAssets: repoVault.driveAssets || '',
          stagingUrl: repoVault.stagingUrl || '',
          githubRepo: repoVault.githubRepo || '',
          urlProduccion: repoVault.productionUrl || '',
          productionUrl: repoVault.productionUrl || ''
        };

        const updatedProjs = proyectos.map((p) => {
          if (p.id === selectedProyectoId) {
            return {
              ...p,
              bovedaRepos: { ...(p.bovedaRepos || {}), ...bovedaData },
              repoVault: { ...repoVault }
            };
          }
          return p;
        });
        setProyectos(updatedProjs);

        const currentP = updatedProjs.find((p) => p.id === selectedProyectoId);
        if (currentP) {
          saveProyectoCloud(currentP).catch(() => {});
          apiClient
            .patch(`/api/proyectos/${selectedProyectoId}`, {
              bovedaRepos: bovedaData,
              repoVault: { ...repoVault }
            })
            .catch(() => {});

          const token = currentP.portalToken || currentP.presupuestoId || currentP.id;
          if (token) {
            getPortalCloud(token)
              .then((portalData) => {
                if (portalData) {
                  savePortalCloud(token, {
                    ...portalData,
                    proyecto: {
                      ...(portalData.proyecto || {}),
                      bovedaRepos: bovedaData,
                      repoVault: { ...repoVault }
                    },
                    portalConfig: {
                      ...(portalData.portalConfig || {}),
                      driveVaultUrl: bovedaData.driveAssets,
                      enlaceDriveArchivos: bovedaData.driveAssets
                    }
                  }).catch(() => {});
                }
              })
              .catch(() => {});

            apiClient
              .post(`/api/portal/${token}/update`, {
                bovedaRepos: bovedaData,
                productionUrl: repoVault.productionUrl,
                urlProduccion: repoVault.productionUrl,
                githubRepo: repoVault.githubRepo,
                stagingUrl: repoVault.stagingUrl,
                googleStitchUrl: repoVault.googleStitchUrl,
                enlaceDriveArchivos: repoVault.driveAssets,
                driveVaultUrl: repoVault.driveAssets
              })
              .catch(() => {});
          }
        }
        window.dispatchEvent(new CustomEvent('goglite_proyectos_synced'));
        window.dispatchEvent(new CustomEvent('goglite_portal_updated'));
      }
      setSavedVaultNotice(true);
      setTimeout(() => setSavedVaultNotice(false), 3000);
    } catch (e) {
      console.warn('Error guardando bóveda:', e);
    }
  };

  const handleCreateDriveVault = async () => {
    try {
      setCreatingDriveVault(true);
      const clientName =
        proyectoActivo?.cliente?.empresa || prdConfig?.clienteNombre || 'Cliente Goglite';
      const res = await apiClient.post('/api/drive/create-vault', {
        clientName,
        clientEmail: proyectoActivo?.cliente?.email || '',
        leadId: proyectoActivo?.leadId || null
      });
      const cType = res.headers.get('content-type') || '';
      if (res.ok && cType.includes('application/json')) {
        const data = await res.json();
        if (data.vault?.vaultUrl) {
          setRepoVault((prev) => ({
            ...prev,
            driveAssets: data.vault.vaultUrl
          }));
          setSavedVaultNotice(true);
          setTimeout(() => setSavedVaultNotice(false), 3000);
        }
      }
    } catch (e) {
      console.warn('Error creando bóveda de Drive:', e);
    } finally {
      setCreatingDriveVault(false);
    }
  };

  const handleCopyPrdMarkdown = () => {
    const md = `# PRD TÉCNICO · ESPECIFICACIÓN DE DESARROLLO GOGLITE
**Proyecto:** ${proyectoActivo.cliente?.empresa}
**Código:** ${proyectoActivo.codigo}
**Contacto:** ${proyectoActivo.cliente?.nombre}
**Teléfono / WhatsApp:** ${proyectoActivo.cliente?.telefono}
**Ubicación:** ${proyectoActivo.cliente?.ubicacion || (selectedCountry === 'DO' ? 'República Dominicana' : 'El Salvador')}
**Actividad:** ${proyectoActivo.cliente?.actividad || 'Servicios Profesionales'}
**Inversión Acordada:** $${proyectoActivo.contrato?.totalInversion || 300} USD

---

## 1. Stack Tecnológico de Alto Rendimiento
- **Frontend:** ${prdConfig.stack.frontend}
- **Compilador / Bundler:** ${prdConfig.stack.bundler}
- **Hosting & CDN:** ${prdConfig.stack.hosting}
- **Gestión de Contenido:** ${prdConfig.stack.cms}

## 2. Metas de Core Web Vitals (Estándar Google 2026)
- **LCP:** ${prdConfig.metasRendimiento.lcp}
- **FID / INP:** ${prdConfig.metasRendimiento.fid}
- **CLS:** ${prdConfig.metasRendimiento.cls}
- **PageSpeed Score:** ${prdConfig.metasRendimiento.pageSpeedMobile}

## 3. Páginas y Módulos a Construir
${prdConfig.paginasRequeridas.map((p) => `- [${p.completado ? 'x' : ' '}] **${p.nombre}:** ${p.descripcion}`).join('\n')}

## 4. Integraciones de Conversión
${prdConfig.integraciones.map((i) => `- [${i.activo ? 'x' : ' '}] **${i.nombre}:** ${i.detalle}`).join('\n')}

## 5. Directrices de Blindaje y Seguridad
${prdConfig.seguridad.map((s) => `- ${s}`).join('\n')}
`;
    navigator.clipboard.writeText(md);
    setCopiedPrdMarkdown(true);
    setTimeout(() => setCopiedPrdMarkdown(false), 2000);
  };

  const handleCopyText = (text, fieldKey) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <section className="space-y-4">
      {/* HEADER DE MÓDULO 4 */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-4">
          <span className="p-2 rounded-xl bg-[#0c1017] border border-orange-500/40 text-orange-400">
            <Layout className="w-5 h-5" />
          </span>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-black text-white tracking-tight text-pretty">
                Módulo 4 · {presetConfig.modules?.desarrollo_prd?.customLabel || 'Operaciones & Proyectos'}
              </h1>
              <span className="text-xs font-mono font-bold bg-orange-500/20 text-orange-300 border border-orange-500/30 px-2 py-2 rounded-lg leading-none">
                {presetConfig.terminology.projectPlural}
              </span>
            </div>
            <p className="text-xs text-slate-400 max-w-2xl">
              Centro operativo multi-vista (Lista, Tablero, Calendario, Equipo), plantillas por nicho, recurrencias automáticas y control horario integrado.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasHiddenExtensions && (
            <button
              type="button"
              onClick={() => setShowTechTabsOverride((v) => !v)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold leading-none ${
                showTechTabsOverride
                  ? 'bg-orange-600/20 border-orange-500 text-orange-300'
                  : 'bg-[#0c1017] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{showTechTabsOverride ? 'Ocultar pestañas técnicas' : 'Mostrar pestañas técnicas'}</span>
            </button>
          )}
        </div>
      </header>

      {/* SUB-TAB SWITCHER */}
      <nav className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-2 bg-[#0c1017] p-2 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('operaciones_clickup')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold leading-none transition-colors ${
              activeTab === 'operaciones_clickup'
                ? 'bg-orange-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" />
            <span>Operaciones & Tareas</span>
            {sprintTimer.isRunning && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            )}
          </button>

          {showPrdTab && (
            <button
              type="button"
              onClick={() => setActiveTab('prd_tecnico')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold leading-none transition-colors ${
                activeTab === 'prd_tecnico'
                  ? 'bg-orange-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>PRD Técnico Interactivo</span>
            </button>
          )}

          {showStoryBrandTab && (
            <button
              type="button"
              onClick={() => setActiveTab('storybrand')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold leading-none transition-colors ${
                activeTab === 'storybrand'
                  ? 'bg-orange-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layout className="w-3.5 h-3.5" />
              <span>Brand Story (StoryBrand 7 Partes)</span>
            </button>
          )}

          {showReposTab && (
            <button
              type="button"
              onClick={() => setActiveTab('repositorios')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold leading-none transition-colors ${
                activeTab === 'repositorios'
                  ? 'bg-orange-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FolderGit2 className="w-3.5 h-3.5" />
              <span>Bóveda de Repositorios & URLs</span>
            </button>
          )}
        </div>
      </nav>

      {/* TAB 1: WORK HUB CONTAINER (CLICKUP GRADE) */}
      {activeTab === 'operaciones_clickup' && (
        <WorkHubContainer
          proyectos={proyectos}
          selectedProyectoId={selectedProyectoId}
          onSelectProyectoId={setSelectedProyectoId}
          workLists={workLists}
          workTasks={workTasks}
          customTemplates={customTemplates}
          teamMembers={teamMembers}
          currentUser={currentUser}
          sprintTimer={sprintTimer}
          timerSeconds={timerSeconds}
          onStartTimer={handleStartTimer}
          onStopTimer={handleCommitTimer}
          onExtendTimer={handleExtendTimer}
          onProjectWorkSync={syncProjectFromWorkEngine}
          openTemplatesTrigger={openTemplatesTrigger}
        />
      )}

      {/* TAB 2: PRD TÉCNICO INTERACTIVO */}
      {activeTab === 'prd_tecnico' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0c1017] p-4 rounded-xl border border-slate-800">
            <div className="space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2 text-pretty">
                <FileCode className="w-4 h-4 text-orange-400" />
                <span>PRD Técnico (Product Requirements Document)</span>
              </h2>
              <p className="text-xs text-slate-400 max-w-prose">
                Especificación técnica estandarizada para desarrollo con métricas Core Web Vitals y stack nativo.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyPrdMarkdown}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold leading-none"
            >
              {copiedPrdMarkdown ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedPrdMarkdown ? '¡PRD Copiado en MD!' : 'Copiar PRD en Markdown'}</span>
            </button>
          </div>

          <div className="p-4 rounded-xl bg-[#0f1422] border border-orange-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-2 rounded-xl bg-[#0c1017] border border-orange-500/30 text-orange-400 shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono bg-orange-500/20 text-orange-400 px-2 py-2 rounded-lg font-bold leading-none">
                    {proyectoActivo.codigo || 'PRD-ACTIVO'}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">
                    {proyectoActivo.cliente?.ubicacion}
                  </span>
                  <span className="text-xs bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-2 py-2 rounded font-mono font-bold leading-none">
                    Inversión: ${proyectoActivo.contrato?.totalInversion || 300} USD
                  </span>
                </div>
                <h3 className="text-base font-bold text-white text-pretty">
                  {proyectoActivo.cliente?.empresa}
                </h3>
                <p className="text-xs text-slate-300 max-w-2xl">
                  Contacto: <strong className="text-white">{proyectoActivo.cliente?.nombre}</strong> · Tel/WhatsApp:{' '}
                  <strong className="text-orange-300">{proyectoActivo.cliente?.telefono}</strong> ·{' '}
                  {proyectoActivo.cliente?.actividad || 'Servicios Profesionales'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const fresh = generatePrdForProyecto(proyectoActivo, selectedCountry);
                updatePrdConfig(fresh);
                setSavedPrdNotice(true);
                setTimeout(() => setSavedPrdNotice(false), 2500);
              }}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 border border-slate-700 leading-none shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5 text-orange-400" />
              <span>{savedPrdNotice ? '✓ Sincronizado' : 'Sincronizar Módulos'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-400 font-mono">
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Stack Técnico Nativo</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div>
                    <label className="text-[11px] uppercase font-mono text-slate-500">Frontend</label>
                    <p className="p-2 rounded bg-[#080b11] border border-slate-800 font-mono text-xs text-slate-200">
                      {prdConfig.stack.frontend}
                    </p>
                  </div>
                  <div>
                    <label className="text-[11px] uppercase font-mono text-slate-500">Compilador & Bundler</label>
                    <p className="p-2 rounded bg-[#080b11] border border-slate-800 font-mono text-xs text-slate-200">
                      {prdConfig.stack.bundler}
                    </p>
                  </div>
                  <div>
                    <label className="text-[11px] uppercase font-mono text-slate-500">Hosting & Red CDN</label>
                    <p className="p-2 rounded bg-[#080b11] border border-slate-800 font-mono text-xs text-slate-200">
                      {prdConfig.stack.hosting}
                    </p>
                  </div>
                  <div>
                    <label className="text-[11px] uppercase font-mono text-slate-500">CMS & Contenido</label>
                    <p className="p-2 rounded bg-[#080b11] border border-slate-800 font-mono text-xs text-slate-200">
                      {prdConfig.stack.cms}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0c1017] border border-emerald-500/30 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400 font-mono">
                  <Zap className="w-3.5 h-3.5" />
                  <span>Metas Core Web Vitals (2026)</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2 rounded bg-[#080b11] border border-slate-800">
                    <span className="text-[11px] text-slate-500">LCP</span>
                    <p className="font-bold text-emerald-400">{prdConfig.metasRendimiento.lcp}</p>
                  </div>
                  <div className="p-2 rounded bg-[#080b11] border border-slate-800">
                    <span className="text-[11px] text-slate-500">INP</span>
                    <p className="font-bold text-emerald-400">{prdConfig.metasRendimiento.fid}</p>
                  </div>
                  <div className="p-2 rounded bg-[#080b11] border border-slate-800">
                    <span className="text-[11px] text-slate-500">CLS</span>
                    <p className="font-bold text-emerald-400">{prdConfig.metasRendimiento.cls}</p>
                  </div>
                  <div className="p-2 rounded bg-[#080b11] border border-slate-800">
                    <span className="text-[11px] text-slate-500">PageSpeed Mobile</span>
                    <p className="font-bold text-emerald-400">{prdConfig.metasRendimiento.pageSpeedMobile}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-400 font-mono">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Páginas & Estructura del Sitio</span>
                </div>
                <span className="text-xs font-mono text-slate-400">
                  {prdConfig.paginasRequeridas.filter((p) => p.completado).length}/{prdConfig.paginasRequeridas.length}
                </span>
              </div>
              <div className="space-y-2">
                {prdConfig.paginasRequeridas.map((pag, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      updatePrdConfig((prev) => {
                        const updated = [...prev.paginasRequeridas];
                        updated[idx] = { ...updated[idx], completado: !updated[idx].completado };
                        return { ...prev, paginasRequeridas: updated };
                      });
                    }}
                    className={`p-4 rounded-lg border text-xs cursor-pointer space-y-2 ${
                      pag.completado
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-slate-200'
                        : 'bg-[#080b11] border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-200">{pag.nombre}</span>
                      <span
                        className={`text-[11px] font-mono px-2 py-2 rounded leading-none ${
                          pag.completado
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {pag.completado ? 'Lista' : 'Pendiente'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 max-w-prose">{pag.descripcion}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-400 font-mono">
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Integraciones de Conversión</span>
                </div>
                <div className="space-y-2">
                  {prdConfig.integraciones.map((integ, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        updatePrdConfig((prev) => {
                          const updated = [...prev.integraciones];
                          updated[idx] = { ...updated[idx], activo: !updated[idx].activo };
                          return { ...prev, integraciones: updated };
                        });
                      }}
                      className={`p-2 rounded-lg border text-xs cursor-pointer space-y-2 ${
                        integ.activo
                          ? 'bg-amber-500/10 border-amber-500/30 text-slate-200'
                          : 'bg-[#080b11] border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-200">{integ.nombre}</span>
                        <span
                          className={`text-[11px] font-mono px-2 py-2 rounded leading-none ${
                            integ.activo
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {integ.activo ? 'Activo' : 'Opcional'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 max-w-prose">{integ.detalle}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
                  <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Seguridad de Despliegue</span>
                </div>
                <div className="space-y-2 text-xs text-slate-400">
                  {prdConfig.seguridad.map((sec, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="text-cyan-400">•</span>
                      <span>{sec}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0c1017] border border-amber-500/30 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Preparación Agéntica IA</span>
                  </div>
                  <span className="text-[11px] font-mono bg-amber-500/20 text-amber-300 px-2 py-2 rounded font-bold leading-none">
                    80+ is-agentic
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-[11px] text-center">
                  <span className="p-2 rounded bg-[#080b11] border border-slate-800 text-amber-300">
                    /about (RNC)
                  </span>
                  <span className="p-2 rounded bg-[#080b11] border border-slate-800 text-amber-300">
                    /contact (24/7)
                  </span>
                  <span className="p-2 rounded bg-[#080b11] border border-slate-800 text-amber-300">
                    /privacy
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: WIREFRAMES & STORYBRAND */}
      {activeTab === 'storybrand' && (
        <section className="space-y-4">
          <WireframesStoryBrandModule
            selectedCountry={selectedCountry}
            externalSelectedProyectoId={selectedProyectoId}
          />
        </section>
      )}

      {/* TAB 4: BÓVEDA DE REPOSITORIOS & URLS */}
      {activeTab === 'repositorios' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0c1017] p-4 rounded-xl border border-slate-800">
            <div className="space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2 text-pretty">
                <FolderGit2 className="w-4 h-4 text-orange-400" />
                <span>Bóveda de Repositorios, URLs & Entornos</span>
              </h2>
              <p className="text-xs text-slate-400 max-w-prose">
                Centraliza los accesos de desarrollo del cliente: Google Stitch (UI), Drive de activos, Staging en Firebase, GitHub privado y Dominio de producción.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {savedVaultNotice && (
                <span className="text-xs font-mono text-emerald-400 font-bold flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 px-2 py-2 rounded-lg leading-none">
                  <Check className="w-3.5 h-3.5" /> ¡Bóveda Guardada!
                </span>
              )}
              <button
                type="button"
                onClick={handleSaveVault}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold leading-none"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Guardar Bóveda</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* 1. Google Stitch */}
            <div className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                  <Layout className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Google Stitch (UI & Diseño)</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyText(repoVault.googleStitchUrl || '', 'stitch')}
                    className="p-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-2 font-mono leading-none"
                  >
                    {copiedField === 'stitch' ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>Copiar</span>
                  </button>
                  {repoVault.googleStitchUrl && (
                    <a
                      href={repoVault.googleStitchUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
              <input
                type="text"
                placeholder="https://stitch.google.com/..."
                value={repoVault.googleStitchUrl || ''}
                onChange={(e) => setRepoVault({ ...repoVault, googleStitchUrl: e.target.value })}
                className="w-full bg-[#080b11] border border-slate-800 rounded-lg p-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-orange-500"
              />
            </div>

            {/* 2. Google Drive */}
            <div className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                  <FolderGit2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Google Drive (Assets)</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCreateDriveVault}
                    disabled={creatingDriveVault}
                    className="px-2 py-2 rounded bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white text-xs flex items-center gap-2 font-mono font-bold leading-none"
                  >
                    <RefreshCw className={`w-3 h-3 ${creatingDriveVault ? 'animate-spin' : ''}`} />
                    <span>{creatingDriveVault ? 'Creando...' : 'Sincronizar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyText(repoVault.driveAssets || '', 'drive')}
                    className="p-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-2 font-mono leading-none"
                  >
                    {copiedField === 'drive' ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>Copiar</span>
                  </button>
                </div>
              </div>
              <input
                type="text"
                placeholder="https://drive.google.com/drive/folders/..."
                value={repoVault.driveAssets || ''}
                onChange={(e) => setRepoVault({ ...repoVault, driveAssets: e.target.value })}
                className="w-full bg-[#080b11] border border-slate-800 rounded-lg p-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* 3. Staging URL */}
            <div className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-cyan-400" />
                  <span>URL de Staging (Firebase)</span>
                </label>
                <button
                  type="button"
                  onClick={() => handleCopyText(repoVault.stagingUrl || '', 'staging')}
                  className="p-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-2 font-mono leading-none"
                >
                  {copiedField === 'staging' ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>Copiar</span>
                </button>
              </div>
              <input
                type="text"
                placeholder="https://proyecto-staging.web.app"
                value={repoVault.stagingUrl || ''}
                onChange={(e) => setRepoVault({ ...repoVault, stagingUrl: e.target.value })}
                className="w-full bg-[#080b11] border border-slate-800 rounded-lg p-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* 4. GitHub Repo */}
            <div className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                  <GitBranch className="w-3.5 h-3.5 text-orange-400" />
                  <span>Repositorio GitHub (Privado)</span>
                </label>
                <button
                  type="button"
                  onClick={() => handleCopyText(repoVault.githubRepo || '', 'github')}
                  className="p-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-2 font-mono leading-none"
                >
                  {copiedField === 'github' ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>Copiar</span>
                </button>
              </div>
              <input
                type="text"
                placeholder="https://github.com/organizacion/repositorio-privado"
                value={repoVault.githubRepo || ''}
                onChange={(e) => setRepoVault({ ...repoVault, githubRepo: e.target.value })}
                className="w-full bg-[#080b11] border border-slate-800 rounded-lg p-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-orange-500"
              />
            </div>

            {/* 5. Production URL */}
            <div className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Dominio Oficial (Producción)</span>
                </label>
                <button
                  type="button"
                  onClick={() => handleCopyText(repoVault.productionUrl || '', 'production')}
                  className="p-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-2 font-mono leading-none"
                >
                  {copiedField === 'production' ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>Copiar</span>
                </button>
              </div>
              <input
                type="text"
                placeholder="https://www.dominiodelcliente.com"
                value={repoVault.productionUrl || ''}
                onChange={(e) => setRepoVault({ ...repoVault, productionUrl: e.target.value })}
                className="w-full bg-[#080b11] border border-slate-800 rounded-lg p-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* 6. QA Audit links */}
            <div className="p-4 rounded-xl bg-[#0c1017] border border-slate-800 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-300 font-mono">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Auditoría QA & Certificación</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <a
                  href={`https://pagespeed.web.dev/analysis?url=${encodeURIComponent(
                    repoVault.stagingUrl || repoVault.productionUrl || 'https://goglite-agency.web.app'
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-lg bg-[#080b11] border border-slate-800 hover:border-emerald-500/40 flex items-center justify-between text-slate-300 hover:text-white"
                >
                  <span className="font-bold">PageSpeed</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
                <a
                  href="https://is-agentic.com"
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-lg bg-[#080b11] border border-slate-800 hover:border-amber-500/40 flex items-center justify-between text-slate-300 hover:text-white"
                >
                  <span className="font-bold">is-agentic</span>
                  <ExternalLink className="w-3 h-3 text-slate-500" />
                </a>
              </div>
            </div>
          </div>
        </section>
      )}
    </section>
  );
}

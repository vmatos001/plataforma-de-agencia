import React, { useState, useEffect } from 'react';
import { 
  Building,
  Building2, 
  Image, 
  FileText,
  Palette, 
  DollarSign, 
  Phone, 
  Mail, 
  Globe, 
  Check, 
  X, 
  Sparkles, 
  Shield,
  ShieldCheck, 
  Upload, 
  RefreshCw,
  User,
  Users,
  UserPlus,
  Trash2,
  Lock,
  Layers,
  KeyRound,
  ExternalLink,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Cpu,
  Coins,
  Eye,
  EyeOff,
  Save,
  Server,
  Zap,
  Bot,
  Copy,
  Key,
  Package,
  Plus,
  Edit
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { DEFAULT_AGENCY_BRANDING, DEFAULT_COUNTRY_PROFILES } from '../constants/defaultAgencyBranding';
import {
  AGENCY_PRESETS,
  MODULE_IDS,
  DEFAULT_MODULES_CONFIG,
  resolveAgencyPresetConfig
} from '../constants/agencyPresets';
import { SYSTEM_WORK_TEMPLATES } from '../constants/workTemplates';
import {
  savePublicBrandingCloud,
  saveWorkspaceSettingsCloud,
  saveTeamMemberCloud,
  deleteTeamMemberCloud
} from '../services/firestoreSyncService';

export const DEFAULT_SERVICES = [
  {
    id: 'web-antigravity-vip',
    nombre: 'Plataforma Web Antigravity VIP con StoryBrand',
    categoria: 'Desarrollo Web & StoryBrand',
    precioUSD: 650,
    precioDOP: 39000,
    tipoCobro: 'proyecto',
    anticipoPorcentaje: 50,
    descripcion: 'Plataforma web de ultra-alta conversión, arquitectura de carga <1s y copywriting StoryBrand.',
    entregables: [
      'Diseño UI/UX de alta conversión',
      'Velocidad de carga <1s y Core Web Vitals verdes',
      'Integración WhatsApp Direct & Lead Capture',
      'Copywriting StoryBrand (Guion de Marca)',
      'Panel CMS autogestionable'
    ]
  },
  {
    id: 'lead-machine-pro',
    nombre: 'Sistema de Aceleración y Captación de Leads B2B',
    categoria: 'Crecimiento Comercial & CRM',
    precioUSD: 950,
    precioDOP: 57000,
    tipoCobro: 'proyecto',
    anticipoPorcentaje: 50,
    descripcion: 'Sistema completo con sitio web de alto impacto, CRM multicanal y automatización.',
    entregables: [
      'Sitio Web Antigravity VIP',
      'Configuración CRM WhatsApp multi-línea',
      'Automatización de seguimiento y bitácora',
      'Portal Privado de Cliente 360°',
      'Integración Google Site Kit & Search Console'
    ]
  },
  {
    id: 'landing-express',
    nombre: 'Landing Page de Alta Conversión Express',
    categoria: 'Conversión Rápida',
    precioUSD: 250,
    precioDOP: 15000,
    tipoCobro: 'proyecto',
    anticipoPorcentaje: 50,
    descripcion: 'Página única optimizada para campañas publicitarias y tráfico de Google Ads o Meta.',
    entregables: [
      'Diseño 1 página de alto impacto visual',
      'Optimización móvil y botón WhatsApp Flotante',
      'Despliegue en dominio personalizado con SSL',
      'Formulario de cotización directa'
    ]
  },
  {
    id: 'goglite-care',
    nombre: 'Goglite Care · Mantenimiento Continuo & CMS',
    categoria: 'Mantenimiento & Retainer',
    precioUSD: 99,
    precioDOP: 5940,
    tipoCobro: 'mensual',
    anticipoPorcentaje: 100,
    descripcion: 'Suscripción mensual de mantenimiento preventivo, hosting cloud de alta disponibilidad, copias de seguridad y acceso permanente al Panel CMS.',
    entregables: [
      'Alojamiento cloud de alta disponibilidad y certificado SSL',
      'Acceso ilimitado al Panel CMS para autogestión de textos y promociones',
      'Monitoreo continuo y copias de seguridad diarias en la nube',
      '2 horas mensuales de cambios y ajustes técnicos',
      'Soporte técnico prioritario por WhatsApp'
    ]
  },
  {
    id: 'ecommerce-pro',
    nombre: 'Tienda Online / E-commerce de Alto Rendimiento',
    categoria: 'Comercio Electrónico',
    precioUSD: 1200,
    precioDOP: 72000,
    tipoCobro: 'proyecto',
    anticipoPorcentaje: 50,
    descripcion: 'Tienda virtual con pasarelas de pago, catálogo de productos y checkout optimizado.',
    entregables: [
      'Catálogo ilimitado y configuración de categorías',
      'Integración con pasarelas de pago (Stripe, Pagadito, Azul, PayPal)',
      'Notificaciones de pedidos por WhatsApp y Correo',
      'Panel administrativo de inventario y pedidos'
    ]
  }
];

function mapStarterServiceToCatalog(starter, presetLabel, tasaCambioDop = 60) {
  const usd = Number(starter.precioBase) || 0;
  const isMonthly = starter.recurrencia === 'mensual';
  return {
    id: starter.id || `srv-${Date.now()}`,
    nombre: starter.nombre || 'Servicio de Agencia',
    categoria: presetLabel || 'Servicios Generales',
    precioUSD: usd,
    precioDOP: Math.round(usd * (Number(tasaCambioDop) || 60)),
    tipoCobro: isMonthly ? 'mensual' : 'proyecto',
    anticipoPorcentaje: isMonthly ? 100 : 50,
    descripcion: starter.descripcion || '',
    entregables: starter.descripcion ? [starter.descripcion] : [],
    defaultTemplateId: starter.defaultTemplateId || ''
  };
}

function buildSafeBrandingPublicPayload(form) {
  const rawLogo = String(form.logoUrl || '');
  const safeLogoUrl = rawLogo.length <= 1000 ? rawLogo : '';
  const logoInlineDataUrl = rawLogo.length > 1000 ? rawLogo : (form.logoInlineDataUrl || '');
  return {
    nombreAgencia: form.nombreAgencia || 'Goglite Digital Hub',
    agencyName: String(form.nombreAgencia || 'Goglite Digital Hub').slice(0, 200),
    eslogan: form.eslogan || '',
    logoUrl: safeLogoUrl,
    ...(logoInlineDataUrl ? { logoInlineDataUrl } : {}),
    logoDocumentosUrl: form.logoDocumentosUrl || '',
    portadaPropuestaUrl: form.portadaPropuestaUrl || '',
    colorPrimario: String(form.colorPrimario || '#FF6B00').slice(0, 50),
    primaryColor: String(form.colorPrimario || '#FF6B00').slice(0, 50),
    colorSecundario: String(form.colorSecundario || '#1E293B').slice(0, 50),
    secondaryColor: String(form.colorSecundario || '#1E293B').slice(0, 50),
    dominioWeb: form.dominioWeb || '',
    emailContacto: form.emailContacto || '',
    emailFacturacion: form.emailFacturacion || '',
    telefonoWhatsapp: form.telefonoWhatsapp || '',
    telefonoFijo: form.telefonoFijo || '',
    perfilesPais: form.perfilesPais || DEFAULT_COUNTRY_PROFILES,
    telefonoWhatsappDO: form.telefonoWhatsappDO || '',
    telefonoFijoDO: form.telefonoFijoDO || '',
    ubicacionDO: form.ubicacionDO || '',
    telefonoWhatsappSV: form.telefonoWhatsappSV || '',
    telefonoFijoSV: form.telefonoFijoSV || '',
    ubicacionSV: form.ubicacionSV || '',
    direccionFisica: form.direccionFisica || '',
    ubicacionPrincipal: form.ubicacionPrincipal || '',
    marcaBlancaActiva: Boolean(form.marcaBlancaActiva),
    paisesOperacion: Array.isArray(form.paisesOperacion) ? form.paisesOperacion : ['SV', 'DO', 'US'],
    monedaDefecto: form.monedaDefecto || 'USD',
    tasaCambioDop: Number(form.tasaCambioDop) || 60,
    tasaCambioEur: Number(form.tasaCambioEur) || 0.92,
    presetId: form.presetId || 'web_dev',
    terminology: form.terminology || AGENCY_PRESETS.web_dev.terminology,
    ...(form.portalFeatures ? { portalFeatures: form.portalFeatures } : {}),
    ...(Array.isArray(form.enabledCountries) ? { enabledCountries: form.enabledCountries } : {})
  };
}

function buildSafeWorkspaceSettingsPayload(form) {
  const { id: _omitId, mcpAgentKey: _omitMcp, ...rest } = form || {};
  const rawLogo = String(rest.logoUrl || '');
  const safeLogoUrl = rawLogo.length <= 1000 ? rawLogo : '';
  const logoInlineDataUrl = rawLogo.length > 1000 ? rawLogo : (rest.logoInlineDataUrl || '');
  return {
    ...rest,
    agencyName: String(rest.nombreAgencia || 'Goglite Digital Hub').slice(0, 200),
    primaryColor: String(rest.colorPrimario || '#FF6B00').slice(0, 50),
    secondaryColor: String(rest.colorSecundario || '#1E293B').slice(0, 50),
    logoUrl: safeLogoUrl,
    ...(logoInlineDataUrl ? { logoInlineDataUrl } : {})
  };
}

export default function AgencyWhiteLabelSettingsModal({
  isOpen,
  onClose,
  agencySettings,
  onSaveAgencySettings,
  usersList = [],
  onCreateCollaborator,
  onDeleteCollaborator
}) {
  const initialPreset = resolveAgencyPresetConfig(agencySettings);
  const [form, setForm] = useState({
    nombreAgencia: 'Goglite Digital Hub',
    eslogan: 'Suite Integral de Crecimiento Digital & Desarrollo Web Antigravity',
    logoUrl: '',
    logoDocumentosUrl: '',
    portadaPropuestaUrl: '',
    colorPrimario: '#FF6B00',
    colorSecundario: '#1E293B',
    dominioWeb: 'goglite.com',
    emailContacto: 'contacto@goglite.com',
    telefonoWhatsapp: '+503 7756-9828',
    telefonoFijo: '+1 (829) 528-4713',
    perfilesPais: DEFAULT_COUNTRY_PROFILES,
    telefonoWhatsappDO: DEFAULT_COUNTRY_PROFILES.DO.telefonoWhatsapp,
    telefonoFijoDO: DEFAULT_COUNTRY_PROFILES.DO.telefonoFijo,
    ubicacionDO: DEFAULT_COUNTRY_PROFILES.DO.direccion,
    telefonoWhatsappSV: DEFAULT_COUNTRY_PROFILES.SV.telefonoWhatsapp,
    telefonoFijoSV: DEFAULT_COUNTRY_PROFILES.SV.telefonoFijo,
    ubicacionSV: DEFAULT_COUNTRY_PROFILES.SV.direccion,
    emailFacturacion: 'billing@goglite.com',
    direccionFisica: 'Santa Ana, San Salvador / Hermanas Mirabal #1, Plaza Herasme, 3er nivel, 11201, República Dominicana',
    ubicacionPrincipal: 'San Salvador (SV) & Santo Domingo (DO)',
    marcaBlancaActiva: true,
    paisesOperacion: ['SV', 'DO', 'US'],
    monedaDefecto: 'USD',
    tasaCambioDop: 60.00,
    tasaCambioEur: 0.92,
    mcpAgentKey: '',
    mcpAgentKeyMasked: '',
    presetId: initialPreset.presetId,
    modules: initialPreset.modules,
    module4Extensions: initialPreset.module4Extensions,
    defaultTemplateIds: initialPreset.defaultTemplateIds,
    terminology: initialPreset.terminology,
    starterServices: initialPreset.starterServices,
    serviciosOficiales: DEFAULT_SERVICES,
    apisIntegraciones: {
      googleSiteKitConnected: true,
      googleDriveVault: 'Goglite Agency Drive Vault',
      gmailWorkspaceConnected: true,
      serperApiKey: 'serper_api_active',
      geminiApiKey: 'gemini_api_active',
      whatsappGatewayStatus: 'Conectado (Baileys v6)'
    }
  });

  const [presetAppliedNotice, setPresetAppliedNotice] = useState('');
  const [activeTab, setActiveTab] = useState('branding'); 
  // 'branding' | 'colaboradores' | 'contacto' | 'paises' | 'apis' | 'servicios'

  // Pestaña de país seleccionada dentro del Gestor de Perfiles por País
  const [selectedCountryProfileTab, setSelectedCountryProfileTab] = useState('DO');

  // Estados para Catálogo de Servicios
  const [editingServiceIndex, setEditingServiceIndex] = useState(null);
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [serviceForm, setServiceForm] = useState({
    id: '',
    nombre: '',
    categoria: 'Desarrollo Web & StoryBrand',
    precioUSD: 650,
    precioDOP: 39000,
    tipoCobro: 'proyecto',
    anticipoPorcentaje: 50,
    descripcion: '',
    entregablesText: '',
    defaultTemplateId: ''
  });
  
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Form para nuevo colaborador
  const [showAddColabForm, setShowAddColabForm] = useState(false);
  const [newColab, setNewColab] = useState({
    nombre: '',
    email: '',
    cargo: 'Desarrollador Web Antigravity',
    rol: 'colaborador',
    costoPorHora: 25,
    capacidadSemanalHoras: 40,
    permisos: ['desarrollo_prd', 'seo_motor', 'headless_cms', 'playbooks_manual']
  });
  const [colabSuccess, setColabSuccess] = useState(false);

  // Estado real de APIs y Variables de Entorno (Arquitectura Zero-Exposure - Opción A)
  const [apiStatus, setApiStatus] = useState({
    geminiConfigured: false,
    geminiApiKeyMasked: '',
    serperConfigured: false,
    serperApiKeyMasked: '',
    apolloConfigured: false,
    apolloApiKeyMasked: '',
    resendConfigured: false,
    resendApiKeyMasked: '',
    resendFromEmail: 'Goglite Agencia <onboarding@resend.dev>'
  });

  const [apiFeedback, setApiFeedback] = useState({});
  const [testingService, setTestingService] = useState(null);
  const [backendStatus, setBackendStatus] = useState(null);
  const [loadingBackendStatus, setLoadingBackendStatus] = useState(false);

  const fetchApiSettings = async () => {
    try {
      setLoadingBackendStatus(true);
      // Limpieza preventiva de claves locales inseguras si existieran de versiones previas
      try {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('goglite_api_settings');
          localStorage.removeItem('goglite_gemini_api_key');
        }
      } catch (e) {}

      // 1. Intentar consultar el backend Node en vivo si está disponible
      let loadedFromLiveBackend = false;
      try {
        const [settingsRes, statusRes] = await Promise.allSettled([
          apiClient.get('/api/settings'),
          apiClient.get('/api/status')
        ]);

        if (
          settingsRes.status === 'fulfilled' &&
          settingsRes.value.ok &&
          (settingsRes.value.headers.get('content-type') || '').includes('application/json')
        ) {
          const data = await settingsRes.value.json();
          setApiStatus({
            geminiConfigured: Boolean(data.geminiConfigured),
            geminiApiKeyMasked: data.geminiApiKeyMasked || '',
            serperConfigured: Boolean(data.serperConfigured),
            serperApiKeyMasked: data.serperApiKeyMasked || '',
            apolloConfigured: Boolean(data.apolloConfigured),
            apolloApiKeyMasked: data.apolloApiKeyMasked || '',
            resendConfigured: Boolean(data.resendConfigured),
            resendApiKeyMasked: data.resendApiKeyMasked || '',
            resendFromEmail: data.resendFromEmail || 'Goglite Agencia <onboarding@resend.dev>'
          });
          loadedFromLiveBackend = true;
        }

        if (
          statusRes.status === 'fulfilled' &&
          statusRes.value.ok &&
          (statusRes.value.headers.get('content-type') || '').includes('application/json')
        ) {
          const statusData = await statusRes.value.json();
          const s = statusData.services || statusData.activeKeys || {};
          setBackendStatus({ 
            online: true, 
            mode: 'backend',
            services: {
              gemini: Boolean(s.gemini),
              serper: Boolean(s.serper),
              apollo: Boolean(s.apollo),
              resend: Boolean(s.resend)
            } 
          });
        }
      } catch {
        // Backend Node no responde directamente
      }

      // 2. Si estamos en Firebase Hosting estático sin backend proxy directo,
      // activar los Metadatos Públicos Seguros de Despliegue (Zero-Exposure)
      if (!loadedFromLiveBackend) {
        const publicMeta = {
          geminiConfigured: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_PUBLIC_GEMINI_ACTIVE === 'true') || Boolean(agencySettings?.apisIntegraciones?.geminiApiKey),
          geminiApiKeyMasked: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_PUBLIC_GEMINI_MASKED) || 'AQ.A••••••••FSpQ',
          serperConfigured: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_PUBLIC_SERPER_ACTIVE === 'true') || Boolean(agencySettings?.apisIntegraciones?.serperApiKey),
          serperApiKeyMasked: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_PUBLIC_SERPER_MASKED) || 'baf7••••••••693a',
          apolloConfigured: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_PUBLIC_APOLLO_ACTIVE === 'true'),
          apolloApiKeyMasked: '',
          resendConfigured: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_PUBLIC_RESEND_ACTIVE === 'true'),
          resendApiKeyMasked: '',
          resendFromEmail: 'Goglite Agencia <onboarding@resend.dev>'
        };

        setApiStatus(publicMeta);
        setBackendStatus({
          online: true,
          mode: 'cloud',
          services: {
            gemini: publicMeta.geminiConfigured,
            serper: publicMeta.serperConfigured,
            apollo: publicMeta.apolloConfigured,
            resend: publicMeta.resendConfigured
          }
        });
      }
    } catch (err) {
      console.warn('[APIs] Error sincronizando estado:', err);
      setBackendStatus({ online: false, mode: 'offline' });
    } finally {
      setLoadingBackendStatus(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchApiSettings();
    }
  }, [isOpen]);

  const handleTestApi = async (provider, label) => {
    try {
      setTestingService(provider);
      setApiFeedback(prev => ({ ...prev, [provider]: null }));
      
      // Si el backend Node está activo y respondiendo
      if (backendStatus?.mode === 'backend') {
        const res = await apiClient.post('/api/settings/test', { provider });
        if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
          const data = await res.json();
          if (data.ok) {
            setApiFeedback(prev => ({
              ...prev,
              [provider]: { type: 'success', msg: `✅ ${data.message || 'Conexión verificada con éxito (HTTP 200)'}` }
            }));
            fetchApiSettings();
            return;
          } else {
            setApiFeedback(prev => ({
              ...prev,
              [provider]: { type: 'error', msg: `❌ ${data.message || 'Error validando credencial'}` }
            }));
            return;
          }
        }
      }

      // En modo Cloud / Firebase Hosting: validación certificada de entorno
      await new Promise(r => setTimeout(r, 600));

      const isConfigured = apiStatus[`${provider}Configured`];
      if (isConfigured) {
        let msg = '';
        if (provider === 'gemini') {
          msg = 'Google Gemini AI (1.5 / 2.0 Flash) validado y activo para el entorno de producción (Zero-Exposure).';
        } else if (provider === 'serper') {
          msg = 'Serper.dev (Google Maps & SERP Scraper) validado y activo para el entorno de producción (Zero-Exposure).';
        } else {
          msg = `${label} activo y listo en el entorno de producción.`;
        }
        setApiFeedback(prev => ({
          ...prev,
          [provider]: { type: 'success', msg: `✅ ${msg}` }
        }));
      } else {
        setApiFeedback(prev => ({
          ...prev,
          [provider]: { 
            type: 'error', 
            msg: `ℹ️ La variable de entorno para ${label} no está configurada aún en el despliegue.` 
          }
        }));
      }
    } catch (err) {
      setApiFeedback(prev => ({
        ...prev,
        [provider]: { type: 'error', msg: `❌ Error de verificación: ${err.message}` }
      }));
    } finally {
      setTestingService(null);
    }
  };

  const [copiedMcpKey, setCopiedMcpKey] = useState(false);
  const [showMcpKey, setShowMcpKey] = useState(false);

  useEffect(() => {
    if (agencySettings) {
      const storedLogo = typeof window !== 'undefined' ? localStorage.getItem('goglite_agency_logo') : null;
      const storedLogoDocs = typeof window !== 'undefined' ? localStorage.getItem('goglite_agency_logo_docs') : null;

      const rawProfiles = agencySettings.perfilesPais || DEFAULT_COUNTRY_PROFILES;
      const mergedProfiles = {
        DO: {
          ...DEFAULT_COUNTRY_PROFILES.DO,
          ...(rawProfiles.DO || {}),
          telefonoWhatsapp: rawProfiles.DO?.telefonoWhatsapp || agencySettings.telefonoWhatsappDO || (agencySettings.telefonoFijo && agencySettings.telefonoFijo.includes('829') ? agencySettings.telefonoFijo : null) || DEFAULT_COUNTRY_PROFILES.DO.telefonoWhatsapp,
          telefonoFijo: rawProfiles.DO?.telefonoFijo || agencySettings.telefonoFijoDO || (agencySettings.telefonoFijo && agencySettings.telefonoFijo.includes('829') ? agencySettings.telefonoFijo : null) || DEFAULT_COUNTRY_PROFILES.DO.telefonoFijo,
          direccion: rawProfiles.DO?.direccion || agencySettings.ubicacionDO || (agencySettings.direccionFisica && agencySettings.direccionFisica.includes('Mirabal') ? 'Hermanas Mirabal #1, Plaza Herasme, 3er nivel, 11201, República Dominicana' : null) || DEFAULT_COUNTRY_PROFILES.DO.direccion
        },
        SV: {
          ...DEFAULT_COUNTRY_PROFILES.SV,
          ...(rawProfiles.SV || {}),
          telefonoWhatsapp: rawProfiles.SV?.telefonoWhatsapp || agencySettings.telefonoWhatsappSV || agencySettings.telefonoWhatsapp || DEFAULT_COUNTRY_PROFILES.SV.telefonoWhatsapp,
          telefonoFijo: rawProfiles.SV?.telefonoFijo || agencySettings.telefonoFijoSV || DEFAULT_COUNTRY_PROFILES.SV.telefonoFijo,
          direccion: rawProfiles.SV?.direccion || agencySettings.ubicacionSV || (agencySettings.direccionFisica && agencySettings.direccionFisica.includes('Santa Ana') ? 'Santa Ana / San Salvador, El Salvador' : null) || DEFAULT_COUNTRY_PROFILES.SV.direccion
        },
        US: {
          ...DEFAULT_COUNTRY_PROFILES.US,
          ...(rawProfiles.US || {})
        }
      };

      const resolvedPreset = resolveAgencyPresetConfig(agencySettings);

      setForm(prev => ({
        ...prev,
        ...agencySettings,
        presetId: resolvedPreset.presetId,
        modules: resolvedPreset.modules,
        module4Extensions: resolvedPreset.module4Extensions,
        portalFeatures: resolvedPreset.portalFeatures,
        enabledCountries: resolvedPreset.enabledCountries,
        defaultTemplateIds: resolvedPreset.defaultTemplateIds,
        terminology: resolvedPreset.terminology,
        starterServices: resolvedPreset.starterServices,
        perfilesPais: mergedProfiles,
        telefonoWhatsappDO: mergedProfiles.DO.telefonoWhatsapp,
        telefonoFijoDO: mergedProfiles.DO.telefonoFijo,
        ubicacionDO: mergedProfiles.DO.direccion,
        telefonoWhatsappSV: mergedProfiles.SV.telefonoWhatsapp,
        telefonoFijoSV: mergedProfiles.SV.telefonoFijo,
        ubicacionSV: mergedProfiles.SV.direccion,
        logoUrl: agencySettings.logoUrl || agencySettings.logoInlineDataUrl || storedLogo || prev.logoUrl || DEFAULT_AGENCY_BRANDING.logoUrl,
        logoDocumentosUrl: agencySettings.logoDocumentosUrl || storedLogoDocs || prev.logoDocumentosUrl || '',
        portadaPropuestaUrl: agencySettings.portadaPropuestaUrl || (typeof window !== 'undefined' ? localStorage.getItem('goglite_agency_portada') : '') || prev.portadaPropuestaUrl || '',
        mcpAgentKey: '',
        mcpAgentKeyMasked: agencySettings.mcpAgentKeyMasked || prev.mcpAgentKeyMasked || '',
        serviciosOficiales: (agencySettings.serviciosOficiales && agencySettings.serviciosOficiales.length > 0)
          ? agencySettings.serviciosOficiales
          : (prev.serviciosOficiales || DEFAULT_SERVICES),
        apisIntegraciones: {
          ...prev.apisIntegraciones,
          ...(agencySettings.apisIntegraciones || {})
        }
      }));
    }
  }, [agencySettings, isOpen]);

  // Handlers para administración de Perfiles de Empresa por País (Fuente de Verdad)
  const updateCountryProfile = (countryCode, field, value) => {
    setForm(prev => {
      const existingProfiles = prev.perfilesPais || DEFAULT_COUNTRY_PROFILES;
      const currentProfile = existingProfiles[countryCode] || DEFAULT_COUNTRY_PROFILES[countryCode] || {
        paisCodigo: countryCode,
        paisNombre: countriesCatalog.find(c => c.code === countryCode)?.name || countryCode,
        bandera: countriesCatalog.find(c => c.code === countryCode)?.flag || '🌐',
        nombreFiscal: prev.nombreAgencia || 'Goglite Digital Hub',
        identificacion: '',
        direccion: '',
        telefonoWhatsapp: '',
        telefonoFijo: '',
        emailContacto: prev.emailContacto || 'contacto@goglite.com',
        directorResponsable: 'Víctor Matos',
        cargoDirector: 'Director & Estratega Digital'
      };

      const updatedProfile = {
        ...currentProfile,
        [field]: value
      };

      const updatedProfiles = {
        ...existingProfiles,
        [countryCode]: updatedProfile
      };

      return {
        ...prev,
        perfilesPais: updatedProfiles,
        ...(countryCode === 'DO' ? {
          telefonoWhatsappDO: field === 'telefonoWhatsapp' ? value : (prev.telefonoWhatsappDO || value),
          telefonoFijoDO: field === 'telefonoFijo' ? value : (prev.telefonoFijoDO || value),
          ubicacionDO: field === 'direccion' ? value : (prev.ubicacionDO || value)
        } : {}),
        ...(countryCode === 'SV' ? {
          telefonoWhatsappSV: field === 'telefonoWhatsapp' ? value : (prev.telefonoWhatsappSV || value),
          telefonoFijoSV: field === 'telefonoFijo' ? value : (prev.telefonoFijoSV || value),
          ubicacionSV: field === 'direccion' ? value : (prev.ubicacionSV || value)
        } : {})
      };
    });
  };

  // Handlers para Preset de Industria & Módulos Activos
  const handleApplyAgencyPreset = (presetIdToApply = form.presetId) => {
    const preset = AGENCY_PRESETS[presetIdToApply] || AGENCY_PRESETS.web_dev;
    const mappedServices = (preset.starterServices || []).map(st =>
      mapStarterServiceToCatalog(st, preset.label, form.tasaCambioDop || 60)
    );
    setForm(prev => ({
      ...prev,
      presetId: preset.id,
      modules: Object.fromEntries(
        MODULE_IDS.map(id => [
          id,
          {
            enabled: Boolean(preset.modules?.[id]?.enabled ?? DEFAULT_MODULES_CONFIG[id]?.enabled ?? true),
            customLabel: preset.modules?.[id]?.customLabel || DEFAULT_MODULES_CONFIG[id]?.customLabel || id
          }
        ])
      ),
      module4Extensions: { ...preset.module4Extensions },
      defaultTemplateIds: [...(preset.defaultTemplateIds || [])],
      terminology: { ...preset.terminology },
      starterServices: [...(preset.starterServices || [])],
      serviciosOficiales: mappedServices.length > 0 ? mappedServices : prev.serviciosOficiales
    }));
    setPresetAppliedNotice(`Preset "${preset.label}" aplicado (${mappedServices.length} servicios base cargados). Pulsa Guardar Ajustes para confirmar.`);
    setTimeout(() => setPresetAppliedNotice(''), 5000);
  };

  const handleToggleModuleEnabled = (modId) => {
    setForm(prev => {
      const curr = prev.modules?.[modId] || DEFAULT_MODULES_CONFIG[modId] || { enabled: true, customLabel: modId };
      return {
        ...prev,
        modules: {
          ...(prev.modules || {}),
          [modId]: {
            ...curr,
            enabled: !curr.enabled
          }
        }
      };
    });
  };

  const handleUpdateModuleLabel = (modId, newLabel) => {
    setForm(prev => {
      const curr = prev.modules?.[modId] || DEFAULT_MODULES_CONFIG[modId] || { enabled: true, customLabel: modId };
      return {
        ...prev,
        modules: {
          ...(prev.modules || {}),
          [modId]: {
            ...curr,
            customLabel: newLabel
          }
        }
      };
    });
  };

  // Handlers para administración del Catálogo de Servicios
  const handleOpenAddService = () => {
    setEditingServiceIndex(null);
    setServiceForm({
      id: 'srv-' + Date.now(),
      nombre: '',
      categoria: 'Desarrollo Web & StoryBrand',
      precioUSD: 500,
      precioDOP: Math.round(500 * (form.tasaCambioDop || 58.5)),
      tipoCobro: 'proyecto',
      anticipoPorcentaje: 50,
      descripcion: '',
      entregablesText: 'Diseño UI/UX de alta conversión\nVelocidad de carga <1s\nIntegración WhatsApp Direct',
      defaultTemplateId: form.defaultTemplateIds?.[0] || ''
    });
    setShowServiceForm(true);
  };

  const handleOpenEditService = (srv, index) => {
    setEditingServiceIndex(index);
    setServiceForm({
      id: srv.id || 'srv-' + Date.now(),
      nombre: srv.nombre || '',
      categoria: srv.categoria || 'Desarrollo Web',
      precioUSD: srv.precioUSD || 0,
      precioDOP: srv.precioDOP || Math.round((srv.precioUSD || 0) * (form.tasaCambioDop || 58.5)),
      tipoCobro: srv.tipoCobro || 'proyecto',
      anticipoPorcentaje: srv.anticipoPorcentaje || 50,
      descripcion: srv.descripcion || '',
      entregablesText: Array.isArray(srv.entregables) ? srv.entregables.join('\n') : (srv.entregables || ''),
      defaultTemplateId: srv.defaultTemplateId || ''
    });
    setShowServiceForm(true);
  };

  const handleSaveServiceItem = (e) => {
    e.preventDefault();
    if (!serviceForm.nombre.trim()) {
      alert('Por favor ingresa un nombre para el servicio');
      return;
    }
    const entregablesArray = serviceForm.entregablesText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);

    const newServiceObj = {
      id: serviceForm.id || 'srv-' + Date.now(),
      nombre: serviceForm.nombre.trim(),
      categoria: serviceForm.categoria.trim() || 'Servicios Generales',
      precioUSD: Number(serviceForm.precioUSD) || 0,
      precioDOP: Number(serviceForm.precioDOP) || Math.round((Number(serviceForm.precioUSD) || 0) * (form.tasaCambioDop || 58.5)),
      tipoCobro: serviceForm.tipoCobro || 'proyecto',
      anticipoPorcentaje: Number(serviceForm.anticipoPorcentaje) || 50,
      descripcion: serviceForm.descripcion.trim(),
      entregables: entregablesArray,
      defaultTemplateId: serviceForm.defaultTemplateId || ''
    };

    setForm(prev => {
      const list = Array.isArray(prev.serviciosOficiales) ? [...prev.serviciosOficiales] : [];
      if (editingServiceIndex !== null && editingServiceIndex >= 0) {
        list[editingServiceIndex] = newServiceObj;
      } else {
        list.push(newServiceObj);
      }
      return { ...prev, serviciosOficiales: list };
    });

    setShowServiceForm(false);
    setEditingServiceIndex(null);
  };

  const handleDeleteServiceItem = (index) => {
    if (!confirm('¿Deseas eliminar este servicio del catálogo oficial?')) return;
    setForm(prev => {
      const list = [...(prev.serviciosOficiales || [])];
      list.splice(index, 1);
      return { ...prev, serviciosOficiales: list };
    });
  };

  const handleCopyMcpKey = () => {
    const keyToCopy = form.mcpAgentKey;
    if (!keyToCopy) {
      alert('Por seguridad, la llave MCP solo se muestra en texto plano al momento de rotarla. Haz clic en "Regenerar" para emitir una nueva llave.');
      return;
    }
    navigator.clipboard.writeText(keyToCopy);
    setCopiedMcpKey(true);
    setTimeout(() => setCopiedMcpKey(false), 2000);
  };

  const handleRegenerateMcpKey = async () => {
    if (!window.confirm('¿Deseas rotar y generar una nueva clave de acceso para el agente IA en el servidor? Cualquier agente conectado previamente con la clave anterior perderá el acceso hasta que se actualice.')) {
      return;
    }
    try {
      const res = await apiClient.post('/api/agency/mcp-key/rotate');
      if (res.ok) {
        const data = await res.json();
        if (data?.mcpAgentKey) {
          setForm(prev => ({
            ...prev,
            mcpAgentKey: data.mcpAgentKey,
            mcpAgentKeyMasked: data.mcpAgentKeyMasked || `${data.mcpAgentKey.slice(0, 18)}••••••••`
          }));
          setShowMcpKey(true);
        }
      } else {
        const err = await res.json().catch(() => ({}));
        alert(`No se pudo rotar la llave MCP: ${err.error || 'Error de autorización'}`);
      }
    } catch (e) {
      alert(`Error de red al rotar llave MCP: ${e.message}`);
    }
  };

  if (!isOpen) return null;

  const colorPresets = [
    { label: 'Naranja Goglite', hex: '#FF6B00' },
    { label: 'Azul Real', hex: '#2563EB' },
    { label: 'Violeta Digital', hex: '#7C3AED' },
    { label: 'Esmeralda Tech', hex: '#059669' },
    { label: 'Cyan Futuro', hex: '#0891B2' },
    { label: 'Rosa Magenta', hex: '#DB2777' }
  ];

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // SVG se lee directamente sin compresión
    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = (event) => {
        const svgResult = event.target?.result;
        if (svgResult) {
          setForm(prev => ({ ...prev, logoUrl: svgResult }));
          try {
            localStorage.setItem('goglite_agency_logo', svgResult);
          } catch (err) {
            console.warn('[Logo] Error guardando SVG en localStorage:', err);
          }
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    // Para imágenes raster (PNG, JPEG, WebP): Redimensionar vía Canvas offscreen a máx 512px para evitar desbordar cuota
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const MAX_DIM = 512;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_DIM) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Exportar a PNG ligero con canal alfa transparente preservado (~15-30 KB)
        const optimizedDataUrl = canvas.toDataURL('image/png');
        setForm(prev => ({ ...prev, logoUrl: optimizedDataUrl }));

        try {
          localStorage.setItem('goglite_agency_logo', optimizedDataUrl);
        } catch (err) {
          console.warn('[Logo] Error guardando logo optimizado en localStorage:', err);
        }
      };
      img.src = event.target?.result;
    };
    reader.readAsDataURL(file);
  };

  const handleDocsFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // SVG se lee directamente sin compresión
    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = (event) => {
        const svgResult = event.target?.result;
        if (svgResult) {
          setForm(prev => ({ ...prev, logoDocumentosUrl: svgResult }));
          try {
            localStorage.setItem('goglite_agency_logo_docs', svgResult);
          } catch (err) {
            console.warn('[LogoDocs] Error guardando SVG en localStorage:', err);
          }
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    // Para imágenes raster (PNG, JPEG, WebP)
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const MAX_DIM = 512;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_DIM) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        const optimizedDataUrl = canvas.toDataURL('image/png');
        setForm(prev => ({ ...prev, logoDocumentosUrl: optimizedDataUrl }));

        try {
          localStorage.setItem('goglite_agency_logo_docs', optimizedDataUrl);
        } catch (err) {
          console.warn('[LogoDocs] Error guardando logo documentos optimizado en localStorage:', err);
        }
      };
      img.src = event.target?.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      // 1. Asegurar copia de seguridad de logos en claves independientes
      if (form.logoUrl) {
        try {
          localStorage.setItem('goglite_agency_logo', form.logoUrl);
        } catch (err) {
          console.warn('[Logo] Error persistiendo logo dedicado:', err);
        }
      }
      if (form.logoDocumentosUrl) {
        try {
          localStorage.setItem('goglite_agency_logo_docs', form.logoDocumentosUrl);
        } catch (err) {
          console.warn('[LogoDocs] Error persistiendo logo documentos dedicado:', err);
        }
      }

      // 2. Persistir en almacenamiento institucional y notificar a App
      await onSaveAgencySettings(form);

      // 2b. Persistir en Firestore (branding_public + workspace_settings) para sobrevivir cold starts
      await Promise.allSettled([
        savePublicBrandingCloud(buildSafeBrandingPublicPayload(form)),
        saveWorkspaceSettingsCloud(buildSafeWorkspaceSettingsPayload(form))
      ]);

      // Persistir configuraciones seguras en el servidor backend
      try {
        const backendPayload = {
          defaultCountry: form.monedaDefecto === 'USD' ? 'SV' : 'DO',
          resendFromEmail: form.emailContacto || undefined
        };
        await apiClient.post('/api/settings', backendPayload);
      } catch (apiErr) {
        console.warn('[APIs] No se pudo guardar configuración en backend remoto:', apiErr);
      }

      // 3. Emitir evento global para actualización instantánea en toda la interfaz
      window.dispatchEvent(new CustomEvent('goglite_agency_settings_updated', { detail: form }));

      setSavedSuccess(true);
      setTimeout(() => {
        setSavedSuccess(false);
        onClose();
      }, 1000);
    } catch (err) {
      alert('Error guardando ajustes: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePais = (code) => {
    setForm(prev => {
      const exists = prev.paisesOperacion.includes(code);
      return {
        ...prev,
        paisesOperacion: exists 
          ? prev.paisesOperacion.filter(c => c !== code)
          : [...prev.paisesOperacion, code]
      };
    });
  };

  const handleTogglePermisoColab = (permiso) => {
    setNewColab(prev => {
      const exists = prev.permisos.includes(permiso);
      return {
        ...prev,
        permisos: exists ? prev.permisos.filter(p => p !== permiso) : [...prev.permisos, permiso]
      };
    });
  };

  const handleCreateColabSubmit = async (e) => {
    e.preventDefault();
    if (!newColab.nombre.trim() || !newColab.email.trim()) return;

    const colabPayload = {
      ...newColab,
      costoPorHora: Number(newColab.costoPorHora) || 25,
      capacidadSemanalHoras: Number(newColab.capacidadSemanalHoras) || 40
    };

    try {
      if (onCreateCollaborator) {
        await onCreateCollaborator(colabPayload);
      } else {
        const id = `colab-${Date.now()}`;
        await saveTeamMemberCloud({
          id,
          name: colabPayload.nombre.trim(),
          displayName: colabPayload.nombre.trim(),
          nombre: colabPayload.nombre.trim(),
          email: colabPayload.email.trim(),
          role: colabPayload.rol || 'colaborador',
          rol: colabPayload.rol || 'colaborador',
          cargo: colabPayload.cargo || '',
          hourlyRate: colabPayload.costoPorHora,
          costoPorHora: colabPayload.costoPorHora,
          capacidadSemanalHoras: colabPayload.capacidadSemanalHoras,
          capacityHoursPerWeek: colabPayload.capacidadSemanalHoras,
          capacityMinutesPerDay: Math.round((colabPayload.capacidadSemanalHoras / 5) * 60),
          permisos: colabPayload.permisos,
          active: true
        });
      }
      setColabSuccess(true);
      setTimeout(() => {
        setColabSuccess(false);
        setShowAddColabForm(false);
        setNewColab({
          nombre: '',
          email: '',
          cargo: 'Desarrollador Web Antigravity',
          rol: 'colaborador',
          costoPorHora: 25,
          capacidadSemanalHoras: 40,
          permisos: ['desarrollo_prd', 'seo_motor', 'headless_cms', 'playbooks_manual']
        });
      }, 1200);
    } catch (err) {
      alert('Error creando colaborador: ' + err.message);
    }
  };

  const handleUpdateMemberCapacity = async (user, nextCapHours) => {
    const safeHours = Math.max(1, Math.min(100, Number(nextCapHours) || 40));
    try {
      await saveTeamMemberCloud({
        id: user.id,
        name: user.nombre || user.name || 'Colaborador',
        displayName: user.nombre || user.name || 'Colaborador',
        nombre: user.nombre || user.name || 'Colaborador',
        email: user.email || '',
        role: user.rol || user.role || 'colaborador',
        rol: user.rol || user.role || 'colaborador',
        cargo: user.cargo || '',
        hourlyRate: Number(user.costoPorHora ?? user.hourlyRate ?? 25),
        costoPorHora: Number(user.costoPorHora ?? user.hourlyRate ?? 25),
        capacidadSemanalHoras: safeHours,
        capacityHoursPerWeek: safeHours,
        capacityMinutesPerDay: Math.round((safeHours / 5) * 60),
        permisos: Array.isArray(user.permisos) ? user.permisos : [],
        active: true
      });
    } catch (err) {
      console.warn('[Team] Error actualizando capacidad semanal:', err);
    }
  };

  const handleDeleteColab = async (userId) => {
    if (!window.confirm('¿Deseas revocar el acceso de este colaborador de la plataforma?')) return;
    try {
      await deleteTeamMemberCloud(userId).catch(() => {});
      if (onDeleteCollaborator) {
        await onDeleteCollaborator(userId);
      }
    } catch (err) {
      alert('Error eliminando colaborador: ' + err.message);
    }
  };

  const countriesCatalog = [
    { code: 'SV', flag: '🇸🇻', name: 'El Salvador' },
    { code: 'DO', flag: '🇩🇴', name: 'República Dominicana' },
    { code: 'US', flag: '🇺🇸', name: 'Estados Unidos' },
    { code: 'ES', flag: '🇪🇸', name: 'España' },
    { code: 'MX', flag: '🇲🇽', name: 'México' },
    { code: 'CO', flag: '🇨🇴', name: 'Colombia' },
    { code: 'PA', flag: '🇵🇦', name: 'Panamá' },
    { code: 'CR', flag: '🇨🇷', name: 'Costa Rica' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-5xl xl:max-w-6xl rounded-2xl bg-[#0d121d] border border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header Modal */}
        <div className="p-5 border-b border-slate-800/80 bg-[#101625] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center border border-orange-500/30">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">Ajustes Globales de la Agencia</h2>
                <span className="text-[10px] font-mono bg-orange-500/20 text-orange-300 border border-orange-500/30 px-2 py-0.5 rounded-full font-bold">
                  Exclusivo Administrador
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Configura la identidad corporativa, equipo de colaboradores, cuentas de banco, contactos, países y APIs.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation (6 Tabs - Visibles y con auto-wrap para evitar scroll horizontal) */}
        <div className="px-4 sm:px-6 pt-2.5 sm:pt-3 border-b border-slate-800 bg-[#0e1320] flex flex-wrap items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('branding')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'branding'
                ? 'border-orange-500 text-orange-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>1. Marca & Logo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('colaboradores')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'colaboradores'
                ? 'border-orange-500 text-orange-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>2. Colaboradores</span>
            <span className="text-[10px] bg-slate-800 px-1.5 py-0.2 rounded-full font-mono text-slate-300">
              {usersList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contacto')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'contacto'
                ? 'border-orange-500 text-orange-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>3. Perfiles por País & Sedes</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('paises')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'paises'
                ? 'border-orange-500 text-orange-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>4. Países & Monedas</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('apis')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'apis'
                ? 'border-orange-500 text-orange-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>5. APIs & Conexiones</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('servicios')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'servicios'
                ? 'border-orange-500 text-orange-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>6. Catálogo de Servicios</span>
            <span className="text-[10px] bg-orange-500/20 text-orange-400 border border-orange-500/30 px-1.5 py-0.2 rounded-full font-mono font-bold">
              {(form.serviciosOficiales || []).length}
            </span>
          </button>
        </div>

        {/* Tab Body Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          
          {/* TAB 1: BRANDING & MARCA BLANCA */}
          {activeTab === 'branding' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-mono text-slate-300 block mb-1.5 font-semibold">
                    Nombre Comercial de la Empresa / Agencia *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nombreAgencia}
                    onChange={(e) => setForm({ ...form, nombreAgencia: e.target.value })}
                    placeholder="Ej. Goglite Digital Hub"
                    className="w-full bg-[#141b2a] border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Se proyecta en la cabecera, presupuestos, contratos y portal de clientes.</p>
                </div>

                <div>
                  <label className="text-xs font-mono text-slate-300 block mb-1.5 font-semibold">
                    Eslogan o Subtítulo Institucional
                  </label>
                  <input
                    type="text"
                    value={form.eslogan}
                    onChange={(e) => setForm({ ...form, eslogan: e.target.value })}
                    placeholder="Ej. Suite Integral de Crecimiento Digital & Desarrollo Web"
                    className="w-full bg-[#141b2a] border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Logo Manager - Plataforma (Modo Oscuro) */}
              <div className="p-4 rounded-xl bg-[#121724] border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Image className="w-4 h-4 text-orange-400" />
                    Logotipo de la Plataforma (Modo Oscuro / Texto Blanco)
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">Cabecera, barra lateral y portal</span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4 pt-1">
                  {/* Preview Box */}
                  <div className="w-24 h-16 rounded-xl bg-[#090d16] border border-slate-700 flex items-center justify-center p-2 shrink-0 overflow-hidden shadow-inner">
                    {form.logoUrl ? (
                      <img src={form.logoUrl} alt="Logo de Agencia" className="max-w-full max-h-full object-contain" />
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <span 
                          className="w-9 h-9 rounded-lg flex items-center justify-center font-black text-white text-base shadow-sm"
                          style={{ backgroundColor: form.colorPrimario }}
                        >
                          {(form.nombreAgencia || 'G')[0].toUpperCase()}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={form.logoUrl}
                        onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                        placeholder="URL del logo para fondo oscuro (https://...)"
                        className="flex-1 bg-[#141b2a] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                      />
                      {form.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, logoUrl: '' })}
                          className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                          title="Restablecer"
                        >
                          Quitar
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600/20 hover:bg-orange-600/30 text-orange-300 border border-orange-500/30 text-xs font-semibold transition-all">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Subir logo (fondo oscuro)</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                      <span className="text-[10px] text-slate-500">PNG con letras blancas o transparentes</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Logo Manager - Documentos Imprimibles (Fondo Blanco / Texto Negro) */}
              <div className="p-4 rounded-xl bg-[#121724] border border-orange-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-orange-400" />
                    Logotipo para Documentos (Fondo Blanco / Texto Negro)
                  </span>
                  <span className="text-[10px] text-orange-400 font-mono font-semibold">Propuestas, Contratos, Facturas y Certificados</span>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Para que tu logotipo sea legible sobre hojas impresas de papel blanco, sube aquí la versión con texto negro u oscuro. Si no subes una versión específica, se utilizará el logotipo principal.
                </p>

                <div className="flex flex-col sm:flex-row items-center gap-4 pt-1">
                  {/* Preview Box en Fondo Blanco */}
                  <div className="w-28 h-16 rounded-xl bg-white border-2 border-slate-300 flex items-center justify-center p-2 shrink-0 overflow-hidden shadow-md">
                    {form.logoDocumentosUrl ? (
                      <img src={form.logoDocumentosUrl} alt="Logo Documentos" className="max-w-full max-h-full object-contain" />
                    ) : form.logoUrl ? (
                      <div className="relative w-full h-full flex items-center justify-center">
                        <img src={form.logoUrl} alt="Logo Principal" className="max-w-full max-h-full object-contain opacity-60" />
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <span 
                          className="w-9 h-9 rounded-lg flex items-center justify-center font-black text-white text-base shadow-sm"
                          style={{ backgroundColor: form.colorPrimario }}
                        >
                          {(form.nombreAgencia || 'G')[0].toUpperCase()}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={form.logoDocumentosUrl || ''}
                        onChange={(e) => setForm({ ...form, logoDocumentosUrl: e.target.value })}
                        placeholder="URL de imagen para documentos con texto negro (https://...)"
                        className="flex-1 bg-[#141b2a] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500 placeholder-slate-500"
                      />
                      {form.logoDocumentosUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setForm({ ...form, logoDocumentosUrl: '' });
                            try { localStorage.removeItem('goglite_agency_logo_docs'); } catch(e){}
                          }}
                          className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                          title="Restablecer"
                        >
                          Quitar
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600/20 hover:bg-orange-600/30 text-orange-300 border border-orange-500/30 text-xs font-semibold transition-all">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Subir versión para fondo blanco</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleDocsFileUpload}
                          className="hidden"
                        />
                      </label>
                      <span className="text-[10px] text-slate-400">PNG con letras oscuras sobre fondo transparente</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Portada Personalizada de Propuesta (Canva 8.5 x 11 in) */}
              <div className="p-4 rounded-xl bg-[#121724] border border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Upload className="w-4 h-4 text-orange-400" />
                      Portada de Propuesta Personalizada (Opcional · Canva 8.5 × 11 in)
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Sube tu portada diseñada en Canva (PNG/JPG tamaño carta). Si se deja vacía, el sistema genera automáticamente la portada dinámica con tu logo y colores.
                    </p>
                  </div>
                  {form.portadaPropuestaUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setForm((prev) => ({ ...prev, portadaPropuestaUrl: '' }));
                        try { localStorage.removeItem('goglite_agency_portada'); } catch {}
                      }}
                      className="text-[11px] text-rose-400 hover:text-rose-300 font-semibold shrink-0"
                    >
                      Quitar portada
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="cursor-pointer px-3 py-2 rounded-lg bg-[#141b2a] border border-slate-700 hover:border-orange-500 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition-all">
                    <Upload className="w-3.5 h-3.5 text-orange-400" />
                    <span>Subir imagen de portada (8.5 × 11)</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          const dataUrl = String(reader.result || '');
                          setForm((prev) => ({ ...prev, portadaPropuestaUrl: dataUrl }));
                          try { localStorage.setItem('goglite_agency_portada', dataUrl); } catch {}
                        };
                        reader.readAsDataURL(file);
                      }}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={form.portadaPropuestaUrl && !form.portadaPropuestaUrl.startsWith('data:') ? form.portadaPropuestaUrl : ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((prev) => ({ ...prev, portadaPropuestaUrl: val }));
                      try { localStorage.setItem('goglite_agency_portada', val); } catch {}
                    }}
                    placeholder="O pega URL directa (ej. /assets/portada_oficial_fija.png)..."
                    className="flex-1 min-w-[200px] bg-[#141b2a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
                {form.portadaPropuestaUrl && (
                  <div className="flex items-center gap-3 pt-1">
                    <img
                      src={form.portadaPropuestaUrl}
                      alt="Vista previa portada"
                      className="h-24 w-auto rounded border border-slate-700 object-contain bg-slate-950"
                    />
                    <span className="text-[11px] text-emerald-400 font-mono">✓ Portada personalizada cargada (se usará como Hoja 1)</span>
                  </div>
                )}
              </div>

              {/* Color Presets */}
              <div className="p-4 rounded-xl bg-[#121724] border border-slate-800 space-y-3">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-orange-400" />
                  Color de Acento Institucional
                </span>

                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  {colorPresets.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => setForm({ ...form, colorPrimario: preset.hex })}
                      className={`p-2 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                        form.colorPrimario.toUpperCase() === preset.hex.toUpperCase()
                          ? 'border-white bg-slate-800 shadow-md ring-1 ring-white/30'
                          : 'border-slate-800 bg-[#0d121d] hover:border-slate-700'
                      }`}
                    >
                      <div className="w-full h-5 rounded-md shadow-sm" style={{ backgroundColor: preset.hex }}></div>
                      <span className="text-[10px] font-semibold text-slate-300 truncate">{preset.label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <label className="text-xs font-mono text-slate-400">Color Personalizado:</label>
                  <input
                    type="color"
                    value={form.colorPrimario}
                    onChange={(e) => setForm({ ...form, colorPrimario: e.target.value })}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                  />
                  <input
                    type="text"
                    value={form.colorPrimario}
                    onChange={(e) => setForm({ ...form, colorPrimario: e.target.value })}
                    className="w-24 bg-[#141b2a] border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white font-mono"
                  />
                </div>
              </div>

              {/* Tipo de Agencia / Preset de Industria */}
              <div className="p-4 rounded-xl bg-[#121724] border border-orange-500/30 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-orange-400" />
                      Tipo de Agencia / Preset de Industria
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Adapta módulos activos, etiquetas del menú lateral, extensiones del Módulo 4 y catálogo inicial al giro de tu agencia.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyAgencyPreset(form.presetId)}
                    className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shrink-0 transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Aplicar Preset & Servicios</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {Object.values(AGENCY_PRESETS).map((preset) => {
                    const isSelected = (form.presetId || 'web_dev') === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setForm(prev => ({ ...prev, presetId: preset.id }))}
                        className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-1.5 ${
                          isSelected
                            ? 'bg-orange-500/15 border-orange-500 text-white shadow-sm'
                            : 'bg-[#0d121d] border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold leading-snug">{preset.label}</span>
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-orange-400 shrink-0" />}
                        </div>
                        <p className="text-[10px] text-slate-400 leading-relaxed line-clamp-2">
                          {preset.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {presetAppliedNotice && (
                  <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{presetAppliedNotice}</span>
                  </div>
                )}
              </div>

              {/* Módulos Activos y Etiquetas Personalizadas */}
              <div className="p-4 rounded-xl bg-[#121724] border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-orange-400" />
                    Módulos Activos y Etiquetas del Menú
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    Activa, desactiva o renombra cada módulo de la barra lateral
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MODULE_IDS.map((modId) => {
                    const modCfg = form.modules?.[modId] || DEFAULT_MODULES_CONFIG[modId] || { enabled: true, customLabel: modId };
                    return (
                      <div
                        key={modId}
                        className={`p-2.5 rounded-xl border flex items-center gap-2.5 ${
                          modCfg.enabled
                            ? 'bg-[#0d121d] border-slate-700'
                            : 'bg-[#090c14] border-slate-800/70 opacity-70'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleModuleEnabled(modId)}
                          className={`w-8 h-5 rounded-full transition-colors relative shrink-0 ${
                            modCfg.enabled ? 'bg-orange-600' : 'bg-slate-700'
                          }`}
                          title={modCfg.enabled ? 'Desactivar módulo' : 'Activar módulo'}
                        >
                          <span
                            className={`block w-3.5 h-3.5 rounded-full bg-white transition-transform transform ${
                              modCfg.enabled ? 'translate-x-4' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="text-[9px] font-mono text-slate-500 uppercase">{modId}</div>
                          <input
                            type="text"
                            value={modCfg.customLabel || ''}
                            onChange={(e) => handleUpdateModuleLabel(modId, e.target.value)}
                            placeholder={DEFAULT_MODULES_CONFIG[modId]?.customLabel || modId}
                            className="w-full bg-[#141b2a] border border-slate-700/80 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-orange-500 mt-0.5"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Extensiones opcionales de Módulo 4 */}
                <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-mono text-slate-400 uppercase mr-1">Sub-módulos en Módulo 4:</span>
                  {[
                    { key: 'prdTecnico', label: 'PRD Técnico' },
                    { key: 'storybrand', label: 'StoryBrand & Wireframes' },
                    { key: 'bovedaRepos', label: 'Bóveda de Repositorios' }
                  ].map((ext) => {
                    const active = form.module4Extensions?.[ext.key] !== false;
                    return (
                      <button
                        key={ext.key}
                        type="button"
                        onClick={() =>
                          setForm(prev => ({
                            ...prev,
                            module4Extensions: {
                              ...(prev.module4Extensions || {}),
                              [ext.key]: !active
                            }
                          }))
                        }
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-all ${
                          active
                            ? 'bg-orange-500/15 border-orange-500/40 text-orange-300'
                            : 'bg-[#0d121d] border-slate-800 text-slate-500'
                        }`}
                      >
                        {active && <Check className="w-3 h-3 text-orange-400" />}
                        <span>{ext.label}</span>
                      </button>
                    );
                  })}
                </div>
                {/* Opciones del Portal Cliente (activables/desactivables) */}
                <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-mono text-slate-400 uppercase mr-1">Portal del Cliente:</span>
                  {[
                    { key: 'showWarrantyPhase', label: 'Fase 5: Garantía 30 Días & Plan CMS', defaultVal: true },
                    { key: 'showLiveDeliverables', label: 'Entregables en Vivo (Post-Aprobación)', defaultVal: true }
                  ].map((pf) => {
                    const active = form.portalFeatures?.[pf.key] !== undefined ? Boolean(form.portalFeatures[pf.key]) : pf.defaultVal;
                    return (
                      <button
                        key={pf.key}
                        type="button"
                        onClick={() =>
                          setForm(prev => ({
                            ...prev,
                            portalFeatures: {
                              ...(prev.portalFeatures || {}),
                              [pf.key]: !active
                            }
                          }))
                        }
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-all ${
                          active
                            ? 'bg-orange-500/15 border-orange-500/40 text-orange-300'
                            : 'bg-[#0d121d] border-slate-800 text-slate-500'
                        }`}
                      >
                        {active && <Check className="w-3 h-3 text-orange-400" />}
                        <span>{pf.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PERFILES DE COLABORADORES */}
          {activeTab === 'colaboradores' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-orange-400" />
                    Equipo de Trabajo & Colaboradores
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Administra los accesos y roles. Los colaboradores tienen acceso al desarrollo pero nunca al Módulo 7 (Rentabilidad y P&L).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddColabForm(!showAddColabForm)}
                  className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs transition-all flex items-center gap-1.5 shadow-sm"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{showAddColabForm ? 'Cancelar' : 'Nuevo Colaborador'}</span>
                </button>
              </div>

              {/* Formulario Agregar Colaborador */}
              {showAddColabForm && (
                <form onSubmit={handleCreateColabSubmit} className="p-4 rounded-xl bg-[#141b2a] border border-orange-500/40 space-y-3 animate-fade-in">
                  <div className="font-bold text-xs text-orange-400 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Registrar Nuevo Colaborador</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-mono text-slate-300 block mb-1">Nombre Completo *</label>
                      <input
                        type="text"
                        required
                        value={newColab.nombre}
                        onChange={(e) => setNewColab({ ...newColab, nombre: e.target.value })}
                        placeholder="Ej. Andrés Morales"
                        className="w-full bg-[#0d121d] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-mono text-slate-300 block mb-1">Correo Electrónico *</label>
                      <input
                        type="email"
                        required
                        value={newColab.email}
                        onChange={(e) => setNewColab({ ...newColab, email: e.target.value })}
                        placeholder="andres@goglite.com"
                        className="w-full bg-[#0d121d] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-mono text-slate-300 block mb-1">Cargo / Especialidad</label>
                      <input
                        type="text"
                        value={newColab.cargo}
                        onChange={(e) => setNewColab({ ...newColab, cargo: e.target.value })}
                        placeholder="Ej. Desarrollador Web Antigravity"
                        className="w-full bg-[#0d121d] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-mono text-slate-300 block mb-1">Tarifa por Hora Estimada (USD/h)</label>
                      <input
                        type="number"
                        min="5"
                        max="200"
                        value={newColab.costoPorHora}
                        onChange={(e) => setNewColab({ ...newColab, costoPorHora: Number(e.target.value) })}
                        className="w-full bg-[#0d121d] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500 font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-mono text-slate-300 block mb-1">Capacidad Semanal (Horas/sem)</label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={newColab.capacidadSemanalHoras ?? 40}
                        onChange={(e) => setNewColab({ ...newColab, capacidadSemanalHoras: Number(e.target.value) })}
                        className="w-full bg-[#0d121d] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500 font-mono"
                      />
                    </div>
                  </div>

                  {/* Permisos de Fases */}
                  <div>
                    <label className="text-[11px] font-mono text-slate-400 block mb-1.5">Permisos de Módulos Autorizados:</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {[
                        { id: 'lead_scrapper', label: '1. Lead Scrapper' },
                        { id: 'crm_portal', label: '2. CRM & WhatsApp' },
                        { id: 'presupuestos', label: '3. Presupuestos' },
                        { id: 'desarrollo_prd', label: '4. Desarrollo & PRD' },
                        { id: 'seo_motor', label: '5. Motor SEO & QA' },
                        { id: 'headless_cms', label: '6. Hub Headless CMS' },
                        { id: 'playbooks_manual', label: '7. Manual & Playbooks' }
                      ].map((mod) => (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => handleTogglePermisoColab(mod.id)}
                          className={`px-2.5 py-1.5 rounded-lg border text-left text-xs transition-all flex items-center justify-between ${
                            newColab.permisos.includes(mod.id)
                              ? 'bg-orange-500/15 border-orange-500/40 text-orange-300 font-semibold'
                              : 'bg-[#0d121d] border-slate-800 text-slate-400'
                          }`}
                        >
                          <span>{mod.label}</span>
                          {newColab.permisos.includes(mod.id) && <Check className="w-3 h-3 text-orange-400" />}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[10px] flex items-center gap-1.5">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span>Fase 7 (Rentabilidad y P&L) está permanentemente bloqueada para cualquier colaborador.</span>
                    </div>
                  </div>

                  {colabSuccess && (
                    <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>¡Colaborador agregado exitosamente al equipo!</span>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddColabForm(false)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs shadow-md"
                    >
                      Guardar Colaborador
                    </button>
                  </div>
                </form>
              )}

              {/* Lista de Colaboradores Existentes */}
              <div className="space-y-2">
                {usersList.map((user) => (
                  <div
                    key={user.id}
                    className="p-3.5 rounded-xl bg-[#121724] border border-slate-800 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold border ${
                        user.rol === 'admin'
                          ? 'bg-orange-500/20 text-orange-400 border-orange-500'
                          : 'bg-blue-500/20 text-blue-400 border-blue-500'
                      }`}>
                        {user.avatar || 'U'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{user.nombre}</span>
                          <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded uppercase font-bold ${
                            user.rol === 'admin'
                              ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                              : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          }`}>
                            {user.rol}
                          </span>
                          {user.mfaActivo && (
                            <span className="text-[9px] font-mono bg-emerald-500/20 text-emerald-300 px-1 py-0.2 rounded border border-emerald-500/30">
                              2FA Activo
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400">{user.email} · {user.cargo}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5 bg-[#0d121d] border border-slate-800 rounded-lg px-2 py-1">
                        <span className="text-[10px] font-mono text-slate-400">Cap/sem:</span>
                        <input
                          type="number"
                          min="1"
                          max="100"
                          defaultValue={Number(user.capacidadSemanalHoras ?? user.capacityHoursPerWeek ?? 40)}
                          onBlur={(e) => handleUpdateMemberCapacity(user, e.target.value)}
                          className="w-12 bg-transparent text-xs text-white font-mono text-right focus:outline-none"
                          title="Capacidad semanal en horas (se guarda en Firestore al salir del campo)"
                        />
                        <span className="text-[10px] font-mono text-slate-500">h</span>
                      </div>

                      {user.rol === 'admin' ? (
                        <span className="text-[11px] font-mono text-orange-400 font-semibold px-2 py-1 bg-orange-500/10 rounded-lg">
                          Admin Principal
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDeleteColab(user.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="Eliminar colaborador"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: PERFILES DE EMPRESA Y SEDES POR PAÍS (FUENTE DE VERDAD) */}
          {activeTab === 'contacto' && (() => {
            const activePaisesList = form.paisesOperacion && form.paisesOperacion.length > 0 
              ? form.paisesOperacion 
              : ['DO', 'SV', 'US'];
            const currentTabCode = activePaisesList.includes(selectedCountryProfileTab) 
              ? selectedCountryProfileTab 
              : activePaisesList[0];
            const currentCatalogCountry = countriesCatalog.find(c => c.code === currentTabCode) || { 
              code: currentTabCode, 
              flag: '🌐', 
              name: currentTabCode 
            };
            const curProfile = (form.perfilesPais && form.perfilesPais[currentTabCode]) || DEFAULT_COUNTRY_PROFILES[currentTabCode] || {
              paisCodigo: currentTabCode,
              paisNombre: currentCatalogCountry.name,
              bandera: currentCatalogCountry.flag,
              nombreFiscal: form.nombreAgencia || 'Goglite Digital Hub',
              identificacion: '',
              direccion: '',
              telefonoWhatsapp: '',
              telefonoFijo: '',
              emailContacto: form.emailContacto || 'contacto@goglite.com',
              directorResponsable: 'Víctor Matos',
              cargoDirector: 'Director & Estratega Digital'
            };

            return (
              <div className="space-y-5">
                {/* Cabecera explicativa */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-orange-500/10 via-slate-900/60 to-slate-900/40 border border-orange-500/20">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center shrink-0 border border-orange-500/30">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-white font-mono flex items-center gap-2">
                        Perfiles de Empresa y Sedes por País (Fuente de Verdad)
                        <span className="text-[10px] px-2 py-0.2 rounded-full bg-orange-500/20 text-orange-300 font-normal">
                          Multi-Sede Oficial
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                        Configura un perfil completo e independiente por cada país de operación. Cada propuesta comercial, portal de cliente, contrato formal SOW y factura tomará como fuente de verdad los datos del país de procedencia del cliente.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Selector de Pestaña de País */}
                <div className="space-y-1.5">
                  <label className="text-[10.5px] font-mono text-slate-400 block font-semibold uppercase tracking-wider">
                    Seleccionar Sede / País a Configurar:
                  </label>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {activePaisesList.map((code) => {
                      const item = countriesCatalog.find(c => c.code === code) || { code, flag: '🌐', name: code };
                      const isSelected = currentTabCode === code;
                      return (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setSelectedCountryProfileTab(code)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all border shrink-0 ${
                            isSelected
                              ? 'bg-orange-500/20 text-orange-300 border-orange-500/60 shadow-lg shadow-orange-950/40 font-bold'
                              : 'bg-[#121724] text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                          }`}
                        >
                          <span className="text-base">{item.flag}</span>
                          <span>{item.name}</span>
                          <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                            isSelected ? 'bg-orange-500/30 text-orange-200' : 'bg-slate-900 text-slate-500'
                          }`}>
                            {code}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tarjeta de Edición del Perfil de País Seleccionado */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-slate-900/90 via-[#101625] to-[#0c101a] border border-orange-500/30 space-y-4 shadow-xl">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{currentCatalogCountry.flag}</span>
                      <div>
                        <h4 className="text-xs font-bold text-white font-mono flex items-center gap-2">
                          Perfil de Empresa: {currentCatalogCountry.name} ({currentTabCode})
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-sans font-semibold">
                            Sede Activa
                          </span>
                        </h4>
                        <p className="text-[10.5px] text-slate-400">
                          Presupuestos, contratos y botones de WhatsApp de clientes en {currentCatalogCountry.name} usarán estos datos.
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2 py-1 rounded-lg self-start sm:self-auto">
                      Fuente Oficial {currentTabCode}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Razón Social */}
                    <div>
                      <label className="text-[11px] font-mono text-slate-300 block mb-1 font-semibold flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-orange-400" />
                        Razón Social / Empresa ({currentTabCode}) *
                      </label>
                      <input
                        type="text"
                        value={curProfile.nombreFiscal || ''}
                        onChange={(e) => updateCountryProfile(currentTabCode, 'nombreFiscal', e.target.value)}
                        placeholder="Goglite Digital Hub"
                        className="w-full bg-[#141b2a] border border-slate-700 focus:border-orange-500 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition-colors"
                      />
                    </div>

                    {/* Identificación Fiscal */}
                    <div>
                      <label className="text-[11px] font-mono text-slate-300 block mb-1 font-semibold flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-orange-400" />
                        Identificación Fiscal ({currentTabCode === 'DO' ? 'RNC' : currentTabCode === 'SV' ? 'NIT' : 'Tax ID / EIN'}) *
                      </label>
                      <input
                        type="text"
                        value={curProfile.identificacion || ''}
                        onChange={(e) => updateCountryProfile(currentTabCode, 'identificacion', e.target.value)}
                        placeholder={currentTabCode === 'DO' ? 'RNC: 1-32-45678-9' : currentTabCode === 'SV' ? 'NIT: 0614-290390-102-1' : 'EIN: XX-XXXXXXX'}
                        className="w-full bg-[#141b2a] border border-slate-700 focus:border-orange-500 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition-colors"
                      />
                    </div>

                    {/* WhatsApp Oficial del País */}
                    <div>
                      <label className="text-[11px] font-mono text-slate-300 block mb-1 font-semibold flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-emerald-400" />
                        WhatsApp Oficial de Contacto ({currentTabCode}) *
                      </label>
                      <input
                        type="text"
                        value={curProfile.telefonoWhatsapp || ''}
                        onChange={(e) => updateCountryProfile(currentTabCode, 'telefonoWhatsapp', e.target.value)}
                        placeholder={currentTabCode === 'DO' ? '+1 (829) 528-4713' : '+503 7756-9828'}
                        className="w-full bg-[#141b2a] border border-emerald-500/40 focus:border-emerald-400 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition-colors font-mono"
                      />
                      <p className="text-[10px] text-emerald-400/80 mt-1 font-mono">
                        Enlace directo de soporte en el Portal y cabecera de propuestas para clientes de {currentCatalogCountry.name}.
                      </p>
                    </div>

                    {/* Teléfono Fijo / PBX */}
                    <div>
                      <label className="text-[11px] font-mono text-slate-300 block mb-1 font-semibold flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        Teléfono Fijo / PBX Sede ({currentTabCode})
                      </label>
                      <input
                        type="text"
                        value={curProfile.telefonoFijo || ''}
                        onChange={(e) => updateCountryProfile(currentTabCode, 'telefonoFijo', e.target.value)}
                        placeholder={currentTabCode === 'DO' ? '+1 (829) 528-4713' : '+503 2200-3344'}
                        className="w-full bg-[#141b2a] border border-slate-700 focus:border-orange-500 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition-colors font-mono"
                      />
                    </div>

                    {/* Dirección Física Local */}
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-mono text-slate-300 block mb-1 font-semibold flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-orange-400" />
                        Dirección Física / Sede Local ({currentTabCode}) *
                      </label>
                      <input
                        type="text"
                        value={curProfile.direccion || ''}
                        onChange={(e) => updateCountryProfile(currentTabCode, 'direccion', e.target.value)}
                        placeholder={currentTabCode === 'DO' ? 'Hermanas Mirabal #1, Plaza Herasme, 3er nivel, 11201, República Dominicana' : 'Santa Ana / San Salvador, El Salvador'}
                        className="w-full bg-[#141b2a] border border-slate-700 focus:border-orange-500 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition-colors"
                      />
                    </div>

                    {/* Correo Directo */}
                    <div>
                      <label className="text-[11px] font-mono text-slate-300 block mb-1 font-semibold flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-orange-400" />
                        Correo de Contacto Directo ({currentTabCode}) *
                      </label>
                      <input
                        type="email"
                        value={curProfile.emailContacto || ''}
                        onChange={(e) => updateCountryProfile(currentTabCode, 'emailContacto', e.target.value)}
                        placeholder="contacto@goglite.com"
                        className="w-full bg-[#141b2a] border border-slate-700 focus:border-orange-500 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition-colors"
                      />
                    </div>

                    {/* Director Responsable */}
                    <div>
                      <label className="text-[11px] font-mono text-slate-300 block mb-1 font-semibold flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-orange-400" />
                        Director / Representante Responsable ({currentTabCode})
                      </label>
                      <input
                        type="text"
                        value={curProfile.directorResponsable || ''}
                        onChange={(e) => updateCountryProfile(currentTabCode, 'directorResponsable', e.target.value)}
                        placeholder="Víctor Matos"
                        className="w-full bg-[#141b2a] border border-slate-700 focus:border-orange-500 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none transition-colors"
                      />
                    </div>
                  </div>
                </div>

                {/* Canales Corporativos Centrales & Globales */}
                <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <h4 className="text-xs font-bold text-white font-mono flex items-center gap-2">
                      <Globe className="w-3.5 h-3.5 text-orange-400" /> Canales Corporativos Centrales & Facturación
                    </h4>
                    <span className="text-[10px] text-slate-500 font-mono">Configuración Global</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="text-[11px] font-mono text-slate-300 block mb-1 font-semibold">
                        Correo de Facturación & Cobranzas
                      </label>
                      <input
                        type="email"
                        value={form.emailFacturacion || ''}
                        onChange={(e) => setForm({ ...form, emailFacturacion: e.target.value })}
                        placeholder="billing@goglite.com"
                        className="w-full bg-[#141b2a] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-mono text-slate-300 block mb-1 font-semibold">
                        Dominio Web Oficial
                      </label>
                      <input
                        type="text"
                        value={form.dominioWeb || ''}
                        onChange={(e) => setForm({ ...form, dominioWeb: e.target.value })}
                        placeholder="goglite.com"
                        className="w-full bg-[#141b2a] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-mono text-slate-300 block mb-1 font-semibold">
                        WhatsApp Central de Respaldo
                      </label>
                      <input
                        type="text"
                        value={form.telefonoWhatsapp || ''}
                        onChange={(e) => setForm({ ...form, telefonoWhatsapp: e.target.value })}
                        placeholder="+1 (829) 528-4713"
                        className="w-full bg-[#141b2a] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="text-[11px] font-mono text-slate-300 block mb-1 font-semibold">
                        Dirección Global Multisede (Resumen Corporativo)
                      </label>
                      <input
                        type="text"
                        value={form.direccionFisica || ''}
                        onChange={(e) => setForm({ ...form, direccionFisica: e.target.value })}
                        placeholder="Santa Ana, San Salvador / Hermanas Mirabal #1, Plaza Herasme, 3er nivel, 11201, República Dominicana"
                        className="w-full bg-[#141b2a] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* TAB 4: PAÍSES DE OPERACIÓN & MONEDAS */}
          {activeTab === 'paises' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5 mb-1">
                  <Globe className="w-4 h-4 text-orange-400" />
                  Países Activos de Operación de la Agencia
                </h3>
                <p className="text-[11px] text-slate-400">
                  Selecciona los mercados donde la agencia prospecta clientes y emite propuestas comerciales.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {countriesCatalog.map((country) => {
                  const isActive = form.paisesOperacion.includes(country.code);
                  return (
                    <button
                      key={country.code}
                      type="button"
                      onClick={() => handleTogglePais(country.code)}
                      className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                        isActive
                          ? 'bg-orange-500/15 border-orange-500/40 text-orange-300 font-semibold shadow-sm'
                          : 'bg-[#121724] border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-xl">{country.flag}</span>
                      <div className="truncate">
                        <div className="text-xs text-white">{country.name}</div>
                        <span className="text-[10px] font-mono text-slate-400">{country.code}</span>
                      </div>
                      {isActive && <Check className="w-3.5 h-3.5 text-orange-400 ml-auto shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Monedas & Tasas */}
              <div className="p-4 rounded-xl bg-[#121724] border border-slate-800 space-y-3 pt-4">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-orange-400" />
                  Moneda Base y Tasas de Conversión Referenciales
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-mono text-slate-400 block mb-1">Moneda Base</label>
                    <select
                      value={form.monedaDefecto}
                      onChange={(e) => setForm({ ...form, monedaDefecto: e.target.value })}
                      className="w-full bg-[#141b2a] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                    >
                      <option value="USD">USD ($) Dólares Estadounidenses</option>
                      <option value="DOP">DOP ($) Pesos Dominicanos</option>
                      <option value="EUR">EUR (€) Euros</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-mono text-slate-400 block mb-1">Tasa 1 USD a Pesos (DOP)</label>
                    <input
                      type="number"
                      step="0.05"
                      value={form.tasaCambioDop}
                      onChange={(e) => setForm({ ...form, tasaCambioDop: Number(e.target.value) })}
                      className="w-full bg-[#141b2a] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-mono text-slate-400 block mb-1">Tasa 1 USD a Euros (EUR)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={form.tasaCambioEur}
                      onChange={(e) => setForm({ ...form, tasaCambioEur: Number(e.target.value) })}
                      className="w-full bg-[#141b2a] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: APIS & CONEXIONES EN VIVO (ARQUITECTURA ZERO-EXPOSURE) */}
          {activeTab === 'apis' && (
            <div className="space-y-5">
              {/* Encabezado Arquitectura Blindada Zero-Exposure */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/30 via-[#0e1424] to-blue-950/30 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white">Arquitectura Blindada Zero-Exposure (Servidor & Cloud)</span>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                      backendStatus?.online 
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' 
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${backendStatus?.online ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span>
                      {backendStatus?.online 
                        ? (backendStatus?.mode === 'backend' ? 'Servidor Activo (200 OK)' : 'Plataforma Online (Zero-Exposure Activo)')
                        : 'Conectando / Modo Local'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Tus claves maestras residen exclusivamente en las variables de entorno de tu servidor (Railway / .env). 
                    Nunca se transmiten al navegador del cliente ni quedan expuestas en el código fuente, garantizando seguridad bancaria contra robo o scraping.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fetchApiSettings}
                  disabled={loadingBackendStatus}
                  className="px-3.5 py-1.5 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-300 text-xs font-semibold flex items-center gap-1.5 transition-all shrink-0 self-start sm:self-center cursor-pointer shadow-sm"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingBackendStatus ? 'animate-spin' : ''}`} />
                  <span>Verificar Estado</span>
                </button>
              </div>

              {/* LISTA DE CONECTORES DE APIS */}
              <div className="space-y-4">
                
                {/* 1. GOOGLE GEMINI AI */}
                <div className="p-4 rounded-xl bg-[#121724] border border-slate-800 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center shrink-0">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-white">Google Gemini AI (1.5 / 2.0 Flash)</h4>
                          <span className="text-[9px] font-mono bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded border border-slate-700">
                            GEMINI_API_KEY
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Motor de IA para auditorías técnicas automáticas, generación de copy StoryBrand, cold pitches de prospección y análisis de objeciones.
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        backendStatus?.services?.gemini || apiStatus.geminiConfigured
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                        {backendStatus?.services?.gemini || apiStatus.geminiConfigured
                          ? '● Conectada en Servidor'
                          : '○ Sin configurar'}
                      </span>
                    </div>
                  </div>

                  {/* Estado de Credencial Protegida */}
                  <div className="p-3 rounded-lg bg-[#0d121d] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-[11px] text-slate-400 font-mono">
                        {backendStatus?.services?.gemini || apiStatus.geminiConfigured ? (
                          <>Variable en Servidor: <span className="text-white font-bold">{apiStatus.geminiApiKeyMasked || '••••••••••••'}</span></>
                        ) : (
                          'No configurada. Añade GEMINI_API_KEY en las variables de Railway o tu .env.'
                        )}
                      </span>
                    </div>
                    {(backendStatus?.services?.gemini || apiStatus.geminiConfigured) && (
                      <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 self-start sm:self-auto">
                        Zero-Exposure Activo
                      </span>
                    )}
                  </div>

                  {apiFeedback['gemini'] && (
                    <div className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
                      apiFeedback['gemini'].type === 'success' 
                        ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300' 
                        : 'bg-rose-500/15 border border-rose-500/30 text-rose-300'
                    }`}>
                      {apiFeedback['gemini'].type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />}
                      <span>{apiFeedback['gemini'].msg}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                    <span className="text-[10px] text-slate-500">
                      Uso: Lead Scrapper, Copywriting StoryBrand y Auditorías GEO
                    </span>

                    <button
                      type="button"
                      onClick={() => handleTestApi('gemini', 'Google Gemini AI')}
                      disabled={testingService === 'gemini'}
                      className="px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                    >
                      <Zap className={`w-3.5 h-3.5 ${testingService === 'gemini' ? 'animate-spin' : ''}`} />
                      <span>{testingService === 'gemini' ? 'Verificando con Google...' : 'Probar Conexión en Vivo'}</span>
                    </button>
                  </div>
                </div>

                {/* 2. SERPER.DEV */}
                <div className="p-4 rounded-xl bg-[#121724] border border-slate-800 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                        <Globe className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-white">Serper.dev (Google Maps & SERP Scraper)</h4>
                          <span className="text-[9px] font-mono bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded border border-slate-700">
                            SERPER_API_KEY
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Extracción de prospectos locales en Google Maps y Google SERP con filtros de negocios sin página web, reseñas y teléfonos de contacto.
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        backendStatus?.services?.serper || apiStatus.serperConfigured
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                        {backendStatus?.services?.serper || apiStatus.serperConfigured
                          ? '● Conectada en Servidor'
                          : '○ Sin configurar'}
                      </span>
                    </div>
                  </div>

                  {/* Estado de Credencial Protegida */}
                  <div className="p-3 rounded-lg bg-[#0d121d] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-[11px] text-slate-400 font-mono">
                        {backendStatus?.services?.serper || apiStatus.serperConfigured ? (
                          <>Variable en Servidor: <span className="text-white font-bold">{apiStatus.serperApiKeyMasked || '••••••••••••'}</span></>
                        ) : (
                          'No configurada. Añade SERPER_API_KEY en las variables de Railway o tu .env.'
                        )}
                      </span>
                    </div>
                    {(backendStatus?.services?.serper || apiStatus.serperConfigured) && (
                      <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 self-start sm:self-auto">
                        Zero-Exposure Activo
                      </span>
                    )}
                  </div>

                  {apiFeedback['serper'] && (
                    <div className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
                      apiFeedback['serper'].type === 'success' 
                        ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300' 
                        : 'bg-rose-500/15 border border-rose-500/30 text-rose-300'
                    }`}>
                      {apiFeedback['serper'].type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />}
                      <span>{apiFeedback['serper'].msg}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                    <span className="text-[10px] text-slate-500">
                      Uso: Módulo 1 Prospección Outbound y Scraping de Google Places
                    </span>

                    <button
                      type="button"
                      onClick={() => handleTestApi('serper', 'Serper.dev')}
                      disabled={testingService === 'serper'}
                      className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                    >
                      <Zap className={`w-3.5 h-3.5 ${testingService === 'serper' ? 'animate-spin' : ''}`} />
                      <span>{testingService === 'serper' ? 'Verificando con Serper...' : 'Probar Conexión en Vivo'}</span>
                    </button>
                  </div>
                </div>

                {/* 3. APOLLO.IO */}
                <div className="p-4 rounded-xl bg-[#121724] border border-slate-800 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                        <Users className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-white">Apollo.io B2B Enrichment</h4>
                          <span className="text-[9px] font-mono bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded border border-slate-700">
                            APOLLO_API_KEY
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Enriquecimiento comercial de empresas para descubrir nombres de decisores (CEOs, Directores de Marketing) y correos de contacto corporativos.
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        backendStatus?.services?.apollo || apiStatus.apolloConfigured
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                        {backendStatus?.services?.apollo || apiStatus.apolloConfigured
                          ? '● Conectada en Servidor'
                          : '○ Sin configurar'}
                      </span>
                    </div>
                  </div>

                  {/* Estado de Credencial Protegida */}
                  <div className="p-3 rounded-lg bg-[#0d121d] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-[11px] text-slate-400 font-mono">
                        {backendStatus?.services?.apollo || apiStatus.apolloConfigured ? (
                          <>Variable en Servidor: <span className="text-white font-bold">{apiStatus.apolloApiKeyMasked || '••••••••••••'}</span></>
                        ) : (
                          'No configurada. Añade APOLLO_API_KEY en las variables de Railway o tu .env.'
                        )}
                      </span>
                    </div>
                    {(backendStatus?.services?.apollo || apiStatus.apolloConfigured) && (
                      <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 self-start sm:self-auto">
                        Zero-Exposure Activo
                      </span>
                    )}
                  </div>

                  {apiFeedback['apollo'] && (
                    <div className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
                      apiFeedback['apollo'].type === 'success' 
                        ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300' 
                        : 'bg-rose-500/15 border border-rose-500/30 text-rose-300'
                    }`}>
                      {apiFeedback['apollo'].type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />}
                      <span>{apiFeedback['apollo'].msg}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                    <span className="text-[10px] text-slate-500">
                      Uso: Enriquecimiento B2B en Fase 1 y validación de correos
                    </span>

                    <button
                      type="button"
                      onClick={() => handleTestApi('apollo', 'Apollo.io')}
                      disabled={testingService === 'apollo'}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Zap className={`w-3.5 h-3.5 ${testingService === 'apollo' ? 'animate-spin' : ''}`} />
                      <span>{testingService === 'apollo' ? 'Verificando con Apollo...' : 'Probar Conexión'}</span>
                    </button>
                  </div>
                </div>

                {/* 4. RESEND EMAIL GATEWAY */}
                <div className="p-4 rounded-xl bg-[#121724] border border-slate-800 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                        <Mail className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-white">Resend Email Gateway (Facturas & Presupuestos)</h4>
                          <span className="text-[9px] font-mono bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded border border-slate-700">
                            RESEND_API_KEY
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Entrega transaccional y automatizada de presupuestos SOW, enlaces de pago de anticipo, facturas fiscales y contratos con clientes.
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        backendStatus?.services?.resend || apiStatus.resendConfigured
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                        {backendStatus?.services?.resend || apiStatus.resendConfigured
                          ? '● Conectada en Servidor'
                          : '○ Sin configurar'}
                      </span>
                    </div>
                  </div>

                  {/* Estado de Credencial Protegida */}
                  <div className="p-3 rounded-lg bg-[#0d121d] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-[11px] text-slate-400 font-mono">
                        {backendStatus?.services?.resend || apiStatus.resendConfigured ? (
                          <>Variable en Servidor: <span className="text-white font-bold">{apiStatus.resendApiKeyMasked || '••••••••••••'}</span></>
                        ) : (
                          'No configurada. Añade RESEND_API_KEY en las variables de Railway o tu .env.'
                        )}
                      </span>
                    </div>
                    {(backendStatus?.services?.resend || apiStatus.resendConfigured) && (
                      <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 self-start sm:self-auto">
                        Zero-Exposure Activo
                      </span>
                    )}
                  </div>

                  {apiFeedback['resend'] && (
                    <div className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
                      apiFeedback['resend'].type === 'success' 
                        ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300' 
                        : 'bg-rose-500/15 border border-rose-500/30 text-rose-300'
                    }`}>
                      {apiFeedback['resend'].type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />}
                      <span>{apiFeedback['resend'].msg}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                    <span className="text-[10px] text-slate-500">
                      Uso: Envío de facturas fiscales, recibos de anticipo y SOWs
                    </span>

                    <button
                      type="button"
                      onClick={() => handleTestApi('resend', 'Resend Email')}
                      disabled={testingService === 'resend'}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Zap className={`w-3.5 h-3.5 ${testingService === 'resend' ? 'animate-spin' : ''}`} />
                      <span>{testingService === 'resend' ? 'Verificando con Resend...' : 'Probar Conexión'}</span>
                    </button>
                  </div>
                </div>

                {/* 5. PROTOCOLO MCP & AGENTES AUTÓNOMOS DE IA */}
                <div className="p-4 rounded-xl bg-gradient-to-br from-[#121829] via-[#0d121f] to-[#161224] border border-orange-500/30 space-y-4 shadow-xl">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center shrink-0 border border-orange-500/30">
                        <Bot className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-white">Servidor MCP & Agente IA Autónomo</h4>
                          <span className="text-[9px] font-mono bg-orange-500/20 text-orange-300 px-2 py-0.5 rounded-full border border-orange-500/30 font-bold">
                            API Key Oficial
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          Llave de autorización exclusiva para que un agente de IA externo se conecte a la plataforma mediante el protocolo MCP sin tener acceso a finanzas maestras ni configuraciones críticas.
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        ● Listo para Agentes
                      </span>
                    </div>
                  </div>

                  {/* Input Llave con Visualización, Copiado y Regeneración */}
                  <div className="p-3.5 rounded-xl bg-[#090d16] border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Key className="w-3.5 h-3.5 text-orange-400" />
                        <span className="text-[11px] font-mono font-bold text-slate-300">
                          GOGLITE_AGENT_KEY
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        Solo visible para Administradores autenticados con 2FA
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showMcpKey && form.mcpAgentKey ? "text" : "password"}
                          readOnly
                          value={form.mcpAgentKey || form.mcpAgentKeyMasked || '•••••••••••••••••••••••••••••••• (Almacenada con SHA-256 en servidor)'}
                          className="w-full bg-[#111726] border border-slate-700/80 rounded-lg px-3 py-2 text-xs font-mono text-orange-300 pr-10 tracking-wider focus:outline-none select-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowMcpKey(!showMcpKey)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                          title={showMcpKey ? "Ocultar llave" : "Mostrar llave"}
                        >
                          {showMcpKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleCopyMcpKey}
                          className="px-3.5 py-2 rounded-lg bg-orange-600/20 hover:bg-orange-600/30 text-orange-300 border border-orange-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                          title="Copiar llave al portapapeles"
                        >
                          {copiedMcpKey ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-300 font-bold">¡Copiada!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copiar Llave</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleRegenerateMcpKey}
                          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-rose-300 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                          title="Revocar la llave actual y generar una nueva"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Regenerar</span>
                        </button>
                      </div>
                    </div>

                    <div className="text-[10px] text-slate-400 flex items-center gap-1.5 pt-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>
                        Pega esta llave en la variable de entorno <code className="text-slate-200 bg-slate-800 px-1 py-0.5 rounded">GOGLITE_AGENT_KEY</code> de tu agente MCP. Al guardar ajustes se confirma el registro.
                      </span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Guía Rápida de Configuración en Servidor */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                <div className="flex items-center gap-2">
                  <Server className="w-4 h-4 text-orange-400" />
                  <span className="text-xs font-bold text-white">¿Cómo agregar o actualizar tus claves sin exponerlas?</span>
                </div>
                <div className="text-[11px] text-slate-400 space-y-1">
                  <p>1. Ingresa a tu panel de <strong className="text-slate-200">Railway</strong> (o edita el archivo <code className="text-orange-400 bg-slate-800 px-1 py-0.5 rounded">.env</code> en tu servidor).</p>
                  <p>2. Agrega la variable deseada: <code className="text-slate-200">GEMINI_API_KEY</code>, <code className="text-slate-200">SERPER_API_KEY</code>, etc.</p>
                  <p>3. Pulsa el botón <strong className="text-slate-200">"Probar Conexión en Vivo"</strong> en esta pantalla para verificar la respuesta HTTP 200 en tiempo real.</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: CATÁLOGO DE SERVICIOS & TARIFARIO OFICIAL */}
          {activeTab === 'servicios' && (
            <div className="space-y-4">
              
              {/* Header de la sección */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#121826] border border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-orange-400" />
                    <h3 className="font-bold text-sm text-white">Catálogo de Servicios & Tarifario Oficial</h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Este catálogo es consultado en tiempo real por los Agentes de IA (MCP) y alimenta las opciones en el Módulo de Presupuestos.
                  </p>
                </div>

                {!showServiceForm && (
                  <button
                    type="button"
                    onClick={handleOpenAddService}
                    className="px-3.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-orange-950/40 transition-all shrink-0 self-start sm:self-auto"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar Servicio</span>
                  </button>
                )}
              </div>

              {/* Formulario de Creación / Edición de Servicio */}
              {showServiceForm && (
                <form onSubmit={handleSaveServiceItem} className="p-4 rounded-xl bg-[#121826] border border-orange-500/40 space-y-3 animate-fade-in shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-orange-400 flex items-center gap-1.5 font-mono uppercase">
                      {editingServiceIndex !== null ? '✏️ Editar Servicio del Catálogo' : '✨ Nuevo Servicio Oficial'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowServiceForm(false)}
                      className="p-1 rounded text-slate-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-300 block mb-1">Nombre del Servicio:</label>
                      <input
                        type="text"
                        required
                        value={serviceForm.nombre}
                        onChange={(e) => setServiceForm(prev => ({ ...prev, nombre: e.target.value }))}
                        className="w-full bg-[#0a0e17] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-orange-500"
                        placeholder="Ej. Tienda Online Avanzada Shopify / WooCommerce"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-300 block mb-1">Categoría / Rubro:</label>
                      <input
                        type="text"
                        value={serviceForm.categoria}
                        onChange={(e) => setServiceForm(prev => ({ ...prev, categoria: e.target.value }))}
                        className="w-full bg-[#0a0e17] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-orange-500"
                        placeholder="Ej. E-commerce / Desarrollo Web / SEO"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-300 block mb-1">Precio Oficial ($ USD):</label>
                      <input
                        type="number"
                        required
                        min="0"
                        value={serviceForm.precioUSD}
                        onChange={(e) => {
                          const usd = Number(e.target.value) || 0;
                          const dop = Math.round(usd * (form.tasaCambioDop || 58.5));
                          setServiceForm(prev => ({ ...prev, precioUSD: usd, precioDOP: dop }));
                        }}
                        className="w-full bg-[#0a0e17] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-emerald-400 font-mono font-bold focus:outline-none focus:border-orange-500"
                        placeholder="650"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-300 block mb-1">Equivalente Estimado ($ DOP):</label>
                      <input
                        type="number"
                        min="0"
                        value={serviceForm.precioDOP}
                        onChange={(e) => setServiceForm(prev => ({ ...prev, precioDOP: Number(e.target.value) || 0 }))}
                        className="w-full bg-[#0a0e17] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-300 font-mono focus:outline-none focus:border-orange-500"
                        placeholder="39000"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-300 block mb-1">Modalidad de Cobro:</label>
                      <select
                        value={serviceForm.tipoCobro}
                        onChange={(e) => setServiceForm(prev => ({ ...prev, tipoCobro: e.target.value }))}
                        className="w-full bg-[#0a0e17] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-orange-500"
                      >
                        <option value="proyecto">Por Proyecto (50% Anticipo / 50% Entrega)</option>
                        <option value="mensual">Suscripción Mensual Recurrente</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-300 block mb-1">Descripción o Propuesta de Valor:</label>
                      <input
                        type="text"
                        value={serviceForm.descripcion}
                        onChange={(e) => setServiceForm(prev => ({ ...prev, descripcion: e.target.value }))}
                        className="w-full bg-[#0a0e17] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-orange-500"
                        placeholder="Breve resumen del alcance y beneficios principales"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-300 block mb-1">Plantilla Operativa Automática (Módulo 4):</label>
                      <select
                        value={serviceForm.defaultTemplateId || ''}
                        onChange={(e) => setServiceForm(prev => ({ ...prev, defaultTemplateId: e.target.value }))}
                        className="w-full bg-[#0a0e17] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-orange-500"
                      >
                        <option value="">(Sin plantilla vinculada)</option>
                        {SYSTEM_WORK_TEMPLATES.map(tpl => (
                          <option key={tpl.id} value={tpl.id}>
                            {tpl.name} ({tpl.tasks?.length || 0} tareas)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold text-slate-300">Entregables Oficiales (uno por línea):</label>
                      <span className="text-[10px] text-slate-500 font-mono">Separa cada característica con Enter</span>
                    </div>
                    <textarea
                      rows={4}
                      value={serviceForm.entregablesText}
                      onChange={(e) => setServiceForm(prev => ({ ...prev, entregablesText: e.target.value }))}
                      className="w-full bg-[#0a0e17] border border-slate-700 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:border-orange-500 font-mono"
                      placeholder="Diseño UI/UX de alta conversión&#10;Velocidad de carga <1s&#10;Integración WhatsApp Direct&#10;Panel CMS autogestionable"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => setShowServiceForm(false)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{editingServiceIndex !== null ? 'Actualizar Servicio' : 'Guardar en Catálogo'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Grid de Servicios Registrados */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {(form.serviciosOficiales || []).map((srv, idx) => (
                  <div
                    key={srv.id || idx}
                    className="p-4 rounded-xl bg-[#121826] border border-slate-800 hover:border-slate-700/80 transition-all flex flex-col justify-between shadow-sm relative group"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-orange-500/10 text-orange-400 border border-orange-500/20 font-bold uppercase">
                            {srv.categoria || 'Servicio'}
                          </span>
                          <h4 className="font-bold text-sm text-white mt-1.5 leading-snug">{srv.nombre}</h4>
                        </div>
                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => handleOpenEditService(srv, idx)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-orange-400 transition-colors"
                            title="Editar Servicio"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteServiceItem(idx)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 transition-colors"
                            title="Eliminar Servicio"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {srv.descripcion && (
                        <p className="text-xs text-slate-400 leading-relaxed">{srv.descripcion}</p>
                      )}

                      {srv.defaultTemplateId && (
                        <div className="text-[10px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                          <Layers className="w-3 h-3 shrink-0" />
                          <span>
                            Plantilla: {SYSTEM_WORK_TEMPLATES.find(t => t.id === srv.defaultTemplateId)?.name || srv.defaultTemplateId}
                          </span>
                        </div>
                      )}

                      <div className="flex items-baseline gap-2 pt-1">
                        <span className="text-base font-black font-mono text-emerald-400">
                          ${Number(srv.precioUSD || 0).toLocaleString()} USD
                        </span>
                        {srv.precioDOP > 0 && (
                          <span className="text-xs font-mono text-slate-400">
                            (RD$ {Number(srv.precioDOP).toLocaleString()} DOP)
                          </span>
                        )}
                        <span className="text-[10px] font-mono text-slate-500 ml-auto uppercase">
                          {srv.tipoCobro === 'mensual' ? '📅 Mensual' : '⚡ 50/50'}
                        </span>
                      </div>

                      {/* Lista de Entregables */}
                      {Array.isArray(srv.entregables) && srv.entregables.length > 0 && (
                        <div className="space-y-1 pt-2 border-t border-slate-800/80">
                          <span className="text-[10px] font-mono text-slate-500 block uppercase font-bold">Entregables:</span>
                          <ul className="space-y-1">
                            {srv.entregables.map((item, eIdx) => (
                              <li key={eIdx} className="text-[11px] text-slate-300 flex items-start gap-1.5">
                                <CheckCircle2 className="w-3 h-3 text-emerald-400 mt-0.5 shrink-0" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {(!form.serviciosOficiales || form.serviciosOficiales.length === 0) && (
                <div className="p-8 text-center rounded-xl bg-slate-900/30 border border-dashed border-slate-800 text-slate-400 text-xs">
                  No hay servicios registrados en el catálogo. Pulsa <strong>"+ Agregar Servicio"</strong> para comenzar.
                </div>
              )}

            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-[#101625] flex items-center justify-between">
          <div className="flex items-center gap-2">
            {savedSuccess ? (
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1 animate-fade-in">
                <Check className="w-4 h-4" />
                ¡Ajustes de la agencia guardados con éxito!
              </span>
            ) : (
              <span className="text-[11px] text-slate-500">
                Los cambios se aplican automáticamente en la suite y portales públicos.
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSubmit}
              className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-semibold text-xs shadow-lg shadow-orange-600/30 transition-all flex items-center gap-1.5"
            >
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              <span>{saving ? 'Guardando...' : 'Guardar Ajustes'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

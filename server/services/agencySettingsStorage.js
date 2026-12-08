import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { serverGetDoc, serverSetDoc } from './firebaseAdmin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SETTINGS_PATH = path.join(__dirname, '../data/agency_settings.json');
const TMP_SETTINGS_PATH = path.join(os.tmpdir(), 'goglite_agency_settings.json');
let memorySettingsCache = null;

// Llaves MCP expuestas históricamente en código o bundle que quedan revocadas de inmediato (C-07)
const COMPROMISED_MCP_KEYS = new Set([
  'gog_agent_live_d92cd28fb0ce6cd0139bf8127427bd39',
  'gog_agent_live_3554881d91556ec76d8734f10fda7366'
]);

export const PUBLIC_BRANDING_FIELDS = [
  'nombreAgencia',
  'eslogan',
  'logoUrl',
  'logoDocumentosUrl',
  'colorPrimario',
  'colorSecundario',
  'dominioWeb',
  'industryPreset',
  'terminology'
];

export const EDITABLE_AGENCY_FIELDS = [
  ...PUBLIC_BRANDING_FIELDS,
  'modulesConfig',
  'adminEmails',
  'emailContacto',
  'emailFacturacion',
  'telefonoWhatsapp',
  'telefonoFijo',
  'telefonoWhatsappDO',
  'telefonoFijoDO',
  'ubicacionDO',
  'telefonoWhatsappSV',
  'telefonoFijoSV',
  'ubicacionSV',
  'direccionFisica',
  'ubicacionPrincipal',
  'marcaBlancaActiva',
  'paisesOperacion',
  'monedaDefecto',
  'tasaCambioDop',
  'tasaCambioEur',
  'perfilesPais',
  'serviciosOficiales',
  'whatsappMetaSettings'
];

const defaultAgencySettings = {
  nombreAgencia: 'Goglite Digital Hub',
  eslogan: 'Suite Integral de Crecimiento Digital & Desarrollo Web Antigravity',
  logoUrl: '',
  logoDocumentosUrl: '',
  colorPrimario: '#FF6B00',
  colorSecundario: '#1E293B',
  dominioWeb: 'goglite.com',
  industryPreset: 'web_dev',
  terminology: {
    projectSingular: 'Proyecto',
    projectPlural: 'Proyectos',
    retainerLabel: 'Mantenimiento / Retainer'
  },
  modulesConfig: {},
  adminEmails: ['sitesgoglite@gmail.com', 'victor@goglite.com'],
  emailContacto: 'contacto@goglite.com',
  telefonoWhatsapp: '+503 7756-9828',
  telefonoFijo: '+1 (829) 528-4713',

  perfilesPais: {
    DO: {
      paisCodigo: 'DO',
      paisNombre: 'República Dominicana',
      bandera: '🇩🇴',
      moneda: 'DOP',
      simboloMoneda: 'RD$',
      nombreFiscal: 'Goglite Digital Hub',
      identificacion: 'RNC: 1-32-45678-9',
      direccion: 'Hermanas Mirabal #1, Plaza Herasme, 3er nivel, 11201, República Dominicana',
      telefonoWhatsapp: '+1 (829) 528-4713',
      telefonoFijo: '+1 (829) 528-4713',
      emailContacto: 'contacto@goglite.com',
      directorResponsable: 'Víctor Matos',
      cargoDirector: 'Director & Estratega Digital'
    },
    SV: {
      paisCodigo: 'SV',
      paisNombre: 'El Salvador',
      bandera: '🇸🇻',
      moneda: 'USD',
      simboloMoneda: '$',
      nombreFiscal: 'Goglite Digital Hub',
      identificacion: 'NIT: 0614-290390-102-1',
      direccion: 'Santa Ana / San Salvador, El Salvador',
      telefonoWhatsapp: '+503 7756-9828',
      telefonoFijo: '+503 2200-3344',
      emailContacto: 'contacto@goglite.com',
      directorResponsable: 'Víctor Matos',
      cargoDirector: 'Director & Estratega Digital'
    },
    US: {
      paisCodigo: 'US',
      paisNombre: 'Estados Unidos',
      bandera: '🇺🇸',
      moneda: 'USD',
      simboloMoneda: '$',
      nombreFiscal: 'Goglite Digital Hub LLC',
      identificacion: 'EIN / Tax ID',
      direccion: 'Miami / Florida, Estados Unidos',
      telefonoWhatsapp: '+1 (829) 528-4713',
      telefonoFijo: '',
      emailContacto: 'contacto@goglite.com',
      directorResponsable: 'Víctor Matos',
      cargoDirector: 'Director & Estratega Digital'
    }
  },

  telefonoWhatsappDO: '+1 (829) 528-4713',
  telefonoFijoDO: '+1 (829) 528-4713',
  ubicacionDO: 'Hermanas Mirabal #1, Plaza Herasme, 3er nivel, 11201, República Dominicana',
  telefonoWhatsappSV: '+503 7756-9828',
  telefonoFijoSV: '+503 2200-3344',
  ubicacionSV: 'Santa Ana / San Salvador, El Salvador',
  emailFacturacion: 'billing@goglite.com',
  direccionFisica: 'Santa Ana, San Salvador / Hermanas Mirabal #1, Plaza Herasme, 3er nivel, 11201, República Dominicana',
  ubicacionPrincipal: 'San Salvador (SV) & Santo Domingo (DO)',
  marcaBlancaActiva: true,
  paisesOperacion: ['SV', 'DO', 'US', 'ES', 'MX', 'CO'],
  monedaDefecto: 'USD',
  tasaCambioDop: 58.50,
  tasaCambioEur: 0.92,
  apisIntegraciones: {
    googleSiteKitConnected: true,
    googleDriveVault: 'Goglite Agency Drive Vault',
    resendFromEmail: 'Goglite Agencia <onboarding@resend.dev>',
    whatsappGatewayStatus: 'Meta Cloud API Ready'
  },
  whatsappMetaSettings: {
    strict24hWindowGuard: true,
    safetyMarginMinutes: 5,
    autoCreateLeads: true,
    escalationPhone: '+503 7756-9828',
    escalationMessageTemplate: 'Para atención directa con dirección, puedes escribirnos también a nuestra línea principal.',
    aiGlobalEnabled: true,
    aiAutoReplyEnabled: true,
    aiAgentName: 'Giga (Asistente Virtual)',
    aiModel: '',
    monthlyMessageCapMode: 'free_1000', // 'free_1000' | 'paid_custom'
    monthlyMessageCapLimit: 1000,
    monthlyOutboundMonth: '',
    monthlyOutboundCount: 0,
    aiScheduleEnabled: false,
    aiScheduleTimezone: 'America/El_Salvador',
    aiScheduleStartHour: 8,
    aiScheduleEndHour: 20,
    maxAiRepliesPerLeadPerHour: 12,
    aiMasterPrompt:
      'Eres el asistente oficial de atención y soporte de Goglite Digital Hub por WhatsApp. Responde con claridad, amabilidad y mensajes breves orientados a ayudar al cliente. REGLAS ESTRICTAS: 1) Usa únicamente los precios, tiempos y servicios del Catálogo Oficial y los Playbooks activos como fuente de verdad. 2) Nunca inventes precios, descuentos no autorizados ni promesas de entrega fuera del alcance oficial. 3) Si no tienes la respuesta confirmada en tus fuentes de verdad, dilo con honestidad y escala el chat a atención humana.',
    aiEscalationRules:
      'Escalar inmediatamente a humano (set_whatsapp_handoff = "human") si el cliente: solicita hablar con dirección/humano, presenta una queja o reclamo urgente, pide descuentos especiales o cambios legales de contrato, o reporta un fallo crítico en producción.',
    useServiceCatalog: true,
    usePlaybooks: true,
    extraKnowledgeBase: '',
    websiteSourceUrl: '',
    websiteSourceContent: '',
    websiteSyncedAt: '',
    driveSourceUrl: '',
    driveSourceType: '',
    driveSourceContent: '',
    driveSyncedAt: '',
    driveAutoSyncMinutes: 15,
    knowledgeDocuments: []
  },
  cuentasBancarias: {
    elSalvador: {
      banco: 'Banco Agrícola',
      tipo: 'Cuenta Corriente',
      numero: '500-128941-01',
      titular: 'Goglite Studio S.A. de C.V.',
      chivoUglyCash: '$goglite.sv'
    },
    republicaDominicana: {
      banco: 'Banreservas / Banco Popular',
      tipo: 'Cuenta Corriente Corredores',
      numero: '960-441208-5',
      titular: 'Goglite Digital Dominicana SRL',
      rnc: '1-32-88901-4'
    },
    internacional: {
      metodo: 'Zelle / Stripe / Wire Transfer',
      destinatario: 'billing@goglite.com',
      swift: 'AGRISVSX'
    }
  },
  serviciosOficiales: [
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
      id: 'mantenimiento-seo-soporte',
      nombre: 'Mantenimiento Web Continuo, SEO Local & Soporte',
      categoria: 'Mantenimiento & Retainer',
      precioUSD: 120,
      precioDOP: 7000,
      tipoCobro: 'mensual',
      anticipoPorcentaje: 100,
      descripcion: 'Suscripción mensual de mantenimiento, actualizaciones, hosting seguro y optimización SEO.',
      entregables: [
        'Alojamiento cloud de alta disponibilidad y certificado SSL',
        'Monitoreo continuo y copias de seguridad semanales',
        'Optimización mensual de SEO local y Google Business',
        'Soporte técnico prioritario y cambios menores de contenido'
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
  ],
  mcpAgentKeyHash: null,
  mcpAgentKeyMasked: '',
  actualizadoEn: new Date().toISOString()
};

function hashMcpKey(rawKey) {
  return crypto.createHash('sha256').update(String(rawKey)).digest('hex');
}

function maskSecretValue(val) {
  if (!val || typeof val !== 'string' || val.length < 8) return '';
  return `${val.slice(0, 6)}••••••••${val.slice(-4)}`;
}

function persistSettingsFile(updated) {
  memorySettingsCache = { ...updated };
  const payload = JSON.stringify(memorySettingsCache, null, 2);
  try {
    const dir = path.dirname(SETTINGS_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(SETTINGS_PATH, payload, { encoding: 'utf8', mode: 0o600 });
  } catch {
    try {
      fs.writeFileSync(TMP_SETTINGS_PATH, payload, { encoding: 'utf8', mode: 0o600 });
    } catch {}
  }
}

export function getAgencySettings() {
  try {
    const candidatePaths = [SETTINGS_PATH, TMP_SETTINGS_PATH];
    let parsed = null;
    for (const filePath of candidatePaths) {
      if (fs.existsSync(filePath)) {
        const data = fs.readFileSync(filePath, 'utf8');
        parsed = JSON.parse(data);
        break;
      }
    }

    if (!parsed) {
      if (memorySettingsCache) return memorySettingsCache;
      persistSettingsFile(defaultAgencySettings);
      return defaultAgencySettings;
    }

    let dirty = false;

    // Si existe una llave MCP en texto plano en el JSON, migrar a hash SHA-256 o revocar si es comprometida
    if (parsed.mcpAgentKey) {
      if (!COMPROMISED_MCP_KEYS.has(parsed.mcpAgentKey)) {
        parsed.mcpAgentKeyHash = hashMcpKey(parsed.mcpAgentKey);
        parsed.mcpAgentKeyMasked = maskSecretValue(parsed.mcpAgentKey);
      }
      delete parsed.mcpAgentKey;
      dirty = true;
    }

    const merged = { ...defaultAgencySettings, ...parsed };
    memorySettingsCache = merged;
    if (dirty) {
      persistSettingsFile(merged);
    }

    return merged;
  } catch (err) {
    return memorySettingsCache || defaultAgencySettings;
  }
}

/**
 * Devuelve exclusivamente los campos públicos de marca blanca para la pantalla de login (C-09).
 */
export function getPublicAgencyBranding() {
  const s = getAgencySettings();
  return Object.fromEntries(
    PUBLIC_BRANDING_FIELDS.map(k => {
      if (k === 'terminology') {
        const val = s[k];
        return [k, val && typeof val === 'object' && !Array.isArray(val) ? val : defaultAgencySettings.terminology];
      }
      if (k === 'industryPreset') {
        return [k, typeof s[k] === 'string' && s[k].trim() ? s[k].trim() : defaultAgencySettings.industryPreset];
      }
      return [k, s[k] ?? ''];
    })
  );
}

/**
 * Devuelve la configuración para el administrador con llaves enmascaradas y sin hashes ni secretos en texto plano (C-09).
 */
export function getSanitizedAgencySettings() {
  const s = getAgencySettings();
  const { mcpAgentKey, mcpAgentKeyHash, apisIntegraciones = {}, ...rest } = s;
  const maskedIntegrations = {};
  for (const [k, v] of Object.entries(apisIntegraciones)) {
    if (k.toLowerCase().includes('apikey') || k.toLowerCase().includes('secret')) {
      maskedIntegrations[k] = typeof v === 'string' && v.length >= 8 ? maskSecretValue(v) : Boolean(v);
    } else {
      maskedIntegrations[k] = v;
    }
  }
  return {
    ...rest,
    mcpAgentKeyConfigured: Boolean(mcpAgentKeyHash || process.env.MCP_AGENT_KEY_SHA256),
    mcpAgentKeyMasked: s.mcpAgentKeyMasked || (process.env.MCP_AGENT_KEY_SHA256 ? 'gog_agent_live_••••••••(ENV)' : ''),
    apisIntegraciones: maskedIntegrations
  };
}

/**
 * Guarda únicamente los campos permitidos en la allowlist (sin cuentasBancarias ni mcpAgentKey) (C-09).
 */
export function saveAgencySettings(rawPatch = {}) {
  try {
    const current = getAgencySettings();
    const safePatch = {};
    for (const [k, v] of Object.entries(rawPatch || {})) {
      if (!EDITABLE_AGENCY_FIELDS.includes(k)) continue;
      if (k === 'industryPreset' && typeof v === 'string') {
        safePatch[k] = v.trim() || defaultAgencySettings.industryPreset;
      } else if (k === 'modulesConfig' || k === 'terminology') {
        if (v && typeof v === 'object' && !Array.isArray(v)) {
          safePatch[k] = v;
        }
      } else if (k === 'whatsappMetaSettings') {
        if (v && typeof v === 'object' && !Array.isArray(v)) {
          safePatch[k] = {
            ...(defaultAgencySettings.whatsappMetaSettings || {}),
            ...(current.whatsappMetaSettings || {}),
            ...(typeof v.strict24hWindowGuard === 'boolean' ? { strict24hWindowGuard: v.strict24hWindowGuard } : {}),
            ...(Number.isFinite(Number(v.safetyMarginMinutes))
              ? { safetyMarginMinutes: Math.max(0, Math.min(120, Math.round(Number(v.safetyMarginMinutes)))) }
              : {}),
            ...(typeof v.autoCreateLeads === 'boolean' ? { autoCreateLeads: v.autoCreateLeads } : {}),
            ...(typeof v.escalationPhone === 'string' ? { escalationPhone: v.escalationPhone.trim().slice(0, 40) } : {}),
            ...(typeof v.escalationMessageTemplate === 'string'
              ? { escalationMessageTemplate: v.escalationMessageTemplate.trim().slice(0, 500) }
              : {}),
            ...(typeof v.aiGlobalEnabled === 'boolean' ? { aiGlobalEnabled: v.aiGlobalEnabled } : {}),
            ...(typeof v.aiAutoReplyEnabled === 'boolean' ? { aiAutoReplyEnabled: v.aiAutoReplyEnabled } : {}),
            ...(typeof v.aiAgentName === 'string' && v.aiAgentName.trim()
              ? { aiAgentName: v.aiAgentName.trim().slice(0, 80) }
              : {}),
            ...(typeof v.aiModel === 'string' ? { aiModel: v.aiModel.trim().slice(0, 120) } : {}),
            ...(v.monthlyMessageCapMode === 'free_1000' || v.monthlyMessageCapMode === 'paid_custom'
              ? { monthlyMessageCapMode: v.monthlyMessageCapMode }
              : {}),
            ...(Number.isFinite(Number(v.monthlyMessageCapLimit))
              ? { monthlyMessageCapLimit: Math.max(10, Math.min(100000, Math.round(Number(v.monthlyMessageCapLimit)))) }
              : {}),
            ...(typeof v.monthlyOutboundMonth === 'string' ? { monthlyOutboundMonth: v.monthlyOutboundMonth.trim().slice(0, 7) } : {}),
            ...(Number.isFinite(Number(v.monthlyOutboundCount))
              ? { monthlyOutboundCount: Math.max(0, Math.round(Number(v.monthlyOutboundCount))) }
              : {}),
            ...(typeof v.aiScheduleEnabled === 'boolean' ? { aiScheduleEnabled: v.aiScheduleEnabled } : {}),
            ...(typeof v.aiScheduleTimezone === 'string' && v.aiScheduleTimezone.trim()
              ? { aiScheduleTimezone: v.aiScheduleTimezone.trim().slice(0, 60) }
              : {}),
            ...(Number.isFinite(Number(v.aiScheduleStartHour))
              ? { aiScheduleStartHour: Math.max(0, Math.min(23, Math.round(Number(v.aiScheduleStartHour)))) }
              : {}),
            ...(Number.isFinite(Number(v.aiScheduleEndHour))
              ? { aiScheduleEndHour: Math.max(0, Math.min(23, Math.round(Number(v.aiScheduleEndHour)))) }
              : {}),
            ...(Number.isFinite(Number(v.maxAiRepliesPerLeadPerHour))
              ? { maxAiRepliesPerLeadPerHour: Math.max(1, Math.min(60, Math.round(Number(v.maxAiRepliesPerLeadPerHour)))) }
              : {}),
            ...(typeof v.aiMasterPrompt === 'string' ? { aiMasterPrompt: v.aiMasterPrompt.trim().slice(0, 6000) } : {}),
            ...(typeof v.aiEscalationRules === 'string' ? { aiEscalationRules: v.aiEscalationRules.trim().slice(0, 3000) } : {}),
            ...(typeof v.useServiceCatalog === 'boolean' ? { useServiceCatalog: v.useServiceCatalog } : {}),
            ...(typeof v.usePlaybooks === 'boolean' ? { usePlaybooks: v.usePlaybooks } : {}),
            ...(typeof v.extraKnowledgeBase === 'string' ? { extraKnowledgeBase: v.extraKnowledgeBase.trim().slice(0, 12000) } : {}),
            ...(typeof v.websiteSourceUrl === 'string' ? { websiteSourceUrl: v.websiteSourceUrl.trim().slice(0, 400) } : {}),
            ...(typeof v.websiteSourceContent === 'string' ? { websiteSourceContent: v.websiteSourceContent.trim().slice(0, 25000) } : {}),
            ...(typeof v.websiteSyncedAt === 'string' ? { websiteSyncedAt: v.websiteSyncedAt.trim().slice(0, 60) } : {}),
            ...(typeof v.driveSourceUrl === 'string' ? { driveSourceUrl: v.driveSourceUrl.trim().slice(0, 500) } : {}),
            ...(typeof v.driveSourceType === 'string' ? { driveSourceType: v.driveSourceType.trim().slice(0, 40) } : {}),
            ...(typeof v.driveSourceContent === 'string' ? { driveSourceContent: v.driveSourceContent.trim().slice(0, 25000) } : {}),
            ...(typeof v.driveSyncedAt === 'string' ? { driveSyncedAt: v.driveSyncedAt.trim().slice(0, 60) } : {}),
            ...(Number.isFinite(Number(v.driveAutoSyncMinutes))
              ? { driveAutoSyncMinutes: Math.max(0, Math.min(1440, Math.round(Number(v.driveAutoSyncMinutes)))) }
              : {}),
            ...(Array.isArray(v.knowledgeDocuments)
              ? {
                  knowledgeDocuments: v.knowledgeDocuments
                    .slice(0, 10)
                    .filter(d => d && typeof d.name === 'string' && typeof d.content === 'string')
                    .map(d => ({
                      id: String(d.id || `doc-${Date.now()}`).slice(0, 80),
                      name: String(d.name).trim().slice(0, 140),
                      size: Number(d.size) || d.content.length,
                      uploadedAt: String(d.uploadedAt || new Date().toISOString()).slice(0, 60),
                      content: String(d.content).trim().slice(0, 25000)
                    }))
                }
              : {})
          };
        }
      } else if (k === 'adminEmails') {
        if (Array.isArray(v)) {
          safePatch[k] = v
            .map(e => String(e || '').trim().toLowerCase())
            .filter(Boolean);
        }
      } else {
        safePatch[k] = v;
      }
    }

    const updated = {
      ...current,
      ...safePatch,
      actualizadoEn: new Date().toISOString()
    };
    delete updated.mcpAgentKey;

    persistSettingsFile(updated);
    return getSanitizedAgencySettings();
  } catch (err) {
    console.error('Error guardando agency_settings.json:', err.message);
    return null;
  }
}

/**
 * Actualiza las cuentas bancarias en un flujo dedicado protegido con Admin + TOTP + Auditoría (C-09).
 */
export function updateAgencyBankAccounts(cuentasBancarias) {
  if (!cuentasBancarias || typeof cuentasBancarias !== 'object') return null;
  const current = getAgencySettings();
  const updated = {
    ...current,
    cuentasBancarias: {
      ...(current.cuentasBancarias || {}),
      ...cuentasBancarias
    },
    actualizadoEn: new Date().toISOString()
  };
  delete updated.mcpAgentKey;
  persistSettingsFile(updated);
  return updated.cuentasBancarias;
}

/**
 * Genera una nueva llave maestra para el servidor MCP con CSPRNG (256 bits), guarda solo su hash SHA-256
 * y devuelve la llave en texto plano una única vez al administrador (C-07, C-08).
 */
export function rotateMcpAgentKey() {
  const rawKey = `gog_agent_live_${crypto.randomBytes(24).toString('hex')}`;
  const keyHash = hashMcpKey(rawKey);
  const masked = maskSecretValue(rawKey);

  const current = getAgencySettings();
  const updated = {
    ...current,
    mcpAgentKeyHash: keyHash,
    mcpAgentKeyMasked: masked,
    actualizadoEn: new Date().toISOString()
  };
  delete updated.mcpAgentKey;

  persistSettingsFile(updated);

  return { rawKey, masked, keyHash };
}

/**
 * Verifica en tiempo constante (L-02) una llave MCP aportada por el cliente contra el hash SHA-256 almacenado (C-08).
 */
export function getWhatsAppMetaSettings() {
  const settings = getAgencySettings();
  return {
    ...defaultAgencySettings.whatsappMetaSettings,
    ...(settings.whatsappMetaSettings || {})
  };
}

export function updateWhatsAppMetaSettings(patch = {}) {
  const updated = saveAgencySettings({ whatsappMetaSettings: patch });
  if (!updated) return getWhatsAppMetaSettings();
  return {
    ...defaultAgencySettings.whatsappMetaSettings,
    ...(updated.whatsappMetaSettings || {})
  };
}

let cachedCloudWaMetaSettings = null;
let cachedCloudWaMetaTs = 0;

export async function getWhatsAppMetaSettingsAsync({ bypassCache = false } = {}) {
  const local = getWhatsAppMetaSettings();
  if (!bypassCache && cachedCloudWaMetaSettings && Date.now() - cachedCloudWaMetaTs < 15000) {
    return { ...defaultAgencySettings.whatsappMetaSettings, ...local, ...cachedCloudWaMetaSettings };
  }
  try {
    const snap = await serverGetDoc('app_state', 'whatsapp_meta_settings');
    if (snap.exists) {
      const cloudData = snap.data || {};
      cachedCloudWaMetaSettings = cloudData;
      cachedCloudWaMetaTs = Date.now();
      return { ...defaultAgencySettings.whatsappMetaSettings, ...local, ...cloudData };
    }
  } catch (err) {
    console.warn('[AgencySettings] Fallback local para whatsappMetaSettings:', err.message);
  }
  return local;
}

export async function updateWhatsAppMetaSettingsAsync(patch = {}) {
  const merged = updateWhatsAppMetaSettings(patch);
  const payload = {
    ...merged,
    updatedAt: new Date().toISOString()
  };
  cachedCloudWaMetaSettings = payload;
  cachedCloudWaMetaTs = Date.now();
  try {
    await serverSetDoc('app_state', 'whatsapp_meta_settings', payload, { merge: true });
  } catch (err) {
    console.warn('[AgencySettings] Error sincronizando whatsappMetaSettings en Firestore:', err.message);
  }
  return payload;
}

function parseExtraMcpKeyHashes(raw) {
  if (!raw) return [];
  const items = Array.isArray(raw) ? raw : String(raw).split(/[\s,;]+/);
  const hashes = [];
  for (const item of items) {
    const cleaned = String(item || '').trim();
    if (!cleaned) continue;
    // Permite formato "etiqueta:hash" (ej. "muse_ia:abcd...") o solo el hash SHA-256 hex de 64 chars
    const candidate = cleaned.includes(':') ? cleaned.split(':').pop().trim() : cleaned;
    if (/^[a-f0-9]{64}$/i.test(candidate)) {
      hashes.push(candidate.toLowerCase());
    }
  }
  return hashes;
}

export function verifyMcpAgentKey(providedKey) {
  if (!providedKey || typeof providedKey !== 'string') return false;
  const cleanKey = providedKey.trim();
  if (!cleanKey || COMPROMISED_MCP_KEYS.has(cleanKey)) return false;

  const settings = getAgencySettings();
  const primaryHashHex = (process.env.MCP_AGENT_KEY_SHA256 || settings.mcpAgentKeyHash || '').trim().toLowerCase();
  const extraHashes = [
    ...parseExtraMcpKeyHashes(process.env.MCP_AGENT_KEYS_SHA256),
    ...parseExtraMcpKeyHashes(settings.mcpAdditionalKeyHashes)
  ];

  const validHashes = [];
  if (/^[a-f0-9]{64}$/i.test(primaryHashHex)) {
    validHashes.push(primaryHashHex);
  }
  for (const h of extraHashes) {
    if (!validHashes.includes(h)) validHashes.push(h);
  }

  if (validHashes.length === 0) return false;

  try {
    const providedHash = crypto.createHash('sha256').update(cleanKey).digest();
    for (const expectedHex of validHashes) {
      const expectedHash = Buffer.from(expectedHex, 'hex');
      if (expectedHash.length === 32 && crypto.timingSafeEqual(providedHash, expectedHash)) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

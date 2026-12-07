/**
 * Presets de Agencia (White-Label & Multi-Nicho)
 * Define perfiles preconfigurados de módulos, terminología, extensiones de Módulo 4,
 * plantillas de trabajo predeterminadas y catálogo inicial de servicios.
 */

export const MODULE_IDS = [
  'lead_scrapper',
  'crm_portal',
  'presupuestos',
  'desarrollo_prd',
  'seo_motor',
  'headless_cms',
  'goglite_reviews',
  'playbooks_manual',
  'finanzas'
];

export const DEFAULT_MODULES_CONFIG = {
  lead_scrapper: { enabled: true, customLabel: 'Lead Scrapper' },
  crm_portal: { enabled: true, customLabel: 'CRM & WhatsApp' },
  presupuestos: { enabled: true, customLabel: 'Presupuestos' },
  desarrollo_prd: { enabled: true, customLabel: 'Desarrollo & PRD' },
  seo_motor: { enabled: true, customLabel: 'Launch QA & Calidad' },
  headless_cms: { enabled: true, customLabel: 'Headless CMS' },
  goglite_reviews: { enabled: true, customLabel: 'Goglite Reviews' },
  playbooks_manual: { enabled: true, customLabel: 'Playbooks & Kaizen' },
  finanzas: { enabled: true, customLabel: 'Finanzas & P&L' }
};

export const AGENCY_PRESETS = {
  web_dev: {
    id: 'web_dev',
    label: 'Agencia de Desarrollo Web & Software',
    description: 'Stack completo de prospección, cotización, 12 Fases Playbook Maestro, PRD Técnico, StoryBrand, Bóveda de Repositorios, Launch QA y Headless CMS.',
    defaultCountry: 'SV',
    enabledCountries: ['SV', 'DO'],
    modules: {
      lead_scrapper: { enabled: true, customLabel: 'Lead Scrapper' },
      crm_portal: { enabled: true, customLabel: 'CRM & WhatsApp' },
      presupuestos: { enabled: true, customLabel: 'Presupuestos' },
      desarrollo_prd: { enabled: true, customLabel: 'Desarrollo & PRD' },
      seo_motor: { enabled: true, customLabel: 'Launch QA & Calidad' },
      headless_cms: { enabled: true, customLabel: 'Headless CMS' },
      goglite_reviews: { enabled: true, customLabel: 'Goglite Reviews' },
      playbooks_manual: { enabled: true, customLabel: 'Playbooks & Kaizen' },
      finanzas: { enabled: true, customLabel: 'Finanzas & P&L' }
    },
    module4Extensions: {
      prdTecnico: true,
      storybrand: true,
      bovedaRepos: true
    },
    portalFeatures: {
      showWarrantyPhase: true,
      showLiveDeliverables: true
    },
    defaultTemplateIds: ['tpl_web_dev_12_fases', 'tpl_seo_onboarding'],
    terminology: {
      projectSingular: 'Proyecto Web',
      projectPlural: 'Proyectos Web',
      retainerLabel: 'Mantenimiento'
    },
    starterServices: [
      {
        id: 'svc_web_corporate',
        nombre: 'Sitio Web Corporativo Astro 5 + SEO Local',
        descripcion: 'Desarrollo web de alto rendimiento (PageSpeed 90+), esquema Schema.org y despliegue en Firebase Hosting.',
        precioBase: 450,
        moneda: 'USD',
        recurrencia: 'unico',
        defaultTemplateId: 'tpl_web_dev_12_fases'
      },
      {
        id: 'svc_web_retainer',
        nombre: 'Mantenimiento Web & SEO Técnico Mensual',
        descripcion: 'Actualizaciones, monitoreo de Core Web Vitals, respaldos y optimización continua.',
        precioBase: 120,
        moneda: 'USD',
        recurrencia: 'mensual',
        defaultTemplateId: 'tpl_seo_monthly'
      }
    ]
  },

  accounting_retainer: {
    id: 'accounting_retainer',
    label: 'Firma Contable & Fiscal (Iguala Mensual RD - DGII)',
    description: 'Gestión mensual de igualas contables y calendario tributario DGII (TSS, IR-3, IR-17, 606/607/608/609, ISR, IT-1 e informes financieros).',
    defaultCountry: 'DO',
    modules: {
      lead_scrapper: { enabled: true, customLabel: 'Prospección B2B' },
      crm_portal: { enabled: true, customLabel: 'CRM & Clientes' },
      presupuestos: { enabled: true, customLabel: 'Propuestas & Igualas' },
      desarrollo_prd: { enabled: true, customLabel: 'Gestión Fiscal & Iguala' },
      seo_motor: { enabled: false, customLabel: 'Auditoría & Calidad' },
      headless_cms: { enabled: false, customLabel: 'Portal Documental' },
      playbooks_manual: { enabled: true, customLabel: 'SOPs Contables' },
      finanzas: { enabled: true, customLabel: 'Facturación & P&L' }
    },
    module4Extensions: {
      prdTecnico: false,
      storybrand: false,
      bovedaRepos: false
    },
    defaultTemplateIds: ['tpl_accounting_dr_monthly'],
    terminology: {
      projectSingular: 'Iguala Contable',
      projectPlural: 'Igualas Contables',
      retainerLabel: 'Iguala Mensual'
    },
    starterServices: [
      {
        id: 'svc_acc_iguala_pyme',
        nombre: 'Iguala Contable & Fiscal Mensual PYME (DGII)',
        descripcion: 'Gestión mensual de TSS, IR-3/IR-17, envío 606/607/608/609, IT-1 y estados financieros.',
        precioBase: 250,
        moneda: 'USD',
        recurrencia: 'mensual',
        defaultTemplateId: 'tpl_accounting_dr_monthly'
      },
      {
        id: 'svc_acc_iguala_corp',
        nombre: 'Iguala Contable Corporativa & Asesoría Tributaria',
        descripcion: 'Contabilidad integral multi-sucursal, conciliaciones complejas, cierre mensual y reunión ejecutiva.',
        precioBase: 550,
        moneda: 'USD',
        recurrencia: 'mensual',
        defaultTemplateId: 'tpl_accounting_dr_monthly'
      }
    ]
  },

  ads_social: {
    id: 'ads_social',
    label: 'Agencia de Social Media & Paid Media (Ads)',
    description: 'Producción editorial con calendario de contenidos, flujo de aprobación del cliente y gestión de campañas Meta/Google Ads.',
    defaultCountry: 'SV',
    enabledCountries: ['SV', 'DO'],
    modules: {
      lead_scrapper: { enabled: true, customLabel: 'Lead Scrapper' },
      crm_portal: { enabled: true, customLabel: 'CRM & WhatsApp' },
      presupuestos: { enabled: true, customLabel: 'Propuestas & Retainers' },
      desarrollo_prd: { enabled: true, customLabel: 'Contenido & Campañas' },
      seo_motor: { enabled: false, customLabel: 'QA Creativo' },
      headless_cms: { enabled: false, customLabel: 'Hub de Activos' },
      playbooks_manual: { enabled: true, customLabel: 'Playbooks Creativos' },
      finanzas: { enabled: true, customLabel: 'Finanzas & P&L' }
    },
    module4Extensions: {
      prdTecnico: false,
      storybrand: true,
      bovedaRepos: false
    },
    defaultTemplateIds: ['tpl_social_content_calendar', 'tpl_paid_media_campaigns'],
    terminology: {
      projectSingular: 'Cuenta / Campaña',
      projectPlural: 'Cuentas y Campañas',
      retainerLabel: 'Retainer Mensual'
    },
    starterServices: [
      {
        id: 'svc_social_pack',
        nombre: 'Gestión de Redes Sociales & Parrilla Mensual',
        descripcion: 'Guiones, copywriting, diseño de piezas, programación y reporte de crecimiento.',
        precioBase: 350,
        moneda: 'USD',
        recurrencia: 'mensual',
        defaultTemplateId: 'tpl_social_content_calendar'
      },
      {
        id: 'svc_paid_media',
        nombre: 'Performance & Paid Media (Meta + Google Ads)',
        descripcion: 'Optimización semanal de pujas, refresco de creativos y reporte mensual de ROAS/CPA.',
        precioBase: 400,
        moneda: 'USD',
        recurrencia: 'mensual',
        defaultTemplateId: 'tpl_paid_media_campaigns'
      }
    ]
  },

  seo_agency: {
    id: 'seo_agency',
    label: 'Agencia SEO Local & GEO (Generative Engine Optimization)',
    description: 'Especializada en posicionamiento local, Google Business Profile, silos geográficos, Schema.org y optimización para motores de IA.',
    defaultCountry: 'SV',
    enabledCountries: ['SV', 'DO'],
    modules: {
      lead_scrapper: { enabled: true, customLabel: 'Lead Scrapper SEO' },
      crm_portal: { enabled: true, customLabel: 'CRM & WhatsApp' },
      presupuestos: { enabled: true, customLabel: 'Propuestas SEO' },
      desarrollo_prd: { enabled: true, customLabel: 'Ejecución SEO & GEO' },
      seo_motor: { enabled: true, customLabel: 'Auditoría SEO & QA' },
      headless_cms: { enabled: true, customLabel: 'Headless CMS' },
      goglite_reviews: { enabled: true, customLabel: 'Goglite Reviews' },
      playbooks_manual: { enabled: true, customLabel: 'Playbooks SEO' },
      finanzas: { enabled: true, customLabel: 'Finanzas & P&L' }
    },
    module4Extensions: {
      prdTecnico: true,
      storybrand: true,
      bovedaRepos: false
    },
    defaultTemplateIds: ['tpl_seo_onboarding', 'tpl_seo_monthly'],
    terminology: {
      projectSingular: 'Campaña SEO',
      projectPlural: 'Campañas SEO',
      retainerLabel: 'Retainer SEO'
    },
    starterServices: [
      {
        id: 'svc_seo_onboarding',
        nombre: 'Auditoría & Setup SEO Local + GBP',
        descripcion: 'Configuración GSC/GA4, auditoría técnica, optimización Google Business Profile y Schema LocalBusiness.',
        precioBase: 300,
        moneda: 'USD',
        recurrencia: 'unico',
        defaultTemplateId: 'tpl_seo_onboarding'
      },
      {
        id: 'svc_seo_retainer',
        nombre: 'Retainer SEO Local & Autoridad Mensual',
        descripcion: 'Monitoreo semanal GSC, silos de contenido, linkbuilding local y reporte mensual de KPIs.',
        precioBase: 350,
        moneda: 'USD',
        recurrencia: 'mensual',
        defaultTemplateId: 'tpl_seo_monthly'
      }
    ]
  },

  hybrid_accounting_ads: {
    id: 'hybrid_accounting_ads',
    label: 'Firma Híbrida (Contabilidad RD + Marketing & Ads)',
    description: 'Combina calendario fiscal mensual DGII con operación de redes sociales y campañas Paid Media para clientes recurrentes.',
    defaultCountry: 'DO',
    modules: {
      lead_scrapper: { enabled: true, customLabel: 'Lead Scrapper' },
      crm_portal: { enabled: true, customLabel: 'CRM & WhatsApp' },
      presupuestos: { enabled: true, customLabel: 'Propuestas & Igualas' },
      desarrollo_prd: { enabled: true, customLabel: 'Operaciones & Igualas' },
      seo_motor: { enabled: false, customLabel: 'Control de Calidad' },
      headless_cms: { enabled: false, customLabel: 'Headless CMS' },
      playbooks_manual: { enabled: true, customLabel: 'Manuales & SOPs' },
      finanzas: { enabled: true, customLabel: 'Finanzas & P&L' }
    },
    module4Extensions: {
      prdTecnico: false,
      storybrand: true,
      bovedaRepos: false
    },
    defaultTemplateIds: ['tpl_accounting_dr_monthly', 'tpl_social_content_calendar', 'tpl_paid_media_campaigns'],
    terminology: {
      projectSingular: 'Cuenta / Iguala',
      projectPlural: 'Cuentas e Igualas',
      retainerLabel: 'Iguala & Retainer'
    },
    starterServices: [
      {
        id: 'svc_hybrid_accounting',
        nombre: 'Iguala Contable & Fiscal Mensual (DGII)',
        descripcion: 'Cumplimiento tributario mensual completo (TSS, IR-3, 606/607, IT-1, EEFF).',
        precioBase: 250,
        moneda: 'USD',
        recurrencia: 'mensual',
        defaultTemplateId: 'tpl_accounting_dr_monthly'
      },
      {
        id: 'svc_hybrid_growth',
        nombre: 'Pack Crecimiento Social + Paid Media',
        descripcion: 'Parrilla de contenido mensual y gestión de campañas Meta/Google Ads.',
        precioBase: 450,
        moneda: 'USD',
        recurrencia: 'mensual',
        defaultTemplateId: 'tpl_social_content_calendar'
      }
    ]
  },

  custom: {
    id: 'custom',
    label: 'Consultoría / Agencia Personalizada',
    description: 'Configuración flexible para agencias consultoras, estudios creativos o equipos multidisciplinarios con flujos a medida.',
    defaultCountry: 'SV',
    enabledCountries: ['SV', 'DO'],
    modules: {
      lead_scrapper: { enabled: true, customLabel: 'Prospección' },
      crm_portal: { enabled: true, customLabel: 'CRM & Clientes' },
      presupuestos: { enabled: true, customLabel: 'Propuestas' },
      desarrollo_prd: { enabled: true, customLabel: 'Proyectos & Tareas' },
      seo_motor: { enabled: true, customLabel: 'QA & Entregables' },
      headless_cms: { enabled: true, customLabel: 'CMS & Portal' },
      goglite_reviews: { enabled: true, customLabel: 'Reseñas & Calidad' },
      playbooks_manual: { enabled: true, customLabel: 'Playbooks' },
      finanzas: { enabled: true, customLabel: 'Finanzas & P&L' }
    },
    module4Extensions: {
      prdTecnico: true,
      storybrand: true,
      bovedaRepos: true
    },
    defaultTemplateIds: ['tpl_consulting_custom'],
    terminology: {
      projectSingular: 'Proyecto',
      projectPlural: 'Proyectos',
      retainerLabel: 'Retainer'
    },
    starterServices: [
      {
        id: 'svc_custom_consulting',
        nombre: 'Proyecto de Consultoría & Implementación',
        descripcion: 'Diagnóstico, plan de trabajo por hitos, ejecución operativa y entrega ejecutiva.',
        precioBase: 500,
        moneda: 'USD',
        recurrencia: 'unico',
        defaultTemplateId: 'tpl_consulting_custom'
      }
    ]
  }
};

function mergeModulesConfig(baseModules, overrideModules = {}) {
  const merged = {};
  for (const modId of MODULE_IDS) {
    const fallback = DEFAULT_MODULES_CONFIG[modId];
    const base = baseModules?.[modId] || fallback;
    const override = overrideModules?.[modId] || {};
    merged[modId] = {
      enabled: override.enabled !== undefined ? Boolean(override.enabled) : Boolean(base.enabled),
      customLabel: typeof override.customLabel === 'string' && override.customLabel.trim()
        ? override.customLabel.trim()
        : base.customLabel
    };
  }
  return merged;
}

/**
 * Resuelve la configuración efectiva del espacio de trabajo de la agencia
 * combinando el preset elegido (o env VITE_DEFAULT_AGENCY_PRESET) con overrides guardados.
 *
 * @param {object|null} agencySettings
 * @returns {object} Configuración normalizada lista para consumir en UI/Engine
 */
export function resolveAgencyPresetConfig(agencySettings = null) {
  const envPreset = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_DEFAULT_AGENCY_PRESET)
    ? String(import.meta.env.VITE_DEFAULT_AGENCY_PRESET).trim()
    : '';
  const requestedId = agencySettings?.presetId || agencySettings?.agencyPreset || envPreset || 'web_dev';
  const basePreset = AGENCY_PRESETS[requestedId] || AGENCY_PRESETS.web_dev;

  const modules = mergeModulesConfig(basePreset.modules, agencySettings?.modules || {});
  const module4Extensions = {
    prdTecnico: agencySettings?.module4Extensions?.prdTecnico ?? basePreset.module4Extensions.prdTecnico,
    storybrand: agencySettings?.module4Extensions?.storybrand ?? basePreset.module4Extensions.storybrand,
    bovedaRepos: agencySettings?.module4Extensions?.bovedaRepos ?? basePreset.module4Extensions.bovedaRepos
  };
  const terminology = {
    projectSingular: agencySettings?.terminology?.projectSingular || basePreset.terminology.projectSingular,
    projectPlural: agencySettings?.terminology?.projectPlural || basePreset.terminology.projectPlural,
    retainerLabel: agencySettings?.terminology?.retainerLabel || basePreset.terminology.retainerLabel
  };
  const defaultTemplateIds = Array.isArray(agencySettings?.defaultTemplateIds) && agencySettings.defaultTemplateIds.length > 0
    ? [...agencySettings.defaultTemplateIds]
    : [...basePreset.defaultTemplateIds];
  const starterServices = Array.isArray(agencySettings?.starterServices) && agencySettings.starterServices.length > 0
    ? agencySettings.starterServices
    : basePreset.starterServices;

  const enabledCountries = Array.isArray(agencySettings?.enabledCountries) && agencySettings.enabledCountries.length > 0
    ? [...agencySettings.enabledCountries]
    : [...(basePreset.enabledCountries || ['SV', 'DO'])];
  const resolvedDefaultCountry = agencySettings?.defaultCountry || basePreset.defaultCountry || enabledCountries[0] || 'SV';

  const portalFeatures = {
    showWarrantyPhase:
      agencySettings?.portalFeatures?.showWarrantyPhase ??
      basePreset.portalFeatures?.showWarrantyPhase ??
      (basePreset.id === 'web_dev'),
    showLiveDeliverables:
      agencySettings?.portalFeatures?.showLiveDeliverables ??
      basePreset.portalFeatures?.showLiveDeliverables ??
      true
  };

  return {
    presetId: basePreset.id,
    label: basePreset.label,
    description: basePreset.description,
    defaultCountry: enabledCountries.includes(resolvedDefaultCountry) ? resolvedDefaultCountry : enabledCountries[0],
    enabledCountries,
    modules,
    module4Extensions,
    portalFeatures,
    defaultTemplateIds,
    terminology,
    starterServices
  };
}

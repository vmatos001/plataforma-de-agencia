/**
 * Catálogo Maestro de Plantillas de Trabajo, Estados, Prioridades y Playbook 12 Fases
 * Soporta proyectos únicos, retainers SEO, calendarios editoriales, campañas Ads e
 * igualas contables/fiscales de República Dominicana (DGII).
 */

export const STATUS_CATEGORIES = {
  not_started: { id: 'not_started', label: 'Por Hacer', order: 0 },
  active: { id: 'active', label: 'En Progreso', order: 1 },
  done: { id: 'done', label: 'Completado', order: 2 },
  closed: { id: 'closed', label: 'Cerrado', order: 3 }
};

export const TASK_TYPES = [
  { id: 'task', label: 'Tarea' },
  { id: 'milestone', label: 'Hito' },
  { id: 'deliverable', label: 'Entregable' },
  { id: 'tax_filing', label: 'Declaración Fiscal' },
  { id: 'content_piece', label: 'Pieza de Contenido' },
  { id: 'campaign', label: 'Campaña' },
  { id: 'bug', label: 'Incidencia / QA' }
];

export const PRIORITIES = [
  { id: 'urgente', label: 'Urgente', color: '#ef4444', order: 0 },
  { id: 'alta', label: 'Alta', color: '#f97316', order: 1 },
  { id: 'media', label: 'Media', color: '#eab308', order: 2 },
  { id: 'baja', label: 'Baja', color: '#64748b', order: 3 }
];

/**
 * Las 12 Fases Oficiales del Playbook Maestro Goglite (Total exacto = 20.0h)
 * Preservadas íntegramente desde CentroDesarrolloPrdModule.jsx para compatibilidad retroactiva.
 */
export const PLAYBOOK_12_FASES_CANONICAL = [
  {
    id: 'fase-1',
    titulo: 'Fase 1: Infraestructura Base, GitHub Privado & Firebase Spark ($0)',
    descripcion: 'Inicializar Git, configurar Astro 5 / Vite con Tailwind v4 y cache inmutable en firebase.json.',
    columna: 'backlog',
    horasEstimadas: 1.5,
    horasRegistradas: 0.0,
    prioridad: 'alta'
  },
  {
    id: 'fase-2',
    titulo: 'Fase 2: Identidad Corporativa, Correo Oficial & DNS (SPF/DKIM/DMARC)',
    descripcion: 'Configurar buzón institucional info@empresa.com, validar registros DNS y vincular en /contacto y footer.',
    columna: 'backlog',
    horasEstimadas: 1.0,
    horasRegistradas: 0.0,
    prioridad: 'alta'
  },
  {
    id: 'fase-3',
    titulo: 'Fase 3: Sistema de Diseño Dark Mode Luxury & Golden Badge',
    descripcion: 'Paleta profunda #060E21, acento dorado #D4AF37, Plus Jakarta Sans auto-hospedada y cápsula de distinción visual.',
    columna: 'backlog',
    horasEstimadas: 2.0,
    horasRegistradas: 0.0,
    prioridad: 'alta'
  },
  {
    id: 'fase-4',
    titulo: 'Fase 4: Landing Page de Alta Conversión con Cotizador en 4 Pasos',
    descripcion: 'Hero interactivo con cotizador directo a WhatsApp en < 2 min, Bento Grid de servicios y pilares de confianza.',
    columna: 'backlog',
    horasEstimadas: 2.5,
    horasRegistradas: 0.0,
    prioridad: 'alta'
  },
  {
    id: 'fase-5',
    titulo: 'Fase 5: Arquitectura Multilingüe Nativa en Espejo (i18n)',
    descripcion: 'Rutas raíz en español y /en/ para clientes internacionales con etiquetas canonical y hreflang obligatorias.',
    columna: 'backlog',
    horasEstimadas: 1.5,
    horasRegistradas: 0.0,
    prioridad: 'media'
  },
  {
    id: 'fase-6',
    titulo: 'Fase 6: Páginas Interiores Especializadas, Silos Locales por Municipio (/zonas/...), B2B Fiscal & Rutas Legales',
    descripcion: 'Servicios individuales, landings transaccionales de cobertura geográfica por municipio (/zonas/[ciudad]/[barrio]/), sección B2B fiscal con RNC/NIT, /terminos y /privacidad.',
    columna: 'backlog',
    horasEstimadas: 2.5,
    horasRegistradas: 0.0,
    prioridad: 'alta'
  },
  {
    id: 'fase-7',
    titulo: 'Fase 7: Micro-interacciones Nativas con CSS & IntersectionObserver',
    descripcion: 'Animaciones y transiciones en CSS nativo (transform/opacity a 60 fps), reveals al hacer scroll con IntersectionObserver y contadores numéricos diferidos al entrar en el viewport sin bloquear el FCP. CERO librerías de animación de terceros (sin GSAP/ScrollTrigger); optimización primero, sin peso de JS de animación más allá del observer.',
    columna: 'backlog',
    horasEstimadas: 1.5,
    horasRegistradas: 0.0,
    prioridad: 'media'
  },
  {
    id: 'fase-8',
    titulo: 'Fase 8: Testimonios Nativos Google Maps 5.0★, Mapa Embebido & Protocolo de Reseñas Semánticas',
    descripcion: 'Iframe oficial de GBP en la web, testimonios nativos ligeros sin widgets bloqueantes, plantilla de reseñas semánticas ([Servicio]+[Técnico]+[Barrio]) y política de respuestas < 48h.',
    columna: 'backlog',
    horasEstimadas: 1.5,
    horasRegistradas: 0.0,
    prioridad: 'media'
  },
  {
    id: 'fase-9',
    titulo: 'Fase 9: WPO Móvil Extrema (90+ en PageSpeed Mobile Garantizado)',
    descripcion: 'Hero WebP < 40 KB, doble preload condicional LCP, TBT = 0 ms y dimensiones explícitas para CLS = 0.',
    columna: 'backlog',
    horasEstimadas: 2.0,
    horasRegistradas: 0.0,
    prioridad: 'alta'
  },
  {
    id: 'fase-10',
    titulo: 'Fase 10: Optimización y Certificación Agéntica de IA (is-agentic.com)',
    descripcion: 'Auditar 3 Trust Anchors (/about, /contact, /privacy con > 500 chars), Schema contactPoint y meta 80+/100.',
    columna: 'backlog',
    horasEstimadas: 1.5,
    horasRegistradas: 0.0,
    prioridad: 'alta'
  },
  {
    id: 'fase-11',
    titulo: 'Fase 11: Blindaje Perimetral Anti-Spam Honeypot Universal',
    descripcion: 'Incrustar trampas invisibles (_hp_security_check) en el 100% de formularios con aborto silencioso ante bots.',
    columna: 'backlog',
    horasEstimadas: 1.0,
    horasRegistradas: 0.0,
    prioridad: 'alta'
  },
  {
    id: 'fase-12',
    titulo: 'Fase 12: Vinculación Google Maps, Citaciones Tier 1 (Apple Maps, Bing, Waze), Dominio Oficial & Entrega',
    descripcion: 'Verificación en vivo de Google Maps, registro idéntico NAP en directorios Tier 1 (Apple Maps, Bing Places, Waze, Páginas Amarillas), SSL definitivo y entrega ejecutiva.',
    columna: 'backlog',
    horasEstimadas: 1.5,
    horasRegistradas: 0.0,
    prioridad: 'alta'
  }
];

const DEFAULT_STANDARD_STATUSES = [
  { id: 'backlog', label: 'Pendiente', category: 'not_started', color: '#64748b', order: 0 },
  { id: 'en_progreso', label: 'En Progreso', category: 'active', color: '#3b82f6', order: 1 },
  { id: 'revision', label: 'En Revisión', category: 'active', color: '#f59e0b', order: 2 },
  { id: 'completado', label: 'Completado', category: 'done', color: '#10b981', order: 3 }
];

export const SYSTEM_WORK_TEMPLATES = [
  {
    id: 'tpl_web_dev_12_fases',
    name: 'Desarrollo Web 12 Fases (Playbook Maestro)',
    description: 'Flujo completo de desarrollo Astro/Vite + Firebase Hosting en 12 fases oficiales (20.0h estimadas) con sincronización automática de hitos del SOW.',
    category: 'web_dev',
    niche: 'web_dev',
    isSystem: true,
    isLegacyDevSync: true,
    defaultView: 'board',
    statuses: [
      { id: 'backlog', label: 'Backlog', category: 'not_started', color: '#64748b', order: 0 },
      { id: 'en_desarrollo', label: 'En Desarrollo', category: 'active', color: '#3b82f6', order: 1 },
      { id: 'qa_staging', label: 'QA / Staging', category: 'active', color: '#f59e0b', order: 2 },
      { id: 'completado', label: 'Completado', category: 'done', color: '#10b981', order: 3 }
    ],
    customFields: [],
    tasks: PLAYBOOK_12_FASES_CANONICAL.map((phase, idx) => ({
      templateTaskId: phase.id,
      legacyPhaseIndex: idx + 1,
      title: phase.titulo,
      description: phase.descripcion,
      statusId: 'backlog',
      priority: phase.prioridad,
      type: idx === 11 ? 'milestone' : 'task',
      estimatedHours: phase.horasEstimadas,
      clientVisible: true,
      dueRule: { type: 'relative_days', offsetDays: idx + 2 },
      defaultRole: 'dev',
      order: idx
    }))
  },

  {
    id: 'tpl_seo_onboarding',
    name: 'Onboarding SEO Local & GEO',
    description: 'Puesta en marcha inicial de SEO técnico, Google Business Profile, silos geográficos y Schema.org con fechas relativas T+N.',
    category: 'seo',
    niche: 'seo',
    isSystem: true,
    isLegacyDevSync: false,
    defaultView: 'list',
    statuses: [...DEFAULT_STANDARD_STATUSES],
    customFields: [],
    tasks: [
      {
        templateTaskId: 'seo-onb-1',
        title: 'Recolección de Accesos (GSC, GA4, GBP, DNS/CMS)',
        description: 'Validar accesos administrativos a Google Search Console, Google Analytics 4 y Google Business Profile.',
        statusId: 'backlog',
        priority: 'urgente',
        type: 'task',
        estimatedHours: 1.0,
        clientVisible: true,
        dueRule: { type: 'relative_days', offsetDays: 1 },
        defaultRole: 'seo',
        order: 0
      },
      {
        templateTaskId: 'seo-onb-2',
        title: 'Auditoría Técnica, Rastreo e Indexación Inicial',
        description: 'Crawl completo, revisión de canonicals, Core Web Vitals, sitemap.xml y robots.txt.',
        statusId: 'backlog',
        priority: 'alta',
        type: 'deliverable',
        estimatedHours: 2.5,
        clientVisible: false,
        dueRule: { type: 'relative_days', offsetDays: 3 },
        dependsOnTemplateTaskIds: ['seo-onb-1'],
        defaultRole: 'seo',
        order: 1
      },
      {
        templateTaskId: 'seo-onb-3',
        title: 'Keyword Research Local & Arquitectura en Silos',
        description: 'Mapeo de intención transaccional por ciudad/barrio y definición de URLs objetivo.',
        statusId: 'backlog',
        priority: 'alta',
        type: 'deliverable',
        estimatedHours: 2.0,
        clientVisible: false,
        dueRule: { type: 'relative_days', offsetDays: 5 },
        dependsOnTemplateTaskIds: ['seo-onb-2'],
        defaultRole: 'seo',
        order: 2
      },
      {
        templateTaskId: 'seo-onb-4',
        title: 'Optimización Completa de Google Business Profile & NAP',
        description: 'Categorías primaria/secundarias, servicios, descripción semántica, fotos geolocalizadas y consistencia NAP.',
        statusId: 'backlog',
        priority: 'alta',
        type: 'task',
        estimatedHours: 2.0,
        clientVisible: true,
        dueRule: { type: 'relative_days', offsetDays: 7 },
        dependsOnTemplateTaskIds: ['seo-onb-1'],
        defaultRole: 'seo',
        order: 3
      },
      {
        templateTaskId: 'seo-onb-5',
        title: 'Implementación Schema.org LocalBusiness & /llms.txt (GEO)',
        description: 'Desplegar datos estructurados JSON-LD completos y endpoint /llms.txt para motores generativos.',
        statusId: 'backlog',
        priority: 'alta',
        type: 'task',
        estimatedHours: 1.5,
        clientVisible: false,
        dueRule: { type: 'relative_days', offsetDays: 10 },
        dependsOnTemplateTaskIds: ['seo-onb-3'],
        defaultRole: 'seo',
        order: 4
      },
      {
        templateTaskId: 'seo-onb-6',
        title: 'Entrega de Baseline & Roadmap Trimestral al Cliente',
        description: 'Presentación de línea base de rankings, impresiones y plan de crecimiento a 90 días.',
        statusId: 'backlog',
        priority: 'media',
        type: 'milestone',
        estimatedHours: 1.0,
        clientVisible: true,
        dueRule: { type: 'relative_days', offsetDays: 14 },
        dependsOnTemplateTaskIds: ['seo-onb-4', 'seo-onb-5'],
        defaultRole: 'seo',
        order: 5
      }
    ]
  },

  {
    id: 'tpl_seo_monthly',
    name: 'Iguala Mensual SEO & GEO',
    description: 'Rutina recurrente de posicionamiento orgánico: monitoreo semanal GSC, auditoría día 5, On-Page & GBP día 10, linkbuilding día 18 y reporte KPIs día 28.',
    category: 'seo',
    niche: 'seo',
    isSystem: true,
    isLegacyDevSync: false,
    defaultView: 'list',
    statuses: [...DEFAULT_STANDARD_STATUSES],
    customFields: [],
    tasks: [
      {
        templateTaskId: 'seo-m-1',
        title: 'Monitoreo Semanal GSC, Errores de Rastreo & Indexación',
        description: 'Revisar cobertura en Search Console, caídas de clics, enlaces rotos 404 y anomalías de indexación.',
        statusId: 'backlog',
        priority: 'alta',
        type: 'task',
        estimatedHours: 1.0,
        clientVisible: false,
        dueRule: { type: 'weekly_day', dayOfWeek: 1 },
        recurrence: { trigger: 'on_schedule', mode: 'create_new', frequency: 'weekly', dayOfWeek: 1 },
        defaultRole: 'seo',
        order: 0
      },
      {
        templateTaskId: 'seo-m-2',
        title: 'Auditoría Técnica Mensual & Core Web Vitals — {{period:MMM YYYY}}',
        description: 'Chequeo mensual de PageSpeed móvil, LCP/CLS, sitemap y redirecciones.',
        statusId: 'backlog',
        priority: 'alta',
        type: 'task',
        estimatedHours: 2.0,
        clientVisible: false,
        dueRule: { type: 'monthly_day', day: 5, shiftWeekendTo: 'next_business_day' },
        recurrence: { trigger: 'on_schedule', mode: 'create_new', frequency: 'monthly', dayOfMonth: 5 },
        defaultRole: 'seo',
        order: 1
      },
      {
        templateTaskId: 'seo-m-3',
        title: 'Optimización On-Page, Silos & Publicaciones GBP — {{period:MMM YYYY}}',
        description: 'Actualización de contenidos clave, metas, interlinking y novedades/fotos en Google Business Profile.',
        statusId: 'backlog',
        priority: 'alta',
        type: 'deliverable',
        estimatedHours: 3.0,
        clientVisible: false,
        dueRule: { type: 'monthly_day', day: 10, shiftWeekendTo: 'next_business_day' },
        recurrence: { trigger: 'on_schedule', mode: 'create_new', frequency: 'monthly', dayOfMonth: 10 },
        defaultRole: 'seo',
        order: 2
      },
      {
        templateTaskId: 'seo-m-4',
        title: 'Linkbuilding, Citaciones Locales & Autoridad — {{period:MMM YYYY}}',
        description: 'Construcción de enlaces locales, verificación de directorios Tier 1 y menciones de marca.',
        statusId: 'backlog',
        priority: 'media',
        type: 'task',
        estimatedHours: 2.5,
        clientVisible: false,
        dueRule: { type: 'monthly_day', day: 18, shiftWeekendTo: 'next_business_day' },
        recurrence: { trigger: 'on_schedule', mode: 'create_new', frequency: 'monthly', dayOfMonth: 18 },
        defaultRole: 'seo',
        order: 3
      },
      {
        templateTaskId: 'seo-m-5',
        title: 'Entrega de Reporte Mensual de KPIs SEO — {{period:MMM YYYY}}',
        description: 'Informe ejecutivo con tráfico orgánico, llamadas GBP, palabras clave top y próximos pasos.',
        statusId: 'backlog',
        priority: 'alta',
        type: 'milestone',
        estimatedHours: 1.5,
        clientVisible: true,
        dueRule: { type: 'monthly_day', day: 28, shiftWeekendTo: 'next_business_day' },
        dependsOnTemplateTaskIds: ['seo-m-2', 'seo-m-3', 'seo-m-4'],
        recurrence: { trigger: 'on_schedule', mode: 'create_new', frequency: 'monthly', dayOfMonth: 28 },
        defaultRole: 'seo',
        order: 4
      }
    ]
  },

  {
    id: 'tpl_social_content_calendar',
    name: 'Calendario Editorial & Redes Sociales',
    description: 'Flujo creativo de parrilla mensual en vista calendario con estados de aprobación del cliente y campos de canal, formato y link creativo.',
    category: 'ads_social',
    niche: 'ads_social',
    isSystem: true,
    isLegacyDevSync: false,
    defaultView: 'calendar',
    statuses: [
      { id: 'idea_guion', label: 'Idea/Guión', category: 'not_started', color: '#64748b', order: 0 },
      { id: 'copy', label: 'Copy', category: 'active', color: '#8b5cf6', order: 1 },
      { id: 'diseno', label: 'Diseño', category: 'active', color: '#ec4899', order: 2 },
      { id: 'aprobacion_cliente', label: 'Aprobación Cliente', category: 'active', color: '#f59e0b', order: 3 },
      { id: 'programado', label: 'Programado', category: 'active', color: '#06b6d4', order: 4 },
      { id: 'publicado', label: 'Publicado', category: 'done', color: '#10b981', order: 5 }
    ],
    customFields: [
      {
        id: 'canal',
        label: 'Canal',
        type: 'select',
        options: ['Instagram', 'TikTok', 'Facebook', 'LinkedIn', 'YouTube Shorts']
      },
      {
        id: 'formato',
        label: 'Formato',
        type: 'select',
        options: ['Reel / Video Corto', 'Carrusel', 'Post Estático', 'Historia', 'Artículo']
      },
      {
        id: 'link_creativo',
        label: 'Link Creativo',
        type: 'url'
      }
    ],
    tasks: [
      {
        templateTaskId: 'soc-1',
        title: 'Parrilla Mensual & Pilares de Contenido — {{period:MMM YYYY}}',
        description: 'Definir temas, ganchos y calendario editorial mensual alineado a objetivos comerciales.',
        statusId: 'idea_guion',
        priority: 'alta',
        type: 'deliverable',
        estimatedHours: 2.0,
        clientVisible: true,
        dueRule: { type: 'monthly_day', day: 2, shiftWeekendTo: 'next_business_day' },
        recurrence: { trigger: 'on_schedule', mode: 'create_new', frequency: 'monthly', dayOfMonth: 2 },
        customFieldDefaults: { canal: 'Instagram', formato: 'Carrusel' },
        defaultRole: 'social',
        order: 0
      },
      {
        templateTaskId: 'soc-2',
        title: 'Guiones & Copywriting Lote 1 — {{period:MMM YYYY}}',
        description: 'Redacción de copies persuasivos, CTAs y textos en pantalla para las primeras piezas del mes.',
        statusId: 'idea_guion',
        priority: 'alta',
        type: 'content_piece',
        estimatedHours: 3.0,
        clientVisible: false,
        dueRule: { type: 'monthly_day', day: 5, shiftWeekendTo: 'next_business_day' },
        dependsOnTemplateTaskIds: ['soc-1'],
        recurrence: { trigger: 'on_schedule', mode: 'create_new', frequency: 'monthly', dayOfMonth: 5 },
        customFieldDefaults: { canal: 'Instagram', formato: 'Reel / Video Corto' },
        defaultRole: 'social',
        order: 1
      },
      {
        templateTaskId: 'soc-3',
        title: 'Diseño Gráfico & Edición de Reels — {{period:MMM YYYY}}',
        description: 'Producción visual de carruseles, piezas estáticas y edición de video corto.',
        statusId: 'idea_guion',
        priority: 'alta',
        type: 'content_piece',
        estimatedHours: 5.0,
        clientVisible: false,
        dueRule: { type: 'monthly_day', day: 10, shiftWeekendTo: 'next_business_day' },
        dependsOnTemplateTaskIds: ['soc-2'],
        recurrence: { trigger: 'on_schedule', mode: 'create_new', frequency: 'monthly', dayOfMonth: 10 },
        customFieldDefaults: { canal: 'TikTok', formato: 'Reel / Video Corto' },
        defaultRole: 'design',
        order: 2
      },
      {
        templateTaskId: 'soc-4',
        title: 'Aprobación de Parrilla por Cliente & Programación — {{period:MMM YYYY}}',
        description: 'Presentación de lote final al cliente para visto bueno y programación en Meta Business Suite.',
        statusId: 'idea_guion',
        priority: 'urgente',
        type: 'milestone',
        estimatedHours: 1.5,
        clientVisible: true,
        dueRule: { type: 'monthly_day', day: 14, shiftWeekendTo: 'next_business_day' },
        dependsOnTemplateTaskIds: ['soc-3'],
        recurrence: { trigger: 'on_schedule', mode: 'create_new', frequency: 'monthly', dayOfMonth: 14 },
        customFieldDefaults: { canal: 'Instagram', formato: 'Carrusel' },
        defaultRole: 'social',
        order: 3
      }
    ]
  },

  {
    id: 'tpl_paid_media_campaigns',
    name: 'Gestión de Campañas Paid Media (Ads)',
    description: 'Operación de tráfico pago en Meta Ads y Google Ads con pacing semanal los lunes, refresco quincenal de creativos y reporte ROAS mensual.',
    category: 'ads_social',
    niche: 'ads_social',
    isSystem: true,
    isLegacyDevSync: false,
    defaultView: 'board',
    statuses: [
      { id: 'backlog', label: 'Por Hacer', category: 'not_started', color: '#64748b', order: 0 },
      { id: 'en_optimizacion', label: 'En Optimización', category: 'active', color: '#3b82f6', order: 1 },
      { id: 'revision', label: 'En Revisión', category: 'active', color: '#f59e0b', order: 2 },
      { id: 'completado', label: 'Completado', category: 'done', color: '#10b981', order: 3 }
    ],
    customFields: [
      { id: 'plataforma_ads', label: 'Plataforma', type: 'select', options: ['Meta Ads', 'Google Ads', 'TikTok Ads', 'Mixto'] },
      { id: 'roas_objetivo', label: 'ROAS / CPA Objetivo', type: 'text' }
    ],
    tasks: [
      {
        templateTaskId: 'ads-1',
        title: 'Pacing Semanal de Presupuesto, Pujas & CPA',
        description: 'Control semanal los lunes de gasto diario, frecuencia, CTR y reasignación de presupuesto hacia conjuntos ganadores.',
        statusId: 'backlog',
        priority: 'urgente',
        type: 'campaign',
        estimatedHours: 1.5,
        clientVisible: false,
        dueRule: { type: 'weekly_day', dayOfWeek: 1 },
        recurrence: { trigger: 'on_schedule', mode: 'create_new', frequency: 'weekly', dayOfWeek: 1 },
        defaultRole: 'media_buyer',
        order: 0
      },
      {
        templateTaskId: 'ads-2',
        title: 'Refresco Quincenal de Creativos & Audiencias',
        description: 'Renovación de anuncios para combatir fatiga creativa y pruebas A/B de nuevos ángulos/audiencias.',
        statusId: 'backlog',
        priority: 'alta',
        type: 'campaign',
        estimatedHours: 2.5,
        clientVisible: false,
        dueRule: { type: 'monthly_day', day: 15, shiftWeekendTo: 'next_business_day' },
        recurrence: { trigger: 'on_schedule', mode: 'create_new', frequency: 'biweekly', intervalDays: 14 },
        defaultRole: 'media_buyer',
        order: 1
      },
      {
        templateTaskId: 'ads-3',
        title: 'Reporte Mensual de ROAS, Leads & Conversiones — {{period:MMM YYYY}}',
        description: 'Informe ejecutivo de inversión, retorno (ROAS), costo por lead/venta y plan del siguiente mes.',
        statusId: 'backlog',
        priority: 'alta',
        type: 'milestone',
        estimatedHours: 1.5,
        clientVisible: true,
        dueRule: { type: 'monthly_day', day: 28, shiftWeekendTo: 'next_business_day' },
        recurrence: { trigger: 'on_schedule', mode: 'create_new', frequency: 'monthly', dayOfMonth: 28 },
        defaultRole: 'media_buyer',
        order: 2
      }
    ]
  },

  {
    id: 'tpl_accounting_dr_monthly',
    name: 'Iguala Contable & Fiscal Mensual (República Dominicana — DGII)',
    description: 'Calendario tributario y contable mensual de República Dominicana (TSS, IR-3, IR-17, Formatos 606/607/608/609, Anticipo ISR, IT-1 y Cierre Contable) con ajuste automático a días hábiles.',
    category: 'accounting',
    niche: 'accounting',
    country: 'DO',
    isSystem: true,
    isLegacyDevSync: false,
    defaultView: 'list',
    statuses: [
      { id: 'pendiente', label: 'Pendiente', category: 'not_started', color: '#64748b', order: 0 },
      { id: 'en_proceso', label: 'En Proceso', category: 'active', color: '#3b82f6', order: 1 },
      { id: 'revision_socio', label: 'Revisión Socio', category: 'active', color: '#f59e0b', order: 2 },
      { id: 'presentado', label: 'Presentado / Pagado', category: 'done', color: '#10b981', order: 3 }
    ],
    customFields: [
      {
        id: 'formulario_fiscal',
        label: 'Formulario Fiscal',
        type: 'select',
        options: ['TSS', 'IR-3', 'IR-17', '606', '607', '608', '609', 'IT-1', 'ISR', 'EEFF']
      },
      {
        id: 'monto_impuesto',
        label: 'Monto Impuesto',
        type: 'currency'
      },
      {
        id: 'no_autorizacion_dgii',
        label: 'No. Autorización DGII',
        type: 'text'
      }
    ],
    tasks: [
      {
        templateTaskId: 'acc-dr-1',
        title: 'Recolección de Facturas y Estados Bancarios — {{period:MMM YYYY}}',
        description: 'Solicitar al cliente comprobantes fiscales (NCF/e-CF), facturas de compras/ventas y estados bancarios del período.',
        statusId: 'pendiente',
        priority: 'alta',
        type: 'deliverable',
        estimatedHours: 1.5,
        clientVisible: true,
        dueRule: { type: 'monthly_day', day: 3, shiftWeekendTo: 'next_business_day' },
        recurrence: {
          trigger: 'on_schedule',
          mode: 'create_new',
          frequency: 'monthly',
          dayOfMonth: 3,
          shiftWeekendTo: 'next_business_day'
        },
        defaultRole: 'accountant',
        order: 0
      },
      {
        templateTaskId: 'acc-dr-2',
        title: 'Nómina y Pago TSS / SUIR — {{period:MMM YYYY}}',
        description: 'Cálculo de novedades, autoliquidación TSS/SUIR y generación de referencia de pago antes del 3er día hábil.',
        statusId: 'pendiente',
        priority: 'urgente',
        type: 'tax_filing',
        estimatedHours: 2.0,
        clientVisible: false,
        dueRule: { type: 'monthly_nth_business_day', nth: 3 },
        blocksTemplateTaskIds: ['acc-dr-4'],
        recurrence: {
          trigger: 'on_schedule',
          mode: 'create_new',
          frequency: 'monthly',
          nthBusinessDay: 3,
          shiftWeekendTo: 'next_business_day'
        },
        customFieldDefaults: { formulario_fiscal: 'TSS' },
        defaultRole: 'accountant',
        order: 1
      },
      {
        templateTaskId: 'acc-dr-3',
        title: 'Conciliaciones Bancarias y Tarjetas — {{period:MMM YYYY}}',
        description: 'Conciliar cuentas bancarias, tarjetas corporativas y cajas chicas contra registros contables.',
        statusId: 'pendiente',
        priority: 'alta',
        type: 'task',
        estimatedHours: 3.0,
        clientVisible: false,
        dueRule: { type: 'monthly_day', day: 8, shiftWeekendTo: 'next_business_day' },
        dependsOnTemplateTaskIds: ['acc-dr-1'],
        recurrence: {
          trigger: 'on_schedule',
          mode: 'create_new',
          frequency: 'monthly',
          dayOfMonth: 8,
          shiftWeekendTo: 'next_business_day'
        },
        defaultRole: 'accountant',
        order: 2
      },
      {
        templateTaskId: 'acc-dr-4',
        title: 'Declaración y Pago IR-3 e IR-17 — {{period:MMM YYYY}}',
        description: 'Preparar y presentar retenciones de asalariados (IR-3) y otras retenciones/retribuciones (IR-17) ante la DGII.',
        statusId: 'pendiente',
        priority: 'urgente',
        type: 'tax_filing',
        estimatedHours: 1.5,
        clientVisible: false,
        dueRule: { type: 'monthly_day', day: 10, shiftWeekendTo: 'next_business_day' },
        dependsOnTemplateTaskIds: ['acc-dr-2'],
        recurrence: {
          trigger: 'on_schedule',
          mode: 'create_new',
          frequency: 'monthly',
          dayOfMonth: 10,
          shiftWeekendTo: 'next_business_day'
        },
        customFieldDefaults: { formulario_fiscal: 'IR-3' },
        defaultRole: 'accountant',
        order: 3
      },
      {
        templateTaskId: 'acc-dr-5',
        title: 'Envío Formatos DGII 606/607/608/609 — {{period:MMM YYYY}}',
        description: 'Validar y remitir formatos de compras (606), ventas (607), anulaciones (608) y pagos al exterior (609) en Oficina Virtual DGII.',
        statusId: 'pendiente',
        priority: 'urgente',
        type: 'tax_filing',
        estimatedHours: 3.0,
        clientVisible: false,
        dueRule: { type: 'monthly_day', day: 15, shiftWeekendTo: 'next_business_day' },
        dependsOnTemplateTaskIds: ['acc-dr-1', 'acc-dr-3'],
        blocksTemplateTaskIds: ['acc-dr-7'],
        recurrence: {
          trigger: 'on_schedule',
          mode: 'create_new',
          frequency: 'monthly',
          dayOfMonth: 15,
          shiftWeekendTo: 'next_business_day'
        },
        customFieldDefaults: { formulario_fiscal: '606' },
        defaultRole: 'accountant',
        order: 4
      },
      {
        templateTaskId: 'acc-dr-6',
        title: 'Pago Anticipo ISR — {{period:MMM YYYY}}',
        description: 'Verificar cuota mensual de anticipo del Impuesto Sobre la Renta y emitir autorización de pago.',
        statusId: 'pendiente',
        priority: 'alta',
        type: 'tax_filing',
        estimatedHours: 1.0,
        clientVisible: false,
        dueRule: { type: 'monthly_day', day: 15, shiftWeekendTo: 'next_business_day' },
        recurrence: {
          trigger: 'on_schedule',
          mode: 'create_new',
          frequency: 'monthly',
          dayOfMonth: 15,
          shiftWeekendTo: 'next_business_day'
        },
        customFieldDefaults: { formulario_fiscal: 'ISR' },
        defaultRole: 'accountant',
        order: 5
      },
      {
        templateTaskId: 'acc-dr-7',
        title: 'Declaración Jurada IT-1 / ITBIS — {{period:MMM YYYY}}',
        description: 'Cuadrar ITBIS facturado vs adelantado contra 606/607 y presentar formulario IT-1 antes del día 20 (o siguiente día hábil).',
        statusId: 'pendiente',
        priority: 'urgente',
        type: 'tax_filing',
        estimatedHours: 2.0,
        clientVisible: false,
        dueRule: { type: 'monthly_day', day: 20, shiftWeekendTo: 'next_business_day' },
        dependsOnTemplateTaskIds: ['acc-dr-5'],
        recurrence: {
          trigger: 'on_schedule',
          mode: 'create_new',
          frequency: 'monthly',
          dayOfMonth: 20,
          shiftWeekendTo: 'next_business_day'
        },
        customFieldDefaults: { formulario_fiscal: 'IT-1' },
        defaultRole: 'accountant',
        order: 6
      },
      {
        templateTaskId: 'acc-dr-8',
        title: 'Cierre Contable y Estados Financieros — {{period:MMM YYYY}}',
        description: 'Asientos de ajuste, depreciación, provisión fiscal y emisión de Balance General y Estado de Resultados.',
        statusId: 'pendiente',
        priority: 'alta',
        type: 'deliverable',
        estimatedHours: 3.0,
        clientVisible: false,
        dueRule: { type: 'monthly_day', day: 25, shiftWeekendTo: 'next_business_day' },
        dependsOnTemplateTaskIds: ['acc-dr-3', 'acc-dr-4', 'acc-dr-5', 'acc-dr-6', 'acc-dr-7'],
        recurrence: {
          trigger: 'on_schedule',
          mode: 'create_new',
          frequency: 'monthly',
          dayOfMonth: 25,
          shiftWeekendTo: 'next_business_day'
        },
        customFieldDefaults: { formulario_fiscal: 'EEFF' },
        defaultRole: 'accountant',
        order: 7
      },
      {
        templateTaskId: 'acc-dr-9',
        title: 'Entrega Paquete Financiero & Reunión Asesoría — {{period:MMM YYYY}}',
        description: 'Enviar paquete de estados financieros, acuses de impuestos DGII/TSS y realizar sesión mensual de asesoría.',
        statusId: 'pendiente',
        priority: 'media',
        type: 'milestone',
        estimatedHours: 1.0,
        clientVisible: true,
        dueRule: { type: 'monthly_day', day: 28, shiftWeekendTo: 'next_business_day' },
        dependsOnTemplateTaskIds: ['acc-dr-8'],
        recurrence: {
          trigger: 'on_schedule',
          mode: 'create_new',
          frequency: 'monthly',
          dayOfMonth: 28,
          shiftWeekendTo: 'next_business_day'
        },
        defaultRole: 'partner',
        order: 8
      }
    ]
  },

  {
    id: 'tpl_consulting_custom',
    name: 'Proyecto / Consultoría General',
    description: 'Lista inicial flexible para proyectos de consultoría, implementaciones a medida o servicios híbridos.',
    category: 'custom',
    niche: 'custom',
    isSystem: true,
    isLegacyDevSync: false,
    defaultView: 'list',
    statuses: [...DEFAULT_STANDARD_STATUSES],
    customFields: [],
    tasks: [
      {
        templateTaskId: 'cust-1',
        title: 'Kickoff & Levantamiento de Requerimientos',
        description: 'Sesión de arranque con el cliente, validación de objetivos y recopilación de insumos iniciales.',
        statusId: 'backlog',
        priority: 'alta',
        type: 'milestone',
        estimatedHours: 1.5,
        clientVisible: true,
        dueRule: { type: 'relative_days', offsetDays: 2 },
        defaultRole: 'lead',
        order: 0
      },
      {
        templateTaskId: 'cust-2',
        title: 'Plan de Trabajo & Arquitectura de Solución',
        description: 'Definición detallada de entregables, responsables y cronograma.',
        statusId: 'backlog',
        priority: 'alta',
        type: 'deliverable',
        estimatedHours: 2.0,
        clientVisible: true,
        dueRule: { type: 'relative_days', offsetDays: 5 },
        dependsOnTemplateTaskIds: ['cust-1'],
        defaultRole: 'lead',
        order: 1
      },
      {
        templateTaskId: 'cust-3',
        title: 'Ejecución Principal & Implementación',
        description: 'Desarrollo de las actividades operativas principales del alcance contratado.',
        statusId: 'backlog',
        priority: 'alta',
        type: 'task',
        estimatedHours: 8.0,
        clientVisible: false,
        dueRule: { type: 'relative_days', offsetDays: 12 },
        dependsOnTemplateTaskIds: ['cust-2'],
        defaultRole: 'specialist',
        order: 2
      },
      {
        templateTaskId: 'cust-4',
        title: 'Control de Calidad & Revisión del Cliente',
        description: 'Validación interna contra criterios de aceptación y sesión de revisión con el cliente.',
        statusId: 'backlog',
        priority: 'media',
        type: 'task',
        estimatedHours: 2.0,
        clientVisible: true,
        dueRule: { type: 'relative_days', offsetDays: 15 },
        dependsOnTemplateTaskIds: ['cust-3'],
        defaultRole: 'lead',
        order: 3
      },
      {
        templateTaskId: 'cust-5',
        title: 'Entrega Final & Cierre Administrativo',
        description: 'Documentación final, capacitación breve y firma de conformidad.',
        statusId: 'backlog',
        priority: 'media',
        type: 'milestone',
        estimatedHours: 1.5,
        clientVisible: true,
        dueRule: { type: 'relative_days', offsetDays: 18 },
        dependsOnTemplateTaskIds: ['cust-4'],
        defaultRole: 'lead',
        order: 4
      }
    ]
  }
];

function slugifyId(text = '') {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/(^_|_$)/g, '')
    .slice(0, 60);
}

/**
 * Convierte un Playbook en Markdown (del módulo Playbooks & Kaizen) en una plantilla
 * estructurada compatible con el motor de listas y tareas (`work_templates`).
 *
 * @param {object} playbook
 * @returns {object} Plantilla lista para instanciar o guardar en Firestore
 */
export function parsePlaybookMarkdownToTemplate(playbook = {}) {
  const title = playbook?.titulo || playbook?.title || playbook?.name || 'Playbook Operativo';
  const slug = playbook?.slug || slugifyId(title) || 'playbook_custom';
  const markdown = String(playbook?.contenidoMarkdown || playbook?.markdown || '').trim();

  const lines = markdown.split(/\r?\n/);
  const extractedTasks = [];
  let currentSection = '';
  let order = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const h2Match = line.match(/^##\s+(.+)$/);
    if (h2Match) {
      currentSection = h2Match[1].replace(/\*\*/g, '').trim();
      continue;
    }

    const h3Match = line.match(/^###\s+(.+)$/);
    if (h3Match) {
      currentSection = h3Match[1].replace(/\*\*/g, '').trim();
      continue;
    }

    const itemMatch = line.match(/^(?:[-*]\s+\[[ xX]?\]\s+|[-*]\s+|\d+\.\s+)(.+)$/);
    if (itemMatch) {
      const cleanTitle = itemMatch[1].replace(/\*\*/g, '').replace(/`/g, '').trim();
      if (!cleanTitle) continue;
      extractedTasks.push({
        templateTaskId: `${slug}-t-${order + 1}`,
        title: cleanTitle.slice(0, 140),
        description: currentSection ? `Sección: ${currentSection}` : (playbook?.resumen || ''),
        statusId: 'backlog',
        priority: playbook?.obligatorio ? 'alta' : 'media',
        type: 'task',
        estimatedHours: 1.0,
        clientVisible: false,
        order
      });
      order += 1;
    }
  }

  // Fallback si el markdown solo tiene encabezados ## sin viñetas
  if (extractedTasks.length === 0) {
    for (const rawLine of lines) {
      const h2Match = rawLine.trim().match(/^##\s+(.+)$/);
      if (h2Match) {
        const cleanSec = h2Match[1].replace(/\*\*/g, '').trim();
        extractedTasks.push({
          templateTaskId: `${slug}-t-${order + 1}`,
          title: cleanSec.slice(0, 140),
          description: playbook?.resumen || '',
          statusId: 'backlog',
          priority: 'media',
          type: 'task',
          estimatedHours: 1.5,
          clientVisible: false,
          order
        });
        order += 1;
      }
    }
  }

  if (extractedTasks.length === 0) {
    extractedTasks.push({
      templateTaskId: `${slug}-t-1`,
      title: `Ejecutar: ${title}`,
      description: playbook?.resumen || 'Tarea generada desde Playbook.',
      statusId: 'backlog',
      priority: 'media',
      type: 'task',
      estimatedHours: 1.0,
      clientVisible: false,
      order: 0
    });
  }

  return {
    id: `tpl_pb_${slug}`,
    name: title,
    description: playbook?.resumen || `Plantilla generada desde playbook "${title}".`,
    category: playbook?.categoria || 'custom',
    niche: playbook?.categoria || 'custom',
    service: playbook?.servicio || 'General',
    sourcePlaybookSlug: playbook?.slug || slug,
    isSystem: false,
    isLegacyDevSync: false,
    defaultView: 'list',
    statuses: [...DEFAULT_STANDARD_STATUSES],
    customFields: [],
    tasks: extractedTasks
  };
}

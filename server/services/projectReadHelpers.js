/**
 * Helpers de solo lectura para los módulos de Proyectos (Módulo 4) y QA (Módulo 5).
 * Mantienen las definiciones canónicas sincronizadas con CentroDesarrolloPrdModule.jsx
 * y SeoLaunchQaModule.jsx, sin inventar estados ni modificar persistencia.
 */

export const PLAYBOOK_12_FASES = [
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

export const DEFAULT_QA_CHECKLIST_ITEMS = [
  // 1. Analítica, Métricas & Tracking
  { id: 'chk-01-ga4-gtm', numero: 1, categoria: '1. Analítica, Métricas & Tracking', item: 'Google Analytics + GTM', critico: true },
  { id: 'chk-02-search-console', numero: 2, categoria: '1. Analítica, Métricas & Tracking', item: 'Search Console', critico: true },
  { id: 'chk-03-meta-pixel', numero: 3, categoria: '1. Analítica, Métricas & Tracking', item: 'Meta Pixel + eventos', critico: true },
  { id: 'chk-04-hotjar-clarity', numero: 4, categoria: '1. Analítica, Métricas & Tracking', item: 'Hotjar / Clarity', critico: false },

  // 2. SEO On-Page, Indexación & Contenido
  { id: 'chk-05-sitemap', numero: 5, categoria: '2. SEO On-Page, Indexación & Contenido', item: 'Sitemap.xml enviado', critico: true },
  { id: 'chk-06-robots', numero: 6, categoria: '2. SEO On-Page, Indexación & Contenido', item: 'Robots.txt revisado', critico: true },
  { id: 'chk-07-seo-metas', numero: 7, categoria: '2. SEO On-Page, Indexación & Contenido', item: 'SEO: H1, títulos, metas', critico: true },
  { id: 'chk-08-open-graph', numero: 8, categoria: '2. SEO On-Page, Indexación & Contenido', item: 'Imagen Open Graph', critico: false },
  { id: 'chk-09-alt-imagenes', numero: 9, categoria: '2. SEO On-Page, Indexación & Contenido', item: 'Texto alt en imágenes', critico: true },
  { id: 'chk-10-i18n-hreflang', numero: 10, categoria: '2. SEO On-Page, Indexación & Contenido', item: 'Hreflang & Rutas Multilingües i18n', critico: false },

  // 3. SEO Local & Google Business Profile (GBP)
  { id: 'chk-11-gbp-categorias', numero: 11, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Categoría Primaria y Secundarias (GBP)', critico: true },
  { id: 'chk-12-gbp-areas-servicio', numero: 12, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Delimitación de Áreas de Servicio (Service Areas)', critico: true },
  { id: 'chk-13-gbp-catalogo-servicios', numero: 13, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Catálogo de Servicios con Micro-SEO', critico: true },
  { id: 'chk-14-gbp-activos-visuales', numero: 14, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Activos Visuales Safe-Zone para Maps', critico: false },
  { id: 'chk-15-gbp-galeria-antistock', numero: 15, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Galería de Operación Real (Anti-Stock & Geoseñales EXIF)', critico: true },
  { id: 'chk-16-gbp-enlace-utm', numero: 16, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Enlace Web con Atribución UTM y Cita', critico: true },
  { id: 'chk-17-gbp-kit-qr-resenas', numero: 17, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Kit Físico de Reseñas QR & Enlace Directo', critico: true },
  { id: 'chk-18-gbp-post-lanzamiento', numero: 18, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Publicación de Lanzamiento en Google Updates', critico: false },
  { id: 'chk-19-consistencia-nap', numero: 19, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Consistencia NAP (Nombre, Dirección, Teléfono)', critico: true },
  { id: 'chk-20-mapa-embebido-web', numero: 20, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Mapa Embebido Oficial en la Web (Iframe GBP)', critico: true },
  { id: 'chk-21-silos-locales-zonas', numero: 21, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Silos Locales & Landings de Cobertura (/zonas/...)', critico: false },
  { id: 'chk-22-schema-localbusiness-geo', numero: 22, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Schema JSON-LD LocalBusiness & Geo', critico: true },
  { id: 'chk-23-citaciones-locales-tier1', numero: 23, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Citaciones Locales Tier 1 (Apple Maps, Bing, Waze)', critico: false },
  { id: 'chk-24-protocolo-resenas-semanticas', numero: 24, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Protocolo de Reseñas Semánticas & Respuestas (<48h)', critico: false },
  { id: 'chk-25-geo-trust-anchors-ia', numero: 25, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'GEO & Trust Anchors para IA', critico: true },
  { id: 'chk-26-is-agentic-certificacion', numero: 26, categoria: '3. SEO Local & Google Business Profile (GBP)', item: 'Certificación Agéntica de IA (is-agentic.com)', critico: true },

  // 4. Legal, Privacidad & Cumplimiento
  { id: 'chk-27-cookies-banner', numero: 27, categoria: '4. Legal, Privacidad & Cumplimiento', item: 'Banner de cookies', critico: false },
  { id: 'chk-28-terminos-condiciones', numero: 28, categoria: '4. Legal, Privacidad & Cumplimiento', item: 'Términos y condiciones', critico: true },
  { id: 'chk-29-correos-smtp', numero: 29, categoria: '4. Legal, Privacidad & Cumplimiento', item: 'Correos + SMTP', critico: true },
  { id: 'chk-30-datos-fiscales-b2b', numero: 30, categoria: '4. Legal, Privacidad & Cumplimiento', item: 'Datos Fiscales B2B (RNC / DGII / NIT)', critico: true },

  // 5. Seguridad, Infraestructura & Código
  { id: 'chk-31-ssl-https', numero: 31, categoria: '5. Seguridad, Infraestructura & Código', item: 'SSL + HTTPS forzado', critico: true },
  { id: 'chk-32-datos-sesiones', numero: 32, categoria: '5. Seguridad, Infraestructura & Código', item: 'Datos ocultos en sesiones', critico: true },
  { id: 'chk-33-sin-tokens-js', numero: 33, categoria: '5. Seguridad, Infraestructura & Código', item: 'Sin tokens en JS', critico: true },
  { id: 'chk-34-vulnerabilidades', numero: 34, categoria: '5. Seguridad, Infraestructura & Código', item: 'Vulnerabilidades y cabeceras', critico: true },
  { id: 'chk-35-honeypot-antispam', numero: 35, categoria: '5. Seguridad, Infraestructura & Código', item: 'Blindaje Anti-Spam Honeypot en Formularios', critico: true },

  // 6. Rendimiento, UX & Conversión Mobile
  { id: 'chk-36-favicon', numero: 36, categoria: '6. Rendimiento, UX & Conversión Mobile', item: 'Favicon', critico: false },
  { id: 'chk-37-pagina-404', numero: 37, categoria: '6. Rendimiento, UX & Conversión Mobile', item: 'Página 404 propia', critico: false },
  { id: 'chk-38-pagespeed', numero: 38, categoria: '6. Rendimiento, UX & Conversión Mobile', item: 'PageSpeed Insights', critico: true },
  { id: 'chk-39-core-web-vitals', numero: 39, categoria: '6. Rendimiento, UX & Conversión Mobile', item: 'Core Web Vitals', critico: true },
  { id: 'chk-40-optimizar-recursos', numero: 40, categoria: '6. Rendimiento, UX & Conversión Mobile', item: 'Optimizar imágenes y JS', critico: true },
  { id: 'chk-41-test-celulares', numero: 41, categoria: '6. Rendimiento, UX & Conversión Mobile', item: 'Test en celulares reales', critico: true },
  { id: 'chk-42-accesibilidad', numero: 42, categoria: '6. Rendimiento, UX & Conversión Mobile', item: 'Accesibilidad y contraste', critico: false },
  { id: 'chk-43-test-formularios', numero: 43, categoria: '6. Rendimiento, UX & Conversión Mobile', item: 'Test de formularios y cotizador', critico: true },
  { id: 'chk-44-botones-whatsapp', numero: 44, categoria: '6. Rendimiento, UX & Conversión Mobile', item: 'Botones, links, WhatsApp', critico: true },

  // 7. DevOps, Infraestructura & Respaldo
  { id: 'chk-45-dns-configurados', numero: 45, categoria: '7. DevOps, Infraestructura & Respaldo', item: 'DNS configurados', critico: true },
  { id: 'chk-46-backups-automaticos', numero: 46, categoria: '7. DevOps, Infraestructura & Respaldo', item: 'Backups automáticos', critico: true },
  { id: 'chk-47-test-restauracion', numero: 47, categoria: '7. DevOps, Infraestructura & Respaldo', item: 'Test de restauración', critico: false },
  { id: 'chk-48-alertas-caida', numero: 48, categoria: '7. DevOps, Infraestructura & Respaldo', item: 'Alertas de caída', critico: false },
  { id: 'chk-49-monitoreo-errores', numero: 49, categoria: '7. DevOps, Infraestructura & Respaldo', item: 'Monitoreo de errores', critico: true }
];

const LEGACY_QA_ID_ALIASES = {
  // Migración desde protocolo 44 ítems -> 49 ítems
  'chk-20-schema-localbusiness-geo': 'chk-22-schema-localbusiness-geo',
  'chk-21-geo-trust-anchors-ia': 'chk-25-geo-trust-anchors-ia',
  'chk-22-cookies-banner': 'chk-27-cookies-banner',
  'chk-23-terminos-condiciones': 'chk-28-terminos-condiciones',
  'chk-24-correos-smtp': 'chk-29-correos-smtp',
  'chk-25-datos-fiscales-b2b': 'chk-30-datos-fiscales-b2b',
  'chk-26-ssl-https': 'chk-31-ssl-https',
  'chk-27-datos-sesiones': 'chk-32-datos-sesiones',
  'chk-28-sin-tokens-js': 'chk-33-sin-tokens-js',
  'chk-29-vulnerabilidades': 'chk-34-vulnerabilidades',
  'chk-30-honeypot-antispam': 'chk-35-honeypot-antispam',
  'chk-31-favicon': 'chk-36-favicon',
  'chk-32-pagina-404': 'chk-37-pagina-404',
  'chk-33-pagespeed': 'chk-38-pagespeed',
  'chk-34-core-web-vitals': 'chk-39-core-web-vitals',
  'chk-35-optimizar-recursos': 'chk-40-optimizar-recursos',
  'chk-36-test-celulares': 'chk-41-test-celulares',
  'chk-37-accesibilidad': 'chk-42-accesibilidad',
  'chk-38-test-formularios': 'chk-43-test-formularios',
  'chk-39-botones-whatsapp': 'chk-44-botones-whatsapp',
  'chk-40-dns-configurados': 'chk-45-dns-configurados',
  'chk-41-backups-automaticos': 'chk-46-backups-automaticos',
  'chk-42-test-restauracion': 'chk-47-test-restauracion',
  'chk-43-alertas-caida': 'chk-48-alertas-caida',
  'chk-44-monitoreo-errores': 'chk-49-monitoreo-errores',
  // Migración desde protocolo 48 ítems -> 49 ítems (inserción de #26 is-agentic.com)
  'chk-26-cookies-banner': 'chk-27-cookies-banner',
  'chk-27-terminos-condiciones': 'chk-28-terminos-condiciones',
  'chk-28-correos-smtp': 'chk-29-correos-smtp',
  'chk-29-datos-fiscales-b2b': 'chk-30-datos-fiscales-b2b',
  'chk-30-ssl-https': 'chk-31-ssl-https',
  'chk-31-datos-sesiones': 'chk-32-datos-sesiones',
  'chk-32-sin-tokens-js': 'chk-33-sin-tokens-js',
  'chk-33-vulnerabilidades': 'chk-34-vulnerabilidades',
  'chk-34-honeypot-antispam': 'chk-35-honeypot-antispam',
  'chk-35-favicon': 'chk-36-favicon',
  'chk-36-pagina-404': 'chk-37-pagina-404',
  'chk-37-pagespeed': 'chk-38-pagespeed',
  'chk-38-core-web-vitals': 'chk-39-core-web-vitals',
  'chk-39-optimizar-recursos': 'chk-40-optimizar-recursos',
  'chk-40-test-celulares': 'chk-41-test-celulares',
  'chk-41-accesibilidad': 'chk-42-accesibilidad',
  'chk-42-test-formularios': 'chk-43-test-formularios',
  'chk-43-botones-whatsapp': 'chk-44-botones-whatsapp',
  'chk-44-dns-configurados': 'chk-45-dns-configurados',
  'chk-45-backups-automaticos': 'chk-46-backups-automaticos',
  'chk-46-test-restauracion': 'chk-47-test-restauracion',
  'chk-47-alertas-caida': 'chk-48-alertas-caida',
  'chk-48-monitoreo-errores': 'chk-49-monitoreo-errores'
};

const PLACEHOLDER_VAULT_URLS = new Set([
  'https://github.com/goglite-agency/cliente-web-platform',
  'https://goglite-client-staging.web.app',
  'https://www.gruasandreasv.com',
  'https://drive.google.com/drive/folders/goglite-client-assets'
]);

function cleanVaultUrl(url) {
  const trimmed = (url || '').trim();
  if (!trimmed || PLACEHOLDER_VAULT_URLS.has(trimmed)) return '';
  return trimmed;
}

/**
 * Busca un proyecto por id, código, leadId o coincidencia parcial en nombre/empresa.
 */
export function findProjectByIdentifier(proyectos, projectId) {
  if (!projectId || !Array.isArray(proyectos)) return null;
  const key = String(projectId).trim();
  const keyLower = key.toLowerCase();

  return (
    proyectos.find(p => p.id === key || p.codigo === key || p.leadId === key) ||
    proyectos.find(p => {
      const nombre = (p.nombre || '').toLowerCase();
      const empresa = (p.cliente?.empresa || '').toLowerCase();
      return (nombre && nombre.includes(keyLower)) || (empresa && empresa.includes(keyLower));
    }) ||
    null
  );
}

const VALID_COLUMNAS = new Set(['backlog', 'desarrollo', 'staging', 'completado']);

/**
 * Mapea una tarea normalizada de `work_tasks` (con su lista opcional de `work_lists`)
 * a las columnas canónicas heredadas: backlog | desarrollo | staging | completado.
 */
export function mapWorkTaskStatusToColumna(task, list = null) {
  if (!task || typeof task !== 'object') return 'backlog';

  const statuses = Array.isArray(list?.statuses) ? list.statuses : [];
  const statusObj = task.statusId
    ? statuses.find(s => s && s.id === task.statusId)
    : null;

  const rawCategory = String(task.statusCategory || statusObj?.category || '')
    .trim()
    .toLowerCase();
  const rawLabel = String(
    task.statusLabel || statusObj?.label || task.statusId || ''
  )
    .trim()
    .toLowerCase();

  if (rawCategory === 'not_started' || rawCategory === 'backlog') {
    return 'backlog';
  }
  if (rawCategory === 'done' || rawCategory === 'closed' || rawCategory === 'completado') {
    return 'completado';
  }
  if (rawCategory === 'review') {
    return 'staging';
  }
  if (rawCategory === 'active' || rawCategory === 'in_progress') {
    if (
      rawLabel.includes('staging') ||
      rawLabel.includes('qa') ||
      rawLabel.includes('revisión') ||
      rawLabel.includes('revision') ||
      rawLabel.includes('aprobación') ||
      rawLabel.includes('aprobacion') ||
      rawLabel.includes('declarar') ||
      rawLabel.includes('review') ||
      statusObj?.id === 'st_staging' ||
      statusObj?.id === 'st_rev'
    ) {
      return 'staging';
    }
    return 'desarrollo';
  }

  const fallbackCol = String(task.columna || '').trim().toLowerCase();
  if (VALID_COLUMNAS.has(fallbackCol)) return fallbackCol;

  return 'backlog';
}

function mapWorkPriority(task) {
  if (task?.prioridad) return task.prioridad;
  const p = String(task?.priority || '').trim().toLowerCase();
  if (p === 'urgent') return 'urgente';
  if (p === 'high') return 'alta';
  if (p === 'low') return 'baja';
  return 'media';
}

function resolveWorkHours(task, hoursField, minutesField, fallback = 0) {
  if (task?.[hoursField] !== undefined && task?.[hoursField] !== null) {
    return Number(task[hoursField]) || 0;
  }
  if (task?.[minutesField] !== undefined && task?.[minutesField] !== null) {
    return Number(((Number(task[minutesField]) || 0) / 60).toFixed(2));
  }
  return Number(fallback) || 0;
}

/**
 * Calcula un resumen ligero de tareas y progreso para un proyecto a partir de
 * `work_lists` + `work_tasks`, o con fallback transparente a `sprintTasksMap`.
 */
export function computeProjectWorkSummary(
  proj,
  { workLists = null, workTasks = null, sprintTasksMap = null } = {}
) {
  const projId = proj?.id;
  const projLists = Array.isArray(workLists)
    ? workLists.filter(l => l && !l.archived && (!l.proyectoId && !l.projectId ? true : (l.proyectoId === projId || l.projectId === projId)))
    : [];
  const listById = new Map(projLists.map(l => [l.id, l]));

  const rawProjWorkTasks = Array.isArray(workTasks)
    ? workTasks.filter(t => t && !t.archived && !t.deleted && (!t.proyectoId && !t.projectId ? true : (t.proyectoId === projId || t.projectId === projId)))
    : [];

  const topLevelWorkTasks = rawProjWorkTasks.filter(t => !t.parentTaskId);
  const effectiveWorkTasks = topLevelWorkTasks.length > 0 ? topLevelWorkTasks : rawProjWorkTasks;

  if (effectiveWorkTasks.length > 0) {
    const conteoPorColumna = {
      backlog: 0,
      desarrollo: 0,
      staging: 0,
      completado: 0
    };
    let horasEstimadasTotales = 0;
    let horasRegistradasTotales = 0;

    for (const t of effectiveWorkTasks) {
      const col = mapWorkTaskStatusToColumna(t, t.listId ? listById.get(t.listId) : null);
      conteoPorColumna[col] = (conteoPorColumna[col] || 0) + 1;
      horasEstimadasTotales += resolveWorkHours(t, 'horasEstimadas', 'estimatedMinutes', 0);
      horasRegistradasTotales += resolveWorkHours(t, 'horasRegistradas', 'trackedMinutes', 0);
    }

    const totalTasks = effectiveWorkTasks.length;
    const completedTasks = conteoPorColumna.completado;
    const progresoPorcentaje = Math.round((completedTasks / totalTasks) * 100);

    return {
      source: 'work_tasks',
      workListsCount: projLists.length,
      totalTasks,
      completedTasks,
      conteoPorColumna,
      progresoPorcentaje,
      horasEstimadasTotales: Number(horasEstimadasTotales.toFixed(2)),
      horasRegistradasTotales: Number(horasRegistradasTotales.toFixed(2))
    };
  }

  const legacyTasks = sprintTasksMap && projId && Array.isArray(sprintTasksMap[projId])
    ? sprintTasksMap[projId]
    : null;

  if (legacyTasks && legacyTasks.length > 0) {
    const conteoPorColumna = {
      backlog: 0,
      desarrollo: 0,
      staging: 0,
      completado: 0
    };
    let horasEstimadasTotales = 0;
    let horasRegistradasTotales = 0;

    for (const t of legacyTasks) {
      const col = VALID_COLUMNAS.has(t?.columna) ? t.columna : 'backlog';
      conteoPorColumna[col] += 1;
      horasEstimadasTotales += Number(t?.horasEstimadas) || 0;
      horasRegistradasTotales += Number(t?.horasRegistradas) || 0;
    }

    const totalTasks = legacyTasks.length;
    const completedTasks = conteoPorColumna.completado;
    const progresoPorcentaje = Math.round((completedTasks / totalTasks) * 100);

    return {
      source: 'app_state/sprint_tasks_by_project',
      workListsCount: 0,
      totalTasks,
      completedTasks,
      conteoPorColumna,
      progresoPorcentaje,
      horasEstimadasTotales: Number(horasEstimadasTotales.toFixed(2)),
      horasRegistradasTotales: Number(horasRegistradasTotales.toFixed(2))
    };
  }

  return {
    source: 'ninguna',
    workListsCount: projLists.length,
    totalTasks: 0,
    completedTasks: 0,
    conteoPorColumna: { backlog: 0, desarrollo: 0, staging: 0, completado: 0 },
    progresoPorcentaje: 0,
    horasEstimadasTotales: 0,
    horasRegistradasTotales: 0
  };
}

function reconcilePhaseHours(fases, registroHoras) {
  if (!Array.isArray(registroHoras) || registroHoras.length === 0) return fases;
  return fases.map(t => {
    if (t.horasRegistradas > 0 && t.columna !== 'backlog') return t;
    const matched = registroHoras.filter(r => {
      const f = (r.fase || '').toLowerCase();
      const phaseNum = (t.id || '').replace('fase-', '');
      return (
        f.includes(t.id) ||
        f.includes(`fase ${phaseNum}`) ||
        f.includes(`fase-${phaseNum}`) ||
        (t.id === 'fase-1' && (f.includes('fase 1') || f.includes('infraestructura'))) ||
        (t.id === 'fase-2' && (f.includes('fase 2') || f.includes('identidad') || f.includes('arquitectura'))) ||
        (t.id === 'fase-3' && (f.includes('fase 3') || f.includes('diseño') || f.includes('optimización'))) ||
        (t.id === 'fase-4' && (f.includes('fase 4') || f.includes('landing') || f.includes('cotizador')))
      );
    });
    if (matched.length > 0) {
      const sum = matched.reduce((a, b) => a + (Number(b.horas) || 0), 0);
      return {
        ...t,
        horasRegistradas: Math.max(t.horasRegistradas || 0, Number(sum.toFixed(2))),
        columna: t.columna === 'backlog' ? 'completado' : t.columna
      };
    }
    return t;
  });
}

/**
 * Construye el estado de desarrollo completo de un proyecto.
 * Prioriza listas/tareas normalizadas (`work_lists` + `work_tasks`) si existen,
 * manteniendo 100% compatibilidad y fallback con `app_state/sprint_tasks_by_project` y `PLAYBOOK_12_FASES`.
 */
export function buildProjectDevStatus(
  proj,
  { sprintTasksMap = null, prdMap = null, repoVaultMap = null, workLists = null, workTasks = null } = {}
) {
  const projId = proj.id;
  const projectWorkLists = Array.isArray(workLists)
    ? workLists.filter(l => l && !l.archived && (!l.proyectoId && !l.projectId ? true : (l.proyectoId === projId || l.projectId === projId)))
    : [];
  const listById = new Map(projectWorkLists.map(l => [l.id, l]));

  const rawWorkTasks = Array.isArray(workTasks)
    ? workTasks.filter(t => t && !t.archived && !t.deleted && (!t.proyectoId && !t.projectId ? true : (t.proyectoId === projId || t.projectId === projId)))
    : [];
  const topLevelWorkTasks = rawWorkTasks.filter(t => !t.parentTaskId);
  const activeWorkTasks = topLevelWorkTasks.length > 0 ? topLevelWorkTasks : rawWorkTasks;

  const projectSprintRaw = sprintTasksMap && Array.isArray(sprintTasksMap[projId])
    ? sprintTasksMap[projId]
    : null;
  const registroHoras = Array.isArray(proj?.seguimiento?.registroHoras) ? proj.seguimiento.registroHoras : [];

  const usingWorkTasks = activeWorkTasks.length > 0;
  let sprintBoardInicializado = usingWorkTasks || Boolean(projectSprintRaw && projectSprintRaw.length > 0);
  let fuenteTareas = 'playbook_default';
  let fases = [];
  let tareasAdicionales = [];

  if (usingWorkTasks) {
    fuenteTareas = 'work_tasks';
    const hasLegacySyncList = projectWorkLists.some(l => Boolean(l.isLegacyDevSync));
    const hasLegacyPhaseTasks = activeWorkTasks.some(
      t =>
        (Number.isInteger(t.legacyPhaseIndex) && t.legacyPhaseIndex >= 1 && t.legacyPhaseIndex <= 12) ||
        /^fase-(?:[1-9]|1[0-2])$/.test(String(t.legacyTaskId || t.id || ''))
    );

    if (hasLegacySyncList || hasLegacyPhaseTasks) {
      const matchedTaskIds = new Set();
      const byPhaseNum = new Map();
      const byTaskId = new Map();
      for (const t of activeWorkTasks) {
        if (Number.isInteger(t.legacyPhaseIndex)) {
          byPhaseNum.set(t.legacyPhaseIndex, t);
        }
        if (t.legacyTaskId) byTaskId.set(t.legacyTaskId, t);
        if (t.id) byTaskId.set(t.id, t);
      }

      fases = PLAYBOOK_12_FASES.map((official, idx) => {
        const phaseNum = idx + 1;
        const saved = byPhaseNum.get(phaseNum) || byTaskId.get(official.id);
        if (saved?.id) matchedTaskIds.add(saved.id);
        const list = saved?.listId ? listById.get(saved.listId) : null;
        return {
          id: official.id,
          workTaskId: saved?.id || null,
          titulo: saved?.title || saved?.titulo || official.titulo,
          columna: saved ? mapWorkTaskStatusToColumna(saved, list) : official.columna,
          statusId: saved?.statusId || null,
          statusCategory: saved?.statusCategory || null,
          horasEstimadas: resolveWorkHours(saved, 'horasEstimadas', 'estimatedMinutes', official.horasEstimadas),
          horasRegistradas: resolveWorkHours(saved, 'horasRegistradas', 'trackedMinutes', official.horasRegistradas),
          prioridad: saved ? mapWorkPriority(saved) : official.prioridad
        };
      });

      fases = reconcilePhaseHours(fases, registroHoras);

      tareasAdicionales = activeWorkTasks
        .filter(t => !matchedTaskIds.has(t.id))
        .map(t => {
          const list = t.listId ? listById.get(t.listId) : null;
          return {
            id: t.id,
            titulo: t.title || t.titulo || t.id,
            columna: mapWorkTaskStatusToColumna(t, list),
            statusId: t.statusId || null,
            statusCategory: t.statusCategory || null,
            listId: t.listId || null,
            listName: list?.name || null,
            horasEstimadas: resolveWorkHours(t, 'horasEstimadas', 'estimatedMinutes', 0),
            horasRegistradas: resolveWorkHours(t, 'horasRegistradas', 'trackedMinutes', 0),
            prioridad: mapWorkPriority(t)
          };
        });
    } else {
      const sortedTasks = [...activeWorkTasks].sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
      fases = sortedTasks.map(t => {
        const list = t.listId ? listById.get(t.listId) : null;
        return {
          id: t.id,
          titulo: t.title || t.titulo || t.id,
          columna: mapWorkTaskStatusToColumna(t, list),
          statusId: t.statusId || null,
          statusCategory: t.statusCategory || null,
          listId: t.listId || null,
          listName: list?.name || null,
          taskType: t.taskType || 'task',
          dueDate: t.dueDate || null,
          horasEstimadas: resolveWorkHours(t, 'horasEstimadas', 'estimatedMinutes', 0),
          horasRegistradas: resolveWorkHours(t, 'horasRegistradas', 'trackedMinutes', 0),
          prioridad: mapWorkPriority(t)
        };
      });
    }
  } else {
    fuenteTareas = sprintBoardInicializado ? 'app_state/sprint_tasks_by_project' : 'playbook_default';
    const savedById = new Map();
    if (projectSprintRaw) {
      for (const t of projectSprintRaw) {
        if (t && t.id) savedById.set(t.id, t);
      }
    }

    fases = PLAYBOOK_12_FASES.map(official => {
      const saved = savedById.get(official.id);
      return {
        id: official.id,
        titulo: official.titulo,
        columna: saved?.columna || official.columna,
        horasEstimadas: Number(saved?.horasEstimadas ?? official.horasEstimadas) || 0,
        horasRegistradas: Number(saved?.horasRegistradas ?? official.horasRegistradas) || 0,
        prioridad: saved?.prioridad || official.prioridad
      };
    });

    // Auto-reconciliar con seguimiento.registroHoras exactamente como CentroDesarrolloPrdModule.jsx
    fases = reconcilePhaseHours(fases, registroHoras);

    // Tareas adicionales personalizadas (si existen en el tablero fuera de fase-1..fase-12)
    const officialIds = new Set(PLAYBOOK_12_FASES.map(f => f.id));
    tareasAdicionales = projectSprintRaw
      ? projectSprintRaw
          .filter(t => t && t.id && !officialIds.has(t.id))
          .map(t => ({
            id: t.id,
            titulo: t.titulo || t.id,
            columna: t.columna || 'backlog',
            horasEstimadas: Number(t.horasEstimadas) || 0,
            horasRegistradas: Number(t.horasRegistradas) || 0,
            prioridad: t.prioridad || 'media'
          }))
      : [];
  }

  const conteoPorColumna = {
    backlog: 0,
    desarrollo: 0,
    staging: 0,
    completado: 0
  };
  for (const f of fases) {
    if (Object.prototype.hasOwnProperty.call(conteoPorColumna, f.columna)) {
      conteoPorColumna[f.columna] += 1;
    } else {
      conteoPorColumna[f.columna] = (conteoPorColumna[f.columna] || 0) + 1;
    }
  }

  const horasRegistradasTotales = Number(
    fases.reduce((acc, f) => acc + (Number(f.horasRegistradas) || 0), 0).toFixed(2)
  );
  const horasEstimadasTotales = Number(
    fases.reduce((acc, f) => acc + (Number(f.horasEstimadas) || 0), 0).toFixed(2)
  );
  const progresoFasesPorcentaje = fases.length > 0
    ? Math.round((conteoPorColumna.completado / fases.length) * 100)
    : 0;

  // PRD
  const prdInAppState = Boolean(prdMap && prdMap[proj.id] && typeof prdMap[proj.id] === 'object');
  const prdInProjectDoc = Boolean(
    proj.visionYObjetivos ||
    (Array.isArray(proj.modulosYFuncionalidades) && proj.modulosYFuncionalidades.length > 0)
  );
  const existePrd = prdInAppState || prdInProjectDoc;
  const fuentePrd = prdInAppState
    ? 'app_state/prd_by_project'
    : (prdInProjectDoc ? 'proyectos' : 'ninguna');

  // Repositorio y bóveda de URLs
  const boveda = proj.bovedaRepos || proj.repoVault || {};
  const entregables = proj.seguimiento?.entregables || {};
  const mapVault = (repoVaultMap && repoVaultMap[proj.id]) || {};
  const repositorio = {
    githubRepo: cleanVaultUrl(mapVault.githubRepo || boveda.githubRepo || entregables.repositorioUrl),
    stagingUrl: cleanVaultUrl(mapVault.stagingUrl || boveda.stagingUrl || proj.stagingUrl || entregables.demoUrl),
    productionUrl: cleanVaultUrl(mapVault.productionUrl || mapVault.urlProduccion || boveda.productionUrl || boveda.urlProduccion),
    driveAssets: cleanVaultUrl(
      mapVault.driveAssets ||
      boveda.driveAssets ||
      proj.portalConfig?.driveVaultUrl ||
      proj.portalConfig?.enlaceDriveArchivos ||
      proj.onboarding?.driveFolderUrl ||
      entregables.driveEntregables
    ),
    googleStitchUrl: cleanVaultUrl(mapVault.googleStitchUrl || boveda.googleStitchUrl)
  };

  const workListsResumen = projectWorkLists.map(l => {
    const listTasks = activeWorkTasks.filter(t => t.listId === l.id);
    const listDone = listTasks.filter(t => mapWorkTaskStatusToColumna(t, l) === 'completado').length;
    return {
      id: l.id,
      name: l.name,
      serviceCategory: l.serviceCategory || 'custom',
      defaultView: l.defaultView || 'list',
      clientVisible: Boolean(l.clientVisible),
      isLegacyDevSync: Boolean(l.isLegacyDevSync),
      totalTasks: listTasks.length,
      completedTasks: listDone
    };
  });

  return {
    proyecto: {
      id: proj.id,
      codigo: proj.codigo || null,
      nombre: proj.nombre || proj.cliente?.empresa || proj.codigo || proj.id,
      cliente: proj.cliente?.empresa || proj.cliente?.nombre || null,
      leadId: proj.leadId || proj.cliente?.leadId || null,
      presupuestoId: proj.presupuestoId || null,
      estado: proj.estado || 'en_progreso',
      pais: proj.pais || 'SV',
      faseActual: proj.faseActual ?? proj.seguimiento?.faseActual ?? 1,
      progresoRegistrado: proj.seguimiento?.porcentajeAvance ?? progresoFasesPorcentaje
    },
    sprintBoardInicializado,
    fuenteTareas,
    ...(usingWorkTasks ? { workLists: workListsResumen } : {}),
    resumenFases: {
      totalFases: fases.length,
      conteoPorColumna,
      progresoFasesPorcentaje,
      horasEstimadasTotales,
      horasRegistradasTotales
    },
    fases,
    ...(tareasAdicionales.length > 0 ? { tareasAdicionales } : {}),
    existePrd,
    fuentePrd,
    repositorio
  };
}

function extractQaItemState(i) {
  if (!i) return 'PENDIENTE';
  if (i.estado === 'APROBADO' || i.estado === 'PENDIENTE' || i.estado === 'NO_APLICA') {
    return i.estado;
  }
  if (i.noAplica === true) return 'NO_APLICA';
  if (i.completado === true) return 'APROBADO';
  return 'PENDIENTE';
}

/**
 * Construye el estado real del checklist de QA (49 ítems) para un proyecto
 * leyendo los almacenes persistidos por SeoLaunchQaModule.jsx sin inventar datos.
 */
export function buildQaChecklistStatus(proj, { appStateQa = null, filter = 'ALL' } = {}) {
  const projectLaunchQa = proj?.launchQa && Array.isArray(proj.launchQa.items) ? proj.launchQa : null;
  const appStateLaunchQa = appStateQa && Array.isArray(appStateQa.items) ? appStateQa : null;

  let savedData = null;
  let fuenteDatos = 'sin_registro_guardado';

  if (appStateLaunchQa && projectLaunchQa) {
    const appTs = Date.parse(appStateLaunchQa.ultimaActualizacion || '') || 0;
    const projTs = Date.parse(projectLaunchQa.ultimaActualizacion || '') || 0;
    if (appTs >= projTs) {
      savedData = appStateLaunchQa;
      fuenteDatos = `app_state/launch_qa_${proj.id}`;
    } else {
      savedData = projectLaunchQa;
      fuenteDatos = `proyectos/${proj.id}.launchQa`;
    }
  } else if (appStateLaunchQa) {
    savedData = appStateLaunchQa;
    fuenteDatos = `app_state/launch_qa_${proj.id}`;
  } else if (projectLaunchQa) {
    savedData = projectLaunchQa;
    fuenteDatos = `proyectos/${proj.id}.launchQa`;
  }

  const persistenciaEncontrada = Boolean(savedData);
  const savedMap = new Map();

  if (savedData && Array.isArray(savedData.items)) {
    for (const i of savedData.items) {
      const st = extractQaItemState(i);
      if (i.id) {
        savedMap.set(i.id, st);
        if (LEGACY_QA_ID_ALIASES[i.id]) {
          savedMap.set(LEGACY_QA_ID_ALIASES[i.id], st);
        }
      } else if (i.numero) {
        savedMap.set(Number(i.numero), st);
      }
      if (i.item) savedMap.set(i.item.toLowerCase().trim(), st);
    }
  }

  const allItems = DEFAULT_QA_CHECKLIST_ITEMS.map(item => {
    let estado = 'PENDIENTE';
    let registrado = false;

    if (persistenciaEncontrada) {
      if (savedMap.has(item.id)) {
        estado = savedMap.get(item.id);
        registrado = true;
      } else if (savedMap.has(item.numero)) {
        estado = savedMap.get(item.numero);
        registrado = true;
      } else {
        const itemLower = item.item.toLowerCase().trim();
        for (const [key, val] of savedMap.entries()) {
          if (typeof key === 'string' && (key.includes(itemLower) || itemLower.includes(key))) {
            estado = val;
            registrado = true;
            break;
          }
        }
      }
    }

    return {
      id: item.id,
      numero: item.numero,
      categoria: item.categoria,
      item: item.item,
      critico: item.critico,
      estado,
      completado: estado === 'APROBADO',
      registrado
    };
  });

  const totalItems = allItems.length;
  const noAplica = allItems.filter(i => i.estado === 'NO_APLICA').length;
  const evaluables = totalItems - noAplica;
  const aprobados = allItems.filter(i => i.estado === 'APROBADO').length;
  const pendientes = evaluables - aprobados;

  const criticosEvaluables = allItems.filter(i => i.critico && i.estado !== 'NO_APLICA');
  const criticosAprobados = criticosEvaluables.filter(i => i.estado === 'APROBADO').length;
  const criticosPendientes = criticosEvaluables.length - criticosAprobados;

  const scoreSalud = evaluables > 0 ? Math.round((aprobados / evaluables) * 100) : 100;
  const aprobadoParaLanzamiento =
    persistenciaEncontrada &&
    evaluables > 0 &&
    (aprobados === evaluables || (scoreSalud >= 90 && criticosPendientes === 0));

  const normalizedFilter = String(filter || 'ALL').toUpperCase();
  const itemsFiltrados = allItems.filter(i => {
    if (normalizedFilter === 'APROBADO') return i.estado === 'APROBADO';
    if (normalizedFilter === 'PENDIENTE') return i.estado === 'PENDIENTE';
    if (normalizedFilter === 'NO_APLICA') return i.estado === 'NO_APLICA';
    if (normalizedFilter === 'CRITICOS') return i.critico && i.estado !== 'NO_APLICA';
    return true;
  });

  return {
    proyectoId: proj.id,
    proyectoNombre: proj.nombre || proj.cliente?.empresa || proj.codigo || proj.id,
    persistenciaEncontrada,
    fuenteDatos,
    urlAuditada: savedData?.url || proj.bovedaRepos?.urlProduccion || proj.bovedaRepos?.stagingUrl || null,
    ultimaActualizacion: savedData?.ultimaActualizacion || null,
    resumen: {
      totalItems,
      evaluables,
      aprobados,
      pendientes,
      noAplica,
      criticosTotal: criticosEvaluables.length,
      criticosAprobados,
      criticosPendientes,
      scoreSalud,
      aprobadoParaLanzamiento
    },
    filtroAplicado: normalizedFilter,
    itemsRetornados: itemsFiltrados.length,
    items: itemsFiltrados
  };
}

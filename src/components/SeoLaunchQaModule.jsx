import React, { useState, useEffect, useMemo } from 'react';
import apiClient from '../services/apiClient';
import { getAppStateCloud, saveAppStateCloud, saveProyectoCloud, getProyectosCloud, getPresupuestosCloud, isExcludedProyecto } from '../services/firestoreSyncService';
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Printer,
  Check,
  RotateCcw,
  Globe,
  Zap,
  Lock,
  Smartphone,
  Search,
  Share2,
  FileText,
  MapPin,
  Sparkles,
  Award,
  Filter,
  BarChart3,
  HardDrive,
  Activity,
  Server,
  Layers,
  CheckSquare,
  Square,
  MinusCircle,
  Ban
} from 'lucide-react';
import { DEFAULT_AGENCY_BRANDING, getAgencyContactForCountry } from '../constants/defaultAgencyBranding';

/**
 * PROTOCOLO MAESTRO DE 49 CHEQUEOS DE PRE-ENTREGA, CONTROL DE CALIDAD Y SEO LOCAL RANK & RENT
 * Auditoría rigurosa y obligatoria de la agencia antes de liberar cualquier sitio web a un cliente.
 * Integra las 12 Fases de Construcción: SEO On-Page, SEO Local Rank & Rent, Google Business Profile (GBP), Silos por Municipio, Citaciones Tier 1, Presencia IA (GEO) & Certificación Agéntica (is-agentic.com), i18n, Seguridad y Conversión.
 */
export const DEFAULT_CHECKLIST_ITEMS = [
  // 1. Analítica, Métricas & Tracking
  {
    id: 'chk-01-ga4-gtm',
    numero: 1,
    categoria: '1. Analítica, Métricas & Tracking',
    item: 'Google Analytics + GTM',
    descripcion: 'Etiqueta de Google Analytics 4 (GA4) y contenedor de Google Tag Manager instalados en <head> y <body> con medición de eventos mejorada activa.',
    critico: true,
    toolType: 'analytics'
  },
  {
    id: 'chk-02-search-console',
    numero: 2,
    categoria: '1. Analítica, Métricas & Tracking',
    item: 'Search Console',
    descripcion: 'Propiedad de Google Search Console vinculada y verificada para monitorear rastreo, impresiones, clics orgánicos y consultas de búsqueda.',
    critico: true,
    toolType: 'search_console'
  },
  {
    id: 'chk-03-meta-pixel',
    numero: 3,
    categoria: '1. Analítica, Métricas & Tracking',
    item: 'Meta Pixel + eventos',
    descripcion: 'Pixel de Meta (Facebook/Instagram) instalado disparando eventos estándar (Lead, Contact, ViewContent) al pulsar en WhatsApp o llamada.',
    critico: true,
    toolType: 'meta_pixel'
  },
  {
    id: 'chk-04-hotjar-clarity',
    numero: 4,
    categoria: '1. Analítica, Métricas & Tracking',
    item: 'Hotjar / Clarity',
    descripcion: 'Herramienta de mapas de calor y grabaciones anónimas de sesión (Microsoft Clarity o Hotjar) activa para auditar fricción y comportamiento real.',
    critico: false,
    toolType: 'clarity'
  },

  // 2. SEO On-Page, Indexación & Contenido
  {
    id: 'chk-05-sitemap',
    numero: 5,
    categoria: '2. SEO On-Page, Indexación & Contenido',
    item: 'Sitemap.xml enviado',
    descripcion: 'Archivo /sitemap.xml generado con URLs canónicas, codificación UTF-8 y enviado formalmente a Search Console para indexación rápida.',
    critico: true,
    toolType: 'sitemap'
  },
  {
    id: 'chk-06-robots',
    numero: 6,
    categoria: '2. SEO On-Page, Indexación & Contenido',
    item: 'Robots.txt revisado',
    descripcion: 'Archivo /robots.txt configurado en la raíz sin bloqueos involuntarios a Googlebot, permitiendo el rastreo de bots de IA y enlazando al sitemap.',
    critico: true,
    toolType: 'robots'
  },
  {
    id: 'chk-07-seo-metas',
    numero: 7,
    categoria: '2. SEO On-Page, Indexación & Contenido',
    item: 'SEO: H1, títulos, metas',
    descripcion: 'Estructura semántica con un único H1 descriptivo por página, Meta Titles (< 60 caracteres) y Meta Descriptions persuasivas con keywords locales.',
    critico: true,
    toolType: 'serp_preview'
  },
  {
    id: 'chk-08-open-graph',
    numero: 8,
    categoria: '2. SEO On-Page, Indexación & Contenido',
    item: 'Imagen Open Graph',
    descripcion: 'Etiquetas Open Graph (og:title, og:description, og:image 1200x630px) y Twitter Cards configuradas para vista previa atractiva en WhatsApp y redes.',
    critico: false,
    toolType: 'open_graph'
  },
  {
    id: 'chk-09-alt-imagenes',
    numero: 9,
    categoria: '2. SEO On-Page, Indexación & Contenido',
    item: 'Texto alt en imágenes',
    descripcion: 'Atributos "alt" descriptivos y semánticos en el 100% de las imágenes para accesibilidad (lectores de pantalla) y posicionamiento en Google Imágenes.',
    critico: true,
    toolType: null
  },
  {
    id: 'chk-10-i18n-hreflang',
    numero: 10,
    categoria: '2. SEO On-Page, Indexación & Contenido',
    item: 'Hreflang & Rutas Multilingües i18n',
    descripcion: 'Arquitectura multilingüe internacional con rutas espejo (/ y /en/), etiquetas hreflang y canónicas cruzadas para captar clientes en español e inglés sin contenido duplicado.',
    critico: false,
    toolType: null
  },

  // 3. SEO Local & Google Business Profile (GBP)
  {
    id: 'chk-11-gbp-categorias',
    numero: 11,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Categoría Primaria y Secundarias (GBP)',
    descripcion: 'Categoría principal coincidente con la búsqueda transaccional de mayor volumen e intención comercial, y 2 a 4 categorías secundarias estratégicas sin canibalización.',
    critico: true,
    toolType: 'google_maps'
  },
  {
    id: 'chk-12-gbp-areas-servicio',
    numero: 12,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Delimitación de Áreas de Servicio (Service Areas)',
    descripcion: 'Definición de todas las zonas de cobertura geográfica específicas (ciudades, aeropuertos, provincias, corredores o puertos) donde opera la empresa, evitando radios genéricos.',
    critico: true,
    toolType: 'google_maps'
  },
  {
    id: 'chk-13-gbp-catalogo-servicios',
    numero: 13,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Catálogo de Servicios con Micro-SEO',
    descripcion: 'Cada servicio ofrecido cuenta con su ficha en el catálogo de Google: nombre exacto, precio base/referencial y micro-descripción (150–250 caracteres) rica en keywords locales.',
    critico: true,
    toolType: 'google_maps'
  },
  {
    id: 'chk-14-gbp-activos-visuales',
    numero: 14,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Activos Visuales Safe-Zone para Maps',
    descripcion: 'Logotipo en formato cuadrado 1:1 (mínimo 800x800px) con margen de seguridad circular para el avatar de Maps, y foto de portada en ratio 16:9 (1200x675px) optimizada para desktop y móvil.',
    critico: false,
    toolType: null
  },
  {
    id: 'chk-15-gbp-galeria-antistock',
    numero: 15,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Galería de Operación Real (Anti-Stock & Geoseñales EXIF)',
    descripcion: 'Al menos 6 a 10 fotografías reales de alta calidad (flota/vehículos, choferes o personal con uniforme, oficinas o puntos de servicio) con metadatos EXIF geolocalizados en la zona operativa, sin marcas de agua ni fotos de stock genéricas.',
    critico: true,
    toolType: null
  },
  {
    id: 'chk-16-gbp-enlace-utm',
    numero: 16,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Enlace Web con Atribución UTM y Cita',
    descripcion: 'Enlace web con parámetros UTM (?utm_source=google_business&utm_medium=organic&utm_campaign=local_pack) para auditar visitas en Analytics, y botón de contacto apuntando al canal de conversión.',
    critico: true,
    toolType: 'analytics'
  },
  {
    id: 'chk-17-gbp-kit-qr-resenas',
    numero: 17,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Kit Físico de Reseñas QR & Enlace Directo',
    descripcion: 'Enlace directo a reseñas (writereview / g.page/r/.../review), generación de código QR vectorial en alta resolución y plantilla imprimible para respaldo de asientos, mostrador o tarjeta física.',
    critico: true,
    toolType: 'google_reviews'
  },
  {
    id: 'chk-18-gbp-post-lanzamiento',
    numero: 18,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Publicación de Lanzamiento en Google Updates',
    descripcion: 'Primera actualización o publicación activa en la pestaña de novedades del perfil anunciando la web oficial, servicios principales y llamado a la acción ("Llamar ahora" o "Reservar").',
    critico: false,
    toolType: 'google_maps'
  },
  {
    id: 'chk-19-consistencia-nap',
    numero: 19,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Consistencia NAP (Nombre, Dirección, Teléfono)',
    descripcion: 'Datos NAP (Name, Address, Phone) 100% idénticos con prefijo local en footer, página de contacto, schema markup y directorios para máxima autoridad en el pack local.',
    critico: true,
    toolType: null
  },
  {
    id: 'chk-20-mapa-embebido-web',
    numero: 20,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Mapa Embebido Oficial en la Web (Iframe GBP)',
    descripcion: 'Inserción del iframe oficial de Google Maps apuntando exactamente a la ficha verificada de GBP en /contacto o footer, transmitiendo geoseñales de entidad y facilitando navegación GPS directa.',
    critico: true,
    toolType: 'google_maps'
  },
  {
    id: 'chk-21-silos-locales-zonas',
    numero: 21,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Silos Locales & Landings de Cobertura (/zonas/...)',
    descripcion: 'Estructura de URLs hijas transaccionales (/zonas/[municipio]/) con contenido único local (precios orientativos, tiempos de respuesta, ordenanzas) y bloque visible de localidades cubiertas.',
    critico: false,
    toolType: null
  },
  {
    id: 'chk-22-schema-localbusiness-geo',
    numero: 22,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Schema JSON-LD LocalBusiness & Geo',
    descripcion: 'Datos estructurados Schema.org tipo LocalBusiness/ProfessionalService con GeoCoordinates (lat/long), área servida (areaServed), catálogo de servicios (hasOfferCatalog), horario y teléfono.',
    critico: true,
    toolType: 'rich_results'
  },
  {
    id: 'chk-23-citaciones-locales-tier1',
    numero: 23,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Citaciones Locales Tier 1 (Apple Maps, Bing, Waze)',
    descripcion: 'Registro con NAP idéntico canónico en las principales plataformas de geolocalización y directorios de máxima autoridad (Apple Maps, Bing Places, Waze, Páginas Amarillas) para consolidar la autoridad territorial.',
    critico: false,
    toolType: 'bing_places'
  },
  {
    id: 'chk-24-protocolo-resenas-semanticas',
    numero: 24,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Protocolo de Reseñas Semánticas & Respuestas (<48h)',
    descripcion: 'Plantilla y guion entregados al cliente para solicitar reseñas con estructura semántica [Servicio] + [Personal] + [Municipio], y política de respuesta activa en < 24-48 horas reforzando keywords locales.',
    critico: false,
    toolType: 'google_reviews'
  },
  {
    id: 'chk-25-geo-trust-anchors-ia',
    numero: 25,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'GEO & Trust Anchors para IA',
    descripcion: 'Optimización para motores de respuesta de IA (ChatGPT, Perplexity, Gemini) con 3 anclas de confianza (/about, /contact, /privacy >500 chars), perfil del fundador y citas factuales.',
    critico: true,
    toolType: null
  },
  {
    id: 'chk-26-is-agentic-certificacion',
    numero: 26,
    categoria: '3. SEO Local & Google Business Profile (GBP)',
    item: 'Certificación Agéntica de IA (is-agentic.com)',
    descripcion: 'Certificación y auditoría de preparación agéntica en is-agentic.com (score ≥ 75/100): archivo /llms.txt válido con sección when-to-use y enlaces Markdown, jerarquía secuencial H1–H3 sin saltos, anclas /about /contact /privacy >500 chars y 3/3 en Navegación con Agentes de PageSpeed Insights.',
    critico: true,
    toolType: 'is_agentic'
  },

  // 4. Legal, Privacidad & Cumplimiento
  {
    id: 'chk-27-cookies-banner',
    numero: 27,
    categoria: '4. Legal, Privacidad & Cumplimiento',
    item: 'Banner de cookies',
    descripcion: 'Aviso de consentimiento de cookies conforme a normativas de privacidad que permite al usuario aceptar o configurar cookies analíticas.',
    critico: false,
    toolType: null
  },
  {
    id: 'chk-28-terminos-condiciones',
    numero: 28,
    categoria: '4. Legal, Privacidad & Cumplimiento',
    item: 'Términos y condiciones',
    descripcion: 'Páginas legales públicas enlazadas en el footer: Términos & Condiciones de Uso y Política de Privacidad y Protección de Datos Personales.',
    critico: true,
    toolType: null
  },
  {
    id: 'chk-29-correos-smtp',
    numero: 29,
    categoria: '4. Legal, Privacidad & Cumplimiento',
    item: 'Correos + SMTP',
    descripcion: 'Servicio de correo transaccional (SMTP/Resend/SendGrid) con registros SPF, DKIM y DMARC validados para que las alertas del formulario no caigan en spam.',
    critico: true,
    toolType: null
  },
  {
    id: 'chk-30-datos-fiscales-b2b',
    numero: 30,
    categoria: '4. Legal, Privacidad & Cumplimiento',
    item: 'Datos Fiscales B2B (RNC / DGII / NIT)',
    descripcion: 'Identificación tributaria corporativa (RNC/DGII en Rep. Dominicana o NIT/NRC en El Salvador) visible en el footer o contacto para clientes que requieran factura fiscal.',
    critico: true,
    toolType: null
  },

  // 5. Seguridad, Infraestructura & Código
  {
    id: 'chk-31-ssl-https',
    numero: 31,
    categoria: '5. Seguridad, Infraestructura & Código',
    item: 'SSL + HTTPS forzado',
    descripcion: 'Certificado SSL TLS 1.3 activo con candado verde, redirección forzada de HTTP a HTTPS y sin advertencias de contenido mixto (Mixed Content).',
    critico: true,
    toolType: 'ssl'
  },
  {
    id: 'chk-32-datos-sesiones',
    numero: 32,
    categoria: '5. Seguridad, Infraestructura & Código',
    item: 'Datos ocultos en sesiones',
    descripcion: 'Verificación de que no se almacenen datos confidenciales, contraseñas ni números de tarjeta en texto plano en localStorage, sessionStorage o cookies.',
    critico: true,
    toolType: null
  },
  {
    id: 'chk-33-sin-tokens-js',
    numero: 33,
    categoria: '5. Seguridad, Infraestructura & Código',
    item: 'Sin tokens en JS',
    descripcion: 'Inspección de bundles JavaScript para asegurar que no contengan API Keys maestras, tokens de GitHub, credenciales de base de datos ni secretos de pago.',
    critico: true,
    toolType: null
  },
  {
    id: 'chk-34-vulnerabilidades',
    numero: 34,
    categoria: '5. Seguridad, Infraestructura & Código',
    item: 'Vulnerabilidades y cabeceras',
    descripcion: 'Auditoría de cabeceras de seguridad HTTP (X-Content-Type-Options, X-Frame-Options, Referrer-Policy, HSTS) y dependencias frontend sin exploits conocidos.',
    critico: true,
    toolType: 'security_headers'
  },
  {
    id: 'chk-35-honeypot-antispam',
    numero: 35,
    categoria: '5. Seguridad, Infraestructura & Código',
    item: 'Blindaje Anti-Spam Honeypot en Formularios',
    descripcion: 'Trampa invisible honeypot (_hp_security_check o campo oculto con CSS) en el 100% de los formularios para neutralizar bots sin mermar la conversión con captchas tediosos.',
    critico: true,
    toolType: null
  },

  // 6. Rendimiento, UX & Conversión Mobile
  {
    id: 'chk-36-favicon',
    numero: 36,
    categoria: '6. Rendimiento, UX & Conversión Mobile',
    item: 'Favicon',
    descripcion: 'Icono de pestaña /favicon.ico, PNG en alta resolución (192x192 y 512x512) y apple-touch-icon para accesos directos en iOS y Android.',
    critico: false,
    toolType: null
  },
  {
    id: 'chk-37-pagina-404',
    numero: 37,
    categoria: '6. Rendimiento, UX & Conversión Mobile',
    item: 'Página 404 propia',
    descripcion: 'Página de error 404 personalizada con diseño corporativo, mensaje empático y botón visible para volver al inicio sin perder al usuario.',
    critico: false,
    toolType: 'page_404'
  },
  {
    id: 'chk-38-pagespeed',
    numero: 38,
    categoria: '6. Rendimiento, UX & Conversión Mobile',
    item: 'PageSpeed Insights',
    descripcion: 'Prueba en Google PageSpeed Insights con calificación móvil ≥ 85-90 puntos, garantizando fluidez y aprobación del algoritmo de Google.',
    critico: true,
    toolType: 'pagespeed'
  },
  {
    id: 'chk-39-core-web-vitals',
    numero: 39,
    categoria: '6. Rendimiento, UX & Conversión Mobile',
    item: 'Core Web Vitals',
    descripcion: 'Métricas de experiencia en rango verde: LCP (renderizado principal) < 2.5s, CLS (estabilidad visual) < 0.1 e INP/FID (interactividad) < 100ms.',
    critico: true,
    toolType: 'pagespeed'
  },
  {
    id: 'chk-40-optimizar-recursos',
    numero: 40,
    categoria: '6. Rendimiento, UX & Conversión Mobile',
    item: 'Optimizar imágenes y JS',
    descripcion: 'Imágenes comprimidas en formatos WebP/AVIF con dimensiones fijas; JavaScript minificado y scripts no esenciales diferidos con defer o async.',
    critico: true,
    toolType: null
  },
  {
    id: 'chk-41-test-celulares',
    numero: 41,
    categoria: '6. Rendimiento, UX & Conversión Mobile',
    item: 'Test en celulares reales',
    descripcion: 'Prueba física en dispositivos móviles reales (iPhone y Android) verificando que no existan barras de scroll horizontal ni tipografías ilegibles.',
    critico: true,
    toolType: null
  },
  {
    id: 'chk-42-accesibilidad',
    numero: 42,
    categoria: '6. Rendimiento, UX & Conversión Mobile',
    item: 'Accesibilidad y contraste',
    descripcion: 'Contraste cromático de textos superior a 4.5:1 (norma WCAG AA), navegación clara por teclado y áreas táctiles de botones superiores a 44x44px.',
    critico: false,
    toolType: 'contrast_checker'
  },
  {
    id: 'chk-43-test-formularios',
    numero: 43,
    categoria: '6. Rendimiento, UX & Conversión Mobile',
    item: 'Test de formularios y cotizador',
    descripcion: 'Prueba de envío completa de todos los formularios de contacto y del Cotizador Dinámico a WhatsApp, validando validaciones requeridas y evento de conversión.',
    critico: true,
    toolType: null
  },
  {
    id: 'chk-44-botones-whatsapp',
    numero: 44,
    categoria: '6. Rendimiento, UX & Conversión Mobile',
    item: 'Botones, links, WhatsApp',
    descripcion: 'Verificación de que ningún botón o enlace esté roto (cero 404). Botón de WhatsApp abre la app con mensaje comercial predefinido y enlace tel: funcional.',
    critico: true,
    toolType: null
  },

  // 7. DevOps, Infraestructura & Respaldo
  {
    id: 'chk-45-dns-configurados',
    numero: 45,
    categoria: '7. DevOps, Infraestructura & Respaldo',
    item: 'DNS configurados',
    descripcion: 'Registros DNS A, CNAME, www y verificación de propagación global completada; dominio principal y www apuntan al mismo servidor sin bucles.',
    critico: true,
    toolType: 'dns_checker'
  },
  {
    id: 'chk-46-backups-automaticos',
    numero: 46,
    categoria: '7. DevOps, Infraestructura & Respaldo',
    item: 'Backups automáticos',
    descripcion: 'Sistema de respaldo periódico automatizado del repositorio de código, archivos multimedia y base de datos con retención mínima de 30 días.',
    critico: true,
    toolType: null
  },
  {
    id: 'chk-47-test-restauracion',
    numero: 47,
    categoria: '7. DevOps, Infraestructura & Respaldo',
    item: 'Test de restauración',
    descripcion: 'Procedimiento de restauración de respaldo probado y documentado para garantizar que la web puede recuperarse en menos de 1 hora ante un fallo.',
    critico: false,
    toolType: null
  },
  {
    id: 'chk-48-alertas-caida',
    numero: 48,
    categoria: '7. DevOps, Infraestructura & Respaldo',
    item: 'Alertas de caída',
    descripcion: 'Servicio de monitoreo de disponibilidad 24/7 (Uptime Robot o Pingdom) configurado con chequeos cada 5 minutos y alertas por correo o WhatsApp.',
    critico: false,
    toolType: 'uptime_monitor'
  },
  {
    id: 'chk-49-monitoreo-errores',
    numero: 49,
    categoria: '7. DevOps, Infraestructura & Respaldo',
    item: 'Monitoreo de errores',
    descripcion: 'Rastreador de excepciones en producción activo o consola de desarrollador limpia de errores JS que puedan interrumpir la experiencia del visitante.',
    critico: true,
    toolType: null
  }
];

export const QA_CATEGORIES = [
  '1. Analítica, Métricas & Tracking',
  '2. SEO On-Page, Indexación & Contenido',
  '3. SEO Local & Google Business Profile (GBP)',
  '4. Legal, Privacidad & Cumplimiento',
  '5. Seguridad, Infraestructura & Código',
  '6. Rendimiento, UX & Conversión Mobile',
  '7. DevOps, Infraestructura & Respaldo'
];

const getProjectDisplayName = (proj) => {
  if (!proj) return 'Cliente';
  const rawName =
    proj.cliente?.empresa ||
    proj.onboarding?.datos?.nombreComercial ||
    proj.nombre ||
    proj.empresa ||
    proj.cliente?.nombre ||
    '';
  return String(rawName).trim() || 'Cliente';
};

const getProjectCompanyShortName = (proj) => {
  const full = getProjectDisplayName(proj);
  const cleaned = full.split(/\s[—–-]\s/)[0]?.trim();
  return cleaned || full;
};

const getProjectCode = (proj) => {
  if (!proj) return '';
  return String(proj.codigo || proj.presupuestoCodigo || '').trim();
};

const getProjectOptionLabel = (proj) => {
  const code = getProjectCode(proj);
  const name = getProjectDisplayName(proj);
  return code ? `${code} · ${name}` : name;
};

export default function SeoLaunchQaModule({ selectedCountry = 'SV' }) {
  const [proyectos, setProyectos] = useState([]);
  const [selectedProyectoId, setSelectedProyectoId] = useState('');
  const [siteUrl, setSiteUrl] = useState('');
  const [checklist, setChecklist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'PENDING' | 'DONE' | 'CRITICAL'
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadProyectosAndChecklist();
  }, [selectedCountry]);

  const loadProyectosAndChecklist = async () => {
    try {
      setLoading(true);

      const filterValidProjects = (rawList) => {
        return (rawList || []).filter(p => {
          if (!p) return false;
          if (p.deleted === true || p.isDemo === true || p.estado === 'eliminado' || p.hidden === true) return false;
          const emp = p.cliente?.empresa || p.cliente?.nombre || p.nombre || p.onboarding?.datos?.nombreComercial;
          return !isExcludedProyecto(emp, p.id, p.codigo, p.presupuestoId, p.presupuestoCodigo);
        });
      };

      const [cloudProjs, cloudProps] = await Promise.all([
        getProyectosCloud().catch(() => []),
        getPresupuestosCloud().catch(() => [])
      ]);

      let list = filterValidProjects(cloudProjs);

      try {
        const res = await apiClient.get('/api/proyectos');
        const cType = res.headers.get('content-type') || '';
        if (res.ok && cType.includes('application/json')) {
          const apiList = await res.json();
          if (Array.isArray(apiList) && apiList.length > 0) {
            const validApi = filterValidProjects(apiList);
            if (validApi.length > 0) {
              list = validApi;
            }
          }
        }
      } catch (err) {
        console.warn('Cargando proyectos desde almacenamiento local:', err);
      }

      // Enriquecer proyectos que no tengan datos de cliente/código usando su presupuesto vinculado
      if (Array.isArray(cloudProps) && cloudProps.length > 0) {
        list = list.map((p) => {
          if (p.cliente?.empresa && (p.codigo || p.presupuestoCodigo)) return p;
          const matchedProp = cloudProps.find(
            (pr) =>
              (p.presupuestoId && pr.id === p.presupuestoId) ||
              (p.presupuestoCodigo && pr.codigo === p.presupuestoCodigo) ||
              (p.leadId && pr.leadId === p.leadId) ||
              pr.leadId === p.id ||
              pr.id === p.id ||
              (p.nombre &&
                pr.cliente?.empresa &&
                p.nombre.toLowerCase().includes(pr.cliente.empresa.toLowerCase()))
          );
          if (!matchedProp) return p;
          return {
            ...p,
            codigo: p.codigo || matchedProp.codigo,
            presupuestoId: p.presupuestoId || matchedProp.id,
            presupuestoCodigo: p.presupuestoCodigo || matchedProp.codigo,
            pais: p.pais || matchedProp.pais,
            cliente: p.cliente?.empresa
              ? p.cliente
              : matchedProp.cliente
                ? { ...matchedProp.cliente, ...(p.cliente || {}) }
                : p.cliente
          };
        });
      }

      list = filterValidProjects(list);

      setProyectos(list);
      const currentExists = list.some(p => p.id === selectedProyectoId);
      const initialProjId = currentExists ? selectedProyectoId : (list[0]?.id || '');
      setSelectedProyectoId(initialProjId);
      if (initialProjId) {
        loadChecklistForProject(initialProjId, list);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadChecklistForProject = (projId, projsList = proyectos) => {
    const proj = projsList.find(p => p.id === projId) || projsList[0];
    if (!proj) return;

    // Detectar URL inicial del proyecto
    const companyForUrl = getProjectCompanyShortName(proj);
    const initialUrl =
      proj.launchQa?.siteUrl ||
      proj.bovedaRepos?.urlProduccion ||
      proj.bovedaRepos?.productionUrl ||
      proj.bovedaRepos?.stagingUrl ||
      proj.repoVault?.urlProduccion ||
      proj.repoVault?.productionUrl ||
      proj.repoVault?.stagingUrl ||
      proj.urlProduccion ||
      proj.productionUrl ||
      proj.stagingUrl ||
      proj.sitioWeb ||
      proj.url ||
      (companyForUrl && companyForUrl !== 'Cliente'
        ? `https://${companyForUrl.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')}.com`
        : 'https://cliente-oficial.com');
    setSiteUrl(initialUrl);

    // Cargar checklist guardado para este proyecto desde Firestore
    let savedData = proj.launchQa || null;

    const extractState = (i) => {
      if (i.estado === 'APROBADO' || i.estado === 'PENDIENTE' || i.estado === 'NO_APLICA') {
        return i.estado;
      }
      if (i.noAplica === true) return 'NO_APLICA';
      if (i.completado === true) return 'APROBADO';
      return 'PENDIENTE';
    };

    const LEGACY_ID_ALIASES = {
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

    const savedMap = new Map();
    if (savedData && Array.isArray(savedData.items)) {
      savedData.items.forEach(i => {
        const st = extractState(i);
        if (i.id) {
          savedMap.set(i.id, st);
          if (LEGACY_ID_ALIASES[i.id]) savedMap.set(LEGACY_ID_ALIASES[i.id], st);
        } else if (i.numero) {
          savedMap.set(Number(i.numero), st);
        }
        if (i.item) savedMap.set(i.item.toLowerCase().trim(), st);
      });
    } else if (proj.launchQa && Array.isArray(proj.launchQa.items)) {
      proj.launchQa.items.forEach(i => {
        const st = extractState(i);
        if (i.id) {
          savedMap.set(i.id, st);
          if (LEGACY_ID_ALIASES[i.id]) savedMap.set(LEGACY_ID_ALIASES[i.id], st);
        } else if (i.numero) {
          savedMap.set(Number(i.numero), st);
        }
        if (i.item) savedMap.set(i.item.toLowerCase().trim(), st);
      });
    }

    // Inicializar o fusionar con los ítems oficiales sin perder progreso previo
    const mergedList = DEFAULT_CHECKLIST_ITEMS.map(item => {
      let currentEstado = 'PENDIENTE';
      if (savedMap.has(item.id)) {
        currentEstado = savedMap.get(item.id);
      } else if (savedMap.has(item.numero)) {
        currentEstado = savedMap.get(item.numero);
      } else {
        const itemLower = item.item.toLowerCase().trim();
        for (const [key, val] of savedMap.entries()) {
          if (typeof key === 'string' && (key.includes(itemLower) || itemLower.includes(key))) {
            currentEstado = val;
            break;
          }
        }
      }
      return {
        ...item,
        estado: currentEstado,
        completado: currentEstado === 'APROBADO'
      };
    });

    setChecklist(mergedList);
  };

  const handleSelectProject = (projId) => {
    setSelectedProyectoId(projId);
    loadChecklistForProject(projId, proyectos);
  };

  const handleSetItemStatus = (itemId, nuevoEstado) => {
    setChecklist(prev => {
      const updated = prev.map(item =>
        item.id === itemId
          ? { ...item, estado: nuevoEstado, completado: nuevoEstado === 'APROBADO' }
          : item
      );
      saveChecklistState(updated, siteUrl);
      return updated;
    });
  };

  const handleToggleItem = (itemId) => {
    setChecklist(prev => {
      const updated = prev.map(item => {
        if (item.id === itemId) {
          const current = item.estado || (item.completado ? 'APROBADO' : 'PENDIENTE');
          let next = 'APROBADO';
          if (current === 'APROBADO') next = 'NO_APLICA';
          else if (current === 'NO_APLICA') next = 'PENDIENTE';
          else next = 'APROBADO';

          return { ...item, estado: next, completado: next === 'APROBADO' };
        }
        return item;
      });
      saveChecklistState(updated, siteUrl);
      return updated;
    });
  };

  const handleResetChecklist = () => {
    if (!window.confirm(`¿Deseas reiniciar todas las casillas de verificación de este proyecto (${DEFAULT_CHECKLIST_ITEMS.length} puntos) a estado Pendiente?`)) return;
    const resetList = DEFAULT_CHECKLIST_ITEMS.map(item => ({ ...item, estado: 'PENDIENTE', completado: false }));
    setChecklist(resetList);
    saveChecklistState(resetList, siteUrl);
  };

  const handleMarkAll = () => {
    const allDone = checklist.map(item => ({
      ...item,
      estado: item.estado === 'NO_APLICA' ? 'NO_APLICA' : 'APROBADO',
      completado: item.estado !== 'NO_APLICA'
    }));
    setChecklist(allDone);
    saveChecklistState(allDone, siteUrl);
  };

  const saveChecklistState = (itemsToSave, currentUrl) => {
    if (!selectedProyectoId) return;
    const dataToSave = {
      proyectoId: selectedProyectoId,
      url: currentUrl,
      items: itemsToSave,
      ultimaActualizacion: new Date().toISOString()
    };

    try {
      saveAppStateCloud(`launch_qa_${selectedProyectoId}`, 'qa_audits', dataToSave).catch(() => {});

      // Sincronizar dentro del proyecto en Firestore
      const activeProj = proyectos.find(p => p.id === selectedProyectoId);
      if (activeProj) {
        saveProyectoCloud({
          ...activeProj,
          launchQa: dataToSave
        }).catch(() => {});
      }
    } catch (e) {
      console.warn('Error guardando checklist en Firestore:', e);
    }

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  // Métricas de Certificación con Soporte Tri-Estado (Aprobada / Pendiente / No Aplica)
  const totalItems = checklist.length;
  const noAplicaCount = checklist.filter(i => i.estado === 'NO_APLICA').length;
  const evaluablesCount = totalItems - noAplicaCount;
  const aprobadosCount = checklist.filter(i => (i.estado === 'APROBADO' || (!i.estado && i.completado)) && i.estado !== 'NO_APLICA').length;
  const pendientesCount = evaluablesCount - aprobadosCount;

  // Requisitos Críticos
  const criticosEvaluables = checklist.filter(i => i.critico && i.estado !== 'NO_APLICA');
  const criticosTotal = criticosEvaluables.length;
  const criticosAprobados = criticosEvaluables.filter(i => (i.estado === 'APROBADO' || (!i.estado && i.completado))).length;
  const criticosPendientes = criticosTotal - criticosAprobados;

  const scoreSalud = evaluablesCount > 0 ? Math.round((aprobadosCount / evaluablesCount) * 100) : 100;
  const isAprobado = evaluablesCount > 0 && (aprobadosCount === evaluablesCount || (scoreSalud >= 90 && criticosPendientes === 0));

  // Extraer dominio limpio para validadores
  const cleanDomain = siteUrl.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim();

  // Generadores de Enlaces Oficiales de Prueba
  const getToolUrl = (toolType) => {
    const encodedUrl = encodeURIComponent(siteUrl.startsWith('http') ? siteUrl : `https://${siteUrl}`);
    const host = encodeURIComponent(cleanDomain || 'google.com');

    switch (toolType) {
      case 'pagespeed':
        return `https://pagespeed.web.dev/analysis?url=${encodedUrl}`;
      case 'rich_results':
        return `https://search.google.com/test/rich-results?url=${encodedUrl}`;
      case 'google_maps':
        return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(getProjectCompanyShortName(currentProject) || cleanDomain || 'empresa')}`;
      case 'google_reviews':
        return `https://www.google.com/search?q=${encodeURIComponent(getProjectCompanyShortName(currentProject) || cleanDomain || 'empresa')}+reviews`;
      case 'bing_places':
        return `https://www.bing.com/maps?q=${encodeURIComponent(getProjectCompanyShortName(currentProject) || cleanDomain || 'empresa')}`;
      case 'apple_maps':
        return `https://maps.apple.com/?q=${encodeURIComponent(getProjectCompanyShortName(currentProject) || cleanDomain || 'empresa')}`;
      case 'ssl':
        return `https://www.sslshopper.com/ssl-checker.html#hostname=${host}`;
      case 'robots':
        return siteUrl.startsWith('http') ? `${siteUrl.replace(/\/+$/, '')}/robots.txt` : `https://${cleanDomain}/robots.txt`;
      case 'sitemap':
        return siteUrl.startsWith('http') ? `${siteUrl.replace(/\/+$/, '')}/sitemap.xml` : `https://${cleanDomain}/sitemap.xml`;
      case 'analytics':
        return 'https://tagassistant.google.com/';
      case 'search_console':
        return 'https://search.google.com/search-console';
      case 'meta_pixel':
        return 'https://business.facebook.com/events_manager2';
      case 'clarity':
        return 'https://clarity.microsoft.com/';
      case 'open_graph':
        return `https://www.opengraph.xyz/url/${encodedUrl}`;
      case 'dns_checker':
        return `https://dnschecker.org/#A/${host}`;
      case 'security_headers':
        return `https://securityheaders.com/?q=${encodedUrl}&followRedirects=on`;
      case 'contrast_checker':
        return 'https://webaim.org/resources/contrastchecker/';
      case 'uptime_monitor':
        return 'https://uptimerobot.com/';
      case 'page_404':
        return siteUrl.startsWith('http') ? `${siteUrl.replace(/\/+$/, '')}/pagina-de-prueba-inexistente-404` : `https://${cleanDomain}/404-test`;
      case 'is_agentic':
        return `https://is-agentic.com/scan/${host}`;
      default:
        return null;
    }
  };

  const currentProject = proyectos.find(p => p.id === selectedProyectoId) || proyectos[0];

  // Dynamic Agency Settings from System / LocalStorage / White-Label
  const [agencySettings, setAgencySettings] = useState(() => {
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem('goglite_agency_settings') : null;
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleSettingsUpdated = (e) => {
      if (e.detail) {
        setAgencySettings(e.detail);
      }
    };
    window.addEventListener('goglite_agency_settings_updated', handleSettingsUpdated);
    return () => window.removeEventListener('goglite_agency_settings_updated', handleSettingsUpdated);
  }, []);

  const agencyData = useMemo(() => {
    try {
      const storedSettings = agencySettings || (typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('goglite_agency_settings') || '{}') : {});
      const storedLogo = typeof window !== 'undefined' ? localStorage.getItem('goglite_agency_logo') : null;
      const storedLogoDocs = typeof window !== 'undefined' ? localStorage.getItem('goglite_agency_logo_docs') : null;
      return {
        ...DEFAULT_AGENCY_BRANDING,
        ...storedSettings,
        logoUrl: storedLogo || storedSettings.logoUrl || DEFAULT_AGENCY_BRANDING.logoUrl,
        logoDocumentosUrl: storedLogoDocs || storedSettings.logoDocumentosUrl || ''
      };
    } catch {
      return DEFAULT_AGENCY_BRANDING;
    }
  }, [agencySettings]);

  const activeDocLogo = (typeof window !== 'undefined' ? localStorage.getItem('goglite_agency_logo_docs') : null)
    || agencyData.logoDocumentosUrl
    || (typeof window !== 'undefined' ? localStorage.getItem('goglite_agency_logo') : null)
    || agencyData.logoUrl
    || DEFAULT_AGENCY_BRANDING.logoUrl;

  const projectPais = (currentProject?.cliente?.pais || currentProject?.pais || 'SV').toUpperCase();
  const sedeContact = getAgencyContactForCountry(projectPais, agencySettings);
  const activeAgencyName = agencyData.nombreAgencia || sedeContact.empresa || 'Goglite Digital Hub';
  const activeAgencySlogan = agencyData.eslogan || 'Suite Integral de Crecimiento Digital & Desarrollo Web Antigravity';
  const activeAgencyLocation = sedeContact.ubicacion || agencyData.ubicacionPrincipal || 'San Salvador, SV · Santo Domingo, DO';
  const activeDirectorName = sedeContact.responsable || agencyData.responsable || 'Víctor Matos';

  // Filtrado de ítems para el operador
  const filteredChecklist = useMemo(() => {
    return checklist.filter(item => {
      const st = item.estado || (item.completado ? 'APROBADO' : 'PENDIENTE');

      // Filtro de estado
      if (filterMode === 'PENDING' && st !== 'PENDIENTE') return false;
      if (filterMode === 'DONE' && st !== 'APROBADO') return false;
      if (filterMode === 'NO_APLICA' && st !== 'NO_APLICA') return false;
      if (filterMode === 'CRITICAL' && (!item.critico || st === 'NO_APLICA')) return false;

      // Filtro de búsqueda
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = item.item.toLowerCase().includes(q);
        const matchDesc = item.descripcion.toLowerCase().includes(q);
        const matchCat = item.categoria.toLowerCase().includes(q);
        const matchNum = String(item.numero) === q;
        if (!matchTitle && !matchDesc && !matchCat && !matchNum) return false;
      }
      return true;
    });
  }, [checklist, filterMode, searchQuery]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto text-slate-100">
      
      {/* Toast Notification */}
      {savedNotice && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-2xl font-bold text-xs animate-bounce">
          <Check className="w-4 h-4" />
          <span>Protocolo QA Guardado (0ms)</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* HEADER PRINCIPAL DE CONTROL DE CALIDAD PRE-ENTREGA */}
      {/* ========================================================================= */}
      <div className="no-print p-6 rounded-2xl bg-gradient-to-r from-[#0d121f] via-[#101726] to-[#141b2d] border border-orange-500/20 shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider mb-1">
              <ShieldCheck className="w-4 h-4 text-orange-400" />
              <span>Fase 5 · Control de Calidad Pre-Lanzamiento (Pre-Launch QA)</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2.5">
              <span>Protocolo de {totalItems} Chequeos de Pre-Entrega al Cliente</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30 font-mono font-bold">
                Cero Error Humano
              </span>
            </h1>
            <p className="text-xs text-slate-400 max-w-3xl mt-1 leading-relaxed">
              Verificación técnica y operativa obligatoria de la agencia antes de entregar el producto y las credenciales al cliente. Audita tracking, SEO On-Page, SEO Local, Google Maps, velocidad, seguridad, DNS, backups y conversión móvil sin omisiones.
            </p>
          </div>

          {/* Selector de Proyecto & Botón de Impresión */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <select
              value={selectedProyectoId}
              onChange={(e) => handleSelectProject(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[#080b11] border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-orange-500 shadow-inner"
            >
              {proyectos.length === 0 ? (
                <option value="">Sin proyectos activos</option>
              ) : (
                proyectos.map(p => (
                  <option key={p.id} value={p.id}>
                    {getProjectOptionLabel(p)}
                  </option>
                ))
              )}
            </select>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-orange-950/40 transition-all transform hover:scale-[1.02]"
              title={`Generar Certificado Oficial de Calidad ${totalItems}/${totalItems} en PDF`}
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Acta de Entrega (PDF)</span>
            </button>
          </div>
        </div>

        {/* Barra de URL del Proyecto & Acciones Rápidas */}
        <div className="pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex items-center gap-2 bg-[#080b11] border border-slate-700 rounded-xl px-3.5 py-2 flex-1 shadow-inner">
            <Globe className="w-4 h-4 text-orange-400 shrink-0" />
            <span className="text-[11px] text-slate-400 font-mono shrink-0">URL del Cliente:</span>
            <input
              type="text"
              value={siteUrl}
              onChange={(e) => {
                setSiteUrl(e.target.value);
                saveChecklistState(checklist, e.target.value);
              }}
              placeholder="https://cliente-oficial.com o https://staging.web.app"
              className="bg-transparent text-xs text-white font-mono w-full focus:outline-none placeholder-slate-600"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleMarkAll}
              className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-xs font-bold border border-emerald-500/30 transition-colors flex items-center gap-1.5"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>Marcar Todos ({totalItems})</span>
            </button>
            <button
              type="button"
              onClick={handleResetChecklist}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar</span>
            </button>
          </div>
        </div>

        {/* Resumen de Certificación de Calidad */}
        <div className="pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`w-16 h-16 rounded-2xl border flex flex-col items-center justify-center font-mono font-black shadow-inner shrink-0 ${
              isAprobado
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 shadow-emerald-950/40'
                : scoreSalud >= 60
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                : 'bg-rose-500/20 border-rose-500/40 text-rose-300'
            }`}>
              <span className="text-2xl leading-none">{scoreSalud}%</span>
              <span className="text-[9px] uppercase tracking-wider text-slate-400 mt-1">Calidad</span>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-white">Estado de Aprobación Web:</span>
                <span className={`text-xs font-bold px-3 py-0.5 rounded-full border ${
                  isAprobado
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                }`}>
                  {isAprobado ? '✅ APROBADO PARA ENTREGA OFICIAL (100%)' : '⚠️ AUDITORÍA EN CURSO (AJUSTES PENDIENTES)'}
                </span>
              </div>
              <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-1.5">
                <strong className="text-white">{aprobadosCount} de {evaluablesCount} evaluables completados</strong>
                {noAplicaCount > 0 && (
                  <span className="text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded-md text-[11px] font-mono border border-slate-700">
                    {noAplicaCount} no aplica
                  </span>
                )}
                <span>·</span>
                {criticosPendientes === 0 ? (
                  <span className="text-emerald-400 font-semibold">Todos los requisitos críticos superados</span>
                ) : (
                  <span className="text-amber-400 font-semibold">{criticosPendientes} requisito(s) crítico(s) pendientes</span>
                )}
              </div>
            </div>
          </div>

          <div className="text-right hidden sm:block">
            <div className="text-[11px] text-slate-400 font-mono">Proyecto / Cliente:</div>
            <div className="text-xs font-bold text-white truncate max-w-xs">
              {getProjectDisplayName(currentProject) || 'Cliente Oficial'}
            </div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              Protocolo Goglite Standard {totalItems}
            </div>
          </div>
        </div>

        {/* Validadores Externos Oficiales en 1-Clic */}
        <div className="pt-4 border-t border-slate-800/80">
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-orange-400" />
            <span>Accesos Directos a Validadores Oficiales de Google y la Industria:</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={getToolUrl('pagespeed')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 text-orange-300 border border-orange-500/30 text-[11px] font-semibold transition-colors"
            >
              <Zap className="w-3 h-3 text-orange-400" />
              <span>PageSpeed / Lighthouse</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-70" />
            </a>

            <a
              href={getToolUrl('search_console')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[11px] font-semibold transition-colors"
            >
              <Search className="w-3 h-3 text-blue-400" />
              <span>Search Console</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-70" />
            </a>

            <a
              href={getToolUrl('is_agentic')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violet-500/10 hover:bg-violet-500/20 text-violet-300 border border-violet-500/30 text-[11px] font-semibold transition-colors"
            >
              <Sparkles className="w-3 h-3 text-violet-400" />
              <span>is-agentic.com (IA)</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-70" />
            </a>

            <a
              href={getToolUrl('rich_results')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 text-[11px] font-semibold transition-colors"
            >
              <FileText className="w-3 h-3 text-teal-400" />
              <span>Schema LocalBusiness</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-70" />
            </a>

            <a
              href={getToolUrl('google_maps')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-semibold transition-colors"
            >
              <MapPin className="w-3 h-3 text-amber-400" />
              <span>Google Maps & Local</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-70" />
            </a>

            <a
              href={getToolUrl('bing_places')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/30 text-[11px] font-semibold transition-colors"
            >
              <Globe className="w-3 h-3 text-sky-400" />
              <span>Bing & Citaciones Tier 1</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-70" />
            </a>

            <a
              href={getToolUrl('ssl')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold transition-colors"
            >
              <Lock className="w-3 h-3 text-emerald-400" />
              <span>SSL Checker</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-70" />
            </a>

            <a
              href={getToolUrl('dns_checker')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[11px] font-semibold transition-colors"
            >
              <Server className="w-3 h-3 text-purple-400" />
              <span>DNS Checker</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-70" />
            </a>

            <a
              href={getToolUrl('security_headers')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[11px] font-semibold transition-colors"
            >
              <ShieldCheck className="w-3 h-3 text-rose-400" />
              <span>Security Headers</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-70" />
            </a>

            <a
              href={getToolUrl('open_graph')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[11px] font-semibold transition-colors"
            >
              <Share2 className="w-3 h-3 text-indigo-400" />
              <span>Open Graph Preview</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-70" />
            </a>

            <a
              href={getToolUrl('uptime_monitor')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-semibold transition-colors"
            >
              <Activity className="w-3 h-3 text-amber-400" />
              <span>Uptime Robot</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-70" />
            </a>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* BARRA DE FILTROS Y BÚSQUEDA */}
      {/* ========================================================================= */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-[#0b0e17] border border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterMode('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterMode === 'ALL'
                ? 'bg-orange-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            Todos ({totalItems})
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('PENDING')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterMode === 'PENDING'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            Pendientes ({pendientesCount})
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('DONE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterMode === 'DONE'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            Aprobadas ({aprobadosCount})
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('NO_APLICA')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterMode === 'NO_APLICA'
                ? 'bg-slate-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            No aplica ({noAplicaCount})
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('CRITICAL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterMode === 'CRITICAL'
                ? 'bg-rose-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            Críticos ({criticosTotal})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por número o palabra clave..."
            className="w-full bg-[#131926] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs font-mono"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* LISTADO DE 30 CHEQUEOS ORGANIZADOS POR LOS 6 PILARES */}
      {/* ========================================================================= */}
      <div className="no-print space-y-6">
        {QA_CATEGORIES.map((categoriaName) => {
          const catItems = filteredChecklist.filter(item => item.categoria === categoriaName);
          if (catItems.length === 0) return null;

          const catAllItems = checklist.filter(item => item.categoria === categoriaName);
          const catAprobados = catAllItems.filter(item => item.estado === 'APROBADO' || (item.estado !== 'NO_APLICA' && item.completado)).length;
          const catNoAplica = catAllItems.filter(item => item.estado === 'NO_APLICA').length;
          const catEvaluables = catAllItems.length - catNoAplica;
          const isCategoryComplete = catEvaluables > 0 ? catAprobados === catEvaluables : true;

          return (
            <div
              key={categoriaName}
              className="rounded-2xl bg-[#0b0e17] border border-slate-800/90 overflow-hidden shadow-lg"
            >
              {/* Encabezado de Categoría / Pilar */}
              <div className="p-4 bg-[#0e1422] border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className={`w-2.5 h-2.5 rounded-full ${isCategoryComplete ? 'bg-emerald-400 shadow-glow-emerald' : 'bg-orange-400'}`} />
                  <h2 className="text-sm font-bold text-white tracking-wide">
                    {categoriaName}
                  </h2>
                </div>
                
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                    isCategoryComplete
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-800 text-slate-300 border border-slate-700'
                  }`}>
                    {catAprobados} de {catEvaluables} evaluables {catNoAplica > 0 ? `(${catNoAplica} N/A)` : ''}
                  </span>
                </div>
              </div>

              {/* Items de la Categoría */}
              <div className="divide-y divide-slate-800/60 p-2 sm:p-3">
                {catItems.map((item) => {
                  const directToolUrl = item.toolType ? getToolUrl(item.toolType) : null;
                  const st = item.estado || (item.completado ? 'APROBADO' : 'PENDIENTE');

                  return (
                    <div
                      key={item.id}
                      className={`p-3.5 rounded-xl transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-3 my-1 ${
                        st === 'APROBADO'
                          ? 'bg-emerald-950/15 border border-emerald-500/25 text-slate-200 shadow-sm'
                          : st === 'NO_APLICA'
                          ? 'bg-[#0b0e17]/80 border border-slate-800 text-slate-400 opacity-80'
                          : 'bg-[#101625]/60 hover:bg-[#12192b] border border-slate-800/80 text-white'
                      }`}
                    >
                      {/* Icono de Estado / Ciclo Rápido */}
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => handleToggleItem(item.id)}
                          className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition-all ${
                            st === 'APROBADO'
                              ? 'bg-emerald-600 border-emerald-500 text-white shadow-md shadow-emerald-950/50 scale-105'
                              : st === 'NO_APLICA'
                              ? 'bg-slate-800 border-slate-600 text-slate-300'
                              : 'bg-slate-900 border-slate-700 text-transparent hover:border-orange-500 hover:text-slate-600'
                          }`}
                          title={`Estado actual: ${st === 'APROBADO' ? 'Aprobada' : st === 'NO_APLICA' ? 'No aplica' : 'Pendiente'}. Haz clic para rotar.`}
                        >
                          {st === 'APROBADO' && <Check className="w-4 h-4 stroke-[3]" />}
                          {st === 'NO_APLICA' && <MinusCircle className="w-4 h-4" />}
                          {st === 'PENDIENTE' && <Square className="w-3.5 h-3.5 text-slate-600" />}
                        </button>

                        {/* Contenido del Chequeo */}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-mono font-black text-orange-400 bg-orange-500/10 px-1.5 py-0.5 rounded border border-orange-500/20">
                              #{String(item.numero).padStart(2, '0')}
                            </span>

                            <span
                              onClick={() => handleToggleItem(item.id)}
                              className={`text-xs font-bold cursor-pointer select-none ${
                                st === 'APROBADO'
                                  ? 'text-emerald-300'
                                  : st === 'NO_APLICA'
                                  ? 'line-through text-slate-400 decoration-slate-600'
                                  : 'text-white'
                              }`}
                            >
                              {item.item}
                            </span>

                            {item.critico && st !== 'NO_APLICA' && (
                              <span className="text-[9px] font-mono uppercase font-bold text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20">
                                Crítico
                              </span>
                            )}

                            {st === 'APROBADO' && (
                              <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded flex items-center gap-1 font-bold">
                                <Check className="w-3 h-3" /> Aprobada
                              </span>
                            )}

                            {st === 'NO_APLICA' && (
                              <span className="text-[9px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded flex items-center gap-1 font-bold border border-slate-700">
                                <MinusCircle className="w-3 h-3" /> No aplica
                              </span>
                            )}

                            {st === 'PENDIENTE' && (
                              <span className="text-[9px] font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded flex items-center gap-1 font-bold border border-amber-500/20">
                                Pendiente
                              </span>
                            )}
                          </div>

                          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                            {item.descripcion}
                          </p>

                          {/* Enlace directo a herramienta oficial de prueba */}
                          {directToolUrl && st !== 'NO_APLICA' && (
                            <div className="mt-2">
                              <a
                                href={directToolUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[10px] text-sky-400 hover:text-sky-300 font-semibold underline underline-offset-2"
                              >
                                <span>Abrir Validador Oficial</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Lado Derecho: Selector Segmentado de 3 Estados (1-Clic) */}
                      <div className="flex items-center gap-1 bg-[#080b11] p-1 rounded-xl border border-slate-800 shrink-0 self-start sm:self-center shadow-inner">
                        <button
                          type="button"
                          onClick={() => handleSetItemStatus(item.id, 'PENDIENTE')}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition-all flex items-center gap-1 ${
                            st === 'PENDIENTE'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                          }`}
                          title="Marcar como Pendiente"
                        >
                          Pendiente
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSetItemStatus(item.id, 'APROBADO')}
                          className={`px-3 py-1 rounded-lg text-[10px] font-bold font-mono transition-all flex items-center gap-1 ${
                            st === 'APROBADO'
                              ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-950/50'
                              : 'text-slate-400 hover:text-emerald-300 hover:bg-emerald-950/30'
                          }`}
                          title="Marcar como Aprobada"
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                          <span>Aprobada</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSetItemStatus(item.id, 'NO_APLICA')}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition-all flex items-center gap-1 ${
                            st === 'NO_APLICA'
                              ? 'bg-slate-700 text-slate-100 border border-slate-500 shadow-sm'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                          }`}
                          title="Marcar como No aplica (no resta calidad al sitio)"
                        >
                          <MinusCircle className="w-3 h-3" />
                          <span>No aplica</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* ACTA DE CERTIFICACIÓN Y CONTROL DE CALIDAD IMPRIMIBLE (SOLO IMPRESIÓN / PDF) */}
      {/* CARTA 8.5" x 11" - PROTOCOLO EXCLUSIVO 1 PÁGINA SIN DESBORDES NI DISTORSIÓN */}
      {/* ========================================================================= */}
      <div 
        id="printable-qa-certificate" 
        className="hidden print:flex flex-col justify-between print-letter-page bg-white text-slate-900 mx-auto rounded-none font-sans text-xs leading-tight w-[8.5in] h-[11in] min-h-[11in] max-h-[11in] overflow-hidden p-[0.45in_0.5in] box-border"
        style={{ width: '8.5in', height: '11in', minHeight: '11in', maxHeight: '11in', boxSizing: 'border-box' }}
      >
        <div>
          {/* 1. Cabecera Membretada Oficial con Logo Dinámico de Ajustes */}
          <div className="border-b-2 border-slate-900 pb-3 mb-2.5 flex items-start justify-between avoid-break">
            <div className="flex items-center gap-3">
              {activeDocLogo ? (
                <img 
                  src={activeDocLogo} 
                  alt={activeAgencyName} 
                  className="h-10 max-h-10 max-w-[170px] object-contain" 
                />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-orange-600 text-white font-black text-xl flex items-center justify-center">
                  {activeAgencyName.charAt(0) || 'G'}
                </div>
              )}
              <div>
                <h1 className="text-base font-black tracking-tight text-slate-950 uppercase">
                  {activeAgencyName}
                </h1>
                <p className="text-[9.5px] text-slate-600 font-mono leading-tight">
                  {activeAgencySlogan}
                </p>
                <p className="text-[9px] text-slate-500 font-mono">
                  {activeAgencyLocation}
                </p>
              </div>
            </div>

            <div className="text-right font-mono">
              <div className="text-xs font-black text-orange-600 uppercase tracking-wide">
                ACTA OFICIAL DE CONTROL DE CALIDAD
              </div>
              <div className="text-[9.5px] text-slate-700 font-bold mt-0.5">
                Protocolo Estándar de {totalItems} Puntos Pre-Lanzamiento
              </div>
              <div className="text-[9px] text-slate-500 mt-0.5">
                Fecha de Emisión: {new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' })}
              </div>
            </div>
          </div>

          {/* 2. Metadatos del Proyecto Auditado */}
          <div className="bg-slate-50 border border-slate-300 rounded-lg p-2.5 mb-2.5 grid grid-cols-4 gap-2 text-[10px] avoid-break">
            <div>
              <span className="text-slate-500 font-mono block text-[8.5px] uppercase">Cliente / Empresa:</span>
              <strong className="text-slate-950 text-[10.5px] truncate block">{getProjectDisplayName(currentProject)}</strong>
            </div>
            <div>
              <span className="text-slate-500 font-mono block text-[8.5px] uppercase">Código Proyecto:</span>
              <strong className="text-slate-950 text-[10.5px] font-mono block">{getProjectCode(currentProject) || currentProject?.id || 'S/C'}</strong>
            </div>
            <div>
              <span className="text-slate-500 font-mono block text-[8.5px] uppercase">URL Oficial Auditada:</span>
              <strong className="text-slate-950 font-mono text-[9.5px] truncate block">{siteUrl}</strong>
            </div>
            <div>
              <span className="text-slate-500 font-mono block text-[8.5px] uppercase">Dictamen Global:</span>
              <strong className="text-emerald-700 font-bold text-[10.5px] block">
                {aprobadosCount} / {evaluablesCount} Evaluables ({noAplicaCount > 0 ? `${noAplicaCount} N/A · ` : ''}{scoreSalud}%)
              </strong>
            </div>
          </div>

          {/* 3. Declaración de Garantía y Certificación Técnica */}
          <div className="mb-2.5 p-2 rounded-lg bg-orange-50/80 border border-orange-200 text-slate-800 text-[9.5px] leading-snug avoid-break">
            <strong>Certificación de Calidad Técnica:</strong> Por medio de la presente acta, el equipo técnico de <strong>{activeAgencyName}</strong> certifica que el sitio web y sus activos digitales han superado la auditoría exhaustiva de <strong>{totalItems} puntos de control de calidad</strong> previo a su entrega oficial, garantizando el cumplimiento de estándares de velocidad Core Web Vitals, indexabilidad en buscadores, SEO Local (Google Maps & NAP), presencia en motores de IA (GEO), seguridad TLS/HTTPS, analítica de conversiones y adaptabilidad responsive en dispositivos móviles.
          </div>

          {/* 4. Tabla de los Chequeos Verificados en 2 Columnas Limpias */}
          {(() => {
            const mitad = Math.ceil(checklist.length / 2);
            const col1 = checklist.slice(0, mitad);
            const col2 = checklist.slice(mitad);
            return (
              <div className="grid grid-cols-2 gap-3 mb-2 avoid-break">
                {/* Columna Izquierda */}
                <div className="border border-slate-300 rounded-lg overflow-hidden">
                  <div className="bg-slate-100 border-b border-slate-300 px-2 py-0.5 flex items-center justify-between text-[8.5px] font-mono font-bold text-slate-800">
                    <span># REQUISITO DE CALIDAD (01 - {String(mitad).padStart(2, '0')})</span>
                    <span>ESTADO</span>
                  </div>
                  <div className="divide-y divide-slate-200 text-[7.5px] leading-tight">
                    {col1.map((item) => {
                      const st = item.estado || (item.completado ? 'APROBADO' : 'PENDIENTE');
                      return (
                        <div key={item.id} className="px-2 py-[1px] flex items-center justify-between gap-1 hover:bg-slate-50">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-mono font-bold text-slate-500 shrink-0 text-[7px]">
                              {String(item.numero).padStart(2, '0')}
                            </span>
                            <span className={`font-medium truncate ${st === 'NO_APLICA' ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                              {item.item}
                              {item.critico && st !== 'NO_APLICA' && <span className="text-rose-600 font-bold ml-1 text-[6.5px] font-mono">[Crítico]</span>}
                            </span>
                          </div>
                          <span className={`shrink-0 font-mono font-bold text-[6.5px] px-1 py-0.2 rounded ${
                            st === 'APROBADO'
                              ? 'text-emerald-800 bg-emerald-100'
                              : st === 'NO_APLICA'
                              ? 'text-slate-600 bg-slate-200'
                              : 'text-amber-800 bg-amber-100'
                          }`}>
                            {st === 'APROBADO' ? '✓ OK' : st === 'NO_APLICA' ? 'N/A' : 'PENDIENTE'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Columna Derecha */}
                <div className="border border-slate-300 rounded-lg overflow-hidden">
                  <div className="bg-slate-100 border-b border-slate-300 px-2 py-0.5 flex items-center justify-between text-[8.5px] font-mono font-bold text-slate-800">
                    <span># REQUISITO DE CALIDAD ({String(mitad + 1).padStart(2, '0')} - {String(checklist.length).padStart(2, '0')})</span>
                    <span>ESTADO</span>
                  </div>
                  <div className="divide-y divide-slate-200 text-[7.5px] leading-tight">
                    {col2.map((item) => {
                      const st = item.estado || (item.completado ? 'APROBADO' : 'PENDIENTE');
                      return (
                        <div key={item.id} className="px-2 py-[1px] flex items-center justify-between gap-1 hover:bg-slate-50">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-mono font-bold text-slate-500 shrink-0 text-[7px]">
                              {String(item.numero).padStart(2, '0')}
                            </span>
                            <span className={`font-medium truncate ${st === 'NO_APLICA' ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                              {item.item}
                              {item.critico && st !== 'NO_APLICA' && <span className="text-rose-600 font-bold ml-1 text-[6.5px] font-mono">[Crítico]</span>}
                            </span>
                          </div>
                          <span className={`shrink-0 font-mono font-bold text-[6.5px] px-1 py-0.2 rounded ${
                            st === 'APROBADO'
                              ? 'text-emerald-800 bg-emerald-100'
                              : st === 'NO_APLICA'
                              ? 'text-slate-600 bg-slate-200'
                              : 'text-amber-800 bg-amber-100'
                          }`}>
                            {st === 'APROBADO' ? '✓ OK' : st === 'NO_APLICA' ? 'N/A' : 'PENDIENTE'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        {/* 5. Firmas de Autorización y Sello Oficial */}
        <div className="pt-2 border-t-2 border-slate-300 grid grid-cols-2 gap-8 text-center avoid-break">
          <div>
            <div className="h-9 border-b border-slate-400 mx-auto w-40 mb-1 flex items-end justify-center">
              <span className="font-serif italic text-xs text-slate-800">{activeDirectorName}</span>
            </div>
            <div className="font-bold text-slate-950 text-[10.5px]">{activeDirectorName}</div>
            <div className="text-[8.5px] text-slate-500 font-mono">Director General & CEO · {activeAgencyName}</div>
          </div>

          <div>
            <div className="h-9 border-b border-slate-400 mx-auto w-40 mb-1 flex items-end justify-center">
              <span className="font-serif italic text-xs text-slate-800">{currentProject?.cliente?.nombre || getProjectCompanyShortName(currentProject)}</span>
            </div>
            <div className="font-bold text-slate-950 text-[10.5px]">{currentProject?.cliente?.nombre || 'Recibido por el Cliente'}</div>
            <div className="text-[8.5px] text-slate-500 font-mono">Aceptación y Recepción Conforme · {getProjectDisplayName(currentProject)}</div>
          </div>
        </div>
      </div>

    </div>
  );
}

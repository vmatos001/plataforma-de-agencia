/**
 * Catálogo de categorías, servicios y documentos fundacionales del
 * Módulo de Playbooks, Manual Operativo & Mejora Continua (Kaizen) de Goglite.
 *
 * Compartido entre el Frontend (PlaybooksReglasModule) y el Backend/MCP (playbooksStorage).
 */

export const PLAYBOOK_DOC_ID = 'agency_playbooks';
export const PLAYBOOK_MODULE_NAME = 'playbooks_manual';

export const PLAYBOOK_CATEGORIES = [
  { id: 'kaizen', label: 'Kaizen & Reglas', badge: 'amber', description: 'Reglas obligatorias y lecciones aprendidas de proyectos reales' },
  { id: 'operaciones', label: 'Operaciones', badge: 'orange', description: 'Manual operativo general, onboarding y entrega' },
  { id: 'comercial', label: 'Comercial & Ventas', badge: 'emerald', description: 'Prospección, objeciones, cotizaciones y seguimiento' },
  { id: 'desarrollo', label: 'Desarrollo Web', badge: 'sky', description: 'Playbook técnico Astro 5, Firebase, QA y despliegue' },
  { id: 'seo', label: 'SEO & Local GEO', badge: 'indigo', description: 'Posicionamiento orgánico, GBP, citaciones y SEO para IA' },
  { id: 'paid_media', label: 'Paid Media', badge: 'rose', description: 'Campañas Meta Ads, Google Ads, presupuestos y ROAS' },
  { id: 'ia_agentes', label: 'Agentes IA', badge: 'violet', description: 'Calibración WhatsApp Meta, MCP y automatizaciones' },
  { id: 'seguridad', label: 'Seguridad & QA', badge: 'slate', description: 'Higiene de credenciales, privacidad y control de calidad' }
];

export const PLAYBOOK_SERVICES = [
  'General',
  'Desarrollo Web',
  'SEO Local & GEO',
  'Paid Media (Ads)',
  'Agentes IA & WhatsApp',
  'E-Commerce',
  'Mantenimiento & Soporte'
];

export function slugifyPlaybook(text = '') {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
}

const SEED_DATE = '2026-11-30T11:00:00.000Z';

export const DEFAULT_AGENCY_PLAYBOOKS = [
  {
    slug: 'reglas-kaizen-obligatorias',
    titulo: 'Reglas Kaizen Obligatorias (Lecciones de Proyectos Reales)',
    categoria: 'kaizen',
    servicio: 'General',
    resumen: '6 reglas operativas obligatorias destiladas de la retrospectiva de Jaybest Multi Services SRL para evitar retrasos, retrabajo y scope creep.',
    obligatorio: true,
    activo: true,
    version: 1,
    origen: 'kaizen_proyecto',
    tags: ['kaizen', 'onboarding', 'cobros', 'kyc', 'seguridad', 'qa'],
    creadoEn: SEED_DATE,
    actualizadoEn: SEED_DATE,
    actualizadoPor: 'Víctor Matos / Kaizen Jaybest',
    contenidoMarkdown: `# Reglas Kaizen Obligatorias — Goglite Digital Hub

> **Aplicación:** Obligatoria para todo agente de IA y colaborador antes de cotizar, iniciar desarrollo o cerrar un proyecto.
> **Origen:** Retrospectiva Kaizen del proyecto *Jaybest Multi Services SRL* (30/11/2026).

---

## 1. Gate 0 — Cobro a Prueba de Errores (USD y Moneda Local)
- Antes de emitir factura o enlace PayPal, confirmar en una línea cómo pagará el cliente: **¿transferencia bancaria local o tarjeta/PayPal?**
- Indicar siempre el monto exacto en **ambas monedas** (ej. *"$150 USD equivalentes a RD$ X,XXX a tasa del día"*) para evitar transferencias erróneas en moneda local.

## 2. Gate 1 — Formulario Único de Onboarding (El Reloj No Corre Sin Insumos)
- No iniciar Fase 1 ni correr el plazo de entrega hasta recibir en un solo bloque:
  1. Teléfono oficial único (WhatsApp/Llamadas) y correo destino definitivo para configurar DNS una sola vez.
  2. Dirección física o confirmación de operación por área de servicio.
  3. Logotipo y selección curada de fotografías (máx. 20–30 fotos finales, no 80+ crudas sin filtrar).
  4. Lista cerrada de idiomas reales a implementar.

## 3. Regla de Oro para Cuentas con KYC / 2FA (Airbnb, Booking, PayPal, TikTok, Apple)
- **Nunca** incluir creación ni verificación KYC de cuentas de terceros dentro de un paquete web estándar ($250–$450 USD). La propuesta web incluye **enlazar perfiles existentes**.
- Si el cliente requiere crear o verificar cuentas con identidad legal/2FA:
  - Cotizarlo como **Add-on separado** (*Setup de Ecosistema & OTAs*), **o**
  - Ejecutarlo en una **sesión en vivo de 30–45 min desde el celular del cliente** para evitar bloqueos anti-bot y cadenas de códigos 2FA por WhatsApp.

## 4. Desacoplar el Cobro Final (50%) de Bloqueos Externos
- Dejar explícito en la propuesta y SOW:
  > *"El saldo final (50%) se liquida contra entrega de la web en producción con QA aprobado (≥ 90/100). Trámites o verificaciones de terceros (ONAPI, Booking, Airbnb, PayPal, TikTok) corren en paralelo y no retienen la entrega ni el pago."*

## 5. Estándar Técnico SSOT desde el Commit 1
- Centralizar teléfono, WhatsApp, correo, dirección y redes en un único archivo \`src/config/site.ts\` desde Fase 1 (cero datos duplicados en componentes).
- No renderizar selectores de idioma (ES/EN/FR) que no tengan rutas traducidas reales conectadas.

## 6. Seguridad de Credenciales y Cierre Administrativo
- **PROHIBIDO** guardar contraseñas, claves de Namecheap o App Passwords en texto plano dentro de las notas del CRM. Las credenciales viven exclusivamente en la bóveda privada/cifrada.
- Antes de marcar un proyecto como \`entregado\`: actualizar \`urlProduccion\` en el presupuesto y cerrar los 49/49 ítems del checklist QA (aprobado o \`NO_APLICA\` justificado).
`
  },
  {
    slug: 'manual-operativo-gerente-goglite',
    titulo: 'Manual Operativo & Directrices Comerciales Goglite',
    categoria: 'operaciones',
    servicio: 'General',
    resumen: 'Principios fundamentales de la agencia, protocolo de levantamiento de alcance, esquema comercial 50/50 y estándar de entrega técnica.',
    obligatorio: true,
    activo: true,
    version: 1,
    origen: 'crm',
    tags: ['manual', 'comercial', 'alcance', 'astro', 'firebase', 'ssot'],
    creadoEn: SEED_DATE,
    actualizadoEn: SEED_DATE,
    actualizadoPor: 'Víctor Matos',
    contenidoMarkdown: `# Manual Operativo — Goglite Digital Hub

## 1. Principios Fundamentales
1. **Cero Precios en Frío (Diagnóstico Primero):** Jamás cotizar un número al azar sin levantar alcance. Todo precio se justifica con una propuesta estructurada.
2. **Fuente Única de la Verdad (SSOT):** Los datos del cliente y reglas de la agencia viven en el CRM Goglite. Ningún agente opera con suposiciones.
3. **Cero Costos Ocultos ($0 Hosting):** Stack estándar **Astro 5 SSG + Tailwind CSS sobre Firebase Hosting (Spark CDN)** con PageSpeed Mobile ≥ 90/100.
4. **Validación Human-in-the-Loop:** Antes de enviar mensajes delicados o comprometer acuerdos fuera de estándar, presentar borrador para aprobación del Director General (Víctor Matos).

## 2. Protocolo ante "¿Cuánto cuesta?"
> *"¡Excelente! Para poder brindarle el precio exacto y la mejor solución para su negocio, primero debemos determinar el alcance de su proyecto. Le formularé unas breves preguntas y le enviaremos una propuesta formal detallada."*

### Preguntas Mínimas de Levantamiento:
1. Nombre del negocio o proyecto.
2. ¿Cuenta con logotipo o identidad visual? *(Aceptar "No tiene" como dato válido sin insistir).*
3. ¿Dispone de fotos, menú o catálogo de servicios? *(Aceptar "Pendiente" sin bucles).*
4. ¿Requiere alguna funcionalidad especial? *(Cotizador, reservas WhatsApp, pasarela de pago).*
5. Correo electrónico y contacto para remitir la propuesta.

## 3. Condiciones Comerciales Estándar
- **Esquema de Pago:** 50% de anticipo para reservar calendario e iniciar Fase 1; 50% restante contra entrega en producción y QA aprobado.
- **Canales:** Transferencia bancaria local (RD: Popular, Banreservas, BHD; SV: Transfer365, Agrícola, BAC) o PayPal para clientes internacionales.

## 4. Estándar de Entrega & QA Pre-Lanzamiento
- PageSpeed Móvil ≥ 90/100 (LCP < 2.5s, TBT = 0ms).
- Honeypot anti-spam activo en el 100% de formularios.
- Endpoint \`/llms.txt\`, \`sitemap.xml\` y marcado Schema.org completo.
- Consistencia NAP (Nombre, Dirección, Teléfono, WhatsApp) entre Web y Google Business Profile.
- Carpeta \`_internal/\` excluida del repositorio de producción (\`.gitignore\`).
`
  },
  {
    slug: 'plantilla-playbook-nuevo-servicio',
    titulo: 'Plantilla Estándar para Nuevos Servicios (Paid Media, SEO, IA)',
    categoria: 'operaciones',
    servicio: 'General',
    resumen: 'Estructura base para documentar cualquier nueva línea de servicio de Goglite y alinear a todos los agentes de IA.',
    obligatorio: false,
    activo: true,
    version: 1,
    origen: 'crm',
    tags: ['plantilla', 'paid-media', 'seo', 'servicios', 'sop'],
    creadoEn: SEED_DATE,
    actualizadoEn: SEED_DATE,
    actualizadoPor: 'Víctor Matos',
    contenidoMarkdown: `# Playbook de Servicio: [Nombre del Servicio — ej. Paid Media / SEO Mensual]

## 1. Objetivo y Propuesta de Valor
- **Qué problema resuelve:** [Describir el dolor del cliente y resultado esperado]
- **Precio base / Modalidad:** [Fee mensual o proyecto cerrado + condiciones de pago]

## 2. Alcance Exacto (Qué SÍ incluye)
- Entregable 1
- Entregable 2
- Reporte y cadencia de revisión

## 3. Frontera de Alcance (Qué NO incluye)
- [Listar explícitamente exclusiones para evitar scope creep — ej. inversión publicitaria pagada directo a Meta/Google, creación KYC de cuentas, producción audiovisual]

## 4. Requisitos de Onboarding (Gate 1)
- Accesos requeridos antes de correr el reloj
- Activos o definiciones obligatorias del cliente

## 5. Flujo de Ejecución Paso a Paso (SOP)
1. **Fase 1 — Diagnóstico y Setup:** ...
2. **Fase 2 — Implementación / Lanzamiento:** ...
3. **Fase 3 — Optimización y Reporte:** ...

## 6. KPIs y Checklist de Calidad (QA)
- [ ] Métrica objetivo 1
- [ ] Métrica objetivo 2
- [ ] Validación antes de reporte al cliente

## 7. Registro Kaizen (Mejoras Futuras)
- *Espacio para documentar hallazgos reales y ajustar el SOP tras cada cliente.*
`
  }
];

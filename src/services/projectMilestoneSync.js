/**
 * Servicio Inteligente de Sincronización de Hitos de Proyecto por Eventos
 * Conecta los eventos del cliente (Firma, Anticipo, Onboarding) y de la agencia (12 Fases del Playbook Maestro en Kanban)
 * para calcular automáticamente el porcentaje de avance y actualizar la Hoja de Ruta del SOW.
 */

import {
  getProyectosCloud,
  saveProyectoCloud,
  getWorkTasksCloud,
  getWorkListsCloud
} from './firestoreSyncService';
import { SYSTEM_WORK_TEMPLATES } from '../constants/workTemplates';

const TEMPLATE_NAME_BY_ID = new Map(
  (SYSTEM_WORK_TEMPLATES || []).map(t => [t.id, t.name])
);

export const PLAYBOOK_12_FASES_KEYS = [
  { id: 'fase-1', titulo: 'Infraestructura Base, GitHub Privado & Firebase Spark', hitoTarget: 'h-4', faseNum: 1 },
  { id: 'fase-2', titulo: 'Identidad Corporativa, Correo Oficial & DNS', hitoTarget: 'h-4', faseNum: 2 },
  { id: 'fase-3', titulo: 'Sistema de Diseño Dark Mode Luxury & Golden Badge', hitoTarget: 'h-4', faseNum: 3 },
  { id: 'fase-4', titulo: 'Landing Page de Alta Conversión con Cotizador en 4 Pasos', hitoTarget: 'h-4', faseNum: 4 },
  { id: 'fase-5', titulo: 'Arquitectura Multilingüe Nativa en Espejo (i18n)', hitoTarget: 'h-5', faseNum: 5 },
  { id: 'fase-6', titulo: 'Páginas Interiores Especializadas, B2B Fiscal & Rutas Legales', hitoTarget: 'h-5', faseNum: 6 },
  { id: 'fase-7', titulo: 'Micro-interacciones Nativas con CSS & IntersectionObserver', hitoTarget: 'h-5', faseNum: 7 },
  { id: 'fase-8', titulo: 'Testimonios Nativos Google Maps 5.0★', hitoTarget: 'h-5', faseNum: 8 },
  { id: 'fase-9', titulo: 'WPO Móvil Extrema (90+ en PageSpeed Mobile)', hitoTarget: 'h-6', faseNum: 9 },
  { id: 'fase-10', titulo: 'Optimización y Certificación Agéntica de IA', hitoTarget: 'h-6', faseNum: 10 },
  { id: 'fase-11', titulo: 'Blindaje Perimetral Anti-Spam Honeypot Universal', hitoTarget: 'h-6', faseNum: 11 },
  { id: 'fase-12', titulo: 'Vinculación con Google Maps, Dominio Oficial & Entrega Ejecutiva', hitoTarget: 'h-7', faseNum: 12 },
];

/**
 * Obtiene las tareas del Sprint de Desarrollo (Kanban Fase 4) en memoria
 */
export function getStoredSprintTasks(proyectoId = null) {
  return [];
}

function isTaskCompleted(task) {
  if (!task || task.archived === true) return false;
  if (task.statusCategory === 'done' || task.statusCategory === 'closed') return true;
  if (task.columna === 'completado') return true;
  return false;
}

function extractTemplateNames(tasks = [], fallbackNames = []) {
  const names = new Set();
  for (const t of tasks) {
    if (!t || t.archived === true) continue;
    const resolved =
      t.listName ||
      t.templateName ||
      (t.templateId ? TEMPLATE_NAME_BY_ID.get(t.templateId) : '') ||
      '';
    if (resolved && String(resolved).trim()) {
      names.add(String(resolved).trim());
    }
  }
  if (names.size > 0) return Array.from(names);
  return Array.isArray(fallbackNames) ? fallbackNames : [];
}

/**
 * Evalúa los eventos del proyecto y el estado de las tareas del sprint (soporta tanto
 * `work_tasks` normalizadas como arrays heredados de 12 fases del Playbook Maestro),
 * retornando el proyecto enriquecido con hitos actualizados y porcentaje recalculado.
 */
export function evaluateProjectMilestones(proyecto, customSprintTasks = null) {
  if (!proyecto) return proyecto;

  const hasExplicitTasks = Array.isArray(customSprintTasks);
  const rawTasks = hasExplicitTasks ? customSprintTasks : getStoredSprintTasks(proyecto.id);
  const sprintTasks = (Array.isArray(rawTasks) ? rawTasks : []).filter(
    t => t && t.archived !== true && (!t.proyectoId || !proyecto.id || t.proyectoId === proyecto.id)
  );

  const existingMeta = proyecto.seguimiento?.sprintMeta;
  const shouldPreserveSyncedMeta =
    !hasExplicitTasks &&
    sprintTasks.length === 0 &&
    Boolean(existingMeta?.ultimaSincronizacion) &&
    Number(existingMeta?.totalFasesPlaybook) > 0;

  const tasksCompletadas = sprintTasks.filter(isTaskCompleted);
  const totalTasks = shouldPreserveSyncedMeta
    ? Number(existingMeta.totalFasesPlaybook)
    : (sprintTasks.length > 0 ? sprintTasks.length : 12);
  const completedCount = shouldPreserveSyncedMeta
    ? Number(existingMeta.fasesCompletadasCount) || 0
    : tasksCompletadas.length;
  const templateNames = shouldPreserveSyncedMeta
    ? (Array.isArray(existingMeta.templateNames) ? existingMeta.templateNames : [])
    : extractTemplateNames(sprintTasks, existingMeta?.templateNames || []);

  // Detección de fases específicas completadas (soporta legacy `fase-N` y normalized `work_tasks`)
  const isFaseCompletada = (faseId) => tasksCompletadas.some(t => {
    const idStr = String(t.id || '').toLowerCase();
    const tplTaskId = String(t.templateTaskId || '').toLowerCase();
    const legacyId = String(t.legacyTaskId || '').toLowerCase();
    const legacyPhaseKey = t.legacyPhaseIndex ? `fase-${t.legacyPhaseIndex}` : '';
    const titleStr = String(t.titulo || t.title || '').toLowerCase();
    return (
      idStr === faseId ||
      tplTaskId === faseId ||
      legacyId === faseId ||
      legacyPhaseKey === faseId ||
      titleStr.includes(faseId)
    );
  });

  const completionRatio = (sprintTasks.length > 0 || shouldPreserveSyncedMeta) && totalTasks > 0
    ? completedCount / totalTasks
    : 0;
  const isTwelvePhaseSet = totalTasks >= 12 && sprintTasks.some(t =>
    String(t.id || t.templateTaskId || t.legacyTaskId || '').startsWith('fase-') || t.legacyPhaseIndex != null
  );

  const fase4Completada = isFaseCompletada('fase-4');
  const fase8Completada = isFaseCompletada('fase-8') || isFaseCompletada('fase-7');
  const fase11Completada = isFaseCompletada('fase-9') || isFaseCompletada('fase-10') || isFaseCompletada('fase-11');
  const fase12Completada = isFaseCompletada('fase-12');

  // --- Detección de Eventos del Cliente ---
  const eventoFirma = Boolean(
    proyecto.contrato?.firmaCliente?.firmado ||
    proyecto.contrato?.firmaCliente?.firmaBase64 ||
    proyecto.portalConfig?.fase2Firmada ||
    ['firmado', 'en_desarrollo', 'entregado'].includes(proyecto.estado)
  );

  const eventoAnticipo = Boolean(
    proyecto.pagos?.anticipoEstado === 'confirmado' ||
    proyecto.pagos?.anticipoComprobante ||
    proyecto.pagos?.comprobanteUrl ||
    proyecto.portalConfig?.anticipoPagado ||
    proyecto.portalConfig?.comprobanteAnticipo
  );

  const eventoOnboarding = Boolean(
    proyecto.onboarding?.insumosValidados100 ||
    proyecto.onboarding?.completado ||
    proyecto.portalConfig?.fase3InsumosCompletos
  );

  // --- Detección de Eventos de la Agencia (12 Fases o Lista Dinámica) ---
  const eventoWireframes = Boolean(
    fase4Completada ||
    (isTwelvePhaseSet ? completedCount >= 3 : completionRatio >= 0.25) ||
    proyecto.wireframesAprobados
  );

  const eventoFrontend = Boolean(
    fase8Completada ||
    (isTwelvePhaseSet ? completedCount >= 6 : completionRatio >= 0.5) ||
    proyecto.frontendCompletado
  );

  const eventoQA = Boolean(
    fase11Completada ||
    (isTwelvePhaseSet ? completedCount >= 9 : completionRatio >= 0.75) ||
    proyecto.qaAprobado
  );

  const eventoLiquidacionEntrega = Boolean(
    proyecto.pagos?.saldoEstado === 'confirmado' ||
    proyecto.portalConfig?.fase4Liquidada ||
    proyecto.portalConfig?.liquidacionPagada ||
    fase12Completada ||
    ((sprintTasks.length > 0 || shouldPreserveSyncedMeta) && completedCount >= totalTasks && totalTasks > 0) ||
    proyecto.estado === 'entregado'
  );

  const nowFormatted = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });

  // Lista base de hitos (asegurando los 7 oficiales)
  const currentHitos = (proyecto.seguimiento?.hitos && proyecto.seguimiento.hitos.length > 0)
    ? proyecto.seguimiento.hitos
    : [
        { id: 'h-1', titulo: 'Firma del Contrato Legal & Aprobación de Términos', fase: 1, completado: false, fecha: 'Pendiente' },
        { id: 'h-2', titulo: 'Confirmación de Anticipo del 50%', fase: 1, completado: false, fecha: 'Pendiente' },
        { id: 'h-3', titulo: 'Recepción de Activos & Cuestionario de Onboarding', fase: 1, completado: false, fecha: 'Pendiente' },
        { id: 'h-4', titulo: 'Wireframes UX & Estructura de Mensajes StoryBrand', fase: 2, completado: false, fecha: 'Pendiente' },
        { id: 'h-5', titulo: 'Desarrollo Frontend Mobile-First & Integraciones', fase: 2, completado: false, fecha: 'Pendiente' },
        { id: 'h-6', titulo: 'Auditoría Launch QA & Core Web Vitals en Verde', fase: 3, completado: false, fecha: 'Pendiente' },
        { id: 'h-7', titulo: 'Liquidación Final & Entrega de Credenciales Oficiales', fase: 3, completado: false, fecha: 'Pendiente' }
      ];

  // Actualizar cada hito considerando Evento vs Manual
  const updatedHitos = currentHitos.map(h => {
    let autoCompleted = false;
    let eventReason = '';

    switch (h.id) {
      case 'h-1':
        autoCompleted = eventoFirma;
        eventReason = 'Firma digital registrada';
        break;
      case 'h-2':
        autoCompleted = eventoAnticipo;
        eventReason = 'Anticipo 50% confirmado';
        break;
      case 'h-3':
        autoCompleted = eventoOnboarding;
        eventReason = 'Onboarding & activos recibidos';
        break;
      case 'h-4':
        autoCompleted = eventoWireframes;
        eventReason = 'Wireframes & UX StoryBrand completados';
        break;
      case 'h-5':
        autoCompleted = eventoFrontend;
        eventReason = 'Frontend Mobile-First completado';
        break;
      case 'h-6':
        autoCompleted = eventoQA;
        eventReason = 'Auditoría Launch QA & Core Web Vitals';
        break;
      case 'h-7':
        autoCompleted = eventoLiquidacionEntrega;
        eventReason = 'Fase 12 & Liquidación final completada';
        break;
      default:
        break;
    }

    const isCompletado = h.completado || autoCompleted;
    const origen = autoCompleted ? 'auto' : (h.completado ? 'manual' : null);
    const fecha = isCompletado
      ? (h.fecha && h.fecha !== 'Pendiente' ? h.fecha : nowFormatted)
      : 'Pendiente';

    return {
      ...h,
      completado: isCompletado,
      fecha,
      origen,
      eventReason: autoCompleted ? eventReason : (h.eventReason || null)
    };
  });

  // --- Cálculo Ponderado de Porcentaje (Total 100%) ---
  // 1. Cliente: Firma (15%) + Anticipo 50% (15%) + Onboarding (10%) = 40%
  const pctCliente = (eventoFirma ? 15 : 0) + (eventoAnticipo ? 15 : 0) + (eventoOnboarding ? 10 : 0);

  // 2. Agencia: Tareas de ejecución (12 Fases o Lista Dinámica) = 45%
  const pctSprintFases = totalTasks > 0
    ? Math.round((Math.min(completedCount, totalTasks) / totalTasks) * 45)
    : 0;

  // 3. Cierre: Liquidación Final & Entrega Ejecutiva = 15%
  const pctCierre = eventoLiquidacionEntrega ? 15 : 0;

  // Porcentaje basado en eventos y tareas del sprint
  const pctPorEventos = Math.min(100, pctCliente + pctSprintFases + pctCierre);

  // Porcentaje fallback basado en checkboxes completados
  const hitosCompletadosCount = updatedHitos.filter(h => h.completado).length;
  const pctPorHitos = Math.round((hitosCompletadosCount / updatedHitos.length) * 100);

  // Tomamos el mayor de ambos para garantizar coherencia
  const porcentajeAvance = Math.min(100, Math.max(pctPorEventos, pctPorHitos));

  // Determinación de la fase actual (1, 2 o 3)
  let faseActual = 1;
  if (porcentajeAvance >= 85) faseActual = 3;
  else if (porcentajeAvance >= 40) faseActual = 2;

  // Actualizar estado general del proyecto si procede
  let nuevoEstado = proyecto.estado;
  if (porcentajeAvance >= 100) nuevoEstado = 'entregado';
  else if (porcentajeAvance >= 30 && nuevoEstado !== 'en_desarrollo' && nuevoEstado !== 'entregado') {
    nuevoEstado = 'en_desarrollo';
  }

  return {
    ...proyecto,
    estado: nuevoEstado,
    seguimiento: {
      ...(proyecto.seguimiento || {}),
      porcentajeAvance,
      faseActual,
      hitos: updatedHitos,
      sprintMeta: {
        totalFasesPlaybook: totalTasks,
        fasesCompletadasCount: completedCount,
        pctSprintFases,
        templateNames,
        ultimaSincronizacion: new Date().toISOString()
      }
    }
  };
}

/**
 * Sincroniza todos los proyectos guardados en Firestore con los eventos vigentes
 */
export async function syncAllProyectosWithEvents(customSprintTasks = null, targetProyectoId = null) {
  if (typeof window === 'undefined') return [];
  try {
    const [list, cloudWorkTasks, cloudWorkLists] = await Promise.all([
      getProyectosCloud(),
      customSprintTasks === null ? getWorkTasksCloud(targetProyectoId).catch(() => []) : Promise.resolve([]),
      getWorkListsCloud(targetProyectoId).catch(() => [])
    ]);
    if (!Array.isArray(list) || list.length === 0) return [];

    const listNameById = new Map(
      (Array.isArray(cloudWorkLists) ? cloudWorkLists : [])
        .filter(l => l && l.id)
        .map(l => [l.id, l.name])
    );

    const sourceTasks = Array.isArray(customSprintTasks)
      ? customSprintTasks
      : (Array.isArray(cloudWorkTasks) && cloudWorkTasks.length > 0 ? cloudWorkTasks : null);

    const enrichedTasks = Array.isArray(sourceTasks)
      ? sourceTasks.map(t => (t && !t.listName && t.listId && listNameById.has(t.listId))
          ? { ...t, listName: listNameById.get(t.listId) }
          : t)
      : null;

    const updated = list.map(p => {
      if (targetProyectoId && p.id !== targetProyectoId) {
        return p;
      }
      if (!Array.isArray(enrichedTasks)) {
        return evaluateProjectMilestones(p, null);
      }
      const hasScopedProjectIds = enrichedTasks.some(t => Boolean(t?.proyectoId));
      const projectTasks = hasScopedProjectIds
        ? enrichedTasks.filter(t => t && (!t.proyectoId || t.proyectoId === p.id))
        : enrichedTasks;
      return evaluateProjectMilestones(p, projectTasks);
    });

    for (const p of updated) {
      if (!targetProyectoId || p.id === targetProyectoId) {
        saveProyectoCloud(p).catch(() => {});
      }
    }

    // Notificar al bus de eventos de la aplicación
    window.dispatchEvent(new CustomEvent('goglite_proyectos_synced', {
      detail: { proyectos: updated, timestamp: Date.now() }
    }));

    return updated;
  } catch (e) {
    console.warn('[MilestoneSync] Error sincronizando todos los proyectos:', e);
    return [];
  }
}

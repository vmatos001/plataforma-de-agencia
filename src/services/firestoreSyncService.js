/**
 * Servicio Maestro de Persistencia en la Nube con Firebase Firestore
 * Centraliza la lectura, escritura y suscripción en tiempo real para:
 * - Portales de Cliente (/portales/{token})
 * - Proyectos y Contratos SOW (/proyectos/{id})
 * - Presupuestos y Cotizaciones (/presupuestos/{id})
 * - CRM Leads (/crm_leads/{id})
 * - Sprint Tasks (/sprint_tasks/{id})
 * 
 * Multiplataforma: Sincroniza PC, iPhone, Android y tabletas instantáneamente.
 */

import { db, auth, storage, ensureAuth } from './firebase';
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  where,
  writeBatch
} from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';

/**
 * Sanitizador recursivo para Firestore: elimina propiedades 'undefined' y convierte a tipos válidos
 */
function sanitizeForFirestore(obj) {
  if (obj === null || obj === undefined) return null;
  if (typeof obj !== 'object') return obj;
  if (obj instanceof Date) return obj.toISOString();
  if (Array.isArray(obj)) {
    return obj.map(sanitizeForFirestore).filter(x => x !== undefined);
  }
  const clean = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined && typeof val !== 'function') {
      clean[key] = sanitizeForFirestore(val);
    }
  }
  return clean;
}

// Purgar clave legacy compartida (v1) que acoplaba erróneamente leads, propuestas y contratos
if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem('goglite_deleted_records_v1');
  } catch {}
}

const PERMANENTLY_EXCLUDED_COMPANIES = [
  'multiservicios gisselle',
  'clínica dental escalón',
  'turisran',
  'turisran dominicana',
  'inmobiliaria punta cana prime',
  'clínicas dentales san salvador don pedro'
];

const PERMANENTLY_EXCLUDED_PRESUPUESTO_IDS = new Set([
  'prop-1792978056908',
  'p-2026-001'
]);

const PERMANENTLY_EXCLUDED_PROYECTO_IDS = new Set([
  'con-2026-001',
  'con-2026-002',
  'p-2026-do-001',
  'proj-turisran-do',
  'proj-prop-1792978056908',
  'prop-1792978056908',
  'proj-demo-1'
]);

const PERMANENTLY_EXCLUDED_CRM_LEAD_IDS = new Set([
  'crm-lead-1792969777629-cjfz'
]);

// Sets en memoria para exclusión defensiva de registros eliminados (sin usar localStorage)
const deletedCrmLeadsMemory = new Set(PERMANENTLY_EXCLUDED_CRM_LEAD_IDS);
const deletedPresupuestosMemory = new Set(PERMANENTLY_EXCLUDED_PRESUPUESTO_IDS);
const deletedProyectosMemory = new Set(PERMANENTLY_EXCLUDED_PROYECTO_IDS);

export function getDeletedCrmLeadsSet() {
  return new Set(deletedCrmLeadsMemory);
}

export function markCrmLeadDeleted(...leadIds) {
  for (const k of leadIds) {
    if (k && typeof k === 'string') {
      const clean = k.toLowerCase().trim();
      if (clean) deletedCrmLeadsMemory.add(clean);
    }
  }
  return new Set(deletedCrmLeadsMemory);
}

export function getDeletedPresupuestosSet() {
  return new Set(deletedPresupuestosMemory);
}

export function markPresupuestoDeleted(...presupuestoIds) {
  for (const k of presupuestoIds) {
    if (k && typeof k === 'string') {
      const clean = k.toLowerCase().trim();
      if (clean) deletedPresupuestosMemory.add(clean);
    }
  }
  return new Set(deletedPresupuestosMemory);
}

export function getDeletedProyectosSet() {
  return new Set(deletedProyectosMemory);
}

export function markProyectoDeleted(...proyectoIds) {
  for (const k of proyectoIds) {
    if (k && typeof k === 'string') {
      const clean = k.toLowerCase().trim();
      if (clean) deletedProyectosMemory.add(clean);
    }
  }
  return new Set(deletedProyectosMemory);
}

function isBannedDemoCompany(empresaOrName) {
  if (!empresaOrName) return false;
  const norm = String(empresaOrName).toLowerCase().trim();
  if (!norm) return false;
  return PERMANENTLY_EXCLUDED_COMPANIES.some(banned => norm.includes(banned));
}

/**
 * Evalúa exclusivamente si un Lead del CRM fue eliminado (independiente de Propuestas y Contratos)
 */
export function isExcludedCrmLead(empresaOrName, ...leadIds) {
  if (isBannedDemoCompany(empresaOrName)) return true;
  const deletedSet = getDeletedCrmLeadsSet();
  for (const rawKey of leadIds) {
    if (!rawKey) continue;
    const normKey = String(rawKey).toLowerCase().trim();
    if (normKey && deletedSet.has(normKey)) return true;
  }
  return false;
}

/**
 * Evalúa exclusivamente si una Propuesta/Presupuesto fue eliminada (nunca elimina ni afecta al Lead)
 */
export function isExcludedPresupuesto(empresaOrName, ...presupuestoIds) {
  if (isBannedDemoCompany(empresaOrName)) return true;
  const deletedSet = getDeletedPresupuestosSet();
  for (const rawKey of presupuestoIds) {
    if (!rawKey) continue;
    const normKey = String(rawKey).toLowerCase().trim();
    if (normKey && deletedSet.has(normKey)) return true;
  }
  return false;
}

/**
 * Evalúa exclusivamente si un Proyecto/Contrato SOW fue eliminado (nunca elimina al Lead ni a la Propuesta)
 */
export function isExcludedProyecto(empresaOrName, ...proyectoIds) {
  if (isBannedDemoCompany(empresaOrName)) return true;
  const deletedSet = getDeletedProyectosSet();
  for (const rawKey of proyectoIds) {
    if (!rawKey) continue;
    const normKey = String(rawKey).toLowerCase().trim();
    if (normKey && deletedSet.has(normKey)) return true;
  }
  return false;
}

// Alias de compatibilidad para código existente (sin mezclar nombres de empresas ni colecciones)
export const getDeletedRecordsSet = getDeletedProyectosSet;
export const markRecordDeleted = markProyectoDeleted;
export const isExcludedTestRecord = isExcludedProyecto;

// ============================================================================
// 1. PORTALES DE CLIENTES (/portales/{token})
// ============================================================================

/**
 * Obtiene el documento completo de un portal desde Firestore,
 * reconciliando automáticamente con proyectos, presupuestos y crm_leads en la nube.
 */
export async function getPortalCloud(token) {
  if (!token) return null;
  try {
    await ensureAuth();
    const cleanToken = String(token).trim();
    const portalRef = doc(db, 'portales', cleanToken);
    const snap = await getDoc(portalRef);
    let portalData = snap.exists() ? snap.data() : null;

    // Si falta proyecto, presupuesto o lead, buscar en las colecciones maestras de Firestore
    if (!portalData || !portalData.proyecto || !portalData.presupuesto || !portalData.lead) {
      const [cloudProjs, cloudProps, cloudLeads] = await Promise.all([
        getProyectosCloud().catch(() => []),
        getPresupuestosCloud().catch(() => []),
        getCrmLeadsCloud().catch(() => [])
      ]);

      const matchToken = (item) => {
        if (!item) return false;
        return (
          item.portalToken === cleanToken ||
          item.id === cleanToken ||
          item.leadId === cleanToken ||
          item.presupuestoId === cleanToken ||
          item.portalConfig?.presupuestoId === cleanToken ||
          item.codigo === cleanToken ||
          (item.id && cleanToken.includes(item.id)) ||
          (item.leadId && cleanToken.includes(item.leadId))
        );
      };

      const matchedPropFirst = portalData?.presupuesto || cloudProps.find(matchToken) || null;
      const propEmp = (matchedPropFirst?.cliente?.empresa || portalData?.proyecto?.cliente?.empresa || '').toLowerCase().trim();
      const propPhone = (matchedPropFirst?.cliente?.telefono || portalData?.proyecto?.cliente?.telefono || '').replace(/\D/g, '');

      const matchedLead = portalData?.lead || cloudLeads.find(l => {
        if (matchToken(l)) return true;
        const lEmp = (l.empresa || '').toLowerCase().trim();
        const lPhone = (l.telefono || '').replace(/\D/g, '');
        if (propPhone && lPhone && propPhone.length >= 8 && (lPhone === propPhone || lPhone.endsWith(propPhone.slice(-8)) || propPhone.endsWith(lPhone.slice(-8)))) {
          return true;
        }
        if (propEmp && lEmp && propEmp.length >= 5 && lEmp === propEmp) {
          return true;
        }
        return false;
      }) || null;

      const targetEmp = (matchedLead?.empresa || propEmp || '').toLowerCase().trim();

      const matchedProp = matchedPropFirst || cloudProps.find(p =>
        matchToken(p) || (targetEmp && p.cliente?.empresa && p.cliente.empresa.toLowerCase().trim() === targetEmp)
      ) || null;

      const matchedProj = portalData?.proyecto || cloudProjs.find(p =>
        matchToken(p) ||
        (matchedProp?.id && p.presupuestoId === matchedProp.id) ||
        (targetEmp && p.cliente?.empresa && p.cliente.empresa.toLowerCase().trim() === targetEmp)
      ) || null;

      if (matchedLead || matchedProp || matchedProj) {
        const mergedConfig = {
          ...(matchedLead?.portalConfig || {}),
          ...(matchedProj?.portalConfig || {}),
          ...(portalData?.portalConfig || {})
        };
        portalData = {
          ...(portalData || {}),
          token: cleanToken,
          lead: matchedLead || (matchedProj?.cliente ? {
            id: matchedProj.leadId || matchedProj.id,
            _syntheticPortalLead: !matchedProj.leadId,
            empresa: matchedProj.cliente.empresa,
            contacto: matchedProj.cliente.nombre,
            telefono: matchedProj.cliente.telefono,
            email: matchedProj.cliente.email,
            pais: matchedProj.pais || 'SV',
            portalToken: cleanToken
          } : (matchedProp?.cliente ? {
            id: matchedProp.leadId || matchedProp.id,
            _syntheticPortalLead: !matchedProp.leadId,
            empresa: matchedProp.cliente.empresa,
            contacto: matchedProp.cliente.nombre,
            telefono: matchedProp.cliente.telefono,
            email: matchedProp.cliente.email,
            pais: matchedProp.pais || 'SV',
            presupuestoMonto: Number(matchedProp.inversion?.precioTotal) || 0,
            presupuestoCodigo: matchedProp.codigo,
            portalToken: cleanToken
          } : null)),
          presupuesto: matchedProp,
          proyecto: matchedProj,
          portalConfig: mergedConfig
        };
      }
    }

    return portalData;
  } catch (err) {
    console.warn('[FirestoreSync] Error leyendo portal:', token, err);
  }
  return null;
}

/**
 * Guarda o actualiza el portal de un cliente en Firestore
 */
export async function savePortalCloud(token, portalData) {
  if (!token || !portalData) return null;
  try {
    await ensureAuth();
    const cleanToken = String(token).trim();
    const portalRef = doc(db, 'portales', cleanToken);
    const isPlainMap = (val) => val && typeof val === 'object' && !Array.isArray(val);
    const rawPayload = {
      token: cleanToken,
      updatedAt: new Date().toISOString()
    };
    if (isPlainMap(portalData.lead)) rawPayload.lead = portalData.lead;
    if (isPlainMap(portalData.presupuesto)) rawPayload.presupuesto = portalData.presupuesto;
    if (isPlainMap(portalData.proyecto)) rawPayload.proyecto = portalData.proyecto;
    if (isPlainMap(portalData.portalConfig)) rawPayload.portalConfig = portalData.portalConfig;
    if (isPlainMap(portalData.workflowData)) rawPayload.workflowData = portalData.workflowData;

    const payload = sanitizeForFirestore(rawPayload);
    await setDoc(portalRef, payload, { merge: true });
    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error guardando portal en Firestore:', token, err);
    return null;
  }
}

/**
 * Suscripción en tiempo real a cambios en el portal del cliente
 */
export function subscribePortalCloud(token, onUpdate) {
  if (!token || typeof onUpdate !== 'function') return () => {};
  try {
    const cleanToken = String(token).trim();
    const portalRef = doc(db, 'portales', cleanToken);
    return onSnapshot(portalRef, (snap) => {
      if (snap.exists()) {
        onUpdate(snap.data());
      }
    }, (err) => {
      console.warn('[FirestoreSync] Error en listener de portal:', err);
    });
  } catch (e) {
    console.warn('[FirestoreSync] No se pudo inicializar listener de portal:', e);
    return () => {};
  }
}

// ============================================================================
// 2. PROYECTOS Y CONTRATOS (/proyectos/{id})
// ============================================================================

/**
 * Obtiene todos los proyectos activos desde Firestore
 */
export async function getProyectosCloud() {
  try {
    await ensureAuth();
    const snap = await getDocs(collection(db, 'proyectos'));
    const list = [];
    snap.forEach(docSnap => {
      if (docSnap.exists()) {
        const data = docSnap.data() || {};
        const item = { ...data, id: data.id || docSnap.id, _firestoreDocId: docSnap.id };
        if (
          item.deleted === true ||
          item.isDemo === true ||
          item.estado === 'eliminado' ||
          item.hidden === true ||
          isExcludedProyecto(item.cliente?.empresa || item.cliente?.nombre || item.onboarding?.datos?.nombreComercial || item.nombre, item.id, item.codigo, item.presupuestoId, item.presupuestoCodigo, docSnap.id)
        ) {
          return;
        }
        list.push(item);
      }
    });
    return list;
  } catch (err) {
    console.warn('[FirestoreSync] Error obteniendo proyectos:', err);
    return [];
  }
}

/**
 * Guarda o actualiza un proyecto en Firestore
 */
export async function saveProyectoCloud(proyectoOrId, maybeProyecto = null) {
  const proyecto = (typeof proyectoOrId === 'string' && maybeProyecto && typeof maybeProyecto === 'object')
    ? { ...maybeProyecto, id: maybeProyecto.id || proyectoOrId }
    : proyectoOrId;
  if (!proyecto || !proyecto.id) return null;
  if (isExcludedProyecto(proyecto.cliente?.empresa || proyecto.cliente?.nombre, proyecto.id, proyecto.codigo, proyecto.presupuestoId, proyecto.presupuestoCodigo)) return null;
  try {
    await ensureAuth();
    const docId = String(proyecto.id).trim();
    const projRef = doc(db, 'proyectos', docId);
    const { _firestoreDocId, ...restProyecto } = proyecto;
    const payload = sanitizeForFirestore({
      ...restProyecto,
      id: docId,
      updatedAt: new Date().toISOString()
    });
    await setDoc(projRef, payload, { merge: true });

    // Sincronizar también el portal asociado si existe token
    const portalToken = proyecto.portalToken || proyecto.leadId || (proyecto.cliente?.empresa ? `portal-${docId}` : null);
    if (portalToken) {
      savePortalCloud(portalToken, {
        token: portalToken,
        lead: proyecto.cliente ? {
          id: proyecto.leadId || docId,
          empresa: proyecto.cliente.empresa,
          contacto: proyecto.cliente.nombre,
          telefono: proyecto.cliente.telefono,
          email: proyecto.cliente.email,
          pais: proyecto.cliente.pais || 'SV',
          portalToken
        } : null,
        proyecto: payload,
        portalConfig: proyecto.portalConfig || {}
      }).catch(() => {});
    }

    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error guardando proyecto:', proyecto.id, err);
    return null;
  }
}

/**
 * Elimina un proyecto de Firestore y lo registra en la lista de exclusión de proyectos (sin afectar Leads ni Propuestas)
 */
export async function deleteProyectoCloud(proyectoId, extraKeys = []) {
  if (!proyectoId && (!extraKeys || extraKeys.length === 0)) return false;
  markProyectoDeleted(proyectoId, ...(Array.isArray(extraKeys) ? extraKeys : [extraKeys]));
  try {
    await ensureAuth();
    const candidates = new Set([proyectoId, ...(Array.isArray(extraKeys) ? extraKeys : [])].filter(Boolean).map(x => String(x).trim()));
    for (const cId of candidates) {
      await deleteDoc(doc(db, 'proyectos', cId)).catch(() => {});
    }
    const snap = await getDocs(collection(db, 'proyectos')).catch(() => null);
    if (snap) {
      const deletions = [];
      snap.forEach(docSnap => {
        const d = docSnap.data() || {};
        if (
          candidates.has(docSnap.id) ||
          (d.id && candidates.has(String(d.id).trim())) ||
          (d.codigo && candidates.has(String(d.codigo).trim())) ||
          isExcludedProyecto(d.cliente?.empresa || d.cliente?.nombre, d.id, d.codigo, docSnap.id)
        ) {
          deletions.push(deleteDoc(docSnap.ref).catch(() => {}));
        }
      });
      await Promise.all(deletions);
    }

    // Desacoplamiento estricto: Desvincular proyectoId en crm_leads en Firestore sin eliminar el Lead ni la Propuesta
    const leadsSnap = await getDocs(collection(db, 'crm_leads')).catch(() => null);
    if (leadsSnap) {
      const leadUpdates = [];
      leadsSnap.forEach(lSnap => {
        if (lSnap.exists()) {
          const lData = lSnap.data() || {};
          const hasMatchingProj = (lData.proyectoId && candidates.has(String(lData.proyectoId).trim())) ||
                                  (lData.portalConfig?.proyectoId && candidates.has(String(lData.portalConfig.proyectoId).trim()));
          if (hasMatchingProj) {
            const nextEtapa = lData.etapa === 'cerrado_ganado' ? 'ganado' : lData.etapa;
            leadUpdates.push(
              setDoc(lSnap.ref, {
                proyectoId: null,
                etapa: nextEtapa,
                portalConfig: {
                  ...(lData.portalConfig || {}),
                  proyectoId: null
                },
                updatedAt: new Date().toISOString()
              }, { merge: true }).catch(() => {})
            );
          }
        }
      });
      await Promise.all(leadUpdates);
    }

    return true;
  } catch (err) {
    console.warn('[FirestoreSync] Error eliminando proyecto de Firestore:', proyectoId, err);
    return false;
  }
}

/**
 * Suscripción en tiempo real a la colección de proyectos
 */
export function subscribeProyectosCloud(onUpdate) {
  if (typeof onUpdate !== 'function') return () => {};
  try {
    return onSnapshot(collection(db, 'proyectos'), (snap) => {
      const list = [];
      snap.forEach(docSnap => {
        if (docSnap.exists()) {
          const data = docSnap.data() || {};
          const item = { ...data, id: data.id || docSnap.id, _firestoreDocId: docSnap.id };
          if (
            item.deleted === true ||
            item.isDemo === true ||
            item.estado === 'eliminado' ||
            item.hidden === true ||
            isExcludedProyecto(item.cliente?.empresa || item.cliente?.nombre, item.id, item.codigo, item.presupuestoId, item.presupuestoCodigo, docSnap.id)
          ) {
            return;
          }
          list.push(item);
        }
      });
      onUpdate(list);
    }, (err) => {
      console.warn('[FirestoreSync] Error en listener de proyectos:', err);
    });
  } catch (e) {
    console.warn('[FirestoreSync] No se pudo conectar listener de proyectos:', e);
    return () => {};
  }
}

// ============================================================================
// 3. CRM LEADS (/crm_leads/{id})
// ============================================================================

/**
 * Deduplica leads del CRM por teléfono normalizado (últimos 8-10 dígitos) o nombre exacto de empresa,
 * priorizando el registro maestro (crm-lead-* / lead-local-*) sobre registros sintéticos (prop-*).
 */
export function deduplicateCrmLeadsList(leadsList = []) {
  if (!Array.isArray(leadsList)) return [];
  const valid = leadsList.filter(l => l && l.id && !String(l.id).startsWith('prop-') && !l._syntheticPortalLead);
  const byKey = new Map();

  const scoreLead = (l) => {
    let score = 0;
    const idStr = String(l.id || '');
    if (idStr.startsWith('lead-local-') || idStr.startsWith('crm-lead-')) score += 50;
    if (Array.isArray(l.interacciones) && l.interacciones.length > 0) score += l.interacciones.length * 5;
    if (l.whatsappData?.mensajes?.length > 0) score += l.whatsappData.mensajes.length * 3;
    if (l.resumenEjecutivo) score += 10;
    if (l.presupuestoId) score += 10;
    if (l.etapa && l.etapa !== 'nuevo' && l.etapa !== 'contactado') score += 8;
    return score;
  };

  for (const item of valid) {
    const digits = String(item.telefono || item.whatsappData?.telefono || '').replace(/\D/g, '');
    const phoneKey = digits.length >= 8 ? `phone:${digits.slice(-8)}` : null;
    const empNorm = String(item.empresa || item.nombreEmpresa || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const empKey = empNorm.length >= 5 ? `emp:${empNorm}` : null;

    let matchKey = null;
    if (phoneKey && byKey.has(phoneKey)) matchKey = phoneKey;
    else if (empKey && byKey.has(empKey)) matchKey = empKey;

    if (!matchKey) {
      const primaryKey = phoneKey || empKey || `id:${item.id}`;
      byKey.set(primaryKey, item);
      if (phoneKey && empKey) byKey.set(empKey, item);
    } else {
      const existing = byKey.get(matchKey);
      if (existing.id === item.id) continue;
      const keepExisting = scoreLead(existing) >= scoreLead(item);
      const winner = keepExisting ? existing : item;
      const loser = keepExisting ? item : existing;

      // Fusionar interacciones sin duplicar IDs
      const interMap = new Map();
      [...(winner.interacciones || []), ...(loser.interacciones || [])].forEach(i => {
        if (i && i.id && !interMap.has(i.id)) interMap.set(i.id, i);
      });

      const merged = {
        ...loser,
        ...winner,
        id: winner.id,
        leadId: winner.leadId || winner.id,
        presupuestoId: winner.presupuestoId || loser.presupuestoId || null,
        presupuestoCodigo: winner.presupuestoCodigo || loser.presupuestoCodigo || null,
        presupuestoMonto: winner.presupuestoMonto || loser.presupuestoMonto || null,
        presupuestoEstado: winner.presupuestoEstado || loser.presupuestoEstado || null,
        interacciones: Array.from(interMap.values())
      };

      if (phoneKey) byKey.set(phoneKey, merged);
      if (empKey) byKey.set(empKey, merged);
    }
  }

  // Extraer valores únicos por id
  const uniqueById = new Map();
  for (const val of byKey.values()) {
    if (val && val.id) uniqueById.set(val.id, val);
  }
  return Array.from(uniqueById.values());
}

/**
 * Obtiene los leads comerciales desde Firestore
 */
export async function getCrmLeadsCloud() {
  try {
    await ensureAuth();
    const snap = await getDocs(collection(db, 'crm_leads'));
    const list = [];
    snap.forEach(docSnap => {
      if (docSnap.exists()) {
        const data = docSnap.data() || {};
        const item = { ...data, id: data.id || docSnap.id, _firestoreDocId: docSnap.id };
        if (
          item.deleted === true ||
          item.hidden === true ||
          item.estado === 'eliminado' ||
          String(docSnap.id).startsWith('prop-') ||
          String(item.id).startsWith('prop-') ||
          isExcludedCrmLead(item.empresa || item.nombreEmpresa || item.contacto, item.id, item.leadId, docSnap.id)
        ) {
          return;
        }
        list.push(item);
      }
    });
    return deduplicateCrmLeadsList(list);
  } catch (err) {
    console.warn('[FirestoreSync] Error obteniendo crm_leads:', err);
    return [];
  }
}

/**
 * Guarda o actualiza un lead en Firestore
 */
export async function saveCrmLeadCloud(lead) {
  if (!lead || !lead.id) return null;
  if (lead._syntheticPortalLead || String(lead.id).startsWith('prop-')) return null;
  if (isExcludedCrmLead(lead.empresa || lead.nombreEmpresa || lead.contacto, lead.id, lead.leadId)) return null;
  try {
    await ensureAuth();
    const docId = String(lead.id).trim();
    const leadRef = doc(db, 'crm_leads', docId);
    const { _firestoreDocId, _syntheticPortalLead, ...restLead } = lead;
    const payload = sanitizeForFirestore({
      ...restLead,
      id: docId,
      updatedAt: new Date().toISOString()
    });
    await setDoc(leadRef, payload, { merge: true });
    if (lead.portalToken) {
      savePortalCloud(lead.portalToken, {
        token: lead.portalToken,
        lead: payload,
        portalConfig: lead.portalConfig || {}
      }).catch(() => {});
    }
    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error guardando lead en Firestore:', lead.id, err);
    return null;
  }
}

/**
 * Elimina un lead de Firestore (sin afectar Propuestas ni Contratos)
 */
export async function deleteCrmLeadCloud(leadId, extraKeys = []) {
  if (!leadId) return false;
  markCrmLeadDeleted(leadId, ...(Array.isArray(extraKeys) ? extraKeys : [extraKeys]));
  try {
    await ensureAuth();
    const docId = String(leadId).trim();
    await setDoc(doc(db, 'crm_leads', docId), {
      deleted: true,
      hidden: true,
      estado: 'eliminado',
      updatedAt: new Date().toISOString()
    }, { merge: true });
    return true;
  } catch (err) {
    console.warn('[FirestoreSync] Error eliminando lead de Firestore:', leadId, err);
    return false;
  }
}

/**
 * Suscripción en tiempo real a los leads del CRM
 */
export function subscribeCrmLeadsCloud(onUpdate) {
  if (typeof onUpdate !== 'function') return () => {};
  try {
    return onSnapshot(collection(db, 'crm_leads'), (snap) => {
      const list = [];
      snap.forEach(docSnap => {
        if (docSnap.exists()) {
          const data = docSnap.data() || {};
          const item = { ...data, id: data.id || docSnap.id, _firestoreDocId: docSnap.id };
          if (
            item.deleted === true ||
            item.hidden === true ||
            item.estado === 'eliminado' ||
            String(docSnap.id).startsWith('prop-') ||
            String(item.id).startsWith('prop-') ||
            isExcludedCrmLead(item.empresa || item.nombreEmpresa || item.contacto, item.id, item.leadId, docSnap.id)
          ) {
            return;
          }
          list.push(item);
        }
      });
      onUpdate(deduplicateCrmLeadsList(list));
    }, (err) => {
      console.warn('[FirestoreSync] Error en listener de crm_leads:', err);
    });
  } catch (e) {
    console.warn('[FirestoreSync] No se pudo inicializar listener de crm_leads:', e);
    return () => {};
  }
}

// ============================================================================
// 4. PRESUPUESTOS Y COTIZACIONES (/presupuestos/{id})
// ============================================================================

/**
 * Obtiene las cotizaciones desde Firestore
 */
export async function getPresupuestosCloud() {
  try {
    await ensureAuth();
    const snap = await getDocs(collection(db, 'presupuestos'));
    const list = [];
    snap.forEach(docSnap => {
      if (docSnap.exists()) {
        const data = docSnap.data() || {};
        const item = { ...data, id: data.id || docSnap.id, _firestoreDocId: docSnap.id };
        if (
          item.deleted === true ||
          item.hidden === true ||
          item.estado === 'eliminado' ||
          isExcludedPresupuesto(item.cliente?.empresa || item.cliente?.nombre, item.id, item.codigo, docSnap.id)
        ) {
          return;
        }
        list.push(item);
      }
    });
    return list;
  } catch (err) {
    console.warn('[FirestoreSync] Error obteniendo presupuestos:', err);
    return [];
  }
}

/**
 * Guarda o actualiza un presupuesto en Firestore
 */
export async function savePresupuestoCloud(presupuesto) {
  if (!presupuesto || !presupuesto.id) return null;
  if (isExcludedPresupuesto(presupuesto.cliente?.empresa || presupuesto.cliente?.nombre, presupuesto.id, presupuesto.codigo)) return null;
  try {
    await ensureAuth();
    const docId = String(presupuesto.id).trim();
    const presRef = doc(db, 'presupuestos', docId);
    const { _firestoreDocId, ...restPresupuesto } = presupuesto;
    const payload = sanitizeForFirestore({
      ...restPresupuesto,
      id: docId,
      updatedAt: new Date().toISOString()
    });
    await setDoc(presRef, payload, { merge: true });
    if (presupuesto.portalToken) {
      savePortalCloud(presupuesto.portalToken, {
        token: presupuesto.portalToken,
        presupuesto: payload
      }).catch(() => {});
    }
    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error guardando presupuesto en Firestore:', presupuesto.id, err);
    return null;
  }
}

/**
 * Elimina un presupuesto de Firestore y lo registra en la lista de exclusión de presupuestos (nunca elimina al Lead)
 */
export async function deletePresupuestoCloud(presupuestoId, extraKeys = []) {
  if (!presupuestoId && (!extraKeys || extraKeys.length === 0)) return false;
  markPresupuestoDeleted(presupuestoId, ...(Array.isArray(extraKeys) ? extraKeys : [extraKeys]));
  try {
    await ensureAuth();
    const candidates = new Set([presupuestoId, ...(Array.isArray(extraKeys) ? extraKeys : [])].filter(Boolean).map(x => String(x).trim()));
    for (const cId of candidates) {
      await deleteDoc(doc(db, 'presupuestos', cId)).catch(() => {});
    }
    const snap = await getDocs(collection(db, 'presupuestos')).catch(() => null);
    if (snap) {
      const deletions = [];
      snap.forEach(docSnap => {
        const d = docSnap.data() || {};
        if (
          candidates.has(docSnap.id) ||
          (d.id && candidates.has(String(d.id).trim())) ||
          (d.codigo && candidates.has(String(d.codigo).trim())) ||
          isExcludedPresupuesto(d.cliente?.empresa || d.cliente?.nombre, d.id, d.codigo, docSnap.id)
        ) {
          deletions.push(deleteDoc(docSnap.ref).catch(() => {}));
        }
      });
      await Promise.all(deletions);
    }

    // Desacoplamiento estricto: Desvincular propuesta en crm_leads en Firestore sin eliminar el Lead
    const leadsSnap = await getDocs(collection(db, 'crm_leads')).catch(() => null);
    if (leadsSnap) {
      const leadUpdates = [];
      leadsSnap.forEach(lSnap => {
        if (lSnap.exists()) {
          const lData = lSnap.data() || {};
          const hasMatchingProp = (lData.presupuestoId && candidates.has(String(lData.presupuestoId).trim())) ||
                                  (lData.presupuestoCodigo && candidates.has(String(lData.presupuestoCodigo).trim()));
          if (hasMatchingProp) {
            leadUpdates.push(
              setDoc(lSnap.ref, {
                presupuestoId: null,
                presupuestoCodigo: null,
                presupuestoMonto: null,
                presupuestoEstado: null,
                portalConfig: {
                  ...(lData.portalConfig || {}),
                  presupuestoId: null,
                  estadoPropuesta: null,
                  fase1Aprobada: false
                },
                updatedAt: new Date().toISOString()
              }, { merge: true }).catch(() => {})
            );
          }
        }
      });
      await Promise.all(leadUpdates);
    }

    return true;
  } catch (err) {
    console.warn('[FirestoreSync] Error eliminando presupuesto de Firestore:', presupuestoId, err);
    return false;
  }
}

/**
 * Suscripción en tiempo real a presupuestos
 */
export function subscribePresupuestosCloud(onUpdate) {
  if (typeof onUpdate !== 'function') return () => {};
  try {
    return onSnapshot(collection(db, 'presupuestos'), (snap) => {
      const list = [];
      snap.forEach(docSnap => {
        if (docSnap.exists()) {
          const data = docSnap.data() || {};
          const item = { ...data, id: data.id || docSnap.id, _firestoreDocId: docSnap.id };
          if (
            item.deleted === true ||
            item.hidden === true ||
            item.estado === 'eliminado' ||
            isExcludedPresupuesto(item.cliente?.empresa || item.cliente?.nombre, item.id, item.codigo, docSnap.id)
          ) {
            return;
          }
          list.push(item);
        }
      });
      onUpdate(list);
    }, (err) => {
      console.warn('[FirestoreSync] Error en listener de presupuestos:', err);
    });
  } catch (e) {
    console.warn('[FirestoreSync] No se pudo inicializar listener de presupuestos:', e);
    return () => {};
  }
}

// ============================================================================
// 5. TAREAS DE SPRINT KANBAN (/sprint_tasks/{id})
// ============================================================================

/**
 * Obtiene las tareas de desarrollo desde Firestore
 */
export async function getSprintTasksCloud(proyectoId = null) {
  try {
    await ensureAuth();
    let q = collection(db, 'sprint_tasks');
    if (proyectoId) {
      q = query(q, where('proyectoId', '==', String(proyectoId)));
    }
    const snap = await getDocs(q);
    const list = [];
    snap.forEach(docSnap => {
      if (docSnap.exists()) {
        list.push({ id: docSnap.id, ...docSnap.data() });
      }
    });
    return list;
  } catch (err) {
    console.warn('[FirestoreSync] Error obteniendo sprint_tasks:', err);
    return [];
  }
}

/**
 * Guarda o actualiza una tarea de desarrollo en Firestore
 */
export async function saveSprintTaskCloud(task) {
  if (!task || !task.id) return null;
  try {
    await ensureAuth();
    const docId = String(task.id).trim();
    const taskRef = doc(db, 'sprint_tasks', docId);
    const payload = sanitizeForFirestore({
      ...task,
      id: docId,
      updatedAt: new Date().toISOString()
    });
    await setDoc(taskRef, payload, { merge: true });
    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error guardando sprint_task:', task.id, err);
    return null;
  }
}

// ============================================================================
// 6. ESTADO DE MÓDULOS INTERNOS (/app_state/{docId})
//    Finanzas, PRD Técnico, StoryBrand, Launch QA, Repo Vault
// ============================================================================

/**
 * Obtiene el estado de un módulo interno desde Firestore
 */
export async function getAppStateCloud(docId) {
  if (!docId) return null;
  try {
    await ensureAuth();
    const cleanId = String(docId).trim();
    const snap = await getDoc(doc(db, 'app_state', cleanId));
    if (snap.exists()) {
      return snap.data()?.payload ?? null;
    }
  } catch (err) {
    console.warn('[FirestoreSync] Error leyendo app_state:', docId, err);
  }
  return null;
}

/**
 * Guarda o actualiza el estado de un módulo interno en Firestore
 */
export async function saveAppStateCloud(docId, moduleName, payloadData) {
  if (!docId || payloadData === undefined) return null;
  try {
    await ensureAuth();
    const cleanId = String(docId).trim();
    const docRef = doc(db, 'app_state', cleanId);
    const record = sanitizeForFirestore({
      id: cleanId,
      module: String(moduleName || cleanId),
      payload: payloadData,
      updatedAt: new Date().toISOString()
    });
    await setDoc(docRef, record, { merge: true });
    return record;
  } catch (err) {
    console.warn('[FirestoreSync] Error guardando app_state:', docId, err);
    return null;
  }
}

/**
 * Suscripción en tiempo real a un documento de estado de módulo interno
 */
export function subscribeAppStateCloud(docId, onUpdate) {
  if (!docId || typeof onUpdate !== 'function') return () => {};
  try {
    const cleanId = String(docId).trim();
    return onSnapshot(doc(db, 'app_state', cleanId), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data && data.payload !== undefined) {
          onUpdate(data.payload);
        }
      }
    }, (err) => {
      console.warn('[FirestoreSync] Error en listener de app_state:', docId, err);
    });
  } catch (e) {
    return () => {};
  }
}

// ============================================================================
// 7. FIREBASE CLOUD STORAGE PARA COMPROBANTES BANCARIOS
// ============================================================================

/**
 * Sube la captura de un comprobante bancario a Firebase Cloud Storage
 * y retorna la URL pública de descarga. Si Storage falla o está offline,
 * retorna el DataURL optimizado para que nunca se pierda el comprobante.
 */
export async function uploadReceiptToCloudStorage(dataUrl, fileName = 'comprobante.jpg', token = 'general', type = 'advance') {
  if (!dataUrl || typeof dataUrl !== 'string') return '';
  if (!dataUrl.startsWith('data:')) return dataUrl;
  try {
    await ensureAuth();
    const safeToken = String(token || 'general').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeName = String(fileName || 'comprobante.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `comprobantes/${safeToken}/${type}_${Date.now()}_${safeName}`;
    const fileRef = ref(storage, storagePath);
    await uploadString(fileRef, dataUrl, 'data_url');
    const publicDownloadUrl = await getDownloadURL(fileRef);
    return publicDownloadUrl || dataUrl;
  } catch (err) {
    console.warn('[CloudStorage] Fallback a imagen optimizada inline:', err?.message || err);
    return dataUrl;
  }
}

// ============================================================================
// 8. SITIOS CMS MULTI-TENANT (/cms_sites/{siteSlug})
// ============================================================================

/**
 * Obtiene la configuración y contenido vivo de un sitio CMS por su slug
 */
export async function getCmsSiteCloud(siteSlug) {
  if (!siteSlug) return null;
  try {
    await ensureAuth();
    const cleanSlug = String(siteSlug).toLowerCase().trim().replace(/[^a-z0-9-]/g, '-');
    const snap = await getDoc(doc(db, 'cms_sites', cleanSlug));
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() };
    }
  } catch (err) {
    console.warn('[FirestoreSync] Error leyendo cms_site:', siteSlug, err);
  }
  return null;
}

/**
 * Guarda o actualiza el contenido de un sitio CMS en tiempo real
 */
export async function saveCmsSiteCloud(siteSlug, sitePayload) {
  if (!siteSlug || !sitePayload) return null;
  try {
    await ensureAuth();
    const cleanSlug = String(siteSlug).toLowerCase().trim().replace(/[^a-z0-9-]/g, '-');
    const docRef = doc(db, 'cms_sites', cleanSlug);
    const payload = sanitizeForFirestore({
      ...sitePayload,
      slug: cleanSlug,
      nombre: sitePayload.nombre || cleanSlug,
      contenido: sitePayload.contenido || {},
      updatedAt: new Date().toISOString()
    });
    await setDoc(docRef, payload, { merge: true });
    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error guardando cms_site:', siteSlug, err);
    return null;
  }
}

/**
 * Suscripción en tiempo real al sitio CMS de un cliente
 */
export function subscribeCmsSiteCloud(siteSlug, onUpdate) {
  if (!siteSlug || typeof onUpdate !== 'function') return () => {};
  try {
    const cleanSlug = String(siteSlug).toLowerCase().trim().replace(/[^a-z0-9-]/g, '-');
    return onSnapshot(doc(db, 'cms_sites', cleanSlug), (snap) => {
      if (snap.exists()) {
        onUpdate({ id: snap.id, ...snap.data() });
      }
    }, (err) => {
      console.warn('[FirestoreSync] Error en listener cms_site:', err);
    });
  } catch (e) {
    return () => {};
  }
}

// ============================================================================
// 9. CONFIGURACIÓN DE AGENCIA Y EQUIPO (/agency_config/*, /team_members/*)
// ============================================================================

/**
 * Obtiene el branding público de la agencia (/agency_config/branding_public)
 */
export async function getPublicBrandingCloud() {
  try {
    const snap = await getDoc(doc(db, 'agency_config', 'branding_public'));
    if (snap.exists()) {
      return snap.data();
    }
  } catch (err) {
    console.warn('[FirestoreSync] Error leyendo branding_public:', err);
  }
  return null;
}

/**
 * Guarda o actualiza el branding público de la agencia (/agency_config/branding_public)
 */
export async function savePublicBrandingCloud(branding) {
  if (!branding || typeof branding !== 'object') return null;
  try {
    await ensureAuth();
    const payload = sanitizeForFirestore({
      ...branding,
      updatedAt: new Date().toISOString()
    });
    await setDoc(doc(db, 'agency_config', 'branding_public'), payload, { merge: true });
    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error guardando branding_public:', err);
    return null;
  }
}

/**
 * Obtiene la configuración del workspace de la agencia (/agency_config/workspace_settings)
 */
export async function getWorkspaceSettingsCloud() {
  try {
    await ensureAuth();
    const snap = await getDoc(doc(db, 'agency_config', 'workspace_settings'));
    if (snap.exists()) {
      return snap.data();
    }
  } catch (err) {
    console.warn('[FirestoreSync] Error leyendo workspace_settings:', err);
  }
  return null;
}

/**
 * Guarda o actualiza la configuración del workspace de la agencia (/agency_config/workspace_settings)
 */
export async function saveWorkspaceSettingsCloud(settings) {
  if (!settings || typeof settings !== 'object') return null;
  try {
    await ensureAuth();
    const payload = sanitizeForFirestore({
      ...settings,
      updatedAt: new Date().toISOString()
    });
    await setDoc(doc(db, 'agency_config', 'workspace_settings'), payload, { merge: true });
    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error guardando workspace_settings:', err);
    return null;
  }
}

/**
 * Obtiene los miembros del equipo desde /team_members
 */
export async function getTeamMembersCloud() {
  try {
    await ensureAuth();
    const snap = await getDocs(collection(db, 'team_members'));
    const list = [];
    snap.forEach(docSnap => {
      if (docSnap.exists()) {
        const data = docSnap.data() || {};
        if (data.deleted === true) return;
        list.push({ ...data, id: data.id || docSnap.id });
      }
    });
    return list;
  } catch (err) {
    console.warn('[FirestoreSync] Error obteniendo team_members:', err);
    return [];
  }
}

/**
 * Suscripción en tiempo real a /team_members
 */
export function subscribeTeamMembersCloud(cb) {
  if (typeof cb !== 'function') return () => {};
  try {
    return onSnapshot(collection(db, 'team_members'), (snap) => {
      const list = [];
      snap.forEach(docSnap => {
        if (docSnap.exists()) {
          const data = docSnap.data() || {};
          if (data.deleted === true) return;
          list.push({ ...data, id: data.id || docSnap.id });
        }
      });
      cb(list);
    }, (err) => {
      console.warn('[FirestoreSync] Error en listener team_members:', err);
    });
  } catch (err) {
    return () => {};
  }
}

/**
 * Crea o actualiza un miembro del equipo en /team_members/{id}
 */
export async function saveTeamMemberCloud(member) {
  if (!member || !member.id) return null;
  try {
    await ensureAuth();
    const docId = String(member.id).trim();
    const payload = sanitizeForFirestore({
      ...member,
      id: docId,
      updatedAt: new Date().toISOString()
    });
    await setDoc(doc(db, 'team_members', docId), payload, { merge: true });
    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error guardando team_member:', member.id, err);
    return null;
  }
}

/**
 * Elimina un miembro del equipo en /team_members/{id}
 */
export async function deleteTeamMemberCloud(id) {
  if (!id) return false;
  try {
    await ensureAuth();
    const docId = String(id).trim();
    await deleteDoc(doc(db, 'team_members', docId));
    return true;
  } catch (err) {
    console.warn('[FirestoreSync] Error eliminando team_member:', id, err);
    return false;
  }
}

// ============================================================================
// 10. MOTOR DE TRABAJO CLICKUP-GRADE (/work_lists, /work_tasks, /work_comments, /work_time_entries, /work_templates)
// ============================================================================

/**
 * Obtiene listas de trabajo activas desde /work_lists (opcionalmente filtradas por proyectoId)
 */
export async function getWorkListsCloud(proyectoId = null) {
  try {
    await ensureAuth();
    let q = collection(db, 'work_lists');
    if (proyectoId) {
      q = query(q, where('proyectoId', '==', String(proyectoId)));
    }
    const snap = await getDocs(q);
    const list = [];
    snap.forEach(docSnap => {
      if (docSnap.exists()) {
        const data = docSnap.data() || {};
        if (data.archived === true) return;
        list.push({ ...data, id: data.id || docSnap.id });
      }
    });
    list.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
    return list;
  } catch (err) {
    console.warn('[FirestoreSync] Error obteniendo work_lists:', err);
    return [];
  }
}

/**
 * Suscripción en tiempo real a /work_lists
 */
export function subscribeWorkListsCloud(proyectoIdOrNull, cb) {
  if (typeof cb !== 'function') return () => {};
  try {
    let q = collection(db, 'work_lists');
    if (proyectoIdOrNull) {
      q = query(q, where('proyectoId', '==', String(proyectoIdOrNull)));
    }
    return onSnapshot(q, (snap) => {
      const list = [];
      snap.forEach(docSnap => {
        if (docSnap.exists()) {
          const data = docSnap.data() || {};
          if (data.archived === true) return;
          list.push({ ...data, id: data.id || docSnap.id });
        }
      });
      list.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
      cb(list);
    }, (err) => {
      console.warn('[FirestoreSync] Error en listener work_lists:', err);
    });
  } catch (err) {
    return () => {};
  }
}

/**
 * Guarda o actualiza una lista de trabajo en /work_lists/{id}
 */
export async function saveWorkListCloud(list) {
  if (!list || !list.id) return null;
  try {
    await ensureAuth();
    const docId = String(list.id).trim();
    const payload = sanitizeForFirestore({
      archived: false,
      ...list,
      id: docId,
      serviceCategory: list.serviceCategory || list.category || 'custom',
      updatedAt: new Date().toISOString()
    });
    await setDoc(doc(db, 'work_lists', docId), payload, { merge: true });
    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error guardando work_list:', list.id, err);
    return null;
  }
}

/**
 * Archiva una lista de trabajo en /work_lists/{id}
 */
export async function archiveWorkListCloud(id) {
  if (!id) return false;
  try {
    await ensureAuth();
    const docId = String(id).trim();
    await setDoc(doc(db, 'work_lists', docId), {
      archived: true,
      archivedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }, { merge: true });
    return true;
  } catch (err) {
    console.warn('[FirestoreSync] Error archivando work_list:', id, err);
    return false;
  }
}

/**
 * Obtiene tareas activas desde /work_tasks (opcionalmente filtradas por proyectoId)
 */
export async function getWorkTasksCloud(proyectoId = null) {
  try {
    await ensureAuth();
    let q = collection(db, 'work_tasks');
    if (proyectoId) {
      q = query(q, where('proyectoId', '==', String(proyectoId)));
    }
    const snap = await getDocs(q);
    const list = [];
    snap.forEach(docSnap => {
      if (docSnap.exists()) {
        const data = docSnap.data() || {};
        if (data.archived === true) return;
        list.push({ ...data, id: data.id || docSnap.id });
      }
    });
    list.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
    return list;
  } catch (err) {
    console.warn('[FirestoreSync] Error obteniendo work_tasks:', err);
    return [];
  }
}

/**
 * Suscripción en tiempo real a /work_tasks
 */
export function subscribeWorkTasksCloud(proyectoIdOrNull, cb) {
  if (typeof cb !== 'function') return () => {};
  try {
    let q = collection(db, 'work_tasks');
    if (proyectoIdOrNull) {
      q = query(q, where('proyectoId', '==', String(proyectoIdOrNull)));
    }
    return onSnapshot(q, (snap) => {
      const list = [];
      snap.forEach(docSnap => {
        if (docSnap.exists()) {
          const data = docSnap.data() || {};
          if (data.archived === true) return;
          list.push({ ...data, id: data.id || docSnap.id });
        }
      });
      list.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
      cb(list);
    }, (err) => {
      console.warn('[FirestoreSync] Error en listener work_tasks:', err);
    });
  } catch (err) {
    return () => {};
  }
}

/**
 * Guarda o actualiza una tarea en /work_tasks/{id}
 */
export async function saveWorkTaskCloud(task) {
  if (!task || !task.id) return null;
  try {
    await ensureAuth();
    const docId = String(task.id).trim();
    const payload = sanitizeForFirestore({
      archived: false,
      ...task,
      id: docId,
      updatedAt: new Date().toISOString()
    });
    await setDoc(doc(db, 'work_tasks', docId), payload, { merge: true });
    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error guardando work_task:', task.id, err);
    return null;
  }
}

/**
 * Guarda un lote de tareas en /work_tasks mediante writeBatch
 */
export async function saveWorkTasksBatchCloud(tasks = []) {
  if (!Array.isArray(tasks) || tasks.length === 0) return [];
  try {
    await ensureAuth();
    const now = new Date().toISOString();
    const payloads = [];
    const CHUNK_SIZE = 450;

    for (let i = 0; i < tasks.length; i += CHUNK_SIZE) {
      const chunk = tasks.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const task of chunk) {
        if (!task || !task.id) continue;
        const docId = String(task.id).trim();
        const payload = sanitizeForFirestore({
          archived: false,
          ...task,
          id: docId,
          updatedAt: now
        });
        batch.set(doc(db, 'work_tasks', docId), payload, { merge: true });
        payloads.push(payload);
      }
      await batch.commit();
    }
    return payloads;
  } catch (err) {
    console.warn('[FirestoreSync] Error en batch de work_tasks:', err);
    return [];
  }
}

/**
 * Archiva una tarea en /work_tasks/{id}
 */
export async function archiveWorkTaskCloud(id) {
  if (!id) return false;
  try {
    await ensureAuth();
    const docId = String(id).trim();
    await setDoc(doc(db, 'work_tasks', docId), {
      archived: true,
      archivedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }, { merge: true });
    return true;
  } catch (err) {
    console.warn('[FirestoreSync] Error archivando work_task:', id, err);
    return false;
  }
}

/**
 * Suscripción en tiempo real a comentarios de una tarea en /work_comments
 */
export function subscribeWorkCommentsCloud(taskId, cb) {
  if (!taskId || typeof cb !== 'function') return () => {};
  try {
    const q = query(collection(db, 'work_comments'), where('taskId', '==', String(taskId)));
    return onSnapshot(q, (snap) => {
      const list = [];
      snap.forEach(docSnap => {
        if (docSnap.exists()) {
          const data = docSnap.data() || {};
          list.push({ ...data, id: data.id || docSnap.id });
        }
      });
      list.sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
      cb(list);
    }, (err) => {
      console.warn('[FirestoreSync] Error en listener work_comments:', err);
    });
  } catch (err) {
    return () => {};
  }
}

/**
 * Crea un comentario en /work_comments/{id}
 */
export async function addWorkCommentCloud(comment) {
  if (!comment || !comment.taskId) return null;
  try {
    await ensureAuth();
    const docId = comment.id
      ? String(comment.id).trim()
      : `wcm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    const payload = sanitizeForFirestore({
      isInternal: false,
      ...comment,
      id: docId,
      taskId: String(comment.taskId),
      createdAt: comment.createdAt || now,
      updatedAt: now
    });
    await setDoc(doc(db, 'work_comments', docId), payload, { merge: true });
    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error agregando work_comment:', err);
    return null;
  }
}

/**
 * Actualiza un comentario existente en /work_comments/{id}
 */
export async function updateWorkCommentCloud(comment) {
  if (!comment || !comment.id) return null;
  try {
    await ensureAuth();
    const docId = String(comment.id).trim();
    const payload = sanitizeForFirestore({
      ...comment,
      id: docId,
      updatedAt: new Date().toISOString()
    });
    await setDoc(doc(db, 'work_comments', docId), payload, { merge: true });
    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error actualizando work_comment:', comment.id, err);
    return null;
  }
}

/**
 * Obtiene registros de tiempo desde /work_time_entries
 */
export async function getWorkTimeEntriesCloud(proyectoId = null) {
  try {
    await ensureAuth();
    let q = collection(db, 'work_time_entries');
    if (proyectoId) {
      q = query(q, where('proyectoId', '==', String(proyectoId)));
    }
    const snap = await getDocs(q);
    const list = [];
    snap.forEach(docSnap => {
      if (docSnap.exists()) {
        const data = docSnap.data() || {};
        list.push({ ...data, id: data.id || docSnap.id });
      }
    });
    list.sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')));
    return list;
  } catch (err) {
    console.warn('[FirestoreSync] Error obteniendo work_time_entries:', err);
    return [];
  }
}

/**
 * Suscripción en tiempo real a /work_time_entries
 */
export function subscribeWorkTimeEntriesCloud(cb) {
  if (typeof cb !== 'function') return () => {};
  try {
    return onSnapshot(collection(db, 'work_time_entries'), (snap) => {
      const list = [];
      snap.forEach(docSnap => {
        if (docSnap.exists()) {
          const data = docSnap.data() || {};
          list.push({ ...data, id: data.id || docSnap.id });
        }
      });
      list.sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')));
      cb(list);
    }, (err) => {
      console.warn('[FirestoreSync] Error en listener work_time_entries:', err);
    });
  } catch (err) {
    return () => {};
  }
}

/**
 * Agrega un registro de tiempo en /work_time_entries/{id}
 */
export async function addWorkTimeEntryCloud(entry) {
  if (!entry || typeof entry !== 'object') return null;
  try {
    await ensureAuth();
    const docId = entry.id
      ? String(entry.id).trim()
      : `wte-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();
    const authUid = auth?.currentUser?.uid || '';
    const payload = sanitizeForFirestore({
      ...entry,
      id: docId,
      userId: authUid || entry.userId || 'staff',
      memberId: entry.memberId || entry.userId || authUid || 'staff',
      date: entry.date || now.slice(0, 10),
      createdAt: entry.createdAt || now,
      updatedAt: now
    });
    await setDoc(doc(db, 'work_time_entries', docId), payload, { merge: true });
    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error agregando work_time_entry:', err);
    return null;
  }
}

/**
 * Obtiene plantillas de trabajo personalizadas desde /work_templates
 */
export async function getWorkTemplatesCloud() {
  try {
    await ensureAuth();
    const snap = await getDocs(collection(db, 'work_templates'));
    const list = [];
    snap.forEach(docSnap => {
      if (docSnap.exists()) {
        const data = docSnap.data() || {};
        if (data.deleted === true) return;
        list.push({ ...data, id: data.id || docSnap.id });
      }
    });
    return list;
  } catch (err) {
    console.warn('[FirestoreSync] Error obteniendo work_templates:', err);
    return [];
  }
}

/**
 * Suscripción en tiempo real a /work_templates
 */
export function subscribeWorkTemplatesCloud(cb) {
  if (typeof cb !== 'function') return () => {};
  try {
    return onSnapshot(collection(db, 'work_templates'), (snap) => {
      const list = [];
      snap.forEach(docSnap => {
        if (docSnap.exists()) {
          const data = docSnap.data() || {};
          if (data.deleted === true) return;
          list.push({ ...data, id: data.id || docSnap.id });
        }
      });
      cb(list);
    }, (err) => {
      console.warn('[FirestoreSync] Error en listener work_templates:', err);
    });
  } catch (err) {
    return () => {};
  }
}

/**
 * Guarda o actualiza una plantilla en /work_templates/{id}
 */
export async function saveWorkTemplateCloud(tpl) {
  if (!tpl || !tpl.id) return null;
  try {
    await ensureAuth();
    const docId = String(tpl.id).trim();
    const payload = sanitizeForFirestore({
      ...tpl,
      id: docId,
      niche: tpl.niche || tpl.category || 'custom',
      updatedAt: new Date().toISOString()
    });
    await setDoc(doc(db, 'work_templates', docId), payload, { merge: true });
    return payload;
  } catch (err) {
    console.warn('[FirestoreSync] Error guardando work_template:', tpl.id, err);
    return null;
  }
}

/**
 * Elimina una plantilla de /work_templates/{id}
 */
export async function deleteWorkTemplateCloud(id) {
  if (!id) return false;
  try {
    await ensureAuth();
    const docId = String(id).trim();
    await deleteDoc(doc(db, 'work_templates', docId));
    return true;
  } catch (err) {
    console.warn('[FirestoreSync] Error eliminando work_template:', id, err);
    return false;
  }
}

/**
 * Obtiene el timer de sprint específico de un usuario (/app_state/sprint_timer_${userId})
 */
export async function getUserSprintTimerCloud(userId) {
  if (!userId) return null;
  const cleanUser = String(userId).trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  return getAppStateCloud(`sprint_timer_${cleanUser}`);
}

/**
 * Guarda el timer de sprint específico de un usuario (/app_state/sprint_timer_${userId})
 */
export async function saveUserSprintTimerCloud(userId, timerData) {
  if (!userId || timerData === undefined) return null;
  const cleanUser = String(userId).trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  return saveAppStateCloud(`sprint_timer_${cleanUser}`, 'timer', timerData);
}

// =========================================================================
// GOGLITE REVIEWS — PERSISTENCIA CLOUD FIRESTORE (review_businesses / review_submissions)
// =========================================================================

export async function getReviewBusinessBySlugCloud(slug) {
  const clean = String(slug || '').trim().toLowerCase();
  if (!clean) return null;
  try {
    await ensureAuth();
    const bySlugQ = query(collection(db, 'review_businesses'), where('slug', '==', clean));
    const snap = await getDocs(bySlugQ);
    if (!snap.empty) {
      return snap.docs[0].data();
    }
    const byCmsQ = query(collection(db, 'review_businesses'), where('cmsSlug', '==', clean));
    const cmsSnap = await getDocs(byCmsQ);
    if (!cmsSnap.empty) {
      return cmsSnap.docs[0].data();
    }
    return null;
  } catch (err) {
    console.warn('[FirestoreSync] Error consultando review_businesses por slug:', clean, err);
    return null;
  }
}

export async function getReviewSubmissionsByBusinessCloud(businessId, days = 30) {
  if (!businessId) return [];
  try {
    await ensureAuth();
    const q = query(collection(db, 'review_submissions'), where('businessId', '==', String(businessId)));
    const snap = await getDocs(q);
    let rows = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data && data.id) rows.push(data);
    });
    rows.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    const parsedDays = Number(days);
    if (Number.isFinite(parsedDays) && parsedDays > 0) {
      const cutoff = Date.now() - parsedDays * 24 * 60 * 60 * 1000;
      rows = rows.filter((s) => {
        const ts = s.createdAt ? new Date(s.createdAt).getTime() : NaN;
        return !Number.isNaN(ts) && ts >= cutoff;
      });
    }
    return rows.slice(0, 500);
  } catch (err) {
    console.warn('[FirestoreSync] Error consultando review_submissions:', businessId, err);
    return [];
  }
}

export async function getReviewBusinessesCloud() {
  try {
    await ensureAuth();
    const snap = await getDocs(collection(db, 'review_businesses'));
    const rows = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data && data.id) rows.push(data);
    });
    return rows;
  } catch (err) {
    console.warn('[FirestoreSync] Error listando review_businesses:', err);
    return [];
  }
}

export async function saveReviewBusinessCloud(business) {
  if (!business?.id) return false;
  try {
    await ensureAuth();
    await setDoc(doc(db, 'review_businesses', String(business.id)), sanitizeForFirestore(business), {
      merge: true
    });
    return true;
  } catch (err) {
    console.warn('[FirestoreSync] Error guardando review_business:', business.id, err);
    return false;
  }
}

export async function deleteReviewBusinessCloud(id) {
  if (!id) return false;
  try {
    await ensureAuth();
    await deleteDoc(doc(db, 'review_businesses', String(id)));
    return true;
  } catch (err) {
    console.warn('[FirestoreSync] Error eliminando review_business:', id, err);
    return false;
  }
}

export async function getAllReviewSubmissionsCloud(businessId = '', days = '') {
  try {
    await ensureAuth();
    const colRef = collection(db, 'review_submissions');
    const q = businessId ? query(colRef, where('businessId', '==', String(businessId))) : colRef;
    const snap = await getDocs(q);
    let rows = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data && data.id) rows.push(data);
    });
    rows.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    const parsedDays = Number(days);
    if (Number.isFinite(parsedDays) && parsedDays > 0) {
      const cutoff = Date.now() - parsedDays * 24 * 60 * 60 * 1000;
      rows = rows.filter((s) => {
        const ts = s.createdAt ? new Date(s.createdAt).getTime() : NaN;
        return !Number.isNaN(ts) && ts >= cutoff;
      });
    }
    return rows.slice(0, 500);
  } catch (err) {
    console.warn('[FirestoreSync] Error consultando review_submissions:', err);
    return [];
  }
}

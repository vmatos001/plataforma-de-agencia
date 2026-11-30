import {
  fetchAppStateDocFromCloud,
  syncAppStateToCloud
} from './cloudSync.js';
import {
  PLAYBOOK_DOC_ID,
  PLAYBOOK_MODULE_NAME,
  PLAYBOOK_CATEGORIES,
  DEFAULT_AGENCY_PLAYBOOKS,
  slugifyPlaybook
} from '../../src/constants/defaultAgencyPlaybooks.js';

const VALID_CATEGORY_IDS = new Set(PLAYBOOK_CATEGORIES.map(c => c.id));

function normalizePlaybook(item = {}, existing = null) {
  const now = new Date().toISOString();
  const slug = slugifyPlaybook(item.slug || existing?.slug || item.titulo || `playbook-${Date.now()}`);
  const categoriaRaw = String(item.categoria || existing?.categoria || 'operaciones').toLowerCase().trim();
  const categoria = VALID_CATEGORY_IDS.has(categoriaRaw) ? categoriaRaw : 'operaciones';

  const tags = Array.isArray(item.tags)
    ? item.tags.map(t => String(t).trim().toLowerCase()).filter(Boolean)
    : Array.isArray(existing?.tags)
      ? existing.tags
      : [];

  return {
    slug,
    titulo: String(item.titulo || existing?.titulo || slug).trim(),
    categoria,
    servicio: String(item.servicio || existing?.servicio || 'General').trim(),
    resumen: String(item.resumen ?? existing?.resumen ?? '').trim(),
    obligatorio: typeof item.obligatorio === 'boolean' ? item.obligatorio : Boolean(existing?.obligatorio),
    activo: typeof item.activo === 'boolean' ? item.activo : (existing ? existing.activo !== false : true),
    version: existing ? (Number(existing.version) || 1) + 1 : (Number(item.version) || 1),
    origen: String(item.origen || existing?.origen || 'crm').trim(),
    tags: Array.from(new Set(tags)),
    contenidoMarkdown: String(item.contenidoMarkdown ?? existing?.contenidoMarkdown ?? ''),
    creadoEn: existing?.creadoEn || item.creadoEn || now,
    actualizadoEn: now,
    actualizadoPor: String(item.actualizadoPor || existing?.actualizadoPor || 'Agente IA / CRM').trim()
  };
}

/**
 * Lee todos los playbooks desde Cloud Firestore (`app_state/agency_playbooks`).
 * Si el documento aún no existe en la nube, inicializa el catálogo con DEFAULT_AGENCY_PLAYBOOKS.
 */
export async function getPlaybooksAsync({ includeArchived = false, initializeIfEmpty = true } = {}) {
  const docRes = await fetchAppStateDocFromCloud(PLAYBOOK_DOC_ID);
  let list = [];
  let source = 'cloud';

  if (docRes.exists && docRes.payload && Array.isArray(docRes.payload.playbooks)) {
    list = docRes.payload.playbooks;
  } else if (docRes.exists && Array.isArray(docRes.payload)) {
    list = docRes.payload;
  } else {
    list = DEFAULT_AGENCY_PLAYBOOKS.map(p => ({ ...p }));
    source = 'seed_default';
    if (initializeIfEmpty) {
      await syncAppStateToCloud(
        PLAYBOOK_DOC_ID,
        PLAYBOOK_MODULE_NAME,
        { versionSchema: 1, playbooks: list },
        { strict: false }
      );
      source = 'cloud_initialized';
    }
  }

  const filtered = includeArchived ? list : list.filter(p => p.activo !== false);
  return {
    playbooks: filtered,
    allPlaybooks: list,
    total: filtered.length,
    updatedAt: docRes.updatedAt || null,
    source
  };
}

/**
 * Obtiene un playbook específico por slug o título parcial.
 */
export async function getPlaybookBySlugAsync(slugOrQuery) {
  const clean = String(slugOrQuery || '').trim().toLowerCase();
  if (!clean) return null;

  const { allPlaybooks } = await getPlaybooksAsync({ includeArchived: true });
  const normalizedSlug = slugifyPlaybook(clean);

  return (
    allPlaybooks.find(p => p.slug === clean || p.slug === normalizedSlug) ||
    allPlaybooks.find(p => String(p.titulo || '').toLowerCase().includes(clean)) ||
    null
  );
}

/**
 * Crea o actualiza un playbook en Cloud Firestore (`app_state/agency_playbooks`).
 * Incrementa automáticamente el número de versión cuando el slug ya existe.
 */
export async function upsertPlaybookAsync(input) {
  if (!input || (!input.slug && !input.titulo)) {
    throw new Error('Se requiere al menos "titulo" o "slug" para guardar un playbook.');
  }

  const { allPlaybooks } = await getPlaybooksAsync({ includeArchived: true });
  const targetSlug = slugifyPlaybook(input.slug || input.titulo);
  const idx = allPlaybooks.findIndex(p => p.slug === targetSlug);
  const existing = idx >= 0 ? allPlaybooks[idx] : null;

  const updatedRecord = normalizePlaybook({ ...input, slug: targetSlug }, existing);
  const nextList = [...allPlaybooks];

  if (idx >= 0) {
    nextList[idx] = updatedRecord;
  } else {
    nextList.unshift(updatedRecord);
  }

  await syncAppStateToCloud(
    PLAYBOOK_DOC_ID,
    PLAYBOOK_MODULE_NAME,
    { versionSchema: 1, playbooks: nextList },
    { strict: true }
  );

  return {
    action: existing ? 'updated' : 'created',
    playbook: updatedRecord,
    totalPlaybooks: nextList.length
  };
}

/**
 * Archiva o reactiva un playbook existente en Cloud Firestore.
 */
export async function setPlaybookActiveStatusAsync(slug, activo = false, updatedBy = 'Agente IA / CRM') {
  const { allPlaybooks } = await getPlaybooksAsync({ includeArchived: true });
  const targetSlug = slugifyPlaybook(slug);
  const idx = allPlaybooks.findIndex(p => p.slug === targetSlug);

  if (idx === -1) {
    return null;
  }

  const updated = {
    ...allPlaybooks[idx],
    activo: Boolean(activo),
    actualizadoEn: new Date().toISOString(),
    actualizadoPor: updatedBy
  };

  const nextList = [...allPlaybooks];
  nextList[idx] = updated;

  await syncAppStateToCloud(
    PLAYBOOK_DOC_ID,
    PLAYBOOK_MODULE_NAME,
    { versionSchema: 1, playbooks: nextList },
    { strict: true }
  );

  return updated;
}

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_STORE_PATH = path.resolve(__dirname, '../data/reviews_store.json');

export const PLAN_CATALOG = {
  starter: {
    id: 'starter',
    name: 'Starter',
    defaultMonthlyAiLimit: 100,
    features: {
      webWidget: false,
      customBranding: false,
      whiteLabel: false
    },
    summary: '100 borradores IA/mes · Enlaces QR y WhatsApp · Bandeja de feedback interno.'
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    defaultMonthlyAiLimit: 300,
    features: {
      webWidget: true,
      customBranding: true,
      whiteLabel: false
    },
    summary: '300 borradores IA/mes · Todo lo de Starter + Widget Botón/Pop-up web + Colores y logo.'
  },
  agency: {
    id: 'agency',
    name: 'Agency',
    defaultMonthlyAiLimit: 1000,
    features: {
      webWidget: true,
      customBranding: true,
      whiteLabel: true
    },
    summary: '1,000 borradores IA/mes · Todo lo de Pro + Marca blanca (oculta el pie Goglite Reviews).'
  }
};

export function getPlanConfig(planId = 'starter') {
  return PLAN_CATALOG[planId] || PLAN_CATALOG.starter;
}

export const DEFAULT_QUESTIONS = [
  {
    id: 'liked_most',
    label: '¿Qué fue lo que más te gustó de tu experiencia?',
    placeholder: 'Ej. La claridad al explicarme todo, la calidad del trabajo...',
    isInternalOnly: false,
    required: true
  },
  {
    id: 'improvement',
    label: '¿Hay algo en lo que podamos mejorar?',
    placeholder: 'Opcional — esta respuesta es privada para nuestro equipo.',
    helperText: 'Solo uso interno para mejorar nuestro servicio. No se incluye en el borrador público.',
    isInternalOnly: true,
    required: false
  },
  {
    id: 'staff_service',
    label: '¿Cómo fue la atención de nuestro equipo?',
    placeholder: 'Ej. Muy amables, atentos y profesionales.',
    isInternalOnly: false,
    required: false
  },
  {
    id: 'wait_time',
    label: '¿El tiempo de respuesta o entrega fue el adecuado?',
    placeholder: 'Ej. Sí, cumplieron a tiempo y fue muy ágil.',
    isInternalOnly: false,
    required: false
  }
];

export function getCurrentYearMonth(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function sanitizeSlug(raw = '') {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/**
 * Acepta tanto un Google Place ID (ChIJ...) como un enlace directo (g.page/r/.../review).
 */
export function buildGoogleReviewUrl(placeIdOrUrl = '', fallbackUrl = '') {
  const clean = String(placeIdOrUrl || '').trim();
  if (clean) {
    if (/^https?:\/\//i.test(clean)) {
      return clean;
    }
    return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(clean)}`;
  }
  const cleanFallback = String(fallbackUrl || '').trim();
  if (cleanFallback && /^https?:\/\//i.test(cleanFallback)) {
    return cleanFallback;
  }
  return '';
}

export function createGogliteSeedBusiness() {
  const nowIso = new Date().toISOString();
  return {
    id: 'biz_goglite',
    slug: 'goglite',
    name: 'Goglite',
    category: 'Agencia de diseño web, automatización e inteligencia artificial',
    tone: 'profesional, cercano y auténtico',
    locale: 'es-DO',
    googlePlaceId: 'ChIJ-WJJx3mJr44RoQQMEycchts',
    googleReviewFallbackUrl: '',
    cmsSlug: 'goglite',
    crmLeadId: '',
    branding: {
      primaryColor: '#0f172a',
      accentColor: '#ff6b00',
      logoUrl: '',
      ogImageUrl: ''
    },
    questions: DEFAULT_QUESTIONS,
    aiEnabled: true,
    monthlyAiLimit: 1000,
    usageByMonth: {},
    notifyEmail: 'info@goglite.com',
    plan: 'agency',
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso
  };
}

function createInitialSeed() {
  return {
    version: 1,
    businesses: [createGogliteSeedBusiness()],
    submissions: []
  };
}

let memoryStore = null;
let diskWritable = true;
let dbDisabledForTests = false;
let tablesReadyPromise = null;

function getStorePath() {
  return process.env.REVIEWS_STORE_PATH || DEFAULT_STORE_PATH;
}

function loadLocalStore() {
  if (memoryStore) return memoryStore;
  const storePath = getStorePath();
  try {
    if (fs.existsSync(storePath)) {
      const raw = fs.readFileSync(storePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.businesses) && Array.isArray(parsed.submissions)) {
        memoryStore = parsed;
        return memoryStore;
      }
    }
  } catch (err) {
    console.warn('[reviewsStorage] No se pudo leer reviews_store.json, usando semilla inicial:', err.message);
  }
  memoryStore = createInitialSeed();
  saveLocalStore(memoryStore);
  return memoryStore;
}

function saveLocalStore(store) {
  memoryStore = store;
  if (!diskWritable) return;
  const storePath = getStorePath();
  try {
    fs.mkdirSync(path.dirname(storePath), { recursive: true });
    fs.writeFileSync(storePath, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    diskWritable = false;
    console.warn('[reviewsStorage] Almacenamiento local en modo solo-memoria:', err.message);
  }
}

export function resetMemoryStoreForTests(seed = null) {
  memoryStore = seed || createInitialSeed();
  diskWritable = false;
  dbDisabledForTests = true;
  return memoryStore;
}

function isPgEnabled() {
  return !dbDisabledForTests && Boolean(pool);
}

async function ensureReviewTables() {
  if (!isPgEnabled()) return false;
  if (tablesReadyPromise) return tablesReadyPromise;

  tablesReadyPromise = (async () => {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS review_businesses (
          id VARCHAR(80) PRIMARY KEY,
          slug VARCHAR(80) UNIQUE NOT NULL,
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS review_submissions (
          id VARCHAR(80) PRIMARY KEY,
          business_id VARCHAR(80) NOT NULL,
          business_slug VARCHAR(80) NOT NULL,
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_review_submissions_biz_created
        ON review_submissions (business_id, created_at DESC);
      `);

      // Sembrar ficha de Goglite automáticamente si no existe ningún negocio
      const countRes = await pool.query('SELECT COUNT(*)::int AS total FROM review_businesses');
      if ((countRes.rows[0]?.total || 0) === 0) {
        const seedBiz = createGogliteSeedBusiness();
        await pool.query(
          `INSERT INTO review_businesses (id, slug, data, created_at, updated_at)
           VALUES ($1, $2, $3::jsonb, NOW(), NOW())
           ON CONFLICT (id) DO NOTHING`,
          [seedBiz.id, seedBiz.slug, JSON.stringify(seedBiz)]
        );
      }
      return true;
    } catch (err) {
      console.warn('[reviewsStorage] Error inicializando tablas PostgreSQL:', err.message);
      tablesReadyPromise = null;
      return false;
    }
  })();

  return tablesReadyPromise;
}

async function fetchAllBusinessesFromDb() {
  if (!(await ensureReviewTables())) return null;
  try {
    const res = await pool.query('SELECT data FROM review_businesses ORDER BY created_at ASC');
    return res.rows.map((r) => r.data).filter(Boolean);
  } catch (err) {
    console.warn('[reviewsStorage] Fallback local en fetchAllBusinessesFromDb:', err.message);
    return null;
  }
}

async function fetchAllSubmissionsFromDb(businessId = null) {
  if (!(await ensureReviewTables())) return null;
  try {
    const res = businessId
      ? await pool.query(
          'SELECT data FROM review_submissions WHERE business_id = $1 ORDER BY created_at DESC LIMIT 500',
          [businessId]
        )
      : await pool.query('SELECT data FROM review_submissions ORDER BY created_at DESC LIMIT 500');
    return res.rows.map((r) => r.data).filter(Boolean);
  } catch (err) {
    console.warn('[reviewsStorage] Fallback local en fetchAllSubmissionsFromDb:', err.message);
    return null;
  }
}

async function upsertBusinessInDb(business) {
  if (!(await ensureReviewTables()) || !business?.id) return false;
  try {
    await pool.query(
      `INSERT INTO review_businesses (id, slug, data, created_at, updated_at)
       VALUES ($1, $2, $3::jsonb, NOW(), NOW())
       ON CONFLICT (id) DO UPDATE SET
         slug = EXCLUDED.slug,
         data = EXCLUDED.data,
         updated_at = NOW()`,
      [business.id, business.slug, JSON.stringify(business)]
    );
    return true;
  } catch (err) {
    console.warn('[reviewsStorage] Error guardando negocio en PostgreSQL:', err.message);
    return false;
  }
}

async function deleteBusinessInDb(id) {
  if (!(await ensureReviewTables()) || !id) return false;
  try {
    await pool.query('DELETE FROM review_businesses WHERE id = $1', [id]);
    return true;
  } catch (err) {
    console.warn('[reviewsStorage] Error eliminando negocio en PostgreSQL:', err.message);
    return false;
  }
}

async function upsertSubmissionInDb(submission) {
  if (!(await ensureReviewTables()) || !submission?.id) return false;
  try {
    await pool.query(
      `INSERT INTO review_submissions (id, business_id, business_slug, data, created_at)
       VALUES ($1, $2, $3, $4::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
      [submission.id, submission.businessId, submission.businessSlug, JSON.stringify(submission)]
    );
    return true;
  } catch (err) {
    console.warn('[reviewsStorage] Error guardando submission en PostgreSQL:', err.message);
    return false;
  }
}

export function toPublicBusiness(business) {
  if (!business) return null;
  const planConfig = getPlanConfig(business.plan);
  const useCustomBrand = planConfig.features.customBranding;
  return {
    id: business.id,
    slug: business.slug,
    name: business.name,
    category: business.category,
    locale: business.locale || 'es-419',
    googlePlaceId: business.googlePlaceId || '',
    googleReviewUrl: buildGoogleReviewUrl(business.googlePlaceId, business.googleReviewFallbackUrl),
    aiEnabled: business.aiEnabled !== false,
    plan: planConfig.id,
    planFeatures: planConfig.features,
    branding: {
      primaryColor: useCustomBrand ? business.branding?.primaryColor || '#0f172a' : '#0f172a',
      accentColor: useCustomBrand ? business.branding?.accentColor || '#2563eb' : '#2563eb',
      logoUrl: useCustomBrand ? business.branding?.logoUrl || '' : '',
      ogImageUrl: business.branding?.ogImageUrl || ''
    },
    questions:
      Array.isArray(business.questions) && business.questions.length > 0
        ? business.questions
        : DEFAULT_QUESTIONS,
    isActive: Boolean(business.isActive)
  };
}

function enrichBusinessesWithStats(businesses, submissions, now = new Date()) {
  const month = getCurrentYearMonth(now);
  return businesses.map((b) => {
    const planConfig = getPlanConfig(b.plan);
    const subs = submissions.filter((s) => s.businessId === b.id);
    const internalCount = subs.filter((s) => Boolean(s.internalImprovement)).length;
    const googleClicks = subs.filter(
      (s) => s.clickedAction === 'copy_and_open' || s.clickedAction === 'direct_google'
    ).length;
    return {
      ...b,
      aiEnabled: b.aiEnabled !== false,
      plan: planConfig.id,
      planFeatures: planConfig.features,
      googleReviewUrl: buildGoogleReviewUrl(b.googlePlaceId, b.googleReviewFallbackUrl),
      stats: {
        currentMonth: month,
        aiUsedThisMonth: Number(b.usageByMonth?.[month]) || 0,
        monthlyAiLimit: Number(b.monthlyAiLimit) || planConfig.defaultMonthlyAiLimit,
        totalSubmissions: subs.length,
        internalFeedbackCount: internalCount,
        googleClicks
      }
    };
  });
}

export async function listBusinessesAsync(now = new Date()) {
  const [dbBiz, dbSubs] = await Promise.all([
    fetchAllBusinessesFromDb(),
    fetchAllSubmissionsFromDb()
  ]);
  const store = loadLocalStore();
  const businesses = dbBiz || store.businesses;
  const submissions = dbSubs || store.submissions;
  return enrichBusinessesWithStats(businesses, submissions, now);
}

export async function getBusinessBySlugAsync(slug) {
  const clean = sanitizeSlug(slug);
  if (!clean) return null;

  if (await ensureReviewTables()) {
    try {
      const res = await pool.query('SELECT data FROM review_businesses WHERE slug = $1 LIMIT 1', [clean]);
      if (res.rows[0]?.data) return res.rows[0].data;
      return null;
    } catch (err) {
      console.warn('[reviewsStorage] Fallback local en getBusinessBySlugAsync:', err.message);
    }
  }

  const store = loadLocalStore();
  return store.businesses.find((b) => b.slug === clean) || null;
}

export async function getBusinessByIdAsync(id) {
  if (!id) return null;
  if (await ensureReviewTables()) {
    try {
      const res = await pool.query('SELECT data FROM review_businesses WHERE id = $1 LIMIT 1', [id]);
      if (res.rows[0]?.data) return res.rows[0].data;
      return null;
    } catch (err) {
      console.warn('[reviewsStorage] Fallback local en getBusinessByIdAsync:', err.message);
    }
  }
  const store = loadLocalStore();
  return store.businesses.find((b) => b.id === id) || null;
}

export async function createBusinessAsync(payload = {}) {
  const existingList = (await fetchAllBusinessesFromDb()) || loadLocalStore().businesses;
  const name = String(payload.name || '').trim();
  if (!name) {
    throw new Error('El nombre del negocio es obligatorio.');
  }
  const slug = sanitizeSlug(payload.slug || name);
  if (!slug || slug === 'admin' || slug === 'api') {
    throw new Error('Slug inválido o reservado (no puede ser "admin" ni "api").');
  }
  if (existingList.some((b) => b.slug === slug)) {
    throw new Error(`Ya existe un negocio con el slug "${slug}".`);
  }

  const planConfig = getPlanConfig(payload.plan);
  const nowIso = new Date().toISOString();
  const business = {
    id: `biz_${crypto.randomBytes(6).toString('hex')}`,
    slug,
    name: name.slice(0, 120),
    category: String(payload.category || 'Servicios profesionales').trim().slice(0, 180),
    tone: String(payload.tone || 'cercano, natural y profesional').trim().slice(0, 120),
    locale: String(payload.locale || 'es-419').trim().slice(0, 20),
    googlePlaceId: String(payload.googlePlaceId || '').trim().slice(0, 250),
    googleReviewFallbackUrl: String(payload.googleReviewFallbackUrl || '').trim().slice(0, 300),
    cmsSlug: sanitizeSlug(payload.cmsSlug || ''),
    crmLeadId: String(payload.crmLeadId || '').trim().slice(0, 80),
    branding: {
      primaryColor: String(payload.branding?.primaryColor || '#0f172a').trim().slice(0, 20),
      accentColor: String(payload.branding?.accentColor || '#2563eb').trim().slice(0, 20),
      logoUrl: String(payload.branding?.logoUrl || '').trim().slice(0, 150000),
      ogImageUrl: String(payload.branding?.ogImageUrl || '').trim().slice(0, 350)
    },
    questions:
      Array.isArray(payload.questions) && payload.questions.length > 0
        ? payload.questions.slice(0, 6).map((q, idx) => ({
            id: sanitizeSlug(q.id || `q_${idx + 1}`) || `q_${idx + 1}`,
            label: String(q.label || '').trim().slice(0, 200),
            placeholder: String(q.placeholder || '').trim().slice(0, 200),
            helperText: String(q.helperText || '').trim().slice(0, 220),
            isInternalOnly: Boolean(q.isInternalOnly),
            required: Boolean(q.required)
          }))
        : DEFAULT_QUESTIONS,
    aiEnabled: payload.aiEnabled !== false,
    monthlyAiLimit: Math.max(
      10,
      Math.min(50000, Number(payload.monthlyAiLimit) || planConfig.defaultMonthlyAiLimit)
    ),
    usageByMonth: {},
    notifyEmail: String(payload.notifyEmail || '').trim().slice(0, 150),
    plan: planConfig.id,
    isActive: payload.isActive !== false,
    createdAt: nowIso,
    updatedAt: nowIso
  };

  const store = loadLocalStore();
  store.businesses = [...store.businesses.filter((b) => b.id !== business.id), business];
  saveLocalStore(store);
  await upsertBusinessInDb(business);
  return business;
}

export async function updateBusinessAsync(id, payload = {}) {
  const existingList = (await fetchAllBusinessesFromDb()) || loadLocalStore().businesses;
  const existing = existingList.find((b) => b.id === id);
  if (!existing) return null;

  const nextSlug = payload.slug !== undefined ? sanitizeSlug(payload.slug) : existing.slug;
  if (!nextSlug || nextSlug === 'admin' || nextSlug === 'api') {
    throw new Error('Slug inválido o reservado.');
  }
  if (nextSlug !== existing.slug && existingList.some((b) => b.slug === nextSlug)) {
    throw new Error(`Ya existe un negocio con el slug "${nextSlug}".`);
  }

  const nextPlan =
    payload.plan !== undefined ? getPlanConfig(payload.plan).id : getPlanConfig(existing.plan).id;

  const updated = {
    ...existing,
    slug: nextSlug,
    name: payload.name !== undefined ? String(payload.name).trim().slice(0, 120) : existing.name,
    category: payload.category !== undefined ? String(payload.category).trim().slice(0, 180) : existing.category,
    tone: payload.tone !== undefined ? String(payload.tone).trim().slice(0, 120) : existing.tone,
    locale: payload.locale !== undefined ? String(payload.locale).trim().slice(0, 20) : existing.locale,
    googlePlaceId:
      payload.googlePlaceId !== undefined
        ? String(payload.googlePlaceId).trim().slice(0, 250)
        : existing.googlePlaceId,
    googleReviewFallbackUrl:
      payload.googleReviewFallbackUrl !== undefined
        ? String(payload.googleReviewFallbackUrl).trim().slice(0, 300)
        : existing.googleReviewFallbackUrl,
    cmsSlug: payload.cmsSlug !== undefined ? sanitizeSlug(payload.cmsSlug) : existing.cmsSlug || '',
    crmLeadId:
      payload.crmLeadId !== undefined
        ? String(payload.crmLeadId).trim().slice(0, 80)
        : existing.crmLeadId || '',
    branding: {
      primaryColor: payload.branding?.primaryColor ?? existing.branding?.primaryColor ?? '#0f172a',
      accentColor: payload.branding?.accentColor ?? existing.branding?.accentColor ?? '#2563eb',
      logoUrl:
        payload.branding?.logoUrl !== undefined
          ? String(payload.branding.logoUrl).trim().slice(0, 150000)
          : existing.branding?.logoUrl ?? '',
      ogImageUrl: payload.branding?.ogImageUrl ?? existing.branding?.ogImageUrl ?? ''
    },
    questions:
      Array.isArray(payload.questions) && payload.questions.length > 0
        ? payload.questions.slice(0, 6).map((q, i) => ({
            id: sanitizeSlug(q.id || `q_${i + 1}`) || `q_${i + 1}`,
            label: String(q.label || '').trim().slice(0, 200),
            placeholder: String(q.placeholder || '').trim().slice(0, 200),
            helperText: String(q.helperText || '').trim().slice(0, 220),
            isInternalOnly: Boolean(q.isInternalOnly),
            required: Boolean(q.required)
          }))
        : existing.questions,
    aiEnabled: payload.aiEnabled !== undefined ? Boolean(payload.aiEnabled) : existing.aiEnabled !== false,
    monthlyAiLimit:
      payload.monthlyAiLimit !== undefined
        ? Math.max(10, Math.min(50000, Number(payload.monthlyAiLimit) || 100))
        : existing.monthlyAiLimit,
    notifyEmail:
      payload.notifyEmail !== undefined ? String(payload.notifyEmail).trim().slice(0, 150) : existing.notifyEmail,
    plan: nextPlan,
    isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : existing.isActive,
    updatedAt: new Date().toISOString()
  };

  const store = loadLocalStore();
  const idx = store.businesses.findIndex((b) => b.id === id);
  if (idx >= 0) store.businesses[idx] = updated;
  else store.businesses.push(updated);
  saveLocalStore(store);
  await upsertBusinessInDb(updated);
  return updated;
}

export async function deleteBusinessAsync(id) {
  const store = loadLocalStore();
  store.businesses = store.businesses.filter((b) => b.id !== id);
  saveLocalStore(store);
  await deleteBusinessInDb(id);
  return true;
}

export function getBusinessMonthlyQuota(business, now = new Date()) {
  const month = getCurrentYearMonth(now);
  const limit = Math.max(1, Number(business?.monthlyAiLimit) || 100);
  const used = Math.max(0, Number(business?.usageByMonth?.[month]) || 0);
  return {
    month,
    limit,
    used,
    remaining: Math.max(0, limit - used),
    reached: used >= limit
  };
}

export async function incrementBusinessMonthlyUsageAsync(businessId, now = new Date()) {
  const biz = await getBusinessByIdAsync(businessId);
  if (!biz) return null;
  const month = getCurrentYearMonth(now);
  const updated = {
    ...biz,
    usageByMonth: {
      ...(biz.usageByMonth || {}),
      [month]: (Number(biz.usageByMonth?.[month]) || 0) + 1
    },
    updatedAt: new Date().toISOString()
  };
  const store = loadLocalStore();
  const idx = store.businesses.findIndex((b) => b.id === businessId);
  if (idx >= 0) store.businesses[idx] = updated;
  else store.businesses.push(updated);
  saveLocalStore(store);
  await upsertBusinessInDb(updated);
  return getBusinessMonthlyQuota(updated, now);
}

export async function recordSubmissionAsync(entry) {
  const submission = {
    id: `sub_${crypto.randomBytes(6).toString('hex')}`,
    businessId: entry.businessId,
    businessSlug: entry.businessSlug,
    businessName: entry.businessName,
    rating: entry.rating ?? null,
    publicAnswers: entry.publicAnswers || {},
    internalImprovement: String(entry.internalImprovement || '').trim().slice(0, 1000),
    generatedReview: String(entry.generatedReview || '').trim().slice(0, 1200),
    draftSkippedReason: entry.draftSkippedReason || null,
    modelUsed: entry.modelUsed || null,
    source: String(entry.source || 'direct').slice(0, 32),
    clickedAction: 'none',
    createdAt: new Date().toISOString()
  };

  const store = loadLocalStore();
  store.submissions.unshift(submission);
  if (store.submissions.length > 2000) {
    store.submissions = store.submissions.slice(0, 2000);
  }
  saveLocalStore(store);
  await upsertSubmissionInDb(submission);
  return submission;
}

export async function updateSubmissionActionAsync(submissionId, action) {
  const allowed = ['copy_and_open', 'direct_google', 'regenerated'];
  if (!allowed.includes(action)) return null;

  let sub = null;
  if (await ensureReviewTables()) {
    try {
      const res = await pool.query('SELECT data FROM review_submissions WHERE id = $1 LIMIT 1', [submissionId]);
      if (res.rows[0]?.data) sub = res.rows[0].data;
    } catch (err) {
      console.warn('[reviewsStorage] Fallback local en updateSubmissionActionAsync:', err.message);
    }
  }

  const store = loadLocalStore();
  if (!sub) {
    sub = store.submissions.find((s) => s.id === submissionId) || null;
  }
  if (!sub) return null;

  const updated = {
    ...sub,
    clickedAction: action,
    actionUpdatedAt: new Date().toISOString()
  };

  const idx = store.submissions.findIndex((s) => s.id === submissionId);
  if (idx >= 0) store.submissions[idx] = updated;
  else store.submissions.unshift(updated);
  saveLocalStore(store);
  await upsertSubmissionInDb(updated);
  return updated;
}

export async function listSubmissionsAsync(businessId = null, days = null, now = new Date()) {
  const dbSubs = await fetchAllSubmissionsFromDb(businessId);
  const store = loadLocalStore();
  let rows = dbSubs
    ? dbSubs
    : businessId
      ? store.submissions.filter((s) => s.businessId === businessId)
      : store.submissions;

  const parsedDays = Number(days);
  if (Number.isFinite(parsedDays) && parsedDays > 0) {
    const cutoffMs = (now instanceof Date ? now : new Date(now)).getTime() - parsedDays * 24 * 60 * 60 * 1000;
    rows = rows.filter((s) => {
      const ts = s.createdAt ? new Date(s.createdAt).getTime() : NaN;
      return !Number.isNaN(ts) && ts >= cutoffMs;
    });
  }

  return rows.slice(0, 500);
}

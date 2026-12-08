import fs from 'fs';
import { initializeApp, getApps, cert, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import {
  collection as clientCollection,
  doc as clientDoc,
  getDoc as clientGetDoc,
  getDocs as clientGetDocs,
  setDoc as clientSetDoc,
  deleteDoc as clientDeleteDoc,
  query as clientQuery,
  where as clientWhere
} from 'firebase/firestore';
import { db as clientDb, ensureAuth } from '../../src/services/firebase.js';

let adminDbInstance = null;
let adminInitAttempted = false;
let adminInitMode = 'uninitialized';

function normalizePrivateKey(key) {
  if (!key || typeof key !== 'string') return '';
  return key.replace(/\\n/g, '\n').trim();
}

function parseServiceAccountFromEnv() {
  const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawJson) {
    try {
      const decoded = rawJson.startsWith('{')
        ? rawJson
        : Buffer.from(rawJson, 'base64').toString('utf8');
      const parsed = JSON.parse(decoded);
      if (parsed.private_key) {
        parsed.private_key = normalizePrivateKey(parsed.private_key);
      }
      if (parsed.client_email && parsed.private_key) {
        return { credential: cert(parsed), projectId: parsed.project_id, mode: 'env_json' };
      }
    } catch (err) {
      console.error('[FirebaseAdmin] Error parseando FIREBASE_SERVICE_ACCOUNT_JSON:', err.message);
    }
  }

  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY || '');
  const projectId = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    'goglite-agency'
  ).trim();

  if (clientEmail && privateKey) {
    return {
      credential: cert({ projectId, clientEmail, privateKey }),
      projectId,
      mode: 'env_fields'
    };
  }

  const credPath = (process.env.GOOGLE_APPLICATION_CREDENTIALS || '').trim();
  if (credPath && fs.existsSync(credPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(credPath, 'utf8'));
      if (parsed.private_key) {
        parsed.private_key = normalizePrivateKey(parsed.private_key);
      }
      if (parsed.client_email && parsed.private_key) {
        return { credential: cert(parsed), projectId: parsed.project_id || projectId, mode: 'env_file' };
      }
      return { credential: applicationDefault(), projectId, mode: 'adc' };
    } catch (err) {
      console.error('[FirebaseAdmin] Error leyendo GOOGLE_APPLICATION_CREDENTIALS:', err.message);
    }
  }

  return null;
}

/**
 * Devuelve la instancia singleton de Firestore Admin SDK si hay credenciales de servidor configuradas.
 * Si no hay credenciales, devuelve null y las capas de servicio caen al SDK cliente.
 */
export function getAdminFirestore() {
  if (adminInitAttempted) {
    return adminDbInstance;
  }
  adminInitAttempted = true;

  try {
    const existing = getApps().find(a => a.name === 'goglite-admin');
    if (existing) {
      adminDbInstance = getFirestore(existing);
      adminInitMode = 'reused';
      return adminDbInstance;
    }

    const parsed = parseServiceAccountFromEnv();
    if (!parsed) {
      adminInitMode = 'missing_credentials';
      console.warn(
        '[FirebaseAdmin] No se encontraron credenciales de Service Account (FIREBASE_SERVICE_ACCOUNT_JSON / FIREBASE_CLIENT_EMAIL+FIREBASE_PRIVATE_KEY / GOOGLE_APPLICATION_CREDENTIALS). Usando fallback de SDK cliente.'
      );
      return null;
    }

    const adminApp = initializeApp(
      {
        credential: parsed.credential,
        projectId: parsed.projectId || 'goglite-agency'
      },
      'goglite-admin'
    );
    adminDbInstance = getFirestore(adminApp);
    adminInitMode = parsed.mode;
    console.error(`[FirebaseAdmin] Firestore Admin SDK inicializado (${parsed.mode}, project=${parsed.projectId || 'goglite-agency'}).`);
    return adminDbInstance;
  } catch (err) {
    adminInitMode = 'error';
    console.error('[FirebaseAdmin] Fallo inicializando Firebase Admin SDK:', err.message);
    return null;
  }
}

export function getAdminFirestoreStatus() {
  const db = getAdminFirestore();
  return {
    ready: Boolean(db),
    mode: adminInitMode
  };
}

/**
 * Lee un documento individual usando Admin SDK (prioritario) o SDK cliente (fallback).
 */
export async function serverGetDoc(collectionName, docId) {
  const cleanId = String(docId || '').trim();
  if (!collectionName || !cleanId) return { exists: false, id: cleanId, data: null };

  const adminDb = getAdminFirestore();
  if (adminDb) {
    const snap = await adminDb.collection(collectionName).doc(cleanId).get();
    if (!snap.exists) {
      return { exists: false, id: cleanId, data: null };
    }
    return { exists: true, id: snap.id, data: snap.data() || {} };
  }

  await ensureAuth();
  const snap = await clientGetDoc(clientDoc(clientDb, collectionName, cleanId));
  if (!snap.exists()) {
    return { exists: false, id: cleanId, data: null };
  }
  return { exists: true, id: snap.id, data: snap.data() || {} };
}

/**
 * Lee todos los documentos de una colección usando Admin SDK (prioritario) o SDK cliente (fallback).
 */
export async function serverGetCollection(collectionName) {
  const adminDb = getAdminFirestore();
  if (adminDb) {
    const snap = await adminDb.collection(collectionName).get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  await ensureAuth();
  const snap = await clientGetDocs(clientCollection(clientDb, collectionName));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/**
 * Consulta documentos de una colección donde `field == value`.
 */
export async function serverQueryCollectionEq(collectionName, field, value) {
  const adminDb = getAdminFirestore();
  if (adminDb) {
    const snap = await adminDb.collection(collectionName).where(field, '==', value).get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  await ensureAuth();
  const q = clientQuery(clientCollection(clientDb, collectionName), clientWhere(field, '==', value));
  const snap = await clientGetDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/**
 * Escribe o actualiza un documento usando Admin SDK (prioritario) o SDK cliente (fallback).
 */
export async function serverSetDoc(collectionName, docId, data, { merge = true } = {}) {
  const cleanId = String(docId || '').trim();
  const adminDb = getAdminFirestore();
  if (adminDb) {
    await adminDb.collection(collectionName).doc(cleanId).set(data, { merge });
    return;
  }

  await ensureAuth();
  await clientSetDoc(clientDoc(clientDb, collectionName, cleanId), data, { merge });
}

/**
 * Elimina un documento usando Admin SDK (prioritario) o SDK cliente (fallback).
 */
export async function serverDeleteDoc(collectionName, docId) {
  const cleanId = String(docId || '').trim();
  const adminDb = getAdminFirestore();
  if (adminDb) {
    await adminDb.collection(collectionName).doc(cleanId).delete();
    return;
  }

  await ensureAuth();
  await clientDeleteDoc(clientDoc(clientDb, collectionName, cleanId));
}

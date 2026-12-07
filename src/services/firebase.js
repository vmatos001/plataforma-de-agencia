import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, collection, getDocs } from 'firebase/firestore';
import { getAuth, connectAuthEmulator, signInAnonymously, onAuthStateChanged, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { getStorage } from 'firebase/storage';

const env =
  (typeof import.meta !== 'undefined' && import.meta.env)
    ? import.meta.env
    : (typeof process !== 'undefined' && process.env ? process.env : {});

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || "AIzaSyAZifkGcuDk3gwP4H8tyT0DKEGDiF7obrY",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "goglite-agency.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID || "goglite-agency",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || "goglite-agency.firebasestorage.app",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || "203131738358",
  ...(env.VITE_FIREBASE_APP_ID ? { appId: env.VITE_FIREBASE_APP_ID } : {})
};

export const IS_FIREBASE_EMULATOR = env.VITE_USE_FIREBASE_EMULATORS === 'true';

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

let emulatorsConnected = Boolean(globalThis.__gogliteEmulatorsConnected);

if (IS_FIREBASE_EMULATOR && !emulatorsConnected) {
  emulatorsConnected = true;
  globalThis.__gogliteEmulatorsConnected = true;
  try {
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  } catch (err) {
    console.warn('[Firebase Emulator] Firestore ya conectado o no disponible:', err?.message || err);
  }
  try {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  } catch (err) {
    console.warn('[Firebase Emulator] Auth ya conectado o no disponible:', err?.message || err);
  }
}

export function ensureAuth() {
  if (auth.currentUser && !auth.currentUser.isAnonymous) {
    return Promise.resolve(auth.currentUser);
  }
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      unsubscribe();
      if (user) {
        resolve(user);
      } else {
        const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
        const isPublicPortal =
          typeof window !== 'undefined' &&
          (window.location.pathname.startsWith('/portal/') ||
           window.location.pathname.startsWith('/cms-cliente/') ||
           Boolean(searchParams?.get('token')) ||
           Boolean(searchParams?.get('portal')) ||
           Boolean(searchParams?.get('cms')));
        if (isPublicPortal) {
          signInAnonymously(auth)
            .then((cred) => resolve(cred.user))
            .catch((err) => {
              console.warn('[Firebase Auth] Anonymous sign-in fallback:', err);
              resolve(null);
            });
        } else {
          resolve(null);
        }
      }
    });
  });
}

/**
 * Guarda o actualiza un sitio CMS directamente en Firestore
 */
export async function saveCmsSiteToFirestore(slug, siteData, editableContent) {
  await ensureAuth();
  const siteRef = doc(db, 'cms_sites', slug);
  const payload = {
    slug: slug,
    nombre: siteData.nombre || 'Sitio Web',
    contenido: editableContent,
    pais: siteData.pais || 'SV',
    dominio: siteData.dominio || `${slug}.com`,
    estado: 'publicado',
    ultimaActualizacion: new Date().toISOString().split('T')[0]
  };

  await setDoc(siteRef, payload, { merge: true });
  return payload;
}

/**
 * Obtiene el contenido de un sitio desde Firestore
 */
export async function getCmsSiteFromFirestore(slug) {
  try {
    const siteRef = doc(db, 'cms_sites', slug);
    const snap = await getDoc(siteRef);
    if (snap.exists()) {
      return snap.data();
    }
  } catch (err) {
    console.warn('[Firestore] Error leyendo sitio:', slug, err);
  }
  return null;
}

/**
 * Guarda o actualiza el estado completo de un portal de cliente en Firestore
 */
export async function savePortalToFirestore(token, portalData) {
  try {
    if (!token) return null;
    await ensureAuth();
    const cleanToken = String(token).trim();
    const portalRef = doc(db, 'portales', cleanToken);
    const payload = {
      token: cleanToken,
      lead: portalData.lead || null,
      presupuesto: portalData.presupuesto || null,
      proyecto: portalData.proyecto || null,
      portalConfig: portalData.portalConfig || {},
      updatedAt: new Date().toISOString()
    };
    await setDoc(portalRef, payload, { merge: true });
    return payload;
  } catch (err) {
    console.warn('[Firestore] Error guardando portal:', token, err);
    return null;
  }
}

/**
 * Obtiene el estado de un portal desde Firestore para sincronización multidispositivo
 */
export async function getPortalFromFirestore(token) {
  try {
    if (!token) return null;
    const cleanToken = String(token).trim();
    const portalRef = doc(db, 'portales', cleanToken);
    const snap = await getDoc(portalRef);
    if (snap.exists()) {
      return snap.data();
    }
  } catch (err) {
    console.warn('[Firestore] Error leyendo portal:', token, err);
  }
  return null;
}

/**
 * Conecta la cuenta de Google mediante OAuth 2.0 con permisos de Google Business Profile
 */
export async function connectGoogleBusinessAccount() {
  try {
    const provider = new GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/business.manage');
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential?.accessToken;
    return { success: true, user: result.user, token };
  } catch (err) {
    console.warn('[Firebase Auth Google GBP]', err);
    return { success: false, error: err.message };
  }
}

/**
 * Conecta la cuenta de Google con permisos de Search Console y Analytics (Site Kit)
 */
export async function connectGoogleSiteKitAccount() {
  try {
    const provider = new GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/webmasters.readonly');
    provider.addScope('https://www.googleapis.com/auth/analytics.readonly');
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential?.accessToken;
    return { success: true, user: result.user, token };
  } catch (err) {
    console.warn('[Firebase Auth Google Site Kit]', err);
    return { success: false, error: err.message };
  }
}

/**
 * Inicia sesión oficial del Administrador o Colaborador con cuenta de Google
 */
export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, provider);
}

/**
 * Cierra la sesión activa en Firebase Auth
 */
export async function signOutUser() {
  return auth.signOut();
}

export default { 
  app, 
  db, 
  auth, 
  ensureAuth, 
  signInWithGoogle, 
  signOutUser, 
  saveCmsSiteToFirestore, 
  getCmsSiteFromFirestore, 
  connectGoogleBusinessAccount, 
  connectGoogleSiteKitAccount 
};

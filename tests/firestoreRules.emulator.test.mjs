import test from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import {
  initializeFirestore,
  connectFirestoreEmulator,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  terminate
} from 'firebase/firestore';

const PROJECT_ID = process.env.GCLOUD_PROJECT || 'demo-goglite';
const AUTH_EMULATOR_URL = 'http://127.0.0.1:9099';
const FIRESTORE_HOST = '127.0.0.1';
const FIRESTORE_PORT = 8080;

async function setEmulatorUserClaims(localId, { emailVerified = true, customAttributes = {} }) {
  const res = await fetch(
    `${AUTH_EMULATOR_URL}/identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts:update`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer owner'
      },
      body: JSON.stringify({
        localId,
        emailVerified,
        customAttributes: JSON.stringify(customAttributes)
      })
    }
  );
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Failed setting emulator claims (${res.status}): ${body}`);
  }
  return res.json();
}

async function createAndVerifyUser(auth, email, password, customAttributes) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await setEmulatorUserClaims(cred.user.uid, {
    emailVerified: true,
    customAttributes
  });
  await signOut(auth);
  const signedIn = await signInWithEmailAndPassword(auth, email, password);
  await signedIn.user.getIdToken(true);
  return signedIn.user;
}

async function assertPermissionDenied(promiseFactory, label) {
  await assert.rejects(
    promiseFactory,
    (err) => err?.code === 'permission-denied' || String(err?.message || '').includes('PERMISSION_DENIED'),
    `Expected permission-denied for: ${label}`
  );
}

test('Firestore Rules live verification against local Firebase Emulator', async (t) => {
  const app = initializeApp(
    {
      apiKey: 'demo-api-key',
      authDomain: `${PROJECT_ID}.firebaseapp.com`,
      projectId: PROJECT_ID
    },
    `rules-test-${Date.now()}`
  );

  const auth = getAuth(app);
  connectAuthEmulator(auth, AUTH_EMULATOR_URL, { disableWarnings: true });

  const db = initializeFirestore(app, { experimentalForceLongPolling: true });
  connectFirestoreEmulator(db, FIRESTORE_HOST, FIRESTORE_PORT);

  const suffix = Date.now();
  const adminEmail = `victor+${suffix}@goglite.com`;
  const colabEmail = `colab+${suffix}@agencia.test`;
  const password = 'TestPassword123!';

  let adminUid = '';
  let colabUid = '';

  t.after(async () => {
    try {
      await signOut(auth);
    } catch {}
    try {
      await terminate(db);
    } catch {}
    try {
      await deleteApp(app);
    } catch {}
  });

  await t.test('1. Admin writes agency_config, team_members, and finanzas_v1', async () => {
    const adminUser = await createAndVerifyUser(auth, adminEmail, password, {
      role: 'admin',
      admin: true
    });
    adminUid = adminUser.uid;

    await setDoc(doc(db, 'agency_config', 'branding_public'), {
      id: 'branding_public',
      agencyName: 'Contable & Ads Studio',
      primaryColor: '#FF6B00',
      secondaryColor: '#1E293B',
      updatedAt: new Date().toISOString()
    });

    await setDoc(doc(db, 'agency_config', 'workspace_settings'), {
      id: 'workspace_settings',
      agencyName: 'Contable & Ads Studio',
      industryPreset: 'hybrid_accounting_ads',
      updatedAt: new Date().toISOString()
    });

    await setDoc(doc(db, 'team_members', 'm1'), {
      id: 'm1',
      uid: adminUid,
      name: 'Ana Contadora',
      email: 'ana@agencia.test',
      role: 'colaborador',
      active: true,
      hourlyRate: 35
    });

    await setDoc(doc(db, 'app_state', 'finanzas_v1'), {
      id: 'finanzas_v1',
      module: 'finanzas',
      payload: { timeEntries: [] },
      updatedAt: new Date().toISOString()
    });

    const brandingSnap = await getDoc(doc(db, 'agency_config', 'branding_public'));
    assert.equal(brandingSnap.exists(), true);
    assert.equal(brandingSnap.data().agencyName, 'Contable & Ads Studio');
  });

  await t.test('2. Unauthenticated reads public branding only; private collections denied', async () => {
    await signOut(auth);

    const publicSnap = await getDoc(doc(db, 'agency_config', 'branding_public'));
    assert.equal(publicSnap.exists(), true);
    assert.equal(publicSnap.data().agencyName, 'Contable & Ads Studio');

    await assertPermissionDenied(
      () => getDoc(doc(db, 'agency_config', 'workspace_settings')),
      'unauth read workspace_settings'
    );
    await assertPermissionDenied(
      () => getDoc(doc(db, 'team_members', 'm1')),
      'unauth read team_members'
    );
    await assertPermissionDenied(
      () => getDoc(doc(db, 'app_state', 'finanzas_v1')),
      'unauth read finanzas_v1'
    );
    await assertPermissionDenied(
      () => getDoc(doc(db, 'work_tasks', 't1')),
      'unauth read work_tasks'
    );
    await assertPermissionDenied(
      () => getDoc(doc(db, 'work_comments', 'c1')),
      'unauth read work_comments'
    );
  });

  await t.test('3. Collaborator (staff) creates work_lists, work_tasks (ES/EN priority), work_comments, work_templates, and own work_time_entries', async () => {
    const colabUser = await createAndVerifyUser(auth, colabEmail, password, {
      role: 'colaborador'
    });
    colabUid = colabUser.uid;

    await setDoc(doc(db, 'work_lists', 'l1'), {
      id: 'l1',
      proyectoId: 'proj-1',
      name: 'Iguala Contable Mensual DGII',
      serviceCategory: 'accounting',
      statuses: [{ id: 'st_todo', label: 'Pendiente', category: 'not_started' }],
      archived: false
    });

    await setDoc(doc(db, 'work_tasks', 't1'), {
      id: 't1',
      proyectoId: 'proj-1',
      listId: 'l1',
      title: 'Declaración IT-1 (ITBIS)',
      statusId: 'st_prog',
      statusCategory: 'active',
      priority: 'alta',
      archived: false,
      clientVisible: true
    });

    await setDoc(doc(db, 'work_tasks', 't2'), {
      id: 't2',
      proyectoId: 'proj-1',
      listId: 'l1',
      title: 'Envío 606 / 607',
      statusId: 'st_prog',
      statusCategory: 'active',
      priority: 'high',
      archived: false,
      clientVisible: false
    });

    await setDoc(doc(db, 'work_comments', 'c1'), {
      id: 'c1',
      taskId: 't1',
      proyectoId: 'proj-1',
      authorId: colabUid,
      visibility: 'internal',
      body: 'Falta factura del proveedor XYZ.'
    });

    await setDoc(doc(db, 'work_templates', 'tpl1'), {
      id: 'tpl1',
      name: 'Plantilla Iguala RD',
      niche: 'accounting',
      tasks: [{ title: 'Nómina TSS' }]
    });

    await setDoc(doc(db, 'work_time_entries', 'te1'), {
      id: 'te1',
      proyectoId: 'proj-1',
      taskId: 't1',
      userId: colabUid,
      minutes: 45,
      billable: true,
      note: 'Cuadre anexo A'
    });

    const ownTimeSnap = await getDoc(doc(db, 'work_time_entries', 'te1'));
    assert.equal(ownTimeSnap.exists(), true);
    assert.equal(ownTimeSnap.data().minutes, 45);
  });

  await t.test('4. Collaborator spoofing time_entry userId, reading/writing finanzas_v1, or deleting work_tasks is denied', async () => {
    await signInWithEmailAndPassword(auth, colabEmail, password);

    await assertPermissionDenied(
      () =>
        setDoc(doc(db, 'work_time_entries', 'te_spoof'), {
          id: 'te_spoof',
          proyectoId: 'proj-1',
          taskId: 't1',
          userId: adminUid || 'another-user-uid',
          minutes: 30
        }),
      'spoofed work_time_entries userId'
    );

    await assertPermissionDenied(
      () => getDoc(doc(db, 'app_state', 'finanzas_v1')),
      'collaborator read finanzas_v1'
    );

    await assertPermissionDenied(
      () =>
        setDoc(doc(db, 'app_state', 'finanzas_v1'), {
          id: 'finanzas_v1',
          module: 'finanzas',
          payload: { hacked: true }
        }),
      'collaborator write finanzas_v1'
    );

    await assertPermissionDenied(
      () => deleteDoc(doc(db, 'work_tasks', 't1')),
      'collaborator delete work_tasks'
    );
  });
});

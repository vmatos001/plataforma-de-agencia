import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  verifyMetaWebhookChallenge,
  verifyMetaWebhookSignature,
  evaluate24hWindow,
  extractMetaMessageText,
  phonesMatch,
  inferCountryFromPhone,
  sendMetaWhatsAppMessage,
  parseGoogleDriveSourceUrl
} from '../server/services/whatsappMetaService.js';

test('verifyMetaWebhookChallenge acepta token válido y rechaza inválidos', () => {
  const ok = verifyMetaWebhookChallenge(
    { mode: 'subscribe', token: 'mi_token_secreto', challenge: '123456' },
    'mi_token_secreto'
  );
  assert.equal(ok.valid, true);
  assert.equal(ok.challenge, '123456');

  const badToken = verifyMetaWebhookChallenge(
    { mode: 'subscribe', token: 'otro_token', challenge: '123456' },
    'mi_token_secreto'
  );
  assert.equal(badToken.valid, false);
  assert.equal(badToken.statusCode, 403);

  const badMode = verifyMetaWebhookChallenge(
    { mode: 'unsubscribe', token: 'mi_token_secreto', challenge: '123456' },
    'mi_token_secreto'
  );
  assert.equal(badMode.valid, false);
});

test('verifyMetaWebhookSignature valida HMAC-SHA256 correctamente y rechaza alteraciones', () => {
  const secret = 'test_meta_app_secret_2026';
  const rawBody = Buffer.from(JSON.stringify({ object: 'whatsapp_business_account', entry: [] }), 'utf8');
  const expectedSig = 'sha256=' + crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

  const validRes = verifyMetaWebhookSignature(rawBody, expectedSig, secret);
  assert.equal(validRes.valid, true);

  const tamperedBody = Buffer.from(JSON.stringify({ object: 'whatsapp_business_account', entry: [1] }), 'utf8');
  const tamperedRes = verifyMetaWebhookSignature(tamperedBody, expectedSig, secret);
  assert.equal(tamperedRes.valid, false);

  const missingHeader = verifyMetaWebhookSignature(rawBody, '', secret);
  assert.equal(missingHeader.valid, false);
});

test('evaluate24hWindow aplica ventana de 24h y margen de seguridad de 5 minutos', () => {
  const now = new Date('2026-12-05T18:00:00.000Z');

  // Hace 2 horas -> abierta
  const openLead = {
    whatsappData: { lastInboundAt: '2026-12-05T16:00:00.000Z' }
  };
  const openRes = evaluate24hWindow(openLead, { now, safetyMarginMinutes: 5 });
  assert.equal(openRes.isOpen, true);
  assert.equal(openRes.remainingMinutes, 21 * 60 + 55);

  // Hace 23h 56m -> bloqueada por margen de seguridad de 5 min
  const marginLead = {
    whatsappData: { lastInboundAt: '2026-12-04T18:04:00.000Z' }
  };
  const marginRes = evaluate24hWindow(marginLead, { now, safetyMarginMinutes: 5 });
  assert.equal(marginRes.isOpen, false);
  assert.equal(marginRes.remainingMinutes, 0);

  // Hace 25 horas -> expirada
  const expiredLead = {
    whatsappData: { lastInboundAt: '2026-12-04T17:00:00.000Z' }
  };
  const expiredRes = evaluate24hWindow(expiredLead, { now, safetyMarginMinutes: 5 });
  assert.equal(expiredRes.isOpen, false);

  // Sin mensajes entrantes -> cerrada
  const noInboundRes = evaluate24hWindow({ whatsappData: { mensajes: [] } }, { now, safetyMarginMinutes: 5 });
  assert.equal(noInboundRes.isOpen, false);
});

test('extractMetaMessageText formatea mensajes de texto, botones y multimedia', () => {
  assert.equal(extractMetaMessageText({ type: 'text', text: { body: 'Hola soporte' } }), 'Hola soporte');
  assert.equal(extractMetaMessageText({ type: 'image', image: { caption: 'Captura del error' } }), '[Imagen] Captura del error');
  assert.equal(extractMetaMessageText({ type: 'audio' }), '[Nota de voz / Audio recibido]');
  assert.equal(
    extractMetaMessageText({ type: 'document', document: { filename: 'factura.pdf' } }),
    '[Documento: factura.pdf]'
  );
});

test('phonesMatch e inferCountryFromPhone normalizan correctamente', () => {
  assert.equal(phonesMatch('+503 7756-9828', '50377569828'), true);
  assert.equal(phonesMatch('77569828', '+503 7756-9828'), true);
  assert.equal(phonesMatch('1234', '50377569828'), false);
  assert.equal(inferCountryFromPhone('50377569828'), 'SV');
  assert.equal(inferCountryFromPhone('18295284713'), 'DO');
  assert.equal(inferCountryFromPhone('13055551234'), 'US');
});

test('sendMetaWhatsAppMessage bloquea envío sin ventana 24h activa cuando el candado está encendido', async () => {
  const res = await sendMetaWhatsAppMessage({
    telefono: '+503 7999-0001',
    text: 'Hola, seguimiento',
    sender: 'ai',
    settingsOverride: {
      aiGlobalEnabled: true,
      strict24hWindowGuard: true,
      safetyMarginMinutes: 5
    },
    envOverrides: {
      META_WA_ACCESS_TOKEN: 'fake_token',
      META_WA_PHONE_NUMBER_ID: '123456789'
    },
    fetchImpl: async () => {
      throw new Error('No debería llamar a Meta API cuando el candado bloquea');
    }
  });
  assert.equal(res.ok, false);
  assert.equal(res.blocked, true);
  assert.equal(res.code, 'WINDOW_24H_EXPIRED');
});

test('sendMetaWhatsAppMessage bloquea envíos de IA cuando el interruptor global aiGlobalEnabled está apagado', async () => {
  const res = await sendMetaWhatsAppMessage({
    telefono: '+503 7999-0001',
    text: 'Respuesta automática',
    sender: 'ai',
    settingsOverride: {
      aiGlobalEnabled: false,
      strict24hWindowGuard: true,
      safetyMarginMinutes: 5
    },
    envOverrides: {
      META_WA_ACCESS_TOKEN: 'fake_token',
      META_WA_PHONE_NUMBER_ID: '123456789'
    },
    fetchImpl: async () => {
      throw new Error('No debería llamar a Meta API cuando la IA global está apagada');
    }
  });
  assert.equal(res.ok, false);
  assert.equal(res.blocked, true);
  assert.equal(res.code, 'AI_GLOBAL_DISABLED');
});

test('parseGoogleDriveSourceUrl convierte Google Docs, Google Sheets y rechaza dominios no permitidos', () => {
  const docRes = parseGoogleDriveSourceUrl('https://docs.google.com/document/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/edit?usp=sharing');
  assert.equal(docRes.ok, true);
  assert.equal(docRes.sourceType, 'google_doc');
  assert.equal(docRes.exportUrl, 'https://docs.google.com/document/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/export?format=txt');

  const sheetRes = parseGoogleDriveSourceUrl('https://docs.google.com/spreadsheets/d/1XyZaBcDeFgHiJkLmNoPqRsTuVw/edit#gid=123456');
  assert.equal(sheetRes.ok, true);
  assert.equal(sheetRes.sourceType, 'google_sheet');
  assert.equal(sheetRes.exportUrl, 'https://docs.google.com/spreadsheets/d/1XyZaBcDeFgHiJkLmNoPqRsTuVw/export?format=csv&gid=123456');

  const badRes = parseGoogleDriveSourceUrl('https://evil.example.com/document/d/123456789012');
  assert.equal(badRes.ok, false);
});

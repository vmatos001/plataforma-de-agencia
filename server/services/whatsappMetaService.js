import crypto from 'crypto';
import {
  getCrmLeadsAsync,
  getCrmLeadByIdAsync,
  saveCrmLeadAsync,
  addWhatsAppMessageAsync
} from './crmStorage.js';
import {
  getWhatsAppMetaSettings,
  getWhatsAppMetaSettingsAsync,
  updateWhatsAppMetaSettingsAsync,
  getAgencySettings
} from './agencySettingsStorage.js';
import { getPlaybooksAsync } from './playbooksStorage.js';

const WINDOW_24H_MS = 24 * 60 * 60 * 1000;

/**
 * Normaliza un número telefónico dejando únicamente dígitos (sin +, espacios ni guiones).
 */
export function normalizePhoneDigits(phone = '') {
  return String(phone || '').replace(/[^\d]/g, '');
}

/**
 * Compara dos números telefónicos tolerando prefijos de país (requiere mínimo 8 dígitos).
 */
export function phonesMatch(phoneA = '', phoneB = '') {
  const a = normalizePhoneDigits(phoneA);
  const b = normalizePhoneDigits(phoneB);
  if (a.length < 8 || b.length < 8) return false;
  if (a === b) return true;
  return a.endsWith(b) || b.endsWith(a);
}

/**
 * Detecta código de país básico a partir de los dígitos E.164.
 */
export function inferCountryFromPhone(digits = '') {
  const clean = normalizePhoneDigits(digits);
  if (clean.startsWith('503')) return 'SV';
  if (clean.startsWith('1809') || clean.startsWith('1829') || clean.startsWith('1849')) return 'DO';
  if (clean.startsWith('52')) return 'MX';
  if (clean.startsWith('57')) return 'CO';
  if (clean.startsWith('34')) return 'ES';
  if (clean.startsWith('1')) return 'US';
  return 'SV';
}

/**
 * Devuelve el estado de configuración de Meta WhatsApp Cloud API (sin exponer secretos).
 */
export function getMetaWhatsAppConfigStatus() {
  const accessToken = (process.env.META_WA_ACCESS_TOKEN || '').trim();
  const phoneNumberId = (process.env.META_WA_PHONE_NUMBER_ID || '').trim();
  const verifyToken = (process.env.META_WA_VERIFY_TOKEN || '').trim();
  const appSecret = (process.env.META_WA_APP_SECRET || '').trim();
  const businessAccountId = (process.env.META_WA_BUSINESS_ACCOUNT_ID || '').trim();
  const apiVersion = (process.env.META_WA_API_VERSION || 'v22.0').trim();

  const missingVars = [];
  if (!accessToken) missingVars.push('META_WA_ACCESS_TOKEN');
  if (!phoneNumberId) missingVars.push('META_WA_PHONE_NUMBER_ID');
  if (!verifyToken) missingVars.push('META_WA_VERIFY_TOKEN');
  if (!appSecret) missingVars.push('META_WA_APP_SECRET');

  return {
    configured: Boolean(accessToken && phoneNumberId),
    webhookReady: Boolean(verifyToken),
    signatureVerificationEnabled: Boolean(appSecret),
    phoneNumberIdConfigured: Boolean(phoneNumberId),
    phoneNumberIdMasked: phoneNumberId ? `${phoneNumberId.slice(0, 4)}••••${phoneNumberId.slice(-3)}` : '',
    businessAccountIdConfigured: Boolean(businessAccountId),
    apiVersion,
    missingVars,
    webhookPath: '/api/webhooks/meta-whatsapp',
    settings: getWhatsAppMetaSettings()
  };
}

/**
 * Valida el challenge GET de verificación inicial del webhook de Meta.
 */
export function verifyMetaWebhookChallenge({ mode, token, challenge }, expectedTokenOverride = null) {
  const expectedToken = (expectedTokenOverride ?? process.env.META_WA_VERIFY_TOKEN ?? '').trim();
  if (mode !== 'subscribe' || !expectedToken || typeof token !== 'string' || !challenge) {
    return { valid: false, statusCode: 403, error: 'Verificación de webhook rechazada' };
  }

  try {
    const providedBuf = Buffer.from(token.trim(), 'utf8');
    const expectedBuf = Buffer.from(expectedToken, 'utf8');
    if (providedBuf.length !== expectedBuf.length) {
      return { valid: false, statusCode: 403, error: 'Verify token inválido' };
    }
    const ok = crypto.timingSafeEqual(providedBuf, expectedBuf);
    if (!ok) {
      return { valid: false, statusCode: 403, error: 'Verify token inválido' };
    }
    return { valid: true, statusCode: 200, challenge: String(challenge) };
  } catch {
    return { valid: false, statusCode: 403, error: 'Error validando verify token' };
  }
}

/**
 * Valida la firma HMAC-SHA256 de Meta (`X-Hub-Signature-256: sha256=<hex>`).
 */
export function verifyMetaWebhookSignature(rawBody, signatureHeader, appSecretOverride = null) {
  const appSecret = (appSecretOverride ?? process.env.META_WA_APP_SECRET ?? '').trim();
  if (!appSecret) {
    // Si no se configuró appSecret en desarrollo local, rechazamos en producción y advertimos en dev
    const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
    return {
      valid: !isProd,
      skipped: !isProd,
      reason: isProd
        ? 'META_WA_APP_SECRET no configurado en producción'
        : 'META_WA_APP_SECRET no configurado (verificación omitida en modo desarrollo)'
    };
  }

  if (!signatureHeader || typeof signatureHeader !== 'string' || !signatureHeader.startsWith('sha256=')) {
    return { valid: false, reason: 'Cabecera X-Hub-Signature-256 ausente o malformada' };
  }

  const providedHex = signatureHeader.slice('sha256='.length).trim();
  if (!/^[a-f0-9]{64}$/i.test(providedHex)) {
    return { valid: false, reason: 'Formato de firma SHA-256 inválido' };
  }

  const bodyBuf = Buffer.isBuffer(rawBody)
    ? rawBody
    : Buffer.from(typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody || {}), 'utf8');

  const expectedHex = crypto.createHmac('sha256', appSecret).update(bodyBuf).digest('hex');

  try {
    const providedBuf = Buffer.from(providedHex, 'hex');
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (providedBuf.length !== expectedBuf.length) {
      return { valid: false, reason: 'Longitud de firma no coincide' };
    }
    const valid = crypto.timingSafeEqual(providedBuf, expectedBuf);
    return {
      valid,
      reason: valid ? 'OK' : 'Firma X-Hub-Signature-256 inválida'
    };
  } catch {
    return { valid: false, reason: 'Error verificando firma HMAC' };
  }
}

/**
 * Evalúa si un lead tiene abierta la ventana de servicio al cliente de 24 horas de Meta.
 * Aplica margen de seguridad (por defecto 5 min) para impedir envíos en el límite.
 */
export function evaluate24hWindow(lead, { now = new Date(), safetyMarginMinutes = 5 } = {}) {
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const safeMarginMs = Math.max(0, Number(safetyMarginMinutes) || 0) * 60 * 1000;

  let lastInboundIso = lead?.whatsappData?.lastInboundAt || null;

  // Fallback: buscar el último mensaje entrante con timestampIso
  if (!lastInboundIso && Array.isArray(lead?.whatsappData?.mensajes)) {
    for (let i = lead.whatsappData.mensajes.length - 1; i >= 0; i--) {
      const m = lead.whatsappData.mensajes[i];
      if (m.emisor === 'cliente' && m.timestampIso) {
        lastInboundIso = m.timestampIso;
        break;
      }
    }
  }

  if (!lastInboundIso) {
    return {
      isOpen: false,
      lastInboundAt: null,
      expiresAt: null,
      strictCutoffAt: null,
      remainingMinutes: 0,
      reason: 'Sin mensaje entrante reciente del cliente (no hay ventana de 24h activa)'
    };
  }

  const inboundMs = new Date(lastInboundIso).getTime();
  if (Number.isNaN(inboundMs)) {
    return {
      isOpen: false,
      lastInboundAt: lastInboundIso,
      expiresAt: null,
      strictCutoffAt: null,
      remainingMinutes: 0,
      reason: 'Timestamp de último mensaje entrante inválido'
    };
  }

  const expiresMs = inboundMs + WINDOW_24H_MS;
  const cutoffMs = expiresMs - safeMarginMs;
  const remainingMs = Math.max(0, cutoffMs - nowMs);
  const remainingMinutes = Math.floor(remainingMs / 60000);
  const isOpen = nowMs < cutoffMs;

  return {
    isOpen,
    lastInboundAt: new Date(inboundMs).toISOString(),
    expiresAt: new Date(expiresMs).toISOString(),
    strictCutoffAt: new Date(cutoffMs).toISOString(),
    remainingMinutes,
    reason: isOpen
      ? `Ventana de 24h activa (${Math.floor(remainingMinutes / 60)}h ${remainingMinutes % 60}m restantes)`
      : 'Ventana de gracia de 24 horas expirada'
  };
}

/**
 * Extrae una representación textual legible de cualquier tipo de mensaje entrante de Meta Cloud API.
 */
export function extractMetaMessageText(metaMsg = {}) {
  const type = metaMsg.type || 'unknown';
  if (type === 'text') {
    return metaMsg.text?.body || '';
  }
  if (type === 'button') {
    return metaMsg.button?.text || metaMsg.button?.payload || '[Respuesta de botón]';
  }
  if (type === 'interactive') {
    return (
      metaMsg.interactive?.button_reply?.title ||
      metaMsg.interactive?.list_reply?.title ||
      '[Interacción de WhatsApp]'
    );
  }
  if (type === 'image') {
    return metaMsg.image?.caption ? `[Imagen] ${metaMsg.image.caption}` : '[Imagen recibida]';
  }
  if (type === 'document') {
    const filename = metaMsg.document?.filename || 'archivo';
    const caption = metaMsg.document?.caption ? ` — ${metaMsg.document.caption}` : '';
    return `[Documento: ${filename}]${caption}`;
  }
  if (type === 'audio') {
    return '[Nota de voz / Audio recibido]';
  }
  if (type === 'video') {
    return metaMsg.video?.caption ? `[Video] ${metaMsg.video.caption}` : '[Video recibido]';
  }
  if (type === 'location') {
    const name = metaMsg.location?.name || metaMsg.location?.address || '';
    return name ? `[Ubicación: ${name}]` : '[Ubicación compartida]';
  }
  if (type === 'sticker') {
    return '[Sticker recibido]';
  }
  if (type === 'reaction') {
    return `[Reacción: ${metaMsg.reaction?.emoji || '👍'}]`;
  }
  return `[Mensaje tipo ${type}]`;
}

/**
 * Procesa un payload POST del webhook oficial de Meta WhatsApp Cloud API.
 * Deduplica por wamid, actualiza o crea el lead en CRM/Firestore y registra estados de entrega.
 */
export async function processMetaWebhookPayload(payload, { onInboundEvent = null } = {}) {
  const summary = {
    processedMessages: 0,
    skippedDuplicates: 0,
    processedStatuses: 0,
    createdLeads: 0,
    events: []
  };

  if (!payload || payload.object !== 'whatsapp_business_account' || !Array.isArray(payload.entry)) {
    return summary;
  }

  const metaSettings = getWhatsAppMetaSettings();
  let cachedLeads = null;

  const ensureLeadsLoaded = async () => {
    if (!cachedLeads) {
      cachedLeads = await getCrmLeadsAsync();
    }
    return cachedLeads;
  };

  for (const entry of payload.entry) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      if (change?.field !== 'messages') continue;
      const value = change?.value || {};
      const contacts = Array.isArray(value.contacts) ? value.contacts : [];
      const messages = Array.isArray(value.messages) ? value.messages : [];
      const statuses = Array.isArray(value.statuses) ? value.statuses : [];

      // 1. Procesar mensajes entrantes
      for (const msg of messages) {
        const fromDigits = normalizePhoneDigits(msg.from);
        if (!fromDigits) continue;

        const wamid = msg.id || null;
        const contactInfo = contacts.find(c => normalizePhoneDigits(c.wa_id) === fromDigits) || contacts[0] || {};
        const contactName = contactInfo?.profile?.name || `Cliente +${fromDigits}`;
        const texto = extractMetaMessageText(msg);
        const timestampIso = msg.timestamp
          ? new Date(Number(msg.timestamp) * 1000).toISOString()
          : new Date().toISOString();

        const leads = await ensureLeadsLoaded();
        let lead = leads.find(l => phonesMatch(l.telefono || l.whatsappData?.telefono || '', fromDigits));

        // Deduplicación por Meta Message ID (wamid)
        if (lead && wamid) {
          const alreadyExists = (lead.whatsappData?.mensajes || []).some(
            m => m.metaMessageId && m.metaMessageId === wamid
          );
          if (alreadyExists) {
            summary.skippedDuplicates++;
            continue;
          }
        }

        if (!lead) {
          if (metaSettings.autoCreateLeads === false) {
            continue;
          }
          const newId = `lead-meta-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
          const today = timestampIso.split('T')[0];
          lead = {
            id: newId,
            empresa: contactName,
            contacto: contactName,
            cargo: 'Contacto WhatsApp',
            email: '',
            telefono: `+${fromDigits}`,
            pais: inferCountryFromPhone(fromDigits),
            dominio: '',
            etapa: 'nuevo',
            valorEstimado: 0,
            probabilidad: 25,
            fuente: 'WhatsApp Meta Cloud API',
            portalToken: `portal-${Date.now().toString(36)}`,
            actualizadoEn: today,
            creadoEn: today,
            interacciones: [],
            whatsappData: {
              telefono: `+${fromDigits}`,
              metaWaId: fromDigits,
              temperatura: 'tibio',
              estadoSeguimiento: 'en_dialogo',
              handoffMode: 'ai',
              unreadCount: 0,
              lastInboundAt: timestampIso,
              ultimoMensajeFecha: today,
              mensajes: []
            }
          };
          await saveCrmLeadAsync(lead);
          cachedLeads.unshift(lead);
          summary.createdLeads++;
        }

        const updatedLead = await addWhatsAppMessageAsync(lead.id, {
          emisor: 'cliente',
          texto,
          tipo: msg.type || 'texto',
          origen: 'meta_cloud_api',
          metaMessageId: wamid,
          metaWaId: fromDigits,
          timestampIso,
          leido: false
        });

        if (updatedLead) {
          const idx = cachedLeads.findIndex(l => l.id === updatedLead.id);
          if (idx !== -1) cachedLeads[idx] = updatedLead;
        }

        const windowStatus = evaluate24hWindow(updatedLead || lead, {
          safetyMarginMinutes: metaSettings.safetyMarginMinutes
        });

        const evt = {
          leadId: lead.id,
          contactName,
          telefono: `+${fromDigits}`,
          texto,
          wamid,
          timestampIso,
          window: windowStatus
        };

        summary.processedMessages++;
        summary.events.push(evt);

        if (typeof onInboundEvent === 'function') {
          try {
            onInboundEvent(evt);
          } catch {}
        }
      }

      // 2. Procesar actualizaciones de estado de entrega (sent, delivered, read, failed)
      for (const st of statuses) {
        const wamid = st.id;
        const recipientDigits = normalizePhoneDigits(st.recipient_id);
        if (!wamid || !recipientDigits) continue;

        const leads = await ensureLeadsLoaded();
        const lead = leads.find(l => phonesMatch(l.telefono || l.whatsappData?.telefono || '', recipientDigits));
        if (!lead || !Array.isArray(lead.whatsappData?.mensajes)) continue;

        const msgTarget = lead.whatsappData.mensajes.find(m => m.metaMessageId === wamid);
        if (msgTarget && msgTarget.status !== st.status) {
          msgTarget.status = st.status;
          if (st.status === 'read') {
            msgTarget.leido = true;
          }
          if (st.status === 'failed' && Array.isArray(st.errors) && st.errors[0]) {
            msgTarget.errorDetail = `${st.errors[0].code || ''}: ${st.errors[0].title || st.errors[0].message || 'Error Meta'}`;
          }
          await saveCrmLeadAsync(lead);
          summary.processedStatuses++;
        }
      }
    }
  }

  return summary;
}

/**
 * Envía un mensaje de texto vía Meta WhatsApp Cloud API aplicando:
 * 1) Bloqueo de Handoff Humano si sender === 'ai'
 * 2) Candado estricto de ventana de gracia de 24 horas (strict24hWindowGuard)
 */
export async function sendMetaWhatsAppMessage({
  leadId = null,
  telefono = null,
  text,
  sender = 'human', // 'human' | 'ai'
  forceBypass24h = false,
  forceBypassHandoff = false,
  now = new Date(),
  fetchImpl = globalThis.fetch,
  envOverrides = null,
  settingsOverride = null
} = {}) {
  const cleanText = String(text || '').trim();
  if (!cleanText) {
    return { ok: false, blocked: false, code: 'EMPTY_MESSAGE', error: 'El mensaje no puede estar vacío.' };
  }

  let lead = null;
  if (leadId) {
    lead = await getCrmLeadByIdAsync(leadId);
  }
  if (!lead && telefono) {
    const leads = await getCrmLeadsAsync();
    lead = leads.find(l => phonesMatch(l.telefono || l.whatsappData?.telefono || '', telefono)) || null;
  }

  const targetPhone = normalizePhoneDigits(
    telefono || lead?.whatsappData?.metaWaId || lead?.whatsappData?.telefono || lead?.telefono || ''
  );

  if (targetPhone.length < 8) {
    return {
      ok: false,
      blocked: false,
      code: 'INVALID_PHONE',
      error: 'No se encontró un número de teléfono válido (con código de país) para este contacto.'
    };
  }

  const settings = settingsOverride || (await getWhatsAppMetaSettingsAsync());

  // 0. Verificar interruptor global de IA cuando el emisor es un agente IA
  if (sender === 'ai' && settings.aiGlobalEnabled === false) {
    return {
      ok: false,
      blocked: true,
      code: 'AI_GLOBAL_DISABLED',
      leadId: lead?.id || null,
      aiGlobalEnabled: false,
      error: 'La IA global está pausada en la configuración de WhatsApp CRM. Actívala en ⚙️ IA para permitir respuestas automáticas.'
    };
  }

  // 1. Verificar modo Escalado a Humano para agentes IA
  const handoffMode = lead?.whatsappData?.handoffMode || 'ai';
  if (sender === 'ai' && handoffMode === 'human' && !forceBypassHandoff) {
    return {
      ok: false,
      blocked: true,
      code: 'HUMAN_HANDOFF_ACTIVE',
      leadId: lead?.id || null,
      handoffMode,
      error: 'Este chat está escalado a atención humana (IA pausada). Un humano debe responder o reactivar el modo IA.'
    };
  }

  // 2. Verificar Candado de Ventana de Gracia de 24 horas de Meta
  const windowStatus = evaluate24hWindow(lead, {
    now,
    safetyMarginMinutes: settings.safetyMarginMinutes
  });

  if (settings.strict24hWindowGuard && !forceBypass24h && !windowStatus.isOpen) {
    return {
      ok: false,
      blocked: true,
      code: 'WINDOW_24H_EXPIRED',
      leadId: lead?.id || null,
      window: windowStatus,
      strict24hWindowGuard: true,
      error:
        'Envío bloqueado por el Candado de 24 horas de Meta: la ventana de gracia expiró o el cliente aún no ha escrito. Para evitar errores o cobros de plantilla, espera un mensaje entrante o atiende desde tu línea principal.'
    };
  }

  // 2b. Verificar Tope Mensual de Meta (por defecto 1,000 mensajes gratis/mes)
  const currentMonth = `${(now instanceof Date ? now : new Date(now)).getUTCFullYear()}-${String((now instanceof Date ? now : new Date(now)).getUTCMonth() + 1).padStart(2, '0')}`;
  const capMode = settings.monthlyMessageCapMode === 'paid_custom' ? 'paid_custom' : 'free_1000';
  const capLimit = capMode === 'free_1000'
    ? 1000
    : Math.max(10, Math.round(Number(settings.monthlyMessageCapLimit) || 1000));
  const usedThisMonth = settings.monthlyOutboundMonth === currentMonth
    ? Math.max(0, Number(settings.monthlyOutboundCount) || 0)
    : 0;

  if (sender === 'ai' && usedThisMonth >= capLimit) {
    return {
      ok: false,
      blocked: true,
      code: 'MONTHLY_META_CAP_REACHED',
      leadId: lead?.id || null,
      monthlyCap: { mode: capMode, month: currentMonth, used: usedThisMonth, limit: capLimit },
      error: `Tope mensual de Meta alcanzado (${usedThisMonth}/${capLimit} mensajes en ${currentMonth}). Sube el límite en ⚙️ IA si deseas continuar respondiendo con IA este mes.`
    };
  }

  // 3. Verificar credenciales de Meta Cloud API
  const env = envOverrides || process.env;
  const accessToken = (env.META_WA_ACCESS_TOKEN || '').trim();
  const phoneNumberId = (env.META_WA_PHONE_NUMBER_ID || '').trim();
  const apiVersion = (env.META_WA_API_VERSION || 'v22.0').trim();

  if (!accessToken || !phoneNumberId) {
    return {
      ok: false,
      blocked: false,
      code: 'META_NOT_CONFIGURED',
      window: windowStatus,
      error:
        'Meta WhatsApp Cloud API no está configurada aún. Define META_WA_ACCESS_TOKEN y META_WA_PHONE_NUMBER_ID en tu archivo .env o en Vercel.'
    };
  }

  // 4. Llamada oficial a Meta Graph API
  const endpoint = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;
  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: targetPhone,
      type: 'text',
      text: {
        preview_url: true,
        body: cleanText
      }
    })
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const metaErr = data?.error || {};
    const errMsg = metaErr.message || `Error HTTP ${response.status} al enviar por Meta Cloud API`;
    if (lead?.id) {
      try {
        await addWhatsAppMessageAsync(lead.id, {
          emisor: 'agencia',
          texto: cleanText,
          tipo: 'texto',
          origen: sender === 'ai' ? 'meta_cloud_api_ai' : 'meta_cloud_api_crm',
          metaWaId: targetPhone,
          status: 'failed',
          errorDetail: `${metaErr.code ? `(#${metaErr.code}) ` : ''}${errMsg}`
        });
      } catch (saveErr) {
        console.warn('[Meta WhatsApp] No se pudo registrar mensaje fallido en historial:', saveErr.message);
      }
    }
    return {
      ok: false,
      blocked: false,
      code: metaErr.code ? `META_API_${metaErr.code}` : 'META_API_ERROR',
      httpStatus: response.status,
      window: windowStatus,
      error: errMsg,
      metaError: metaErr
    };
  }

  const wamid = data?.messages?.[0]?.id || null;

  // 5. Registrar mensaje enviado en el CRM / Firestore e incrementar contador mensual Meta
  let updatedLead = lead;
  if (lead?.id) {
    updatedLead = await addWhatsAppMessageAsync(lead.id, {
      emisor: 'agencia',
      texto: cleanText,
      tipo: 'texto',
      origen: sender === 'ai' ? 'meta_cloud_api_ai' : 'meta_cloud_api_crm',
      metaMessageId: wamid,
      metaWaId: targetPhone,
      status: 'sent'
    });
  }

  if (!settingsOverride) {
    try {
      await updateWhatsAppMetaSettingsAsync({
        monthlyOutboundMonth: currentMonth,
        monthlyOutboundCount: usedThisMonth + 1
      });
    } catch (err) {
      console.warn('[Meta WhatsApp] No se pudo actualizar monthlyOutboundCount:', err.message);
    }
  }

  return {
    ok: true,
    blocked: false,
    messageId: wamid,
    to: `+${targetPhone}`,
    leadId: lead?.id || null,
    window: windowStatus,
    lead: updatedLead
  };
}

/**
 * Construye el contexto oficial (Master Prompt + Reglas de Escalado + Fuentes de Verdad)
 * para cualquier agente IA conectado por MCP (Antigravity, n8n, Claude, OpenAI, Gemini, etc.).
 */
export async function buildWhatsAppAgentContext({ leadIdOrPhone = null } = {}) {
  const settings = await getWhatsAppMetaSettingsAsync();
  const agency = getAgencySettings();

  const officialCatalog = settings.useServiceCatalog
    ? (agency.serviciosOficiales || []).map(s => ({
        id: s.id,
        nombre: s.nombre,
        categoria: s.categoria,
        precioUSD: s.precioUSD,
        precioDOP: s.precioDOP,
        tipoCobro: s.tipoCobro,
        anticipoPorcentaje: s.anticipoPorcentaje,
        descripcion: s.descripcion,
        entregables: s.entregables || []
      }))
    : [];

  let activePlaybooks = [];
  if (settings.usePlaybooks) {
    try {
      const allPlaybooks = await getPlaybooksAsync();
      activePlaybooks = (allPlaybooks || [])
        .filter(p => p.activo !== false)
        .map(p => ({
          slug: p.slug,
          titulo: p.titulo || p.nombre,
          categoria: p.categoria || 'general',
          resumen: p.resumen || (p.contenido ? String(p.contenido).slice(0, 600) : '')
        }));
    } catch {
      activePlaybooks = [];
    }
  }

  let leadContext = null;
  if (leadIdOrPhone) {
    let lead = await getCrmLeadByIdAsync(leadIdOrPhone);
    if (!lead) {
      const leads = await getCrmLeadsAsync();
      lead = leads.find(l => phonesMatch(l.telefono || l.whatsappData?.telefono || '', leadIdOrPhone)) || null;
    }
    if (lead) {
      const window24h = evaluate24hWindow(lead, { safetyMarginMinutes: settings.safetyMarginMinutes });
      leadContext = {
        leadId: lead.id,
        empresa: lead.empresa,
        contacto: lead.contacto,
        etapa: lead.etapa,
        temperatura: lead.whatsappData?.temperatura || lead.temperatura || 'tibio',
        handoffMode: lead.whatsappData?.handoffMode || 'ai',
        resumenEjecutivo: lead.whatsappData?.resumenEjecutivo || lead.resumenEjecutivo || '',
        window24h
      };
    }
  }

  const agentName = (settings.aiAgentName || 'Giga (Asistente Virtual)').trim();
  const sections = [
    `# IDENTIDAD Y MASTER PROMPT (${agency.nombreAgencia || 'Goglite Digital Hub'})`,
    `Tu nombre oficial como asistente es: ${agentName}.`,
    settings.aiMasterPrompt || '',
    '',
    '# REGLAS DE ESCALADO A HUMANO',
    settings.aiEscalationRules || 'Escalar a humano si hay duda o solicitud explícita.'
  ];

  if (officialCatalog.length > 0) {
    sections.push(
      '',
      '# FUENTE DE VERDAD: CATÁLOGO OFICIAL DE SERVICIOS Y PRECIOS',
      ...officialCatalog.map(
        s => `- **${s.nombre}** (${s.categoria}): $${s.precioUSD} USD (${s.tipoCobro}, anticipo ${s.anticipoPorcentaje}%). ${s.descripcion}`
      )
    );
  }

  if (activePlaybooks.length > 0) {
    sections.push(
      '',
      '# FUENTE DE VERDAD: PLAYBOOKS ACTIVOS DE LA AGENCIA',
      ...activePlaybooks.map(p => `- **${p.titulo}** [${p.slug}]: ${p.resumen}`)
    );
  }

  if (settings.extraKnowledgeBase) {
    sections.push('', '# BASE DE CONOCIMIENTO EXTRA (FAQs / POLÍTICAS)', settings.extraKnowledgeBase);
  }

  const docs = Array.isArray(settings.knowledgeDocuments) ? settings.knowledgeDocuments : [];
  if (docs.length > 0) {
    sections.push(
      '',
      '# FUENTE DE VERDAD: DOCUMENTOS DE PERFIL DE EMPRESA CARGADOS',
      ...docs.map(d => `## Documento: ${d.name}\n${d.content}`)
    );
  }

  if (settings.websiteSourceContent) {
    sections.push(
      '',
      `# FUENTE DE VERDAD: CONTENIDO DEL SITIO WEB OFICIAL (${settings.websiteSourceUrl || 'Web'})`,
      settings.websiteSourceContent
    );
  }

  let effectiveDriveContent = settings.driveSourceContent || '';
  let effectiveDriveSyncedAt = settings.driveSyncedAt || null;
  const autoSyncMins = Number(settings.driveAutoSyncMinutes);
  if (settings.driveSourceUrl && Number.isFinite(autoSyncMins) && autoSyncMins > 0) {
    const lastSyncMs = effectiveDriveSyncedAt ? new Date(effectiveDriveSyncedAt).getTime() : 0;
    const isStale = !lastSyncMs || Number.isNaN(lastSyncMs) || Date.now() - lastSyncMs > autoSyncMins * 60 * 1000;
    if (isStale) {
      try {
        const refreshed = await syncGoogleDriveKnowledge(settings.driveSourceUrl, { timeoutMs: 4500 });
        if (refreshed?.ok && refreshed.settings?.driveSourceContent) {
          effectiveDriveContent = refreshed.settings.driveSourceContent;
          effectiveDriveSyncedAt = refreshed.syncedAt;
        }
      } catch {
        // Fallback silencioso a la última copia en caché
      }
    }
  }

  if (effectiveDriveContent) {
    const typeLabel =
      settings.driveSourceType === 'google_sheet'
        ? 'HOJA DE CÁLCULO / INVENTARIO GOOGLE SHEETS'
        : settings.driveSourceType === 'google_doc'
          ? 'DOCUMENTO MANUAL DE GOOGLE DOCS'
          : 'ARCHIVO DE GOOGLE DRIVE';
    sections.push(
      '',
      `# FUENTE DE VERDAD DINÁMICA: ${typeLabel} (${settings.driveSourceUrl || 'Google Drive'})`,
      effectiveDriveContent
    );
  }

  return {
    agencyName: agency.nombreAgencia || 'Goglite Digital Hub',
    aiGlobalEnabled: settings.aiGlobalEnabled !== false,
    strict24hWindowGuard: settings.strict24hWindowGuard !== false,
    masterPrompt: settings.aiMasterPrompt || '',
    escalationRules: settings.aiEscalationRules || '',
    sourcesEnabled: {
      serviceCatalog: Boolean(settings.useServiceCatalog),
      playbooks: Boolean(settings.usePlaybooks),
      extraKnowledgeBase: Boolean(settings.extraKnowledgeBase),
      knowledgeDocumentsCount: docs.length,
      websiteSynced: Boolean(settings.websiteSourceContent),
      driveSynced: Boolean(effectiveDriveContent)
    },
    officialCatalog,
    activePlaybooks,
    extraKnowledgeBase: settings.extraKnowledgeBase || '',
    knowledgeDocuments: docs.map(d => ({ id: d.id, name: d.name, chars: d.content.length, uploadedAt: d.uploadedAt })),
    websiteSource: settings.websiteSourceUrl
      ? {
          url: settings.websiteSourceUrl,
          syncedAt: settings.websiteSyncedAt || null,
          chars: (settings.websiteSourceContent || '').length
        }
      : null,
    driveSource: settings.driveSourceUrl
      ? {
          url: settings.driveSourceUrl,
          type: settings.driveSourceType || 'drive_file',
          syncedAt: effectiveDriveSyncedAt,
          autoSyncMinutes: Number.isFinite(autoSyncMins) ? autoSyncMins : 15,
          chars: effectiveDriveContent.length
        }
      : null,
    leadContext,
    compiledSystemInstruction: sections.join('\n')
  };
}

/**
 * Extrae y guarda texto limpio del sitio web oficial como Fuente de Verdad para el Agente IA.
 */
export async function syncWebsiteKnowledge(rawUrl = '', { fetchImpl = globalThis.fetch } = {}) {
  const input = String(rawUrl || '').trim();
  if (!input) {
    return { ok: false, error: 'Debes ingresar la URL del sitio web (ej. https://goglite.com).' };
  }

  let parsed;
  try {
    parsed = new URL(input.startsWith('http://') || input.startsWith('https://') ? input : `https://${input}`);
  } catch {
    return { ok: false, error: 'URL inválida. Usa un formato como https://tuempresa.com' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    return { ok: false, error: 'Solo se permiten URLs públicas de internet.' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetchImpl(parsed.toString(), {
      method: 'GET',
      signal: controller.signal,
      headers: { 'User-Agent': 'GogliteAgentKnowledgeSync/1.0' }
    });
    if (!res.ok) {
      return { ok: false, error: `El sitio respondió HTTP ${res.status}. Verifica que la URL sea pública.` };
    }
    const html = await res.text();
    const cleaned = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<\/(p|div|h1|h2|h3|h4|li|section|article|br)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
      .slice(0, 20000);

    if (cleaned.length < 40) {
      return {
        ok: false,
        error: 'No se pudo extraer texto suficiente de esa URL (puede requerir renderizado JS). Puedes subir el perfil como documento .txt/.md.'
      };
    }

    const syncedAt = new Date().toISOString();
    const settings = await updateWhatsAppMetaSettingsAsync({
      websiteSourceUrl: parsed.toString(),
      websiteSourceContent: cleaned,
      websiteSyncedAt: syncedAt
    });

    return {
      ok: true,
      url: parsed.toString(),
      chars: cleaned.length,
      syncedAt,
      preview: cleaned.slice(0, 260),
      settings
    };
  } catch (err) {
    return { ok: false, error: `No se pudo leer el sitio web: ${err.message}` };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Valida y convierte un enlace de Google Docs, Google Sheets o Google Drive en su URL oficial de exportación en texto/CSV.
 */
export function parseGoogleDriveSourceUrl(rawUrl = '') {
  const input = String(rawUrl || '').trim();
  if (!input) {
    return { ok: false, error: 'Debes pegar el enlace de Google Docs, Google Sheets o Google Drive.' };
  }

  let parsed;
  try {
    parsed = new URL(input.startsWith('http://') || input.startsWith('https://') ? input : `https://${input}`);
  } catch {
    return { ok: false, error: 'Enlace inválido. Pega la URL completa de Google Drive / Docs / Sheets.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'docs.google.com' && host !== 'drive.google.com') {
    return {
      ok: false,
      error: 'Solo se permiten enlaces oficiales de Google Docs (docs.google.com) o Google Drive (drive.google.com).'
    };
  }

  const fullUrl = parsed.toString();

  // 1. Google Docs
  const docMatch = parsed.pathname.match(/\/document\/d\/([a-zA-Z0-9_-]{10,})/);
  if (host === 'docs.google.com' && docMatch) {
    const fileId = docMatch[1];
    return {
      ok: true,
      fileId,
      sourceType: 'google_doc',
      sourceUrl: fullUrl,
      exportUrl: `https://docs.google.com/document/d/${fileId}/export?format=txt`
    };
  }

  // 2. Google Sheets
  const sheetMatch = parsed.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]{10,})/);
  if (host === 'docs.google.com' && sheetMatch) {
    const fileId = sheetMatch[1];
    const gidFromQuery = parsed.searchParams.get('gid');
    const gidFromHash = (parsed.hash || '').match(/gid=(\d+)/)?.[1];
    const gid = gidFromQuery || gidFromHash || '';
    const exportUrl = gid
      ? `https://docs.google.com/spreadsheets/d/${fileId}/export?format=csv&gid=${encodeURIComponent(gid)}`
      : `https://docs.google.com/spreadsheets/d/${fileId}/export?format=csv`;
    return {
      ok: true,
      fileId,
      sourceType: 'google_sheet',
      sourceUrl: fullUrl,
      exportUrl
    };
  }

  // 3. Archivo genérico en Google Drive (.txt, .md, .csv, .json)
  const driveFileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
  const driveIdParam = parsed.searchParams.get('id');
  const fileId = driveFileMatch?.[1] || (driveIdParam && /^[a-zA-Z0-9_-]{10,}$/.test(driveIdParam) ? driveIdParam : null);
  if (host === 'drive.google.com' && fileId) {
    return {
      ok: true,
      fileId,
      sourceType: 'drive_file',
      sourceUrl: fullUrl,
      exportUrl: `https://drive.google.com/uc?export=download&id=${fileId}`
    };
  }

  return {
    ok: false,
    error: 'No se pudo identificar el ID del documento. Copia el enlace completo desde el botón "Compartir" en Google Drive.'
  };
}

/**
 * Descarga y guarda el contenido limpio de un Google Doc, Google Sheet o archivo de texto de Google Drive como Fuente de Verdad.
 */
export async function syncGoogleDriveKnowledge(rawUrl = '', { fetchImpl = globalThis.fetch, timeoutMs = 10000 } = {}) {
  const info = parseGoogleDriveSourceUrl(rawUrl);
  if (!info.ok) return info;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(info.exportUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'GogliteAgentKnowledgeSync/1.0' }
    });

    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        error:
          'El documento está privado. En Google Drive haz clic en "Compartir" → "Acceso general" → "Cualquier persona con el enlace (Lector)" y vuelve a sincronizar.'
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        error: `Google Drive respondió HTTP ${res.status}. Verifica que el enlace sea público (Cualquier persona con el enlace).`
      };
    }

    const contentType = String(res.headers?.get?.('content-type') || '').toLowerCase();
    const rawText = await res.text();

    // Si Google redirigió a la pantalla de login HTML, el archivo es privado
    if (
      contentType.includes('text/html') &&
      (/accounts\.google\.com|ServiceLogin|<title>.*Sign in|Google Drive - Access Denied/i.test(rawText) ||
        rawText.trim().startsWith('<!DOCTYPE html') ||
        rawText.trim().startsWith('<html'))
    ) {
      return {
        ok: false,
        error:
          'El documento requiere inicio de sesión (está privado). En Google Drive ponlo en "Cualquier persona con el enlace (Lector)" y vuelve a intentarlo.'
      };
    }

    const cleaned = rawText
      .replace(/^\uFEFF/, '')
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
      .slice(0, 24000);

    if (cleaned.length < 15) {
      return {
        ok: false,
        error: 'El documento parece vacío o en un formato binario no legible (usa Google Docs, Google Sheets o un archivo .txt/.md/.csv).'
      };
    }

    const syncedAt = new Date().toISOString();
    const settings = await updateWhatsAppMetaSettingsAsync({
      driveSourceUrl: info.sourceUrl,
      driveSourceType: info.sourceType,
      driveSourceContent: cleaned,
      driveSyncedAt: syncedAt
    });

    return {
      ok: true,
      url: info.sourceUrl,
      sourceType: info.sourceType,
      chars: cleaned.length,
      syncedAt,
      preview: cleaned.slice(0, 260),
      settings
    };
  } catch (err) {
    return { ok: false, error: `No se pudo leer el documento de Google Drive: ${err.message}` };
  } finally {
    clearTimeout(timeout);
  }
}

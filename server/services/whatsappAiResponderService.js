import {
  getCrmLeadByIdAsync,
  updateWhatsAppLeadMetaAsync
} from './crmStorage.js';
import { getWhatsAppMetaSettingsAsync } from './agencySettingsStorage.js';
import {
  buildWhatsAppAgentContext,
  sendMetaWhatsAppMessage
} from './whatsappMetaService.js';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_FREE_MODEL = 'openrouter/free';

export function getCurrentYearMonth(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Calcula el estado del tope mensual de mensajes salientes de Meta Cloud API.
 * En modo 'free_1000' el tope estricto es 1,000 mensajes/mes (capa gratuita de Meta).
 */
export function getEffectiveMonthlyCap(settings = {}, now = new Date()) {
  const currentMonth = getCurrentYearMonth(now);
  const mode = settings.monthlyMessageCapMode === 'paid_custom' ? 'paid_custom' : 'free_1000';
  const rawLimit = Number(settings.monthlyMessageCapLimit);
  const limit = mode === 'free_1000'
    ? 1000
    : Number.isFinite(rawLimit) && rawLimit >= 10
      ? Math.round(rawLimit)
      : 1000;
  const used = settings.monthlyOutboundMonth === currentMonth
    ? Math.max(0, Number(settings.monthlyOutboundCount) || 0)
    : 0;
  const remaining = Math.max(0, limit - used);
  return {
    mode,
    month: currentMonth,
    limit,
    used,
    remaining,
    reached: used >= limit
  };
}

/**
 * Evalúa si la hora actual está dentro del horario configurado para auto-respuesta IA.
 * Si aiScheduleEnabled es false, responde 24/7.
 */
export function isWithinAiSchedule(settings = {}, now = new Date()) {
  if (!settings.aiScheduleEnabled) {
    return { allowed: true, reason: 'Horario 24/7 activo' };
  }
  const tz = settings.aiScheduleTimezone || 'America/El_Salvador';
  const startHour = Number.isFinite(Number(settings.aiScheduleStartHour)) ? Number(settings.aiScheduleStartHour) : 8;
  const endHour = Number.isFinite(Number(settings.aiScheduleEndHour)) ? Number(settings.aiScheduleEndHour) : 20;

  let currentHour;
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: 'numeric',
      hour12: false
    });
    const parsed = Number(formatter.format(now instanceof Date ? now : new Date(now)));
    currentHour = Number.isFinite(parsed) ? parsed % 24 : (now instanceof Date ? now : new Date(now)).getUTCHours();
  } catch {
    currentHour = (now instanceof Date ? now : new Date(now)).getUTCHours();
  }

  let inRange = false;
  if (startHour === endHour) {
    inRange = true;
  } else if (startHour < endHour) {
    inRange = currentHour >= startHour && currentHour < endHour;
  } else {
    // Horario nocturno que cruza medianoche (ej. 20:00 a 08:00)
    inRange = currentHour >= startHour || currentHour < endHour;
  }

  return {
    allowed: inRange,
    currentHour,
    startHour,
    endHour,
    timezone: tz,
    reason: inRange
      ? `Dentro de horario (${startHour}:00–${endHour}:00 ${tz})`
      : `Fuera de horario IA (${startHour}:00–${endHour}:00 ${tz}, hora actual: ${currentHour}:00)`
  };
}

/**
 * Protege contra ataques o loops de spam limitando cuántas respuestas IA puede recibir un mismo contacto por hora.
 */
export function checkPerLeadRateLimit(lead, maxPerHour = 12, now = new Date()) {
  const cap = Math.max(1, Number(maxPerHour) || 12);
  const nowMs = (now instanceof Date ? now : new Date(now)).getTime();
  const oneHourAgoMs = nowMs - 60 * 60 * 1000;
  const msgs = Array.isArray(lead?.whatsappData?.mensajes) ? lead.whatsappData.mensajes : [];

  let countLastHour = 0;
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i];
    if (m.emisor !== 'agencia') continue;
    if (m.origen !== 'meta_cloud_api_ai' && m.origen !== 'meta_cloud_api_mcp') continue;
    const ts = m.timestampIso ? new Date(m.timestampIso).getTime() : NaN;
    if (!Number.isNaN(ts) && ts >= oneHourAgoMs) {
      countLastHour++;
    }
  }

  return {
    allowed: countLastHour < cap,
    countLastHour,
    maxPerHour: cap
  };
}

export function getOpenRouterStatus(envOverrides = null) {
  const env = envOverrides || process.env;
  const apiKey = (env.OPENROUTER_API_KEY || '').trim();
  const defaultModel = (env.OPENROUTER_MODEL || DEFAULT_FREE_MODEL).trim() || DEFAULT_FREE_MODEL;
  return {
    configured: Boolean(apiKey),
    keyMasked: apiKey ? `${apiKey.slice(0, 10)}••••${apiKey.slice(-4)}` : '',
    defaultModel
  };
}

async function callOpenRouterCompletion({ apiKey, model, messages, maxTokens = 450, fetchImpl = globalThis.fetch }) {
  const response = await fetchImpl(OPENROUTER_CHAT_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://agencia.goglite.com',
      'X-Title': 'Goglite Digital Hub CRM'
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: maxTokens,
      temperature: 0.35,
      reasoning: { exclude: true }
    })
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || data?.error) {
    const errMsg = data?.error?.message || `OpenRouter HTTP ${response.status}`;
    return {
      ok: false,
      httpStatus: response.status,
      error: errMsg,
      rawError: data?.error || null
    };
  }

  const rawContent = data?.choices?.[0]?.message?.content;
  const text = typeof rawContent === 'string' ? rawContent.trim() : '';
  return {
    ok: true,
    text,
    modelUsed: data?.model || model,
    usage: data?.usage || null
  };
}

/**
 * Genera una respuesta de WhatsApp usando OpenRouter y las Fuentes de Verdad del CRM.
 */
export async function generateWhatsAppAiReply({
  lead = null,
  incomingText = '',
  settingsOverride = null,
  fetchImpl = globalThis.fetch,
  envOverrides = null
} = {}) {
  const env = envOverrides || process.env;
  const apiKey = (env.OPENROUTER_API_KEY || '').trim();
  if (!apiKey) {
    return {
      ok: false,
      code: 'OPENROUTER_NOT_CONFIGURED',
      error: 'OPENROUTER_API_KEY no está configurada en el servidor.'
    };
  }

  const settings = settingsOverride || (await getWhatsAppMetaSettingsAsync());
  const ctx = await buildWhatsAppAgentContext({ leadIdOrPhone: lead?.id || null });

  const systemPrompt = [
    ctx.compiledSystemInstruction,
    '',
    '# FORMATO DE RESPUESTA PARA WHATSAPP',
    '- Responde siempre en español natural, amable, directo y profesional (máximo 2-3 párrafos cortos).',
    '- NO uses tablas Markdown ni encabezados con #; usa texto limpio o viñetas simples.',
    '- Si según las REGLAS DE ESCALADO A HUMANO debes transferir este chat a una persona, inicia tu respuesta exactamente con la etiqueta [ESCALAR_HUMANO] seguida de un breve mensaje cordial indicando que un asesor humano continuará atendiendo.'
  ].join('\n');

  const messages = [{ role: 'system', content: systemPrompt }];

  // Historial reciente (últimos 8 mensajes para mantener costo ultra bajo)
  const history = Array.isArray(lead?.whatsappData?.mensajes)
    ? lead.whatsappData.mensajes.slice(-8)
    : [];

  for (const m of history) {
    const body = String(m.texto || '').trim();
    if (!body) continue;
    messages.push({
      role: m.emisor === 'cliente' ? 'user' : 'assistant',
      content: body.slice(0, 1200)
    });
  }

  const cleanIncoming = String(incomingText || '').trim();
  const lastMsg = messages[messages.length - 1];
  if (cleanIncoming && !(lastMsg && lastMsg.role === 'user' && lastMsg.content === cleanIncoming)) {
    messages.push({ role: 'user', content: cleanIncoming.slice(0, 1500) });
  }

  const configuredModel = (settings.aiModel || env.OPENROUTER_MODEL || DEFAULT_FREE_MODEL).trim() || DEFAULT_FREE_MODEL;

  let result = await callOpenRouterCompletion({
    apiKey,
    model: configuredModel,
    messages,
    maxTokens: 500,
    fetchImpl
  });

  // Algunos modelos gratis de razonamiento consumen tokens internos y devuelven texto vacío; reintentamos con mayor margen
  if (result.ok && !result.text) {
    result = await callOpenRouterCompletion({
      apiKey,
      model: configuredModel,
      messages,
      maxTokens: 1000,
      fetchImpl
    });
  }

  if (!result.ok) {
    return {
      ok: false,
      code: 'OPENROUTER_API_ERROR',
      httpStatus: result.httpStatus,
      error: result.error
    };
  }

  if (!result.text) {
    return {
      ok: false,
      code: 'OPENROUTER_EMPTY_REPLY',
      modelUsed: result.modelUsed,
      error: 'El modelo devolvió una respuesta vacía.'
    };
  }

  const shouldEscalate = /\[ESCALAR_HUMANO\]/i.test(result.text);
  const replyText = result.text.replace(/\[ESCALAR_HUMANO\]/gi, '').trim();

  return {
    ok: true,
    replyText: replyText || 'Gracias por tu mensaje. Un asesor humano de nuestro equipo continuará atendiéndote enseguida.',
    shouldEscalate,
    modelUsed: result.modelUsed,
    usage: result.usage,
    cost: typeof result.usage?.cost === 'number' ? result.usage.cost : 0
  };
}

/**
 * Orquestador completo de auto-respuesta para mensajes entrantes del webhook de Meta.
 */
export async function handleInboundAutoReply(
  evt,
  { fetchImpl = globalThis.fetch, envOverrides = null, now = new Date(), settingsOverride = null } = {}
) {
  if (!evt?.leadId || !evt?.texto) {
    return { attempted: false, skipped: true, reason: 'INVALID_EVENT' };
  }

  const settings = settingsOverride || (await getWhatsAppMetaSettingsAsync());

  if (settings.aiGlobalEnabled === false) {
    return { attempted: false, skipped: true, reason: 'AI_GLOBAL_DISABLED' };
  }
  if (settings.aiAutoReplyEnabled === false) {
    return { attempted: false, skipped: true, reason: 'AI_AUTO_REPLY_DISABLED' };
  }

  const scheduleCheck = isWithinAiSchedule(settings, now);
  if (!scheduleCheck.allowed) {
    return { attempted: false, skipped: true, reason: 'OUTSIDE_SCHEDULE', detail: scheduleCheck.reason };
  }

  const monthlyCap = getEffectiveMonthlyCap(settings, now);
  if (monthlyCap.reached) {
    return {
      attempted: false,
      skipped: true,
      reason: 'MONTHLY_META_CAP_REACHED',
      monthlyCap
    };
  }

  const lead = await getCrmLeadByIdAsync(evt.leadId);
  if (!lead) {
    return { attempted: false, skipped: true, reason: 'LEAD_NOT_FOUND' };
  }

  if (lead.whatsappData?.handoffMode === 'human') {
    return { attempted: false, skipped: true, reason: 'HUMAN_HANDOFF_ACTIVE' };
  }

  const rateCheck = checkPerLeadRateLimit(lead, settings.maxAiRepliesPerLeadPerHour, now);
  if (!rateCheck.allowed) {
    return {
      attempted: false,
      skipped: true,
      reason: 'RATE_LIMIT_EXCEEDED',
      rateCheck
    };
  }

  const aiResult = await generateWhatsAppAiReply({
    lead,
    incomingText: evt.texto,
    settingsOverride: settings,
    fetchImpl,
    envOverrides
  });

  if (!aiResult.ok) {
    return {
      attempted: true,
      sent: false,
      reason: aiResult.code || 'AI_GENERATION_FAILED',
      error: aiResult.error
    };
  }

  if (aiResult.shouldEscalate) {
    try {
      await updateWhatsAppLeadMetaAsync(lead.id, {
        handoffMode: 'human',
        handoffReason: 'Escalado automáticamente por el agente IA según reglas de escalado.'
      });
    } catch (err) {
      console.warn('[WhatsApp AI] No se pudo marcar handoffMode=human:', err.message);
    }
  }

  const sendResult = await sendMetaWhatsAppMessage({
    leadId: lead.id,
    text: aiResult.replyText,
    sender: 'ai',
    forceBypassHandoff: aiResult.shouldEscalate, // Permitir enviar el mensaje de despedida/aviso de escalado
    now,
    fetchImpl,
    envOverrides,
    settingsOverride: settings
  });

  return {
    attempted: true,
    sent: Boolean(sendResult.ok),
    blocked: Boolean(sendResult.blocked),
    code: sendResult.code || null,
    error: sendResult.error || null,
    messageId: sendResult.messageId || null,
    shouldEscalate: aiResult.shouldEscalate,
    modelUsed: aiResult.modelUsed,
    usage: aiResult.usage,
    cost: aiResult.cost
  };
}

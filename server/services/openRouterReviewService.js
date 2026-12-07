const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'google/gemini-2.5-flash-lite';

export const SUPPORTED_OPENROUTER_MODELS = [
  {
    id: 'openrouter/free',
    label: 'openrouter/free (Gratis — Solo pruebas)',
    tier: 'free'
  },
  {
    id: 'google/gemini-2.5-flash-lite',
    label: 'google/gemini-2.5-flash-lite (Ultra económico — Recomendado)',
    tier: 'low-cost'
  },
  {
    id: 'openai/gpt-4o-mini',
    label: 'openai/gpt-4o-mini (Balanceado)',
    tier: 'balanced'
  },
  {
    id: 'anthropic/claude-3.5-haiku',
    label: 'anthropic/claude-3.5-haiku (Premium rápido)',
    tier: 'fast-premium'
  }
];

export function getReviewsOpenRouterStatus(envOverrides = null) {
  const env = envOverrides || process.env;
  const apiKey = (env.OPENROUTER_API_KEY || '').trim();
  const defaultModel =
    (env.OPENROUTER_REVIEWS_MODEL || env.OPENROUTER_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
  return {
    configured: Boolean(apiKey),
    keyMasked: apiKey ? `${apiKey.slice(0, 10)}••••${apiKey.slice(-4)}` : '',
    defaultModel,
    models: SUPPORTED_OPENROUTER_MODELS
  };
}

/**
 * Construye los mensajes del prompt aislando por completo cualquier campo interno.
 * Nunca incluye el campo de mejora interna ("¿Hay algo en lo que podamos mejorar?").
 */
export function buildReviewPromptMessages({ business, rating = null, publicAnswers = [], variationHint = '' }) {
  const localeLabel =
    business?.locale === 'en'
      ? 'inglés natural'
      : business?.locale === 'es-DO'
        ? 'español natural (República Dominicana, cercano y respetuoso)'
        : business?.locale === 'es-SV'
          ? 'español natural (El Salvador, cercano y respetuoso)'
          : 'español latinoamericano natural y cercano';

  const systemPrompt = [
    'Eres un asistente que ayuda a clientes reales a redactar un borrador breve y auténtico de reseña para Google Maps a partir de sus propias respuestas de una encuesta de calidad.',
    '',
    'REGLAS ESTRICTAS:',
    '1. Usa ÚNICAMENTE los hechos y opiniones que el cliente escribió. NUNCA inventes servicios, productos, nombres de empleados, precios ni detalles que no aparezcan en sus respuestas.',
    `2. Escribe en primera persona, en ${localeLabel}, con un tono ${business?.tone || 'natural, cercano y profesional'}.`,
    '3. Extensión realista: entre 2 y 4 oraciones (aprox. 35 a 80 palabras). Sin títulos, sin emojis excesivos (máximo 1 o ninguno) y sin hashtags.',
    '4. Evita frases cliché o robóticas repetitivas como "En resumen", "Sin lugar a dudas" o "Superó todas mis expectativas".',
    '5. Devuelve EXCLUSIVAMENTE el texto del borrador, sin comillas externas, sin notas y sin explicaciones.'
  ].join('\n');

  const lines = [
    `Negocio: ${business?.name || 'el negocio'}`,
    `Rubro: ${business?.category || 'servicios'}`
  ];

  if (Number.isInteger(rating) && rating >= 1 && rating <= 5) {
    lines.push(`Valoración general indicada por el cliente: ${rating} de 5 estrellas`);
  }

  lines.push('', 'Respuestas del cliente:');
  for (const item of publicAnswers) {
    const q = String(item.label || '').trim();
    const a = String(item.answer || '').trim();
    if (q && a) {
      lines.push(`- ${q}: ${a}`);
    }
  }

  if (variationHint) {
    lines.push('', `Nota de estilo para esta versión: ${variationHint}`);
  }

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: lines.join('\n') }
  ];
}

function cleanGeneratedText(raw = '') {
  return String(raw || '')
    .trim()
    .replace(/^["'«“]+/, '')
    .replace(/["'»”]+$/, '')
    .trim();
}

async function callOpenRouterCompletion({
  apiKey,
  model,
  messages,
  maxTokens = 260,
  temperature = 0.65,
  fetchImpl = globalThis.fetch
}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetchImpl(OPENROUTER_CHAT_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.REVIEWS_PUBLIC_BASE_URL || 'https://reviews.goglite.com',
        'X-Title': 'Goglite Reviews'
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        temperature,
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
      return {
        ok: false,
        httpStatus: response.status,
        error: data?.error?.message || `OpenRouter HTTP ${response.status}`
      };
    }

    const rawContent = data?.choices?.[0]?.message?.content;
    const text = cleanGeneratedText(typeof rawContent === 'string' ? rawContent : '');
    return {
      ok: true,
      text,
      modelUsed: data?.model || model,
      usage: data?.usage || null
    };
  } catch (err) {
    return {
      ok: false,
      httpStatus: 504,
      error: err?.name === 'AbortError' ? 'Tiempo de espera agotado al contactar OpenRouter.' : err.message
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Genera el borrador de reseña usando OpenRouter.
 * Política de autenticidad: si el rating es 1-2 estrellas o no hay respuestas positivas,
 * NO fabrica elogios falsos (devuelve skippedReason) y el frontend sigue mostrando
 * el acceso directo a Google Maps (sin review gating).
 */
export async function generateReviewDraft({
  business,
  rating = null,
  publicAnswers = [],
  variationHint = '',
  fetchImpl = globalThis.fetch,
  envOverrides = null
} = {}) {
  if (business?.aiEnabled === false) {
    return {
      ok: true,
      draft: '',
      skippedReason: 'AI_DISABLED_FOR_BUSINESS',
      modelUsed: null
    };
  }

  const validAnswers = (Array.isArray(publicAnswers) ? publicAnswers : []).filter(
    (item) => item && !item.isInternalOnly && String(item.answer || '').trim().length > 0
  );

  if (Number.isInteger(rating) && rating <= 2) {
    return {
      ok: true,
      draft: '',
      skippedReason: 'LOW_RATING_NO_FABRICATED_PRAISE',
      modelUsed: null
    };
  }

  if (validAnswers.length === 0) {
    return {
      ok: true,
      draft: '',
      skippedReason: 'NO_PUBLIC_ANSWERS',
      modelUsed: null
    };
  }

  const env = envOverrides || process.env;
  const apiKey = (env.OPENROUTER_API_KEY || '').trim();
  if (!apiKey) {
    return {
      ok: false,
      code: 'OPENROUTER_NOT_CONFIGURED',
      error: 'OPENROUTER_API_KEY no está configurada en el servidor.'
    };
  }

  const configuredModel =
    (env.OPENROUTER_REVIEWS_MODEL || env.OPENROUTER_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
  const messages = buildReviewPromptMessages({
    business,
    rating,
    publicAnswers: validAnswers,
    variationHint
  });

  let result = await callOpenRouterCompletion({
    apiKey,
    model: configuredModel,
    messages,
    maxTokens: 280,
    fetchImpl
  });

  if (result.ok && !result.text) {
    result = await callOpenRouterCompletion({
      apiKey,
      model: configuredModel,
      messages,
      maxTokens: 700,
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

  return {
    ok: true,
    draft: result.text,
    skippedReason: null,
    modelUsed: result.modelUsed,
    usage: result.usage
  };
}

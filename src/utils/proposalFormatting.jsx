import React from 'react';

/**
 * Formatea el precio de referencia de mercado permitiendo tanto números (850)
 * como rangos en texto ("$800 – $900 USD", "800 - 900", "$800-$900").
 */
export function formatMarketPriceRange(precioMercadoReferencial, totalInversion = 0) {
  if (precioMercadoReferencial === null || precioMercadoReferencial === undefined || precioMercadoReferencial === '') {
    const fallback = Math.max(1500, (Number(totalInversion) || 0) * 2);
    return `$${fallback.toLocaleString('en-US')} USD`;
  }

  if (typeof precioMercadoReferencial === 'number' && !Number.isNaN(precioMercadoReferencial)) {
    return `$${precioMercadoReferencial.toLocaleString('en-US')} USD`;
  }

  const raw = String(precioMercadoReferencial).trim();
  if (!raw) {
    const fallback = Math.max(1500, (Number(totalInversion) || 0) * 2);
    return `$${fallback.toLocaleString('en-US')} USD`;
  }

  // Si es un número puro en string (ej. "850" o "1200")
  if (/^\d+(?:[.,]\d+)?$/.test(raw)) {
    const num = Number(raw.replace(',', ''));
    if (!Number.isNaN(num)) {
      return `$${num.toLocaleString('en-US')} USD`;
    }
  }

  // Si es un rango numérico simple sin símbolo de moneda (ej. "800 - 900" o "800–900")
  const bareRangeMatch = raw.match(/^(\d+(?:[.,]\d+)?)\s*[-–—]\s*(\d+(?:[.,]\d+)?)$/);
  if (bareRangeMatch) {
    const low = Number(bareRangeMatch[1].replace(',', ''));
    const high = Number(bareRangeMatch[2].replace(',', ''));
    if (!Number.isNaN(low) && !Number.isNaN(high)) {
      return `$${low.toLocaleString('en-US')} – $${high.toLocaleString('en-US')} USD`;
    }
  }

  // Si ya trae formato personalizado (ej. "$800 – $900 USD" o "$800 - $900")
  let formatted = raw.replace(/\s*[-–—]\s*/g, ' – ');
  if (!formatted.includes('$') && !/RD\$/i.test(formatted) && !/USD/i.test(formatted)) {
    formatted = `$${formatted}`;
  }
  if (!/\b(USD|DOP|EUR)\b/i.test(formatted)) {
    formatted = `${formatted} USD`;
  }
  return formatted;
}

/**
 * Detecta si un módulo corresponde a un Add-on / Opcional aparte del paquete base.
 */
export function isAddonModule(mod) {
  if (!mod || typeof mod !== 'object') return false;
  const tipo = String(mod.tipo || '').toLowerCase().trim();
  const titulo = String(mod.titulo || '').toLowerCase();
  return (
    tipo === 'opcional' ||
    tipo === 'addon' ||
    tipo === 'add-on' ||
    tipo === 'extra' ||
    /\badd-?on\b/i.test(titulo)
  );
}

/**
 * Calcula el desglose automático para la Sección 3 ("Inversión Estratégica"):
 * Paquete Integral + Add-ons aparte + Total en USD y equivalente en RD$ (si aplica).
 */
export function computeInvestmentBreakdown(presupuesto, tasaCambioDop = 60) {
  const totalUsd = Number(presupuesto?.inversion?.precioTotal ?? presupuesto?.total ?? 0) || 0;
  const modulos = Array.isArray(presupuesto?.modulos) ? presupuesto.modulos : [];

  const addons = modulos
    .filter(isAddonModule)
    .map((m) => ({
      titulo: m.titulo || 'Add-on adicional',
      precio: Number(m.precio) || 0
    }));

  const addonsTotalUsd = addons.reduce((acc, item) => acc + item.precio, 0);
  const hasAddons = addons.length > 0 && addonsTotalUsd > 0;
  const paqueteBaseUsd = hasAddons ? Math.max(0, totalUsd - addonsTotalUsd) : totalUsd;

  const rate = Number(tasaCambioDop) > 0 ? Number(tasaCambioDop) : 60;
  const pais = String(presupuesto?.pais || '').toUpperCase();
  const moneda = String(presupuesto?.moneda || 'USD').toUpperCase();
  const showDop = pais === 'DO' || moneda === 'DOP';

  return {
    totalUsd,
    paqueteBaseUsd,
    addons,
    addonsTotalUsd,
    hasAddons,
    rate,
    showDop,
    paqueteBaseDop: Math.round(paqueteBaseUsd * rate),
    addonsTotalDop: Math.round(addonsTotalUsd * rate),
    totalDop: Math.round(totalUsd * rate)
  };
}

/**
 * Renderiza texto inline con soporte seguro de **negritas** sin usar dangerouslySetInnerHTML.
 */
export function renderInlineBold(text, boldClassName = 'font-bold text-slate-900') {
  if (text === null || text === undefined) return null;
  const str = String(text);
  const parts = str.split(/(\*\*[^*]+\*\*)/g);

  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className={boldClassName}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Renderiza texto de Portada y Módulos con soporte básico de **negritas** y viñetas (- , * , • ).
 * Mantiene compatibilidad 100% con texto plano existente.
 */
export function RichProposalText({
  text,
  className = 'text-slate-700 leading-normal',
  boldClassName = 'font-bold text-slate-900',
  bulletColorClass = 'text-orange-500'
}) {
  if (!text) return null;
  const lines = String(text).replace(/\r\n/g, '\n').split('\n');

  // Agrupar líneas consecutivas de viñetas en <ul> y párrafos normales en <p>
  const blocks = [];
  let currentBullets = [];

  const flushBullets = () => {
    if (currentBullets.length > 0) {
      blocks.push({ type: 'list', items: currentBullets });
      currentBullets = [];
    }
  };

  lines.forEach((rawLine) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushBullets();
      return;
    }

    const bulletMatch = trimmed.match(/^(?:[-*•])\s+(.+)$/);
    if (bulletMatch) {
      currentBullets.push(bulletMatch[1]);
    } else {
      flushBullets();
      blocks.push({ type: 'paragraph', content: trimmed });
    }
  });
  flushBullets();

  if (blocks.length === 0) return null;

  // Si solo hay un párrafo simple sin viñetas, mantener estructura ligera
  if (blocks.length === 1 && blocks[0].type === 'paragraph') {
    return (
      <p className={className}>
        {renderInlineBold(blocks[0].content, boldClassName)}
      </p>
    );
  }

  return (
    <div className={`space-y-1.5 ${className}`}>
      {blocks.map((block, bIdx) => {
        if (block.type === 'list') {
          return (
            <ul key={bIdx} className="space-y-1 pl-1">
              {block.items.map((item, iIdx) => (
                <li key={iIdx} className="flex items-start gap-1.5">
                  <span className={`${bulletColorClass} font-bold select-none leading-snug mt-[1px]`}>•</span>
                  <span className="flex-1">{renderInlineBold(item, boldClassName)}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={bIdx}>
            {renderInlineBold(block.content, boldClassName)}
          </p>
        );
      })}
    </div>
  );
}

import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Code2,
  ExternalLink,
  QrCode,
  MessageCircle,
  Sparkles,
  Lock
} from 'lucide-react';

export default function ReviewsQrStudioModal({ business, publicBaseUrl, onClose }) {
  const [copiedKey, setCopiedKey] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  const base = (publicBaseUrl || 'https://reviews.goglite.com').replace(/\/+$/, '');
  const qrUrl = `${base}/${business.slug}?src=qr`;
  const qrGeneratorUrl = `https://qr.goglite.com/?url=${encodeURIComponent(qrUrl)}`;
  const whatsappUrl = `${base}/${business.slug}?src=whatsapp`;
  const accent = business.branding?.accentColor || '#2563eb';
  const hasWebWidget = business.planFeatures?.webWidget !== false && business.plan !== 'starter';

  const floatingSnippet = `<script src="${base}/widget.js" data-slug="${business.slug}" data-label="Danos tu opinión" data-color="${accent}" async></script>`;

  const customButtonSnippet = `<!-- 1. Agrega este botón donde prefieras en tu web -->
<button data-goglite-review="${business.slug}">Déjanos tu opinión</button>

<!-- 2. Carga el pop-up una sola vez antes de </body> -->
<script src="${base}/widget.js" data-slug="${business.slug}" data-floating="false" async></script>`;

  const copyText = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      setCopiedKey('');
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="w-full max-w-xl bg-[#0f1422] rounded-2xl border border-slate-800 shadow-2xl overflow-hidden text-slate-100">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-100">
                Enlaces, QR y Widget Web — {business.name}
              </h2>
              <p className="text-xs text-slate-400">
                Domino público: <span className="font-mono text-sky-400">{base}/{business.slug}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 space-y-5 max-h-[82vh] overflow-y-auto">
            {/* Enlace para generador de QR */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5 text-orange-400" />
                Enlace para código QR (impresión / mostrador)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={qrUrl}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-200"
                />
                <button
                  type="button"
                  onClick={() => copyText('qr', qrUrl)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold"
                >
                  {copiedKey === 'qr' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'qr' ? 'Copiado' : 'Copiar'}
                </button>
                <a
                  href={qrUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:bg-slate-800"
                  title="Abrir encuesta"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <div className="flex items-center justify-between pt-0.5">
                <p className="text-[11px] text-slate-400">
                  Incluye trazabilidad <code className="text-slate-300">?src=qr</code> para reportes por canal.
                </p>
                <a
                  href={qrGeneratorUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400 hover:text-sky-300"
                >
                  Abrir en qr.goglite.com
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Enlace para WhatsApp */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                Enlace para WhatsApp post-servicio
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={whatsappUrl}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-200"
                />
                <button
                  type="button"
                  onClick={() => copyText('wa', whatsappUrl)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  {copiedKey === 'wa' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'wa' ? 'Copiado' : 'Copiar'}
                </button>
              </div>
            </div>

            {/* Widget Web Embebible */}
            <div className="pt-4 border-t border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <Code2 className="w-3.5 h-3.5 text-sky-400" />
                  Widget Web (Botón flotante / Pop-up)
                </div>
                {hasWebWidget && (
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-300 hover:bg-sky-500/20 text-[11px] font-semibold"
                  >
                    <Sparkles className="w-3 h-3" />
                    Probar Pop-up
                  </button>
                )}
              </div>

              {!hasWebWidget ? (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-200 flex items-start gap-2">
                  <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <span>
                    El Widget Web embebible está disponible a partir del plan <strong>Pro</strong> o <strong>Agency</strong>. Cambia el plan del negocio para habilitarlo.
                  </span>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-400">
                        Opción A — Botón flotante automático (1 línea)
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText('fab', floatingSnippet)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400 hover:text-sky-300"
                      >
                        {copiedKey === 'fab' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedKey === 'fab' ? 'Copiado' : 'Copiar código'}
                      </button>
                    </div>
                    <pre className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-[11px] font-mono text-sky-300 overflow-x-auto whitespace-pre-wrap break-all">
                      {floatingSnippet}
                    </pre>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-400">
                        Opción B — Botón propio en tu diseño
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText('custom', customButtonSnippet)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400 hover:text-sky-300"
                      >
                        {copiedKey === 'custom' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedKey === 'custom' ? 'Copiado' : 'Copiar código'}
                      </button>
                    </div>
                    <pre className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-[11px] font-mono text-emerald-300 overflow-x-auto whitespace-pre-wrap break-all">
                      {customButtonSnippet}
                    </pre>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {previewOpen && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="relative w-full max-w-[440px] h-[560px] max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-slate-900/70 text-white flex items-center justify-center hover:bg-slate-900"
              aria-label="Cerrar vista previa"
            >
              <X className="w-4 h-4" />
            </button>
            <iframe
              src={`${base}/${encodeURIComponent(business.slug)}?src=web_popup&embed=1`}
              title={`Vista previa ${business.name}`}
              className="w-full h-full border-0"
              allow="clipboard-write"
            />
          </div>
        </div>
      )}
    </>
  );
}

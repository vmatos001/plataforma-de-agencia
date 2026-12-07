import React, { useEffect, useState, useMemo } from 'react';
import {
  QrCode,
  MessageCircle,
  Copy,
  Check,
  ExternalLink,
  Star,
  Sparkles,
  FileDown,
  FileSpreadsheet,
  Lock,
  RefreshCw
} from 'lucide-react';
import {
  getReviewBusinessBySlugCloud,
  getReviewSubmissionsByBusinessCloud
} from '../../services/firestoreSyncService';
import {
  computeReviewsReportMetrics,
  exportReviewsReportExcelCsv,
  exportReviewsReportPdf
} from '../../utils/reviewsReportExporter';

export default function ClientReviewsPanel({ siteSlug, businessName }) {
  const [business, setBusiness] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [days, setDays] = useState('30');
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState('');

  const publicBaseUrl = (
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_REVIEWS_PUBLIC_URL) ||
    'https://reviews.goglite.com'
  ).replace(/\/+$/, '');

  const loadData = async () => {
    setLoading(true);
    try {
      const biz = await getReviewBusinessBySlugCloud(siteSlug);
      setBusiness(biz);
      if (biz?.id) {
        const subs = await getReviewSubmissionsByBusinessCloud(biz.id, days);
        setSubmissions(subs);
      } else {
        setSubmissions([]);
      }
    } catch {
      setBusiness(null);
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (siteSlug) loadData();
  }, [siteSlug, days]);

  const metrics = useMemo(() => computeReviewsReportMetrics(submissions), [submissions]);

  const copyText = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      setCopiedKey('');
    }
  };

  if (loading) {
    return (
      <div className="p-8 rounded-2xl bg-[#111624] border border-slate-800 text-center text-xs text-slate-400">
        Cargando tu panel de Encuestas de Calidad y Reseñas IA...
      </div>
    );
  }

  if (!business) {
    return (
      <div className="p-6 sm:p-8 rounded-2xl bg-[#111624] border border-slate-800 text-center space-y-3">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center">
          <Sparkles className="w-6 h-6 text-orange-400" />
        </div>
        <h3 className="text-base font-bold text-white">Goglite Reviews aún no está activo para {businessName}</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
          Convierte cada entrega o visita en un código QR inteligente con cuestionario de calidad, borrador de reseña asistido por IA y bandeja privada de feedback interno.
        </p>
        <p className="text-[11px] text-orange-300 font-semibold">
          Solicita a tu asesor de Goglite activar tu enlace personalizado.
        </p>
      </div>
    );
  }

  const qrUrl = `${publicBaseUrl}/${business.slug}?src=qr`;
  const whatsappUrl = `${publicBaseUrl}/${business.slug}?src=whatsapp`;

  return (
    <div className="space-y-4">
      {/* Cabecera + enlaces rápidos */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#111624] border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-orange-400 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Goglite Reviews · Plan {business.plan || 'Starter'}
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">{business.name}</h3>
            <p className="text-xs text-slate-400">
              Comparte tu enlace por WhatsApp o imprime tu código QR para captar reseñas auténticas en Google Maps.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="bg-[#090d16] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200"
            >
              <option value="7">Últimos 7 días</option>
              <option value="30">Últimos 30 días</option>
              <option value="90">Últimos 90 días</option>
              <option value="">Histórico</option>
            </select>
            <button
              type="button"
              onClick={loadData}
              className="p-2 rounded-xl bg-[#090d16] border border-slate-700 text-slate-300 hover:bg-slate-800"
              title="Actualizar"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-[#090d16] border border-slate-800 space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-300 inline-flex items-center gap-1.5">
              <QrCode className="w-3.5 h-3.5 text-orange-400" />
              Enlace para Código QR
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={qrUrl}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-200"
              />
              <button
                type="button"
                onClick={() => copyText('qr', qrUrl)}
                className="px-2.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-[11px] font-semibold inline-flex items-center gap-1"
              >
                {copiedKey === 'qr' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'qr' ? 'Copiado' : 'Copiar'}
              </button>
              <a
                href={`https://qr.goglite.com/?url=${encodeURIComponent(qrUrl)}`}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 rounded-lg bg-slate-800 text-sky-400 hover:bg-slate-700"
                title="Generar QR en qr.goglite.com"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#090d16] border border-slate-800 space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-300 inline-flex items-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
              Enlace para WhatsApp Post-Servicio
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={whatsappUrl}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-slate-200"
              />
              <button
                type="button"
                onClick={() => copyText('wa', whatsappUrl)}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center gap-1"
              >
                {copiedKey === 'wa' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'wa' ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-xl bg-[#090d16] border border-slate-800">
            <div className="text-[10px] font-mono text-slate-400">Encuestas</div>
            <div className="text-lg font-black text-white mt-0.5">{metrics.total}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#090d16] border border-slate-800">
            <div className="text-[10px] font-mono text-slate-400">Promedio</div>
            <div className="text-lg font-black text-amber-400 mt-0.5">
              {metrics.avgRating !== null ? `${metrics.avgRating} ★` : '—'}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#090d16] border border-slate-800">
            <div className="text-[10px] font-mono text-slate-400">Clics a Google</div>
            <div className="text-lg font-black text-emerald-400 mt-0.5">
              {metrics.googleClicks} <span className="text-xs font-normal text-slate-400">({metrics.conversionRate}%)</span>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#090d16] border border-slate-800">
            <div className="text-[10px] font-mono text-slate-400">Feedback Privado</div>
            <div className="text-lg font-black text-sky-400 mt-0.5">{metrics.improvementsCount}</div>
          </div>
        </div>

        {/* Exportar reportes */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
          <span className="text-[11px] text-slate-400 inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            Las sugerencias de mejora son 100% privadas para tu equipo.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportReviewsReportExcelCsv({
                  submissions,
                  businessName: business.name,
                  days
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 text-xs font-semibold hover:bg-emerald-600/30"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Excel (CSV)
            </button>
            <button
              type="button"
              onClick={() =>
                exportReviewsReportPdf({
                  submissions,
                  businessName: business.name,
                  days
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold"
            >
              <FileDown className="w-3.5 h-3.5" />
              Reporte PDF
            </button>
          </div>
        </div>
      </div>

      {/* Bandeja de Feedback Interno */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#111624] border border-slate-800 space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Bandeja de Sugerencias Privadas y Encuestas Recientes
        </h4>
        {submissions.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            Aún no hay encuestas recibidas en este período. Comparte tu enlace QR o WhatsApp para comenzar.
          </p>
        ) : (
          <div className="space-y-2.5">
            {submissions.slice(0, 25).map((sub) => (
              <div key={sub.id} className="p-3 rounded-xl bg-[#090d16] border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2">
                    {sub.rating && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 font-bold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {sub.rating}/5
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono text-[10px]">
                      {sub.source || 'direct'}
                    </span>
                  </div>
                  <span className="text-slate-500">
                    {sub.createdAt ? new Date(sub.createdAt).toLocaleDateString() : ''}
                  </span>
                </div>

                {sub.internalImprovement && (
                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-100">
                    <span className="text-[10px] font-bold uppercase text-amber-400 block mb-0.5">
                      Sugerencia interna privada:
                    </span>
                    {sub.internalImprovement}
                  </div>
                )}

                {sub.publicAnswers?.liked_most && (
                  <p className="text-xs text-slate-300">
                    <span className="text-slate-500">Lo que más gustó: </span>
                    {sub.publicAnswers.liked_most}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

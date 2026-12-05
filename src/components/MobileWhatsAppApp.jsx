import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import WhatsAppWebCrmView from './WhatsAppWebCrmView';

const PIPELINE_STAGES = [
  { id: 'nuevo', label: 'Nuevo' },
  { id: 'contactado', label: 'Contactado' },
  { id: 'calificado', label: 'Calificado' },
  { id: 'reunion', label: 'Reunión' },
  { id: 'propuesta_enviada', label: 'Propuesta Enviada' },
  { id: 'negociacion', label: 'Negociación' },
  { id: 'ganado', label: 'Ganado' },
  { id: 'perdido', label: 'Perdido' }
];

const CLOUD_API_URL = import.meta.env.VITE_API_URL || 'https://goglite-agency.vercel.app';

function getBackendEndpoint(endpoint) {
  const clean = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  if (typeof window !== 'undefined') {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return `http://localhost:3001${clean}`;
    }
  }
  return `${CLOUD_API_URL}${clean}`;
}

export default function MobileWhatsAppApp() {
  const [leads, setLeads] = useState([]);
  const [selectedWaLeadId, setSelectedWaLeadId] = useState(null);
  const [waSearchTerm, setWaSearchTerm] = useState('');
  const [waNotice, setWaNotice] = useState(null);

  const [metaWaStatus, setMetaWaStatus] = useState({
    configured: false,
    missingVars: [],
    settings: {
      strict24hWindowGuard: true,
      safetyMarginMinutes: 5,
      autoCreateLeads: true,
      escalationPhone: ''
    }
  });
  const [isUpdatingMetaSettings, setIsUpdatingMetaSettings] = useState(false);
  const [metaWaMessageInput, setMetaWaMessageInput] = useState('');
  const [metaWaError, setMetaWaError] = useState(null);
  const [isSendingMetaWa, setIsSendingMetaWa] = useState(false);

  const [executiveSummaryInput, setExecutiveSummaryInput] = useState('');
  const [requerimientosInput, setRequerimientosInput] = useState('');
  const [objecionesInput, setObjecionesInput] = useState('');
  const [proximoPasoInput, setProximoPasoInput] = useState('');
  const [fechaProximoPasoInput, setFechaProximoPasoInput] = useState('');
  const [nuevaNotaInput, setNuevaNotaInput] = useState('');

  const showToast = (msg) => {
    setWaNotice(msg);
    setTimeout(() => setWaNotice(null), 3200);
  };

  // Suscripción en tiempo real a Cloud Firestore (mensajes entrantes aparecen al instante)
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'crm_leads'),
      (snap) => {
        const docs = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((l) => !l.archivado)
          .sort((a, b) => {
            const aTs = a.whatsappData?.lastInboundAt || a.whatsappData?.lastOutboundAt || a.updatedAt || a.actualizadoEn || '';
            const bTs = b.whatsappData?.lastInboundAt || b.whatsappData?.lastOutboundAt || b.updatedAt || b.actualizadoEn || '';
            return String(bTs).localeCompare(String(aTs));
          });
        setLeads(docs);
      },
      (err) => {
        console.warn('[MobileWhatsAppApp] Error Firestore snapshot:', err.message);
      }
    );
    return () => unsub();
  }, []);

  // Cargar estado de Meta Cloud API + Candado 24h
  useEffect(() => {
    fetch(getBackendEndpoint('/api/whatsapp/meta/status'), { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setMetaWaStatus((prev) => ({
            ...prev,
            ...data,
            settings: { ...prev.settings, ...(data.settings || {}) }
          }));
        }
      })
      .catch(() => {});
  }, []);

  // Sincronizar campos de la ficha cuando cambia el lead seleccionado
  useEffect(() => {
    const cur = leads.find((l) => l.id === selectedWaLeadId);
    if (!cur) return;
    const wa = cur.whatsappData || {};
    setExecutiveSummaryInput(wa.resumenEjecutivo || cur.resumenEjecutivo || '');
    setRequerimientosInput(wa.requerimientos || '');
    setObjecionesInput(wa.objeciones || '');
    setProximoPasoInput(wa.proximoPaso || cur.proximaAccion || '');
    setFechaProximoPasoInput(wa.fechaProximoPaso || '');
  }, [selectedWaLeadId, leads]);

  const computeClient24hWindow = (lead, safetyMarginMinutes = 5) => {
    const wa = lead?.whatsappData || {};
    let lastInboundIso = wa.lastInboundAt || null;
    if (!lastInboundIso && Array.isArray(wa.mensajes)) {
      for (let i = wa.mensajes.length - 1; i >= 0; i--) {
        if (wa.mensajes[i]?.emisor === 'cliente' && wa.mensajes[i]?.timestampIso) {
          lastInboundIso = wa.mensajes[i].timestampIso;
          break;
        }
      }
    }
    if (!lastInboundIso) {
      return { isOpen: false, remainingMinutes: 0, label: 'Sin mensaje entrante' };
    }
    const inboundMs = new Date(lastInboundIso).getTime();
    if (Number.isNaN(inboundMs)) {
      return { isOpen: false, remainingMinutes: 0, label: 'Ventana expirada' };
    }
    const cutoffMs = inboundMs + 24 * 60 * 60 * 1000 - Math.max(0, Number(safetyMarginMinutes) || 0) * 60 * 1000;
    const remainingMs = Math.max(0, cutoffMs - Date.now());
    const remainingMinutes = Math.floor(remainingMs / 60000);
    const isOpen = Date.now() < cutoffMs;
    return {
      isOpen,
      remainingMinutes,
      label: isOpen ? `${Math.floor(remainingMinutes / 60)}h ${remainingMinutes % 60}m` : '24h expirada'
    };
  };

  const handleSaveMetaWaSettings = async (patch) => {
    setIsUpdatingMetaSettings(true);
    setMetaWaStatus((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    try {
      const res = await fetch(getBackendEndpoint('/api/whatsapp/meta/settings'), {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch)
      });
      if (res.ok) {
        const data = await res.json();
        if (data.settings) {
          setMetaWaStatus((prev) => ({ ...prev, settings: data.settings }));
        }
        showToast('✅ Configuración de IA guardada');
      }
    } finally {
      setIsUpdatingMetaSettings(false);
    }
  };

  const handleSyncWebsiteKnowledge = async (url) => {
    try {
      const res = await fetch(getBackendEndpoint('/api/whatsapp/meta/sync-website'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const data = await res.json().catch(() => ({ ok: false, error: 'Respuesta inválida del servidor' }));
      if (res.ok && data.ok && data.settings) {
        setMetaWaStatus((prev) => ({ ...prev, settings: data.settings }));
      }
      return data;
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const handleToggleStrict24hGuard = async () => {
    const nextVal = !(metaWaStatus.settings?.strict24hWindowGuard ?? true);
    setIsUpdatingMetaSettings(true);
    setMetaWaStatus((prev) => ({ ...prev, settings: { ...prev.settings, strict24hWindowGuard: nextVal } }));
    try {
      const res = await fetch(getBackendEndpoint('/api/whatsapp/meta/settings'), {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ strict24hWindowGuard: nextVal })
      });
      if (res.ok) {
        showToast(nextVal ? '🔒 Candado 24h ACTIVADO' : '⚠️ Candado 24h DESACTIVADO');
      }
    } finally {
      setIsUpdatingMetaSettings(false);
    }
  };

  const handleToggleHandoff = async (lead) => {
    if (!lead) return;
    const nextMode = (lead.whatsappData?.handoffMode || 'ai') === 'human' ? 'ai' : 'human';
    try {
      await fetch(getBackendEndpoint(`/api/whatsapp/meta/leads/${lead.id}/handoff`), {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handoffMode: nextMode })
      });
      showToast(nextMode === 'human' ? '👤 Escalado a humano (IA pausada)' : '🤖 Asistencia IA reactivada');
    } catch {}
  };

  const handleSendMetaWhatsApp = async (lead) => {
    if (!lead || !metaWaMessageInput.trim()) return;
    setMetaWaError(null);
    setIsSendingMetaWa(true);
    try {
      const res = await fetch(getBackendEndpoint('/api/whatsapp/meta/send'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: lead.id,
          telefono: lead.whatsappData?.telefono || lead.telefono || '',
          text: metaWaMessageInput.trim()
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setMetaWaError(data.error || 'No se pudo enviar el mensaje.');
        return;
      }
      setMetaWaMessageInput('');
    } catch (err) {
      setMetaWaError('Error de red al enviar: ' + err.message);
    } finally {
      setIsSendingMetaWa(false);
    }
  };

  const persistLeadPatch = async (leadId, patch) => {
    try {
      await setDoc(doc(db, 'crm_leads', leadId), { ...patch, updatedAt: new Date().toISOString() }, { merge: true });
    } catch (err) {
      console.warn('[MobileWhatsAppApp] Error guardando lead:', err.message);
    }
  };

  const handleStageChange = async (leadId, nuevaEtapa) => {
    await persistLeadPatch(leadId, { etapa: nuevaEtapa });
    showToast('✓ Etapa actualizada');
  };

  const handleUpdateWaMeta = async (leadId, meta) => {
    const cur = leads.find((l) => l.id === leadId);
    await persistLeadPatch(leadId, {
      whatsappData: { ...(cur?.whatsappData || {}), ...meta }
    });
    showToast('✓ Temperatura actualizada');
  };

  const handleSaveExecutiveBrief = async (leadId, updates) => {
    const cur = leads.find((l) => l.id === leadId);
    await persistLeadPatch(leadId, {
      resumenEjecutivo: updates.resumenEjecutivo,
      proximaAccion: updates.proximoPaso,
      whatsappData: { ...(cur?.whatsappData || {}), ...updates }
    });
    showToast('✓ Ficha guardada');
  };

  const handleAddQuickNote = async (leadId) => {
    if (!nuevaNotaInput.trim()) return;
    const cur = leads.find((l) => l.id === leadId);
    const nueva = {
      id: `int-${Date.now()}`,
      tipo: 'whatsapp',
      fecha: new Date().toISOString().split('T')[0],
      titulo: 'Nota Móvil',
      detalle: nuevaNotaInput.trim()
    };
    const nextList = [nueva, ...(cur?.interacciones || [])];
    setNuevaNotaInput('');
    await persistLeadPatch(leadId, { interacciones: nextList });
    showToast('✓ Nota agregada');
  };

  return (
    <WhatsAppWebCrmView
      fullScreen
      leads={leads}
      filteredLeads={leads}
      pipelineStages={PIPELINE_STAGES}
      selectedWaLeadId={selectedWaLeadId}
      setSelectedWaLeadId={setSelectedWaLeadId}
      waSearchTerm={waSearchTerm}
      setWaSearchTerm={setWaSearchTerm}
      waNotice={waNotice}
      metaWaStatus={metaWaStatus}
      isUpdatingMetaSettings={isUpdatingMetaSettings}
      handleToggleStrict24hGuard={handleToggleStrict24hGuard}
      handleSaveMetaWaSettings={handleSaveMetaWaSettings}
      handleSyncWebsiteKnowledge={handleSyncWebsiteKnowledge}
      computeClient24hWindow={computeClient24hWindow}
      handleToggleHandoff={handleToggleHandoff}
      metaWaMessageInput={metaWaMessageInput}
      setMetaWaMessageInput={setMetaWaMessageInput}
      metaWaError={metaWaError}
      setMetaWaError={setMetaWaError}
      isSendingMetaWa={isSendingMetaWa}
      handleSendMetaWhatsApp={handleSendMetaWhatsApp}
      handleStageChange={handleStageChange}
      handleUpdateWaMeta={handleUpdateWaMeta}
      executiveSummaryInput={executiveSummaryInput}
      setExecutiveSummaryInput={setExecutiveSummaryInput}
      requerimientosInput={requerimientosInput}
      setRequerimientosInput={setRequerimientosInput}
      objecionesInput={objecionesInput}
      setObjecionesInput={setObjecionesInput}
      proximoPasoInput={proximoPasoInput}
      setProximoPasoInput={setProximoPasoInput}
      fechaProximoPasoInput={fechaProximoPasoInput}
      setFechaProximoPasoInput={setFechaProximoPasoInput}
      handleSaveExecutiveBrief={handleSaveExecutiveBrief}
      nuevaNotaInput={nuevaNotaInput}
      setNuevaNotaInput={setNuevaNotaInput}
      handleAddQuickNote={handleAddQuickNote}
    />
  );
}

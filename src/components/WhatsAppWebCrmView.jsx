import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Plus,
  MessageSquare,
  Clock,
  ShieldCheck,
  Users,
  ExternalLink,
  Briefcase,
  CheckCheck,
  AlertCircle,
  X,
  Smartphone,
  Send,
  Check,
  ArrowLeft,
  Sliders,
  Sparkles,
  BookOpen,
  Upload,
  Globe,
  FileText,
  Trash2,
  RefreshCw,
  Phone,
  Mail,
  Archive,
  ArchiveRestore
} from 'lucide-react';

function AutoGrowTextarea({ value, onChange, placeholder, className = '', minRows = 3 }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={minRows}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className={`${className} overflow-hidden resize-none`}
    />
  );
}

export default function WhatsAppWebCrmView({
  leads = [],
  filteredLeads = [],
  pipelineStages = [],
  selectedWaLeadId,
  setSelectedWaLeadId,
  waSearchTerm,
  setWaSearchTerm,
  waNotice,
  metaWaStatus,
  isUpdatingMetaSettings,
  handleToggleStrict24hGuard,
  handleSaveMetaWaSettings,
  handleSyncWebsiteKnowledge,
  computeClient24hWindow,
  handleToggleHandoff,
  metaWaMessageInput,
  setMetaWaMessageInput,
  metaWaError,
  setMetaWaError,
  isSendingMetaWa,
  handleSendMetaWhatsApp,
  handleStageChange,
  handleUpdateWaMeta,
  executiveSummaryInput,
  setExecutiveSummaryInput,
  requerimientosInput,
  setRequerimientosInput,
  objecionesInput,
  setObjecionesInput,
  proximoPasoInput,
  setProximoPasoInput,
  fechaProximoPasoInput,
  setFechaProximoPasoInput,
  handleSaveExecutiveBrief,
  nuevaNotaInput,
  setNuevaNotaInput,
  handleAddQuickNote,
  setIsNewChatModalOpen,
  onOpenLeadModal,
  onConvertToPresupuesto,
  onOpenContrato,
  handleToggleArchiveLead,
  handleSyncDriveKnowledge,
  handleTestWhatsAppAi,
  fullScreen = false
}) {
  const [showCrmDrawer, setShowCrmDrawer] = useState(!fullScreen);
  const [drawerTab, setDrawerTab] = useState('ficha'); // 'ficha' | 'notas'
  const [listFilter, setListFilter] = useState('meta'); // 'meta' | 'open24h' | 'human' | 'ALL'
  const [mobileScreen, setMobileScreen] = useState('list'); // 'list' | 'chat' (móvil tipo app WhatsApp)
  const [isAiConfigOpen, setIsAiConfigOpen] = useState(false);
  const [aiForm, setAiForm] = useState({
    aiGlobalEnabled: true,
    aiAutoReplyEnabled: true,
    aiAgentName: 'Giga (Asistente Virtual)',
    aiModel: '',
    monthlyMessageCapMode: 'free_1000',
    monthlyMessageCapLimit: 1000,
    aiScheduleEnabled: false,
    aiScheduleTimezone: 'America/El_Salvador',
    aiScheduleStartHour: 8,
    aiScheduleEndHour: 20,
    maxAiRepliesPerLeadPerHour: 12,
    aiMasterPrompt: '',
    aiEscalationRules: '',
    useServiceCatalog: true,
    usePlaybooks: true,
    extraKnowledgeBase: '',
    websiteSourceUrl: '',
    websiteSourceContent: '',
    websiteSyncedAt: '',
    driveSourceUrl: '',
    driveSourceType: '',
    driveSourceContent: '',
    driveSyncedAt: '',
    driveAutoSyncMinutes: 15,
    knowledgeDocuments: []
  });
  const [isSyncingWebsite, setIsSyncingWebsite] = useState(false);
  const [websiteSyncFeedback, setWebsiteSyncFeedback] = useState(null);
  const [isSyncingDrive, setIsSyncingDrive] = useState(false);
  const [driveSyncFeedback, setDriveSyncFeedback] = useState(null);
  const [aiTestPrompt, setAiTestPrompt] = useState('Hola, ¿qué servicios ofrecen y cuánto cuesta una landing page?');
  const [isTestingAi, setIsTestingAi] = useState(false);
  const [aiTestResult, setAiTestResult] = useState(null);
  const docFileInputRef = useRef(null);

  useEffect(() => {
    const s = metaWaStatus?.settings || {};
    setAiForm({
      aiGlobalEnabled: s.aiGlobalEnabled !== false,
      aiAutoReplyEnabled: s.aiAutoReplyEnabled !== false,
      aiAgentName: s.aiAgentName || 'Giga (Asistente Virtual)',
      aiModel: s.aiModel || '',
      monthlyMessageCapMode: s.monthlyMessageCapMode === 'paid_custom' ? 'paid_custom' : 'free_1000',
      monthlyMessageCapLimit: Number(s.monthlyMessageCapLimit) || 1000,
      aiScheduleEnabled: Boolean(s.aiScheduleEnabled),
      aiScheduleTimezone: s.aiScheduleTimezone || 'America/El_Salvador',
      aiScheduleStartHour: Number.isFinite(Number(s.aiScheduleStartHour)) ? Number(s.aiScheduleStartHour) : 8,
      aiScheduleEndHour: Number.isFinite(Number(s.aiScheduleEndHour)) ? Number(s.aiScheduleEndHour) : 20,
      maxAiRepliesPerLeadPerHour: Number(s.maxAiRepliesPerLeadPerHour) || 12,
      aiMasterPrompt: s.aiMasterPrompt || '',
      aiEscalationRules: s.aiEscalationRules || '',
      useServiceCatalog: s.useServiceCatalog !== false,
      usePlaybooks: s.usePlaybooks !== false,
      extraKnowledgeBase: s.extraKnowledgeBase || '',
      websiteSourceUrl: s.websiteSourceUrl || '',
      websiteSourceContent: s.websiteSourceContent || '',
      websiteSyncedAt: s.websiteSyncedAt || '',
      driveSourceUrl: s.driveSourceUrl || '',
      driveSourceType: s.driveSourceType || '',
      driveSourceContent: s.driveSourceContent || '',
      driveSyncedAt: s.driveSyncedAt || '',
      driveAutoSyncMinutes: Number.isFinite(Number(s.driveAutoSyncMinutes)) ? Number(s.driveAutoSyncMinutes) : 15,
      knowledgeDocuments: Array.isArray(s.knowledgeDocuments) ? s.knowledgeDocuments : []
    });
    setWebsiteSyncFeedback(null);
    setDriveSyncFeedback(null);
    setAiTestResult(null);
  }, [metaWaStatus?.settings, isAiConfigOpen]);

  const handleUploadKnowledgeFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const added = [];
    for (const file of files) {
      try {
        const text = await file.text();
        const cleanText = String(text || '').trim().slice(0, 25000);
        if (!cleanText) continue;
        added.push({
          id: `doc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          name: file.name,
          size: file.size || cleanText.length,
          uploadedAt: new Date().toISOString(),
          content: cleanText
        });
      } catch {}
    }
    if (added.length > 0) {
      setAiForm((prev) => ({
        ...prev,
        knowledgeDocuments: [...(prev.knowledgeDocuments || []), ...added].slice(0, 10)
      }));
    }
    e.target.value = '';
  };

  const handleTriggerWebsiteSync = async () => {
    if (!aiForm.websiteSourceUrl.trim() || !handleSyncWebsiteKnowledge) return;
    setIsSyncingWebsite(true);
    setWebsiteSyncFeedback(null);
    try {
      const res = await handleSyncWebsiteKnowledge(aiForm.websiteSourceUrl.trim());
      if (res?.ok) {
        setAiForm((prev) => ({
          ...prev,
          websiteSourceUrl: res.url || prev.websiteSourceUrl,
          websiteSourceContent: res.settings?.websiteSourceContent || prev.websiteSourceContent,
          websiteSyncedAt: res.syncedAt || new Date().toISOString()
        }));
        setWebsiteSyncFeedback({ ok: true, text: `Sitio sincronizado (${(res.chars || 0).toLocaleString()} caracteres leídos).` });
      } else {
        setWebsiteSyncFeedback({ ok: false, text: res?.error || 'No se pudo sincronizar el sitio web.' });
      }
    } finally {
      setIsSyncingWebsite(false);
    }
  };

  const handleTriggerDriveSync = async () => {
    if (!aiForm.driveSourceUrl.trim() || !handleSyncDriveKnowledge) return;
    setIsSyncingDrive(true);
    setDriveSyncFeedback(null);
    try {
      const res = await handleSyncDriveKnowledge(aiForm.driveSourceUrl.trim());
      if (res?.ok) {
        setAiForm((prev) => ({
          ...prev,
          driveSourceUrl: res.url || prev.driveSourceUrl,
          driveSourceType: res.sourceType || prev.driveSourceType,
          driveSourceContent: res.settings?.driveSourceContent || prev.driveSourceContent,
          driveSyncedAt: res.syncedAt || new Date().toISOString()
        }));
        const label =
          res.sourceType === 'google_sheet'
            ? 'Google Sheet'
            : res.sourceType === 'google_doc'
              ? 'Google Doc'
              : 'Archivo Drive';
        setDriveSyncFeedback({
          ok: true,
          text: `${label} sincronizado (${(res.chars || 0).toLocaleString()} caracteres leídos).`
        });
      } else {
        setDriveSyncFeedback({ ok: false, text: res?.error || 'No se pudo sincronizar el enlace de Google Drive.' });
      }
    } finally {
      setIsSyncingDrive(false);
    }
  };

  const safetyMargin = metaWaStatus?.settings?.safetyMarginMinutes ?? 5;
  const isGuardOn = metaWaStatus?.settings?.strict24hWindowGuard ?? true;
  const isAiGlobalOn = metaWaStatus?.settings?.aiGlobalEnabled !== false;

  const isMetaApiConversation = (lead) => {
    const wa = lead?.whatsappData || {};
    if (lead?.fuente === 'WhatsApp Meta Cloud API') return true;
    if (wa.metaWaId || wa.lastInboundMetaMsgId) return true;
    if (Array.isArray(wa.mensajes) && wa.mensajes.some((m) => String(m?.origen || '').startsWith('meta_cloud_api'))) {
      return true;
    }
    return false;
  };

  const sidebarLeads = filteredLeads.filter((l) => {
    const wa = l.whatsappData || {};
    const q = (waSearchTerm || '').trim().toLowerCase();
    if (q) {
      const hay = `${l.contacto || ''} ${l.empresa || ''} ${wa.telefono || l.telefono || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (listFilter === 'meta') {
      return isMetaApiConversation(l);
    }
    if (listFilter === 'open24h') {
      return isMetaApiConversation(l) && computeClient24hWindow(l, safetyMargin).isOpen;
    }
    if (listFilter === 'human') {
      return wa.handoffMode === 'human';
    }
    return true;
  });

  const currentLead =
    sidebarLeads.find((l) => l.id === selectedWaLeadId) ||
    (listFilter === 'ALL' ? leads.find((l) => l.id === selectedWaLeadId) : null) ||
    sidebarLeads[0] ||
    null;
  const waData = currentLead?.whatsappData || {};
  const cleanPhone = (waData.telefono || currentLead?.telefono || '').replace(/[^\d]/g, '');
  const win24 = currentLead ? computeClient24hWindow(currentLead, safetyMargin) : { isOpen: false, label: '' };
  const isBlockedBy24h = Boolean(currentLead && isGuardOn && !win24.isOpen);
  const handoffMode = waData.handoffMode || 'ai';
  const chatMessages = Array.isArray(waData.mensajes) ? waData.mensajes : [];

  const containerHeightClass = fullScreen
    ? 'h-[100dvh] rounded-none border-0'
    : 'h-[760px] max-h-[82vh] rounded-2xl border border-[#222e35] shadow-2xl';

  return (
    <div className={`bg-[#111b21] overflow-hidden flex flex-col text-[#e9edef] ${containerHeightClass}`}>
      {/* Toast sutil si hay aviso */}
      {waNotice && (
        <div className="bg-[#00a884] text-[#111b21] text-xs font-bold px-4 py-1.5 text-center shrink-0">
          {waNotice}
        </div>
      )}

      {/* Workspace de 3 Columnas estilo WhatsApp Web Dark */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">

        {/* COLUMNA 1: LISTA DE CHATS (ESTILO WHATSAPP WEB) */}
        <div
          className={`${
            mobileScreen === 'chat' ? 'hidden md:flex' : 'flex'
          } w-full md:w-[320px] lg:w-[350px] shrink-0 bg-[#111b21] border-r border-[#222e35] flex-col min-h-0`}
        >
          {/* Header Izquierdo (#202c33) */}
          <div className="h-[58px] px-4 bg-[#202c33] border-b border-[#222e35] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <span className="font-bold text-[18px] text-[#e9edef] tracking-tight">Chats</span>
              <span
                className={`w-2 h-2 rounded-full ${metaWaStatus?.configured ? 'bg-[#00a884]' : 'bg-amber-400'}`}
                title={metaWaStatus?.configured ? 'Meta Cloud API conectada' : 'Meta API pendiente de configurar'}
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isUpdatingMetaSettings}
                onClick={handleToggleStrict24hGuard}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                  isGuardOn
                    ? 'bg-[#0a332c] text-[#00a884] hover:bg-[#0d4239]'
                    : 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                }`}
                title={
                  isGuardOn
                    ? 'Candado 24h ACTIVADO: bloquea envíos fuera de la ventana gratuita de Meta'
                    : 'Candado 24h DESACTIVADO: permite intentar envíos fuera de las 24h'
                }
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isGuardOn ? '24h ON' : '24h OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsAiConfigOpen(true)}
                className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                  isAiGlobalOn
                    ? 'hover:bg-[#2a3942] text-[#aebac1] hover:text-[#00a884]'
                    : 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                }`}
                title={isAiGlobalOn ? 'Configurar Agente IA (Master Prompt y Fuentes de Verdad)' : 'IA Global Pausada · Clic para configurar'}
              >
                <Sliders className="w-4 h-4" />
                <span
                  className={`w-2 h-2 rounded-full absolute top-1 right-1 ${
                    isAiGlobalOn ? 'bg-[#00a884]' : 'bg-amber-400'
                  }`}
                />
              </button>

              {setIsNewChatModalOpen && (
                <button
                  type="button"
                  onClick={() => setIsNewChatModalOpen(true)}
                  className="w-8 h-8 rounded-full hover:bg-[#2a3942] text-[#aebac1] hover:text-[#e9edef] flex items-center justify-center transition-colors"
                  title="Nuevo contacto / chat"
                >
                  <Plus className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Buscador + Filtros en píldora estilo WhatsApp Web */}
          <div className="px-3 pt-2.5 pb-2 space-y-2 border-b border-[#222e35] shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8696a0] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar o empezar un chat..."
                value={waSearchTerm}
                onChange={(e) => setWaSearchTerm(e.target.value)}
                className="w-full bg-[#202c33] rounded-lg pl-10 pr-3 py-1.5 text-[13px] text-[#e9edef] placeholder:text-[#8696a0] focus:outline-none focus:ring-1 focus:ring-[#00a884]/60"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {[
                { id: 'meta', label: 'Meta API' },
                { id: 'open24h', label: '24h Activa' },
                { id: 'human', label: 'Escalados' },
                { id: 'ALL', label: 'Todos (CRM)' }
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setListFilter(pill.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors shrink-0 ${
                    listFilter === pill.id
                      ? 'bg-[#0a332c] text-[#00a884]'
                      : 'bg-[#202c33] text-[#8696a0] hover:bg-[#2a3942] hover:text-[#e9edef]'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Lista Scrolleable de Conversaciones */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#222e35]/70">
            {sidebarLeads.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#8696a0] space-y-2">
                <p>
                  {listFilter === 'meta'
                    ? 'Aún no hay conversaciones recibidas por Meta Cloud API.'
                    : 'No hay chats que coincidan con este filtro.'}
                </p>
                {listFilter === 'meta' && (
                  <p className="text-[11px] text-[#667781]">
                    Cuando un cliente escriba a tu número de Meta aparecerá aquí automáticamente, o cambia a <strong className="text-[#aebac1]">Todos (CRM)</strong> para ver tus contactos históricos.
                  </p>
                )}
              </div>
            ) : (
              sidebarLeads.map((leadItem) => {
                const itemWa = leadItem.whatsappData || {};
                const isSelected = currentLead?.id === leadItem.id;
                const itemWin = computeClient24hWindow(leadItem, safetyMargin);
                const lastMsg = Array.isArray(itemWa.mensajes) && itemWa.mensajes.length > 0
                  ? itemWa.mensajes[itemWa.mensajes.length - 1]
                  : null;
                const previewText = lastMsg?.texto || itemWa.resumenEjecutivo || leadItem.empresa || 'Sin mensajes aún';
                const unread = itemWa.unreadCount || 0;

                return (
                  <button
                    key={leadItem.id}
                    type="button"
                    onClick={() => {
                      setSelectedWaLeadId(leadItem.id);
                      if (setMetaWaError) setMetaWaError(null);
                      setMobileScreen('chat');
                    }}
                    className={`w-full text-left px-3.5 py-3 flex items-center gap-3 transition-colors ${
                      isSelected ? 'bg-[#2a3942]' : 'hover:bg-[#202c33]'
                    }`}
                  >
                    {/* Avatar circular WhatsApp */}
                    <div className="relative shrink-0">
                      <div className="w-11 h-11 rounded-full bg-[#2a3942] border border-[#374248] flex items-center justify-center font-bold text-[#e9edef] text-sm">
                        {(leadItem.contacto || leadItem.empresa || 'C').charAt(0).toUpperCase()}
                      </div>
                      <span
                        className={`w-3 h-3 rounded-full border-2 border-[#111b21] absolute -bottom-0.5 -right-0.5 ${
                          itemWin.isOpen ? 'bg-[#00a884]' : 'bg-[#667781]'
                        }`}
                        title={itemWin.isOpen ? `Ventana 24h activa (${itemWin.label})` : 'Ventana 24h expirada'}
                      />
                    </div>

                    {/* Nombre, hora y vista previa */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[14px] text-[#e9edef] truncate">
                          {leadItem.contacto || leadItem.empresa}
                        </span>
                        <span className={`text-[11px] shrink-0 ${unread > 0 ? 'text-[#00a884] font-semibold' : 'text-[#8696a0]'}`}>
                          {lastMsg?.fechaHora || itemWa.ultimoMensajeFecha || ''}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-[12.5px] text-[#8696a0] truncate flex items-center gap-1">
                          {lastMsg?.emisor === 'agencia' && (
                            <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb] shrink-0 inline" />
                          )}
                          <span className="truncate">{previewText}</span>
                        </p>

                        <div className="flex items-center gap-1 shrink-0">
                          {itemWa.handoffMode === 'human' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-semibold" title="Escalado a humano">
                              👤
                            </span>
                          )}
                          {unread > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#00a884] text-[#111b21] text-[10px] font-bold flex items-center justify-center">
                              {unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* COLUMNA 2: CONVERSACIÓN ACTIVA (WHATSAPP WEB DARK CANVAS) */}
        <div
          className={`${
            mobileScreen === 'list' ? 'hidden md:flex' : 'flex'
          } flex-1 min-w-0 flex-col bg-[#0b141a] min-h-0`}
        >
          {!currentLead ? (
            <div className="flex-1 bg-[#222e35] flex flex-col items-center justify-center text-center p-8 space-y-3">
              <div className="w-16 h-16 rounded-full bg-[#2a3942] flex items-center justify-center text-[#8696a0]">
                <MessageSquare className="w-8 h-8" />
              </div>
              <h4 className="text-lg font-light text-[#e9edef]">WhatsApp CRM · Goglite</h4>
              <p className="text-xs text-[#8696a0] max-w-sm">
                Selecciona un chat a la izquierda para conversar desde Meta Cloud API o gestionar la ficha del cliente.
              </p>
            </div>
          ) : (
            <>
              {/* Header del Chat (#202c33, 58px) */}
              <div className="h-[58px] px-3 md:px-4 bg-[#202c33] border-b border-[#222e35] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileScreen('list')}
                    className="md:hidden w-8 h-8 rounded-full hover:bg-[#2a3942] text-[#aebac1] flex items-center justify-center shrink-0"
                    title="Volver a chats"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCrmDrawer((prev) => !prev)}
                    className="flex items-center gap-3 min-w-0 text-left hover:opacity-90 transition-opacity"
                    title="Abrir o cerrar Info. del contacto (CRM)"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#2a3942] border border-[#374248] flex items-center justify-center font-bold text-[#e9edef] text-sm shrink-0">
                      {(currentLead.contacto || currentLead.empresa || 'C').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-[14.5px] text-[#e9edef] truncate leading-tight">
                        {currentLead.contacto || currentLead.empresa}
                      </div>
                      <div className="text-[12px] text-[#8696a0] truncate mt-0.5">
                        {currentLead.empresa ? `${currentLead.empresa} · ` : ''}
                        {waData.telefono || currentLead.telefono || 'Sin teléfono'}
                      </div>
                    </div>
                  </button>
                </div>

                {/* Acciones limpias y sin duplicados para ESTE chat */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {win24.isOpen && (
                    <span
                      className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#0a332c] text-[#00a884]"
                      title="Tiempo restante de la ventana gratuita de 24h de Meta"
                    >
                      <Clock className="w-3 h-3" />
                      <span>{win24.label}</span>
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => handleToggleHandoff(currentLead)}
                    className={`px-2.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      handoffMode === 'human'
                        ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                        : 'bg-[#2a3942] text-[#d1d7db] hover:bg-[#374248]'
                    }`}
                    title={
                      handoffMode === 'human'
                        ? 'Chat escalado a humano (clic para devolver a IA)'
                        : 'Escalar este chat a atención humana (pausa la IA solo aquí)'
                    }
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">
                      {handoffMode === 'human' ? 'En humano' : 'Escalar a humano'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCrmDrawer((prev) => !prev)}
                    className={`px-2.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors ${
                      showCrmDrawer
                        ? 'bg-[#0a332c] text-[#00a884]'
                        : 'hover:bg-[#2a3942] text-[#aebac1]'
                    }`}
                    title="Mostrar u ocultar panel de Info. del contacto (CRM)"
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    <span className="hidden xl:inline">CRM</span>
                  </button>
                </div>
              </div>

              {/* Lienzo de Mensajes estilo WhatsApp Web Dark */}
              <div
                className="flex-1 overflow-y-auto px-4 md:px-10 py-5 space-y-2"
                style={{
                  backgroundColor: '#0b141a',
                  backgroundImage: 'radial-gradient(rgba(134, 150, 160, 0.08) 1px, transparent 1px)',
                  backgroundSize: '20px 20px'
                }}
              >
                <div className="flex justify-center mb-3">
                  <span className="px-3 py-1 rounded-lg bg-[#182229] text-[#8696a0] text-[11px] shadow-sm text-center">
                    Canal oficial Meta Cloud API · {handoffMode === 'human' ? 'Atención humana activa (IA pausada)' : 'Asistencia IA disponible'}
                  </span>
                </div>

                {chatMessages.length === 0 ? (
                  <div className="flex justify-center pt-10">
                    <div className="bg-[#182229] border border-[#222e35] rounded-xl px-5 py-4 text-center max-w-sm space-y-1">
                      <p className="text-xs text-[#e9edef] font-medium">Sin mensajes en este chat</p>
                      <p className="text-[11px] text-[#8696a0]">
                        Cuando el cliente escriba a tu línea de soporte, los mensajes aparecerán aquí en tiempo real.
                      </p>
                    </div>
                  </div>
                ) : (
                  chatMessages.map((m, i) => {
                    const isOut = m.emisor === 'agencia';
                    const isAiMsg = m.origen === 'meta_cloud_api_ai' || m.origen === 'meta_cloud_api_mcp';
                    const isFailed = m.status === 'failed';
                    return (
                      <div key={m.id || i} className={`flex ${isOut ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[82%] md:max-w-[68%] px-3 py-2 text-[13.5px] leading-[1.45] shadow-sm ${
                            isOut
                              ? isFailed
                                ? 'bg-[#3b1f26] border border-rose-500/40 text-[#e9edef] rounded-lg rounded-tr-none'
                                : 'bg-[#005c4b] text-[#e9edef] rounded-lg rounded-tr-none'
                              : 'bg-[#202c33] text-[#e9edef] rounded-lg rounded-tl-none'
                          }`}
                        >
                          {isOut && (
                            <div className="text-[10px] font-bold uppercase tracking-wider mb-0.5 flex items-center gap-1.5">
                              {isAiMsg ? (
                                <span className="text-[#5eead4]">
                                  {metaWaStatus?.settings?.aiAgentName || 'Giga (Asistente Virtual)'}
                                </span>
                              ) : (
                                <span className="text-[#86efac]">Equipo Humano</span>
                              )}
                            </div>
                          )}
                          <p className="whitespace-pre-wrap break-words">{m.texto}</p>
                          {isFailed && (
                            <div className="mt-1.5 pt-1 border-t border-rose-500/25 flex items-center gap-1 text-[10.5px] text-rose-300">
                              <AlertCircle className="w-3 h-3 shrink-0" />
                              <span>No entregado por Meta{m.errorDetail ? `: ${m.errorDetail}` : ''}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-end gap-1.5 mt-1 text-[10.5px] text-[#ffffff99]">
                            <span>{m.fechaHora || ''}</span>
                            {isOut && !isFailed && (
                              <CheckCheck className={`w-3.5 h-3.5 ${m.status === 'read' ? 'text-[#53bdeb]' : 'text-[#ffffff88]'}`} />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Aviso de error de envío si ocurrió */}
              {metaWaError && (
                <div className="px-4 py-2 bg-[#182229] border-t border-[#222e35] text-amber-300 text-xs flex items-center justify-between gap-2 shrink-0">
                  <span className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{metaWaError}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setMetaWaError(null)}
                    className="text-[#8696a0] hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Barra Inferior de Escritura estilo WhatsApp Web (#202c33) */}
              <div className="px-3 md:px-4 py-2.5 bg-[#202c33] border-t border-[#222e35] shrink-0">
                {isBlockedBy24h ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#111b21] border border-[#2a3942] rounded-xl px-3.5 py-2">
                    <div className="flex items-center gap-2 text-xs text-[#aebac1]">
                      <ShieldCheck className="w-4 h-4 text-[#00a884] shrink-0" />
                      <span>
                        <strong className="text-[#e9edef]">Candado 24h activo:</strong> ventana gratuita expirada. Espera respuesta o continúa en WhatsApp Web.
                      </span>
                    </div>
                    <a
                      href={cleanPhone ? `https://web.whatsapp.com/send?phone=${cleanPhone}` : 'https://web.whatsapp.com/'}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-[#00a884] hover:bg-[#06cf9c] text-[#111b21] font-bold text-xs flex items-center gap-1.5 shrink-0 transition-colors"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Abrir en WhatsApp Web</span>
                    </a>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5">
                    <input
                      type="text"
                      value={metaWaMessageInput}
                      onChange={(e) => {
                        setMetaWaMessageInput(e.target.value);
                        if (metaWaError) setMetaWaError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey && !isSendingMetaWa) {
                          e.preventDefault();
                          handleSendMetaWhatsApp(currentLead);
                        }
                      }}
                      disabled={isSendingMetaWa}
                      placeholder="Escribe un mensaje"
                      className="flex-1 bg-[#2a3942] rounded-lg px-4 py-2.5 text-[14px] text-[#e9edef] placeholder:text-[#8696a0] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={isSendingMetaWa || !metaWaMessageInput.trim()}
                      onClick={() => handleSendMetaWhatsApp(currentLead)}
                      className="w-10 h-10 rounded-full bg-[#00a884] hover:bg-[#06cf9c] disabled:bg-[#2a3942] disabled:text-[#667781] text-[#111b21] flex items-center justify-center transition-colors shrink-0"
                      title="Enviar mensaje por Meta Cloud API"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* COLUMNA 3: PANEL "INFO. DEL CONTACTO (CRM)" COLAPSABLE (ESTILO WHATSAPP WEB) */}
        {currentLead && showCrmDrawer && (
          <div className="absolute inset-0 z-20 lg:static lg:z-auto w-full lg:w-[320px] xl:w-[340px] shrink-0 bg-[#111b21] border-l border-[#222e35] flex flex-col min-h-0">
            {/* Header del Panel Info */}
            <div className="h-[58px] px-4 bg-[#202c33] border-b border-[#222e35] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowCrmDrawer(false)}
                  className="text-[#aebac1] hover:text-[#e9edef] transition-colors"
                  title="Cerrar panel"
                >
                  <X className="w-4 h-4" />
                </button>
                <span className="font-medium text-[14px] text-[#e9edef]">Info. del contacto</span>
              </div>

              <div className="flex items-center bg-[#111b21] rounded-lg p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setDrawerTab('ficha')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    drawerTab === 'ficha' ? 'bg-[#2a3942] text-[#00a884]' : 'text-[#8696a0] hover:text-[#e9edef]'
                  }`}
                >
                  Ficha
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab('notas')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    drawerTab === 'notas' ? 'bg-[#2a3942] text-[#00a884]' : 'text-[#8696a0] hover:text-[#e9edef]'
                  }`}
                >
                  Notas
                </button>
              </div>
            </div>

            {/* Contenido del Panel Info */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {drawerTab === 'ficha' ? (
                <>
                  {/* Tarjeta Completa de Perfil del Contacto (estilo Contactos) */}
                  <div className="p-3 rounded-xl bg-[#202c33] border border-[#2a3942] space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-[13.5px] text-[#e9edef] truncate leading-tight">
                          {currentLead.contacto || currentLead.empresa || 'Sin nombre'}
                        </div>
                        <div className="text-[11px] text-[#8696a0] truncate mt-0.5">
                          {currentLead.pais === 'SV' ? '🇸🇻' : '🇩🇴'} {currentLead.empresa || 'Sin empresa'}
                          {currentLead.cargo ? ` · ${currentLead.cargo}` : ''}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-black font-mono shrink-0 ${
                          currentLead.etapa === 'ganado' ? 'text-[#00a884]' : 'text-orange-400'
                        }`}
                      >
                        ${Number(currentLead.presupuestoMonto || currentLead.valorEstimado || 0).toLocaleString()}
                      </span>
                    </div>

                    {/* Datos directos: teléfono, email, dominio y fuente */}
                    <div className="space-y-1 pt-2 border-t border-[#2a3942] text-[11px] font-mono">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#00a884] flex items-center gap-1.5 truncate">
                          <Phone className="w-3 h-3 shrink-0" />
                          <span className="truncate">{waData.telefono || currentLead.telefono || 'Sin teléfono'}</span>
                        </span>
                        <span className="text-[10px] text-[#8696a0] truncate shrink-0">
                          {currentLead.fuente || 'CRM'}
                        </span>
                      </div>

                      {currentLead.email && (
                        <a
                          href={`mailto:${currentLead.email}`}
                          className="text-[#aebac1] hover:text-[#00a884] flex items-center gap-1.5 truncate"
                        >
                          <Mail className="w-3 h-3 shrink-0" />
                          <span className="truncate">{currentLead.email}</span>
                        </a>
                      )}

                      {currentLead.dominio && !currentLead.dominio.startsWith('maps-') && (
                        <a
                          href={`https://${currentLead.dominio}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#aebac1] hover:text-[#00a884] flex items-center gap-1.5 truncate"
                        >
                          <Globe className="w-3 h-3 shrink-0" />
                          <span className="truncate">{currentLead.dominio}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        </a>
                      )}
                    </div>

                    {/* Accesos Rápidos 360° */}
                    {(onOpenLeadModal || onConvertToPresupuesto || onOpenContrato || handleToggleArchiveLead) && (
                      <div className="flex items-center justify-between gap-1 pt-2 border-t border-[#2a3942]">
                        {onOpenLeadModal && (
                          <button
                            type="button"
                            onClick={() => onOpenLeadModal(currentLead)}
                            className="px-2.5 py-1 rounded-md bg-[#0a332c] hover:bg-[#0d4239] text-[#00a884] font-semibold text-[11px] transition-colors"
                          >
                            Ficha 360°
                          </button>
                        )}
                        <div className="flex items-center gap-1">
                          {onConvertToPresupuesto && (
                            <button
                              type="button"
                              onClick={() => onConvertToPresupuesto(currentLead)}
                              className="p-1.5 rounded-md bg-[#111b21] hover:bg-[#2a3942] text-amber-400 transition-colors"
                              title="Crear Presupuesto"
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {onOpenContrato && (
                            <button
                              type="button"
                              onClick={() => onOpenContrato(currentLead)}
                              className="p-1.5 rounded-md bg-[#111b21] hover:bg-[#2a3942] text-sky-400 transition-colors"
                              title="Contrato SOW"
                            >
                              <Briefcase className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {handleToggleArchiveLead && (
                            <button
                              type="button"
                              onClick={(e) =>
                                handleToggleArchiveLead(
                                  currentLead.id,
                                  !currentLead.archivado,
                                  currentLead.etapa === 'ganado' ? 'entregado' : currentLead.etapa === 'perdido' ? 'perdido' : 'manual',
                                  e
                                )
                              }
                              className="p-1.5 rounded-md bg-[#111b21] hover:bg-[#2a3942] text-[#aebac1] hover:text-amber-300 transition-colors"
                              title={currentLead.archivado ? 'Reactivar contacto' : 'Archivar contacto'}
                            >
                              {currentLead.archivado ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Selectores compactos de Etapa y Temperatura lado a lado */}
                  <div className="grid grid-cols-2 gap-2 pb-3 border-b border-[#222e35]">
                    <div>
                      <label className="text-[10.5px] text-[#8696a0] block mb-1">Etapa</label>
                      <select
                        value={currentLead.etapa}
                        onChange={(e) => handleStageChange(currentLead.id, e.target.value)}
                        className="w-full bg-[#202c33] border border-[#2a3942] rounded-lg px-2 py-1.5 text-xs text-[#e9edef] font-medium focus:outline-none focus:border-[#00a884]"
                      >
                        {pipelineStages.map((st) => (
                          <option key={st.id} value={st.id} className="bg-[#202c33] text-[#e9edef]">
                            {st.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10.5px] text-[#8696a0] block mb-1">Temperatura</label>
                      <select
                        value={waData.temperatura || 'tibio'}
                        onChange={(e) => handleUpdateWaMeta(currentLead.id, { temperatura: e.target.value })}
                        className="w-full bg-[#202c33] border border-[#2a3942] rounded-lg px-2 py-1.5 text-xs text-[#e9edef] font-medium focus:outline-none focus:border-[#00a884]"
                      >
                        <option value="caliente" className="bg-[#202c33]">🔥 Caliente</option>
                        <option value="tibio" className="bg-[#202c33]">🟡 Tibio</option>
                        <option value="frio" className="bg-[#202c33]">❄️ Frío</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[#8696a0] block">Resumen ejecutivo</label>
                    <textarea
                      rows={4}
                      value={executiveSummaryInput}
                      onChange={(e) => setExecutiveSummaryInput(e.target.value)}
                      placeholder="Acuerdos, contexto y estado actual del cliente..."
                      className="w-full bg-[#202c33] border border-[#2a3942] rounded-lg p-2.5 text-xs text-[#e9edef] placeholder:text-[#667781] focus:outline-none focus:border-[#00a884] resize-none leading-relaxed"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[11px] text-[#8696a0] block">Próximo paso</label>
                    <input
                      type="text"
                      value={proximoPasoInput}
                      onChange={(e) => setProximoPasoInput(e.target.value)}
                      placeholder="Ej: Enviar propuesta mañana 10 AM"
                      className="w-full bg-[#202c33] border border-[#2a3942] rounded-lg px-3 py-2 text-xs text-[#e9edef] placeholder:text-[#667781] focus:outline-none focus:border-[#00a884]"
                    />
                    <input
                      type="date"
                      value={fechaProximoPasoInput}
                      onChange={(e) => setFechaProximoPasoInput(e.target.value)}
                      className="w-full bg-[#202c33] border border-[#2a3942] rounded-lg px-3 py-1.5 text-xs text-[#aebac1] focus:outline-none focus:border-[#00a884]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSaveExecutiveBrief(currentLead.id, {
                      resumenEjecutivo: executiveSummaryInput,
                      requerimientos: requerimientosInput,
                      objeciones: objecionesInput,
                      proximoPaso: proximoPasoInput,
                      fechaProximoPaso: fechaProximoPasoInput
                    })}
                    className="w-full py-2 rounded-lg bg-[#00a884] hover:bg-[#06cf9c] text-[#111b21] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Guardar cambios</span>
                  </button>
                </>
              ) : (
                <>
                  <div className="space-y-2.5 pb-4 border-b border-[#222e35]">
                    <div>
                      <label className="text-[11px] text-[#8696a0] block mb-1">Requerimientos</label>
                      <textarea
                        rows={2}
                        value={requerimientosInput}
                        onChange={(e) => setRequerimientosInput(e.target.value)}
                        placeholder="Qué necesita el cliente..."
                        className="w-full bg-[#202c33] border border-[#2a3942] rounded-lg p-2 text-xs text-[#e9edef] placeholder:text-[#667781] focus:outline-none focus:border-[#00a884] resize-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-[#8696a0] block mb-1">Objeciones</label>
                      <textarea
                        rows={2}
                        value={objecionesInput}
                        onChange={(e) => setObjecionesInput(e.target.value)}
                        placeholder="Frenos o dudas detectadas..."
                        className="w-full bg-[#202c33] border border-[#2a3942] rounded-lg p-2 text-xs text-[#e9edef] placeholder:text-[#667781] focus:outline-none focus:border-[#00a884] resize-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveExecutiveBrief(currentLead.id, {
                        resumenEjecutivo: executiveSummaryInput,
                        requerimientos: requerimientosInput,
                        objeciones: objecionesInput,
                        proximoPaso: proximoPasoInput,
                        fechaProximoPaso: fechaProximoPasoInput
                      })}
                      className="w-full py-1.5 rounded-lg bg-[#2a3942] hover:bg-[#374248] text-[#e9edef] font-semibold text-xs transition-colors"
                    >
                      Guardar detalles
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    <label className="text-[11px] text-[#8696a0] block">Notas rápidas</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={nuevaNotaInput}
                        onChange={(e) => setNuevaNotaInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddQuickNote(currentLead.id);
                          }
                        }}
                        placeholder="Añadir nota..."
                        className="flex-1 bg-[#202c33] border border-[#2a3942] rounded-lg px-2.5 py-1.5 text-xs text-[#e9edef] placeholder:text-[#667781] focus:outline-none focus:border-[#00a884]"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddQuickNote(currentLead.id)}
                        disabled={!nuevaNotaInput.trim()}
                        className="w-8 h-8 rounded-lg bg-[#00a884] hover:bg-[#06cf9c] disabled:bg-[#2a3942] disabled:text-[#667781] text-[#111b21] flex items-center justify-center shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-2">
                      {(!currentLead.interacciones || currentLead.interacciones.length === 0) ? (
                        <p className="text-xs text-[#667781] text-center py-3">Sin notas registradas aún.</p>
                      ) : (
                        currentLead.interacciones.slice(0, 8).map((item, idx) => (
                          <div key={item.id || idx} className="p-2.5 rounded-lg bg-[#202c33] text-xs space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#e9edef] text-[11px] truncate">{item.titulo || 'Nota'}</span>
                              <span className="text-[10px] text-[#8696a0] shrink-0">{item.fecha}</span>
                            </div>
                            <p className="text-[#aebac1] text-[11px] leading-relaxed">{item.detalle}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

      </div>

      {/* MODAL: CONFIGURACIÓN DEL AGENTE IA (MASTER PROMPT + FUENTES DE VERDAD MCP) */}
      {isAiConfigOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111b21] border border-[#2a3942] rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-[#e9edef]">
            <div className="px-5 py-4 bg-[#202c33] border-b border-[#222e35] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#0a332c] text-[#00a884] flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#e9edef]">Configuración del Agente IA (WhatsApp MCP)</h3>
                  <p className="text-[11px] text-[#8696a0]">
                    Cualquier agente externo conectado por MCP leerá este Master Prompt y tus Fuentes de Verdad antes de responder.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAiConfigOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-[#2a3942] text-[#aebac1] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Interruptor Global de IA */}
              <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#202c33] border border-[#2a3942]">
                <div>
                  <div className="font-semibold text-xs text-[#e9edef]">Interruptor Global de IA en WhatsApp</div>
                  <p className="text-[11px] text-[#8696a0] mt-0.5">
                    Control maestro: si lo apagas, ni OpenRouter ni agentes MCP podrán enviar respuestas automáticas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAiForm((prev) => ({ ...prev, aiGlobalEnabled: !prev.aiGlobalEnabled }))}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors shrink-0 ${
                    aiForm.aiGlobalEnabled
                      ? 'bg-[#00a884] text-[#111b21]'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  }`}
                >
                  {aiForm.aiGlobalEnabled ? 'IA ACTIVA' : 'IA PAUSADA'}
                </button>
              </div>

              {/* Motor OpenRouter, Tope Mensual Meta y Horario */}
              <div className="space-y-3 p-4 rounded-xl bg-[#182229] border border-[#222e35]">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#e9edef] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#00a884]" />
                    <span>Motor OpenRouter, Tope Meta y Horario</span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      metaWaStatus?.openRouter?.configured
                        ? 'bg-[#0a332c] text-[#00a884] border border-[#00a884]/30'
                        : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {metaWaStatus?.openRouter?.configured ? 'OpenRouter Conectado' : 'Falta OPENROUTER_API_KEY'}
                  </span>
                </div>

                {/* Nombre editable del Agente IA */}
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[#aebac1]">Nombre del Agente IA (visible en el chat del CRM y en su identidad)</label>
                  <input
                    type="text"
                    value={aiForm.aiAgentName}
                    onChange={(e) => setAiForm((prev) => ({ ...prev, aiAgentName: e.target.value }))}
                    placeholder="Ej: Giga (Asistente Virtual)"
                    className="w-full bg-[#202c33] border border-[#2a3942] rounded-lg px-3 py-2 text-xs text-[#e9edef] placeholder:text-[#667781] focus:outline-none focus:border-[#00a884]"
                  />
                </div>

                {/* Auto-respuesta + Modelo */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#202c33] border border-[#2a3942] cursor-pointer">
                    <div>
                      <div className="text-xs font-medium text-[#e9edef]">Auto-respuesta en Webhook</div>
                      <div className="text-[10px] text-[#8696a0]">Responde al instante al recibir mensaje</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={aiForm.aiAutoReplyEnabled}
                      onChange={(e) => setAiForm((prev) => ({ ...prev, aiAutoReplyEnabled: e.target.checked }))}
                      className="accent-[#00a884] w-4 h-4"
                    />
                  </label>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#aebac1]">Modelo IA (OpenRouter)</label>
                    <select
                      value={aiForm.aiModel}
                      onChange={(e) => setAiForm((prev) => ({ ...prev, aiModel: e.target.value }))}
                      className="w-full bg-[#202c33] border border-[#2a3942] rounded-lg px-2.5 py-2 text-xs text-[#e9edef] focus:outline-none focus:border-[#00a884]"
                    >
                      <option value="">Default del servidor ({metaWaStatus?.openRouter?.defaultModel || 'openrouter/free'})</option>
                      <option value="openrouter/free">openrouter/free (Gratis — Solo pruebas)</option>
                      <option value="google/gemini-2.5-flash-lite">google/gemini-2.5-flash-lite (Pago ultra económico)</option>
                      <option value="openai/gpt-4o-mini">openai/gpt-4o-mini (Pago balanceado)</option>
                      <option value="anthropic/claude-3.5-haiku">anthropic/claude-3.5-haiku (Pago premium rápido)</option>
                    </select>
                  </div>
                </div>

                {/* Tope Mensual de Meta */}
                <div className="p-3 rounded-lg bg-[#202c33] border border-[#2a3942] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-medium text-[#e9edef]">Tope Mensual de Mensajes Meta</div>
                    <span className="text-[11px] font-mono text-[#00a884]">
                      {metaWaStatus?.monthlyCap?.used ?? 0} / {aiForm.monthlyMessageCapMode === 'free_1000' ? 1000 : aiForm.monthlyMessageCapLimit} este mes
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAiForm((prev) => ({ ...prev, monthlyMessageCapMode: 'free_1000', monthlyMessageCapLimit: 1000 }))}
                      className={`px-3 py-2 rounded-lg text-left text-[11px] border transition-colors ${
                        aiForm.monthlyMessageCapMode === 'free_1000'
                          ? 'bg-[#0a332c] border-[#00a884] text-[#e9edef]'
                          : 'bg-[#111b21] border-[#2a3942] text-[#8696a0]'
                      }`}
                    >
                      <div className="font-bold">Menos de 1,000 / mes</div>
                      <div className="text-[10px] opacity-80">Capa gratuita Meta ($0). Se frena al llegar a 1,000.</div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAiForm((prev) => ({
                          ...prev,
                          monthlyMessageCapMode: 'paid_custom',
                          monthlyMessageCapLimit: prev.monthlyMessageCapLimit <= 1000 ? 2500 : prev.monthlyMessageCapLimit
                        }))
                      }
                      className={`px-3 py-2 rounded-lg text-left text-[11px] border transition-colors ${
                        aiForm.monthlyMessageCapMode === 'paid_custom'
                          ? 'bg-[#0a332c] border-[#00a884] text-[#e9edef]'
                          : 'bg-[#111b21] border-[#2a3942] text-[#8696a0]'
                      }`}
                    >
                      <div className="font-bold">Más de 1,000 / mes</div>
                      <div className="text-[10px] opacity-80">Define tu propio tope mensual con presupuesto controlado.</div>
                    </button>
                  </div>
                  {aiForm.monthlyMessageCapMode === 'paid_custom' && (
                    <div className="flex items-center gap-2 pt-1">
                      <label className="text-[11px] text-[#aebac1]">Tope personalizado (mensajes/mes):</label>
                      <input
                        type="number"
                        min={100}
                        max={100000}
                        step={100}
                        value={aiForm.monthlyMessageCapLimit}
                        onChange={(e) => setAiForm((prev) => ({ ...prev, monthlyMessageCapLimit: Number(e.target.value) || 1000 }))}
                        className="w-28 bg-[#111b21] border border-[#2a3942] rounded-lg px-2.5 py-1 text-xs text-[#e9edef] font-mono focus:outline-none focus:border-[#00a884]"
                      />
                    </div>
                  )}
                </div>

                {/* Horario y Anti-Spam */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-[#202c33] border border-[#2a3942] space-y-2">
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span className="text-xs font-medium text-[#e9edef]">Limitar por horario laboral</span>
                      <input
                        type="checkbox"
                        checked={aiForm.aiScheduleEnabled}
                        onChange={(e) => setAiForm((prev) => ({ ...prev, aiScheduleEnabled: e.target.checked }))}
                        className="accent-[#00a884] w-4 h-4"
                      />
                    </label>
                    {aiForm.aiScheduleEnabled ? (
                      <div className="flex items-center gap-2 text-[11px]">
                        <input
                          type="number"
                          min={0}
                          max={23}
                          value={aiForm.aiScheduleStartHour}
                          onChange={(e) => setAiForm((prev) => ({ ...prev, aiScheduleStartHour: Number(e.target.value) }))}
                          className="w-14 bg-[#111b21] border border-[#2a3942] rounded px-2 py-1 text-xs text-[#e9edef]"
                        />
                        <span className="text-[#8696a0]">h a</span>
                        <input
                          type="number"
                          min={0}
                          max={23}
                          value={aiForm.aiScheduleEndHour}
                          onChange={(e) => setAiForm((prev) => ({ ...prev, aiScheduleEndHour: Number(e.target.value) }))}
                          className="w-14 bg-[#111b21] border border-[#2a3942] rounded px-2 py-1 text-xs text-[#e9edef]"
                        />
                        <span className="text-[#8696a0]">h</span>
                        <select
                          value={aiForm.aiScheduleTimezone}
                          onChange={(e) => setAiForm((prev) => ({ ...prev, aiScheduleTimezone: e.target.value }))}
                          className="flex-1 bg-[#111b21] border border-[#2a3942] rounded px-1.5 py-1 text-[11px] text-[#e9edef]"
                        >
                          <option value="America/El_Salvador">El Salvador (UTC-6)</option>
                          <option value="America/Santo_Domingo">Rep. Dom. (UTC-4)</option>
                          <option value="America/New_York">Miami / NY</option>
                        </select>
                      </div>
                    ) : (
                      <div className="text-[10px] text-[#00a884]">Activo 24 horas / 7 días</div>
                    )}
                  </div>

                  <div className="p-3 rounded-lg bg-[#202c33] border border-[#2a3942] space-y-1.5">
                    <label className="text-xs font-medium text-[#e9edef] block">Protección Anti-Spam (por contacto)</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={aiForm.maxAiRepliesPerLeadPerHour}
                        onChange={(e) => setAiForm((prev) => ({ ...prev, maxAiRepliesPerLeadPerHour: Number(e.target.value) || 12 }))}
                        className="w-20 bg-[#111b21] border border-[#2a3942] rounded px-2.5 py-1 text-xs text-[#e9edef] font-mono"
                      />
                      <span className="text-[11px] text-[#8696a0]">respuestas IA máx./hora</span>
                    </div>
                  </div>
                </div>

                {/* Probar Respuesta IA sin gastar mensajes de Meta */}
                {handleTestWhatsAppAi && (
                  <div className="p-3 rounded-lg bg-[#111b21] border border-[#2a3942] space-y-2">
                    <div className="text-xs font-semibold text-[#e9edef]">Probar Respuesta IA (Simulador sin envío a WhatsApp)</div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={aiTestPrompt}
                        onChange={(e) => setAiTestPrompt(e.target.value)}
                        placeholder="Escribe un mensaje como si fueras un cliente..."
                        className="flex-1 bg-[#202c33] border border-[#2a3942] rounded-lg px-3 py-1.5 text-xs text-[#e9edef] placeholder:text-[#667781] focus:outline-none focus:border-[#00a884]"
                      />
                      <button
                        type="button"
                        disabled={isTestingAi || !aiTestPrompt.trim()}
                        onClick={async () => {
                          setIsTestingAi(true);
                          setAiTestResult(null);
                          try {
                            const res = await handleTestWhatsAppAi(aiTestPrompt.trim(), selectedWaLead?.id || null);
                            setAiTestResult(res);
                          } finally {
                            setIsTestingAi(false);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#00a884] hover:bg-[#06cf9c] disabled:opacity-40 text-[#111b21] text-xs font-bold shrink-0"
                      >
                        {isTestingAi ? 'Probando...' : 'Probar IA'}
                      </button>
                    </div>
                    {aiTestResult && (
                      <div
                        className={`p-2.5 rounded-lg text-xs border whitespace-pre-wrap ${
                          aiTestResult.ok
                            ? 'bg-[#0a332c]/60 border-[#00a884]/40 text-[#e9edef]'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                        }`}
                      >
                        {aiTestResult.ok ? (
                          <>
                            <div className="text-[10px] font-mono text-[#00a884] mb-1">
                              ✓ Modelo: {aiTestResult.modelUsed} · Costo: ${Number(aiTestResult.cost || 0).toFixed(5)} USD
                              {aiTestResult.shouldEscalate ? ' · ⚠️ Escalado a Humano' : ''}
                            </div>
                            <div>{aiTestResult.replyText}</div>
                          </>
                        ) : (
                          <div>Error: {aiTestResult.error}</div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Master Prompt (auto-expandible sin scroll interno) */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#e9edef] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#00a884]" />
                  <span>Master Prompt (Rol, Tono y Límites)</span>
                </label>
                <AutoGrowTextarea
                  minRows={3}
                  value={aiForm.aiMasterPrompt}
                  onChange={(e) => setAiForm((prev) => ({ ...prev, aiMasterPrompt: e.target.value }))}
                  placeholder="Ej: Eres el asistente oficial de Goglite. Responde breve y claro. Nunca inventes precios ni prometas entregas fuera del catálogo..."
                  className="w-full bg-[#202c33] border border-[#2a3942] rounded-xl p-3 text-xs text-[#e9edef] placeholder:text-[#667781] focus:outline-none focus:border-[#00a884] leading-relaxed"
                />
              </div>

              {/* Reglas de Escalado (auto-expandible sin scroll interno) */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#e9edef] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-amber-400" />
                  <span>Reglas de Escalado a Humano</span>
                </label>
                <AutoGrowTextarea
                  minRows={2}
                  value={aiForm.aiEscalationRules}
                  onChange={(e) => setAiForm((prev) => ({ ...prev, aiEscalationRules: e.target.value }))}
                  placeholder="Ej: Escalar a humano si pide hablar con dirección, reclama un pago o solicita descuentos especiales..."
                  className="w-full bg-[#202c33] border border-[#2a3942] rounded-xl p-3 text-xs text-[#e9edef] placeholder:text-[#667781] focus:outline-none focus:border-[#00a884] leading-relaxed"
                />
              </div>

              {/* Fuentes de Verdad */}
              <div className="space-y-3.5 p-4 rounded-xl bg-[#182229] border border-[#222e35]">
                <div className="text-xs font-semibold text-[#e9edef] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#00a884]" />
                  <span>Fuentes de Verdad (Ground Truth)</span>
                </div>

                {/* 1. Documentos de Perfil de Empresa */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-medium text-[#e9edef]">Documentos de Perfil de Empresa</div>
                      <p className="text-[11px] text-[#8696a0]">
                        Sube archivos <code className="text-[#00a884]">.txt, .md, .csv, .json</code> con la información completa de tu empresa, servicios y políticas.
                      </p>
                    </div>
                    <input
                      ref={docFileInputRef}
                      type="file"
                      multiple
                      accept=".txt,.md,.csv,.json,.html"
                      onChange={handleUploadKnowledgeFiles}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => docFileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg bg-[#2a3942] hover:bg-[#374248] text-[#e9edef] text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#00a884]" />
                      <span>Cargar documento</span>
                    </button>
                  </div>

                  {(aiForm.knowledgeDocuments || []).length > 0 && (
                    <div className="space-y-1.5">
                      {aiForm.knowledgeDocuments.map((docItem) => (
                        <div
                          key={docItem.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#202c33] border border-[#2a3942] text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="w-3.5 h-3.5 text-[#00a884] shrink-0" />
                            <span className="text-[#e9edef] font-medium truncate">{docItem.name}</span>
                            <span className="text-[10px] font-mono text-[#8696a0] shrink-0">
                              {(docItem.content?.length || 0).toLocaleString()} chars
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setAiForm((prev) => ({
                                ...prev,
                                knowledgeDocuments: prev.knowledgeDocuments.filter((d) => d.id !== docItem.id)
                              }))
                            }
                            className="p-1 rounded text-[#8696a0] hover:text-rose-400 transition-colors shrink-0"
                            title="Quitar documento"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Conectar Sitio Web Oficial */}
                <div className="space-y-2 pt-2 border-t border-[#222e35]">
                  <div className="text-xs font-medium text-[#e9edef] flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-[#00a884]" />
                    <span>Conectar Sitio Web Oficial</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      value={aiForm.websiteSourceUrl}
                      onChange={(e) => setAiForm((prev) => ({ ...prev, websiteSourceUrl: e.target.value }))}
                      placeholder="https://goglite.com"
                      className="flex-1 bg-[#202c33] border border-[#2a3942] rounded-lg px-3 py-2 text-xs text-[#e9edef] placeholder:text-[#667781] focus:outline-none focus:border-[#00a884]"
                    />
                    <button
                      type="button"
                      disabled={isSyncingWebsite || !aiForm.websiteSourceUrl.trim()}
                      onClick={handleTriggerWebsiteSync}
                      className="px-3 py-2 rounded-lg bg-[#0a332c] hover:bg-[#0d4239] disabled:opacity-40 text-[#00a884] border border-[#00a884]/30 text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncingWebsite ? 'animate-spin' : ''}`} />
                      <span>{isSyncingWebsite ? 'Leyendo...' : 'Sincronizar Web'}</span>
                    </button>
                  </div>
                  {aiForm.websiteSourceContent && !websiteSyncFeedback && (
                    <div className="text-[11px] text-[#00a884] font-mono">
                      ✓ Sitio sincronizado ({aiForm.websiteSourceContent.length.toLocaleString()} caracteres en memoria)
                    </div>
                  )}
                  {websiteSyncFeedback && (
                    <div className={`text-[11px] ${websiteSyncFeedback.ok ? 'text-[#00a884]' : 'text-amber-300'}`}>
                      {websiteSyncFeedback.ok ? '✓ ' : '⚠️ '}
                      {websiteSyncFeedback.text}
                    </div>
                  )}
                </div>

                {/* 3. Conectar Documento o Hoja de Google Drive (Docs / Sheets) */}
                <div className="space-y-2 pt-2 border-t border-[#222e35]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-medium text-[#e9edef] flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#00a884]" />
                      <span>Conectar Documento / Hoja de Google Drive</span>
                    </div>
                    <select
                      value={aiForm.driveAutoSyncMinutes}
                      onChange={(e) => setAiForm((prev) => ({ ...prev, driveAutoSyncMinutes: Number(e.target.value) }))}
                      className="bg-[#202c33] border border-[#2a3942] rounded-md px-2 py-1 text-[10.5px] text-[#aebac1] focus:outline-none focus:border-[#00a884]"
                      title="Frecuencia de actualización automática desde Google Drive"
                    >
                      <option value={5}>Auto-sync: cada 5 min</option>
                      <option value={15}>Auto-sync: cada 15 min</option>
                      <option value={60}>Auto-sync: cada 1 hora</option>
                      <option value={0}>Solo sincronización manual</option>
                    </select>
                  </div>
                  <p className="text-[11px] text-[#8696a0]">
                    Ideal si el cliente no tiene web o maneja su manual / inventario dinámico en <strong>Google Docs</strong> o <strong>Google Sheets</strong>. Compártelo como <em>"Cualquier persona con el enlace (Lector)"</em>.
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      value={aiForm.driveSourceUrl}
                      onChange={(e) => setAiForm((prev) => ({ ...prev, driveSourceUrl: e.target.value }))}
                      placeholder="https://docs.google.com/document/d/... o spreadsheets/d/..."
                      className="flex-1 bg-[#202c33] border border-[#2a3942] rounded-lg px-3 py-2 text-xs text-[#e9edef] placeholder:text-[#667781] focus:outline-none focus:border-[#00a884]"
                    />
                    <button
                      type="button"
                      disabled={isSyncingDrive || !aiForm.driveSourceUrl.trim()}
                      onClick={handleTriggerDriveSync}
                      className="px-3 py-2 rounded-lg bg-[#0a332c] hover:bg-[#0d4239] disabled:opacity-40 text-[#00a884] border border-[#00a884]/30 text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncingDrive ? 'animate-spin' : ''}`} />
                      <span>{isSyncingDrive ? 'Leyendo...' : 'Sincronizar Drive'}</span>
                    </button>
                  </div>
                  {aiForm.driveSourceContent && !driveSyncFeedback && (
                    <div className="text-[11px] text-[#00a884] font-mono">
                      ✓ {aiForm.driveSourceType === 'google_sheet' ? 'Google Sheet' : aiForm.driveSourceType === 'google_doc' ? 'Google Doc' : 'Google Drive'} sincronizado ({aiForm.driveSourceContent.length.toLocaleString()} caracteres en memoria)
                    </div>
                  )}
                  {driveSyncFeedback && (
                    <div className={`text-[11px] ${driveSyncFeedback.ok ? 'text-[#00a884]' : 'text-amber-300'}`}>
                      {driveSyncFeedback.ok ? '✓ ' : '⚠️ '}
                      {driveSyncFeedback.text}
                    </div>
                  )}
                </div>

                {/* 3. Fuentes Internas de la Plataforma */}
                <div className="space-y-2 pt-2 border-t border-[#222e35]">
                  <label className="flex items-center gap-2.5 text-xs text-[#d1d7db] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={aiForm.useServiceCatalog}
                      onChange={(e) => setAiForm((prev) => ({ ...prev, useServiceCatalog: e.target.checked }))}
                      className="rounded accent-[#00a884] w-4 h-4"
                    />
                    <span>Inyectar <strong>Catálogo Oficial de Servicios y Precios</strong> de la agencia</span>
                  </label>

                  <label className="flex items-center gap-2.5 text-xs text-[#d1d7db] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={aiForm.usePlaybooks}
                      onChange={(e) => setAiForm((prev) => ({ ...prev, usePlaybooks: e.target.checked }))}
                      className="rounded accent-[#00a884] w-4 h-4"
                    />
                    <span>Inyectar <strong>Playbooks Activos</strong> (guiones, procesos y reglas de la agencia)</span>
                  </label>
                </div>

                {/* 4. Base de Conocimiento Extra (auto-expandible sin scroll interno) */}
                <div className="pt-2 border-t border-[#222e35] space-y-1">
                  <label className="text-[11px] text-[#8696a0] block">
                    Notas o FAQs adicionales (horarios de soporte, políticas o enlaces)
                  </label>
                  <AutoGrowTextarea
                    minRows={2}
                    value={aiForm.extraKnowledgeBase}
                    onChange={(e) => setAiForm((prev) => ({ ...prev, extraKnowledgeBase: e.target.value }))}
                    placeholder="Ej: Horario de atención humana: Lunes a Viernes 9am–6pm. Tiempo estándar de entrega web: 10 días hábiles."
                    className="w-full bg-[#202c33] border border-[#2a3942] rounded-xl p-3 text-xs text-[#e9edef] placeholder:text-[#667781] focus:outline-none focus:border-[#00a884] leading-relaxed"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#202c33] border-t border-[#222e35] flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-[#8696a0]">
                Tool MCP: <span className="text-[#00a884]">get_whatsapp_agent_context</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAiConfigOpen(false)}
                  className="px-3.5 py-2 rounded-lg bg-[#2a3942] hover:bg-[#374248] text-xs text-[#e9edef] font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isUpdatingMetaSettings}
                  onClick={async () => {
                    if (handleSaveMetaWaSettings) {
                      await handleSaveMetaWaSettings(aiForm);
                    }
                    setIsAiConfigOpen(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#00a884] hover:bg-[#06cf9c] disabled:opacity-50 text-[#111b21] text-xs font-bold flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isUpdatingMetaSettings ? 'Guardando...' : 'Guardar configuración'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

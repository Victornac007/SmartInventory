import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  QrCode,
  Download,
  Copy,
  Check,
  RefreshCw,
  Ticket,
  Trash2,
  Gift,
  BookOpen,
  ExternalLink,
  Search,
  Plus,
  Trophy,
  Sparkles,
  Palette,
} from 'lucide-react';
import {
  buildPublicMenuUrl,
  buildPublicRewardsUrl,
  createRewardClaimCode,
  deleteRewardClaimCode,
  fetchPublicLoyalty,
  fetchPublicMenu,
  fetchPublicRewardCard,
  generateQrDataUrl,
  hashRewardKey,
  listRecentClaimCodes,
  normalizeRewardIdentifier,
  renderBrandedQrPosterDataUrl,
  staffUpdateRewardCard,
  syncPublicLoyaltySnapshot,
  syncPublicMenuSnapshot,
} from '../lib/qrAndRewards';
import { cn } from '../lib/utils';
import { appConfirm, appToast } from './AppFeedbackProvider';
import { auth } from '../firebase';
import {
  QrMenuCustomizerModal,
  type QrMenuCustomizationValues,
} from './QrMenuCustomizerModal';
import {
  DEFAULT_MENU_BACKGROUND,
  resolveMenuBackgroundPreset,
  type MenuBackgroundPresetId,
} from '../lib/menuBackgrounds';
import type {
  Category,
  LoyaltyCampaign,
  Product,
  PublicLoyaltyProgram,
  PublicMenu,
  PublicRewardCard,
  RewardClaimCode,
  StoreSettings,
  Tenant,
} from '../types';

interface QrCenterViewProps {
  tenant: Tenant;
  storeSettings: StoreSettings;
  products: Product[];
  categories: Category[];
  campaigns: LoyaltyCampaign[];
  isDark: boolean;
}

export function QrCenterView({
  tenant,
  storeSettings,
  products,
  categories,
  campaigns,
  isDark,
}: QrCenterViewProps) {
  const [menuDoc, setMenuDoc] = useState<PublicMenu | null>(null);
  const [loyaltyDoc, setLoyaltyDoc] = useState<PublicLoyaltyProgram | null>(null);
  const [loadingDocs, setLoadingDocs] = useState(true);

  const [menuQrPreview, setMenuQrPreview] = useState('');
  const [rewardsQrPreview, setRewardsQrPreview] = useState('');
  const [tableInput, setTableInput] = useState('');
  const [menuTagline, setMenuTagline] = useState('');
  const [backgroundPresetId, setBackgroundPresetId] = useState<MenuBackgroundPresetId>(
    DEFAULT_MENU_BACKGROUND
  );
  const [hiddenProductIds, setHiddenProductIds] = useState<string[]>([]);
  const [customDescriptions, setCustomDescriptions] = useState<Record<string, string>>({});
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [stampLabel, setStampLabel] = useState('Sello');
  const [welcomeMsg, setWelcomeMsg] = useState(
    'Acumula sellos en cada visita y desbloquea premios al instante.'
  );

  const [syncingMenu, setSyncingMenu] = useState(false);
  const [syncingLoyalty, setSyncingLoyalty] = useState(false);
  const [downloadingPoster, setDownloadingPoster] = useState<'menu' | 'rewards' | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Claim codes state
  const activeCampaigns = campaigns.filter((c) => c.isActive);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const [stampCount, setStampCount] = useState<number>(1);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [latestCode, setLatestCode] = useState<RewardClaimCode | null>(null);
  const [recentCodes, setRecentCodes] = useState<RewardClaimCode[]>([]);
  const [loadingCodes, setLoadingCodes] = useState(false);

  // Staff customer card lookup / redeem state
  const [lookupInput, setLookupInput] = useState('');
  const [lookupCardKey, setLookupCardKey] = useState<string | null>(null);
  const [lookupCard, setLookupCard] = useState<PublicRewardCard | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [updatingCard, setUpdatingCard] = useState(false);

  useEffect(() => {
    if (!selectedCampaignId && activeCampaigns.length > 0) {
      setSelectedCampaignId(activeCampaigns[0].id);
    }
  }, [activeCampaigns, selectedCampaignId]);

  const menuUrl = buildPublicMenuUrl(tenant.id, tableInput);
  const rewardsUrl = buildPublicRewardsUrl(tenant.id);

  const loadInitialData = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const [m, l] = await Promise.all([
        fetchPublicMenu(tenant.id).catch(() => null),
        fetchPublicLoyalty(tenant.id).catch(() => null),
      ]);
      if (m) {
        setMenuDoc(m);
        if (m.tagline) setMenuTagline(m.tagline);
        if (m.backgroundPresetId) {
          setBackgroundPresetId(resolveMenuBackgroundPreset(m.backgroundPresetId).id);
        }
        setHiddenProductIds(Array.isArray(m.hiddenProductIds) ? m.hiddenProductIds : []);
        setCustomDescriptions(
          m.customDescriptions && typeof m.customDescriptions === 'object'
            ? m.customDescriptions
            : {}
        );
      }
      if (l) {
        setLoyaltyDoc(l);
        if (l.stampLabel) setStampLabel(l.stampLabel);
        if (l.welcomeMessage) setWelcomeMsg(l.welcomeMessage);
      }
    } finally {
      setLoadingDocs(false);
    }
  }, [tenant.id]);

  const loadCodes = useCallback(async () => {
    setLoadingCodes(true);
    try {
      const list = await listRecentClaimCodes(tenant.id, 15);
      setRecentCodes(list);
    } catch {
      setRecentCodes([]);
    } finally {
      setLoadingCodes(false);
    }
  }, [tenant.id]);

  useEffect(() => {
    loadInitialData();
    loadCodes();
  }, [loadInitialData, loadCodes]);

  useEffect(() => {
    generateQrDataUrl(menuUrl, 260, '#0F172A').then(setMenuQrPreview).catch(() => {});
  }, [menuUrl]);

  useEffect(() => {
    generateQrDataUrl(rewardsUrl, 260, '#0F172A').then(setRewardsQrPreview).catch(() => {});
  }, [rewardsUrl]);

  const copyText = async (text: string, key: string, message = 'Enlace copiado') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      appToast(message, 'success');
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      appToast('No se pudo copiar automáticamente.', 'warning');
    }
  };

  const handleSyncMenu = async (
    isPublishedOverride?: boolean,
    customOverride?: QrMenuCustomizationValues
  ) => {
    setSyncingMenu(true);
    try {
      const nextPublished = isPublishedOverride ?? (menuDoc ? menuDoc.isPublished : true);
      const nextBg = customOverride?.backgroundPresetId ?? backgroundPresetId;
      const nextHidden = customOverride?.hiddenProductIds ?? hiddenProductIds;
      const nextDescs = customOverride?.customDescriptions ?? customDescriptions;

      const { savedCount, droppedImagesCount, menu } = await syncPublicMenuSnapshot({
        tenant,
        storeSettings,
        categories,
        products,
        isPublished: nextPublished,
        tagline: menuTagline,
        backgroundPresetId: nextBg,
        hiddenProductIds: nextHidden,
        customDescriptions: nextDescs,
      });
      setMenuDoc(menu);
      setBackgroundPresetId(nextBg);
      setHiddenProductIds(nextHidden);
      setCustomDescriptions(nextDescs);
      if (droppedImagesCount > 0) {
        appToast(
          `Carta actualizada (${savedCount} productos; se omitieron ${droppedImagesCount} fotos pesadas para mantener carga rápida).`,
          'info'
        );
      } else {
        appToast(
          nextPublished
            ? `Carta publicada con ${savedCount} productos.`
            : 'Carta pausada correctamente.',
          'success'
        );
      }
    } catch (err: any) {
      appToast(err?.message || 'No se pudo sincronizar la carta.', 'error');
      throw err;
    } finally {
      setSyncingMenu(false);
    }
  };

  const handleSyncLoyalty = async (isEnabledOverride?: boolean) => {
    setSyncingLoyalty(true);
    try {
      const nextEnabled = isEnabledOverride ?? (loyaltyDoc ? loyaltyDoc.isEnabled : true);
      const program = await syncPublicLoyaltySnapshot({
        tenant,
        storeSettings,
        campaigns,
        products,
        isEnabled: nextEnabled,
        stampLabel,
        welcomeMessage: welcomeMsg,
      });
      setLoyaltyDoc(program);
      appToast(
        nextEnabled
          ? `Tarjeta de recompensas activa (${program.campaigns.length} campañas).`
          : 'Programa de recompensas pausado.',
        'success'
      );
    } catch (err: any) {
      appToast(err?.message || 'No se pudo sincronizar el programa.', 'error');
    } finally {
      setSyncingLoyalty(false);
    }
  };

  const triggerPngDownload = (dataUrl: string, filename: string) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadPoster = async (type: 'menu' | 'rewards') => {
    setDownloadingPoster(type);
    try {
      const safeName = (tenant.name || 'local').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (type === 'menu') {
        const cleanTable = tableInput.trim();
        const url = await renderBrandedQrPosterDataUrl({
          url: menuUrl,
          businessName: tenant.name || 'Mi Negocio',
          logoUrl: storeSettings.logoUrl,
          colorPalette: storeSettings.colorPalette,
          badgeText: tenant.type === 'restaurant' ? 'CARTA INTERACTIVA' : 'CATÁLOGO DIGITAL',
          title: 'Escanea y elige',
          subtitle: 'Mira precios, fotos y novedades en tu teléfono',
          footerHint: cleanTable ? `Mesa ${cleanTable}` : 'Sin descargas ni registros',
          tableLabel: cleanTable ? `Mesa ${cleanTable}` : undefined,
        });
        triggerPngDownload(
          url,
          `qr-carta-${safeName}${cleanTable ? `-mesa-${cleanTable}` : ''}.png`
        );
      } else {
        const url = await renderBrandedQrPosterDataUrl({
          url: rewardsUrl,
          businessName: tenant.name || 'Mi Negocio',
          logoUrl: storeSettings.logoUrl,
          colorPalette: storeSettings.colorPalette,
          badgeText: 'RECOMPENSAS',
          title: 'Suma tus sellos',
          subtitle: 'Un solo código QR para todos tus premios',
          footerHint: 'Guárdala en tu pantalla de inicio',
        });
        triggerPngDownload(url, `qr-recompensas-${safeName}.png`);
      }
      appToast('Cartel QR descargado en alta resolución.', 'success');
    } catch {
      appToast('No se pudo generar el cartel QR.', 'error');
    } finally {
      setDownloadingPoster(null);
    }
  };

  const handleGenerateCode = async () => {
    const camp = activeCampaigns.find((c) => c.id === selectedCampaignId);
    if (!camp) {
      appToast('Crea o activa al menos una campaña primero.', 'warning');
      return;
    }
    const uid = auth.currentUser?.uid;
    if (!uid) {
      appToast('Inicia sesión para generar códigos.', 'error');
      return;
    }
    setGeneratingCode(true);
    try {
      const created = await createRewardClaimCode({
        tenantId: tenant.id,
        campaignId: camp.id,
        campaignName: camp.name,
        stamps: stampCount,
        createdByUid: uid,
        expiresInHours: 48,
      });
      setLatestCode(created);
      setRecentCodes((prev) => [created, ...prev].slice(0, 15));
      appToast(`Código ${created.code} listo para entregar.`, 'success');
    } catch (err: any) {
      appToast(err?.message || 'No se pudo generar el código.', 'error');
    } finally {
      setGeneratingCode(false);
    }
  };

  const handleDeleteCode = async (code: string) => {
    const ok = await appConfirm({
      title: 'Eliminar código',
      message: `¿Eliminar el código ${code}? Ya no podrá canjearse.`,
      confirmLabel: 'Eliminar',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteRewardClaimCode(tenant.id, code);
      setRecentCodes((prev) => prev.filter((c) => c.code !== code));
      if (latestCode?.code === code) setLatestCode(null);
      appToast('Código eliminado.', 'success');
    } catch {
      appToast('No se pudo eliminar el código.', 'error');
    }
  };

  const handleLookupCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeRewardIdentifier(lookupInput);
    if (!norm || norm.length < 5) {
      appToast('Ingresa el teléfono o correo del cliente.', 'warning');
      return;
    }
    setLookingUp(true);
    try {
      const key = await hashRewardKey(tenant.id, lookupInput);
      setLookupCardKey(key);
      const found = await fetchPublicRewardCard(tenant.id, key);
      setLookupCard(found);
      if (!found) {
        appToast('El cliente aún no tiene sellos registrados. Puedes sumarle el primero.', 'info');
      }
    } catch {
      appToast('No se pudo buscar la tarjeta.', 'error');
    } finally {
      setLookingUp(false);
    }
  };

  const handleStaffStampOrRedeem = async (
    camp: LoyaltyCampaign,
    action: 'add' | 'redeem'
  ) => {
    if (!lookupCardKey) return;
    setUpdatingCard(true);
    try {
      const updated = await staffUpdateRewardCard({
        tenantId: tenant.id,
        cardKey: lookupCardKey,
        firstName: lookupCard?.firstName || 'Cliente',
        campaignId: camp.id,
        deltaStamps: action === 'add' ? 1 : 0,
        markRedeemed: action === 'redeem',
        requiredQuantity: camp.requiredQuantity,
      });
      setLookupCard(updated);
      appToast(
        action === 'add' ? '+1 sello acreditado.' : 'Premio marcado como canjeado.',
        'success'
      );
    } catch (err: any) {
      appToast(err?.message || 'No se pudo actualizar la tarjeta.', 'error');
    } finally {
      setUpdatingCard(false);
    }
  };

  const formatShortTime = (iso?: string) => {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('es-CL', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top 2 QR Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card 1: Carta Interactiva QR */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="apple-surface border rounded-3xl p-5 sm:p-6 flex flex-col gap-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-brand-gold/15 text-brand-gold flex items-center justify-center shrink-0">
                <BookOpen size={21} />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg leading-tight">
                  Carta Interactiva
                </h3>
                <p className={cn('text-xs mt-0.5', isDark ? 'text-slate-300' : 'text-slate-600')}>
                  {menuDoc?.isPublished
                    ? `Publicada · ${menuDoc.products.length} productos`
                    : 'Borrador · aún sin publicar'}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={syncingMenu || loadingDocs}
              onClick={() => handleSyncMenu(!menuDoc?.isPublished)}
              className={cn(
                'apple-press px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors shrink-0',
                menuDoc?.isPublished
                  ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                  : 'apple-well opacity-80'
              )}
            >
              {menuDoc?.isPublished ? 'Activa' : 'Pausada'}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm shrink-0">
              {menuQrPreview ? (
                <img
                  src={menuQrPreview}
                  alt="Código QR Carta"
                  className="w-36 h-36 object-contain"
                />
              ) : (
                <div className="w-36 h-36 rounded-xl skeleton-shimmer" />
              )}
            </div>

            <div className="flex-1 w-full space-y-3">
              <div>
                <label className="text-xs font-semibold opacity-75 block mb-1">
                  Mensaje breve de bienvenida (opcional)
                </label>
                <input
                  type="text"
                  value={menuTagline}
                  onChange={(e) => setMenuTagline(e.target.value)}
                  maxLength={140}
                  placeholder="Ej. Menú del día hasta las 16:00 hrs"
                  className={cn(
                    'w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold',
                    isDark ? 'bg-black/20 border-white/15' : 'bg-slate-50 border-slate-200'
                  )}
                />
              </div>

              <div>
                <label className="text-xs font-semibold opacity-75 block mb-1">
                  Número de mesa para este QR (opcional)
                </label>
                <input
                  type="text"
                  value={tableInput}
                  onChange={(e) => setTableInput(e.target.value.slice(0, 12))}
                  placeholder="Déjalo vacío para QR general"
                  className={cn(
                    'w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold',
                    isDark ? 'bg-black/20 border-white/15' : 'bg-slate-50 border-slate-200'
                  )}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] opacity-65 truncate">
                  Fondo: <strong>{resolveMenuBackgroundPreset(backgroundPresetId).name}</strong>
                  {hiddenProductIds.length > 0 ? ` · ${hiddenProductIds.length} oculto(s)` : ''}
                </span>
                {menuDoc?.updatedAt && (
                  <span className="text-[11px] opacity-60">
                    Sync: {formatShortTime(menuDoc.updatedAt)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={loadingDocs}
            onClick={() => setCustomizerOpen(true)}
            className={cn(
              'apple-press w-full py-2.5 px-4 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer',
              isDark
                ? 'border-brand-gold/35 bg-brand-gold/10 text-brand-gold hover:bg-brand-gold/18'
                : 'border-brand-gold/45 bg-brand-gold/10 text-slate-900 hover:bg-brand-gold/18'
            )}
          >
            <Palette size={15} className="text-brand-gold" />
            Personalizar fondo, productos y descripciones
          </button>

          <div className="flex flex-wrap gap-2 mt-auto pt-1">
            <button
              type="button"
              disabled={syncingMenu}
              onClick={() => handleSyncMenu(true)}
              className="apple-press flex-1 min-w-[160px] py-2.5 px-4 rounded-xl bg-brand-gold text-brand-blue-dark font-semibold text-xs inline-flex items-center justify-center gap-1.5"
            >
              <RefreshCw size={14} className={syncingMenu ? 'animate-spin' : ''} />
              {syncingMenu ? 'Actualizando...' : menuDoc ? 'Actualizar carta' : 'Publicar carta'}
            </button>
            <button
              type="button"
              disabled={downloadingPoster === 'menu'}
              onClick={() => handleDownloadPoster('menu')}
              className="apple-press apple-well border py-2.5 px-3.5 rounded-xl font-semibold text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Download size={14} />
              {downloadingPoster === 'menu' ? 'Generando...' : 'Descargar cartel'}
            </button>
            <button
              type="button"
              onClick={() => copyText(menuUrl, 'menu', 'Enlace de la carta copiado')}
              className="apple-press apple-well border py-2.5 px-3 rounded-xl font-semibold text-xs inline-flex items-center justify-center gap-1.5"
              title="Copiar enlace"
            >
              {copiedKey === 'menu' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
            </button>
            <a
              href={menuUrl}
              className="apple-press apple-well border py-2.5 px-3 rounded-xl font-semibold text-xs inline-flex items-center justify-center gap-1.5"
              title="Abrir vista de cliente"
            >
              <ExternalLink size={14} />
            </a>
          </div>
        </motion.section>

        {/* Card 2: Tarjeta de Recompensas (QR Único por Local) */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="apple-surface border rounded-3xl p-5 sm:p-6 flex flex-col gap-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-brand-gold/15 text-brand-gold flex items-center justify-center shrink-0">
                <Gift size={21} />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg leading-tight">
                  Recompensas (QR Único)
                </h3>
                <p className={cn('text-xs mt-0.5', isDark ? 'text-slate-300' : 'text-slate-600')}>
                  {loyaltyDoc?.isEnabled
                    ? `Activo · ${loyaltyDoc.campaigns.length} campañas públicas`
                    : 'Aún sin activar'}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={syncingLoyalty || loadingDocs}
              onClick={() => handleSyncLoyalty(!loyaltyDoc?.isEnabled)}
              className={cn(
                'apple-press px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors shrink-0',
                loyaltyDoc?.isEnabled
                  ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                  : 'apple-well opacity-80'
              )}
            >
              {loyaltyDoc?.isEnabled ? 'Activo' : 'Pausado'}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm shrink-0">
              {rewardsQrPreview ? (
                <img
                  src={rewardsQrPreview}
                  alt="Código QR Recompensas"
                  className="w-36 h-36 object-contain"
                />
              ) : (
                <div className="w-36 h-36 rounded-xl skeleton-shimmer" />
              )}
            </div>

            <div className="flex-1 w-full space-y-3">
              <div>
                <label className="text-xs font-semibold opacity-75 block mb-1">
                  Nombre del sello o punto
                </label>
                <input
                  type="text"
                  value={stampLabel}
                  onChange={(e) => setStampLabel(e.target.value)}
                  maxLength={30}
                  placeholder="Ej. Sello, Café, Punto"
                  className={cn(
                    'w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold',
                    isDark ? 'bg-black/20 border-white/15' : 'bg-slate-50 border-slate-200'
                  )}
                />
              </div>

              <div>
                <label className="text-xs font-semibold opacity-75 block mb-1">
                  Mensaje en la tarjeta
                </label>
                <input
                  type="text"
                  value={welcomeMsg}
                  onChange={(e) => setWelcomeMsg(e.target.value)}
                  maxLength={160}
                  placeholder="Invita a tus clientes a sumar sellos..."
                  className={cn(
                    'w-full px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold',
                    isDark ? 'bg-black/20 border-white/15' : 'bg-slate-50 border-slate-200'
                  )}
                />
              </div>

              {loyaltyDoc?.updatedAt && (
                <p className="text-[11px] opacity-60">
                  Última sincronización: {formatShortTime(loyaltyDoc.updatedAt)}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-auto pt-1">
            <button
              type="button"
              disabled={syncingLoyalty}
              onClick={() => handleSyncLoyalty(true)}
              className="apple-press flex-1 min-w-[160px] py-2.5 px-4 rounded-xl bg-brand-gold text-brand-blue-dark font-semibold text-xs inline-flex items-center justify-center gap-1.5"
            >
              <RefreshCw size={14} className={syncingLoyalty ? 'animate-spin' : ''} />
              {syncingLoyalty
                ? 'Sincronizando...'
                : loyaltyDoc
                ? 'Sincronizar programa'
                : 'Activar programa'}
            </button>
            <button
              type="button"
              disabled={downloadingPoster === 'rewards'}
              onClick={() => handleDownloadPoster('rewards')}
              className="apple-press apple-well border py-2.5 px-3.5 rounded-xl font-semibold text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Download size={14} />
              {downloadingPoster === 'rewards' ? 'Generando...' : 'Descargar cartel'}
            </button>
            <button
              type="button"
              onClick={() => copyText(rewardsUrl, 'rewards', 'Enlace de recompensas copiado')}
              className="apple-press apple-well border py-2.5 px-3 rounded-xl font-semibold text-xs inline-flex items-center justify-center gap-1.5"
              title="Copiar enlace"
            >
              {copiedKey === 'rewards' ? (
                <Check size={14} className="text-emerald-500" />
              ) : (
                <Copy size={14} />
              )}
            </button>
            <a
              href={rewardsUrl}
              className="apple-press apple-well border py-2.5 px-3 rounded-xl font-semibold text-xs inline-flex items-center justify-center gap-1.5"
              title="Abrir tarjeta de cliente"
            >
              <ExternalLink size={14} />
            </a>
          </div>
        </motion.section>
      </div>

      {/* Bottom 2 Operations Panels: Stamp Claim Codes + Quick Card Lookup/Redeem */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Claim Code Generator */}
        <section className="apple-surface border rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-gold/15 text-brand-gold flex items-center justify-center shrink-0">
              <Ticket size={19} />
            </div>
            <div>
              <h3 className="font-display font-bold text-base leading-tight">
                Códigos de sello (un solo uso)
              </h3>
              <p className={cn('text-xs mt-0.5', isDark ? 'text-slate-300' : 'text-slate-600')}>
                Entrégalo en caja para que el cliente sume su sello sin crear QR por persona.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={selectedCampaignId}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
              className={cn(
                'sm:col-span-2 px-3 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold',
                isDark ? 'bg-black/20 border-white/15' : 'bg-slate-50 border-slate-200'
              )}
            >
              {activeCampaigns.length === 0 ? (
                <option value="">Sin campañas activas</option>
              ) : (
                activeCampaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.requiredQuantity} {stampLabel}s)
                  </option>
                ))
              )}
            </select>

            <select
              value={stampCount}
              onChange={(e) => setStampCount(Number(e.target.value) || 1)}
              className={cn(
                'px-3 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold',
                isDark ? 'bg-black/20 border-white/15' : 'bg-slate-50 border-slate-200'
              )}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  +{n} {n === 1 ? stampLabel : `${stampLabel}s`}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={generatingCode || activeCampaigns.length === 0}
            onClick={handleGenerateCode}
            className="apple-press w-full py-3 rounded-2xl bg-brand-gold text-brand-blue-dark font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Sparkles size={16} />
            {generatingCode ? 'Generando...' : 'Generar código nuevo'}
          </button>

          {latestCode && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="apple-well border rounded-2xl p-4 flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-semibold opacity-65">Código listo para dictar</p>
                <p className="font-mono text-3xl font-extrabold tracking-[0.18em] text-brand-gold mt-0.5">
                  {latestCode.code}
                </p>
                <p className="text-xs opacity-65 mt-0.5">
                  +{latestCode.stamps} {latestCode.stamps === 1 ? stampLabel : `${stampLabel}s`} · {latestCode.campaignName}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    `Tu código de sello en ${tenant.name}: ${latestCode.code}\nÚsalo en: ${rewardsUrl}`,
                    'latest-code',
                    'Mensaje con código copiado'
                  )
                }
                className="apple-press px-3.5 py-2.5 rounded-xl bg-brand-gold text-brand-blue-dark font-semibold text-xs inline-flex items-center gap-1.5 shrink-0"
              >
                {copiedKey === 'latest-code' ? <Check size={14} /> : <Copy size={14} />}
                Copiar
              </button>
            </motion.div>
          )}

          <div className="space-y-2 pt-1 max-h-56 overflow-y-auto pr-1">
            {loadingCodes ? (
              <div className="h-14 rounded-xl skeleton-shimmer" />
            ) : recentCodes.length === 0 ? (
              <p className="text-xs opacity-60 text-center py-4">
                Aún no hay códigos generados.
              </p>
            ) : (
              recentCodes.map((c) => (
                <div
                  key={c.code}
                  className="apple-well border rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm tracking-wider">{c.code}</span>
                      <span
                        className={cn(
                          'text-[11px] font-semibold',
                          c.used
                            ? 'opacity-55'
                            : 'text-emerald-700 dark:text-emerald-400'
                        )}
                      >
                        {c.used ? 'Canjeado' : 'Disponible'}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-60 truncate">
                      +{c.stamps} · {c.campaignName}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!c.used && (
                      <button
                        type="button"
                        onClick={() => copyText(c.code, c.code, `Código ${c.code} copiado`)}
                        className="apple-press p-1.5 rounded-lg opacity-70 hover:opacity-100"
                        title="Copiar código"
                      >
                        {copiedKey === c.code ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteCode(c.code)}
                      className="apple-press p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:text-rose-500"
                      title="Eliminar código"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Quick Customer Card Lookup & Redeem */}
        <section className="apple-surface border rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-gold/15 text-brand-gold flex items-center justify-center shrink-0">
              <QrCode size={19} />
            </div>
            <div>
              <h3 className="font-display font-bold text-base leading-tight">
                Buscar o canjear tarjeta
              </h3>
              <p className={cn('text-xs mt-0.5', isDark ? 'text-slate-300' : 'text-slate-600')}>
                Acredita sellos directos o marca un premio entregado cuando el cliente esté en caja.
              </p>
            </div>
          </div>

          <form onSubmit={handleLookupCard} className="flex gap-2">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Teléfono o correo del cliente"
                className={cn(
                  'w-full pl-9 pr-3 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold',
                  isDark ? 'bg-black/20 border-white/15' : 'bg-slate-50 border-slate-200'
                )}
              />
            </div>
            <button
              type="submit"
              disabled={lookingUp}
              className="apple-press px-4 py-2.5 rounded-xl bg-brand-gold text-brand-blue-dark font-semibold text-xs shrink-0"
            >
              {lookingUp ? 'Buscando...' : 'Buscar'}
            </button>
          </form>

          {!lookupCardKey ? (
            <div className="apple-well border rounded-2xl p-6 text-center space-y-1.5">
              <Gift size={26} className="mx-auto opacity-35" />
              <p className="text-xs font-semibold opacity-75">Consulta rápida en mostrador</p>
              <p className="text-[11px] opacity-55">
                El progreso del cliente aparece al instante sin guardar su número en texto plano.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="apple-well border rounded-2xl px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="font-display font-bold text-sm">
                    {lookupCard?.firstName || 'Tarjeta nueva'}
                  </p>
                  <p className="text-[11px] opacity-60">
                    {lookupCard
                      ? `${lookupCard.totalStamps} sellos acumulados · ${lookupCard.redeemedCount} canjes`
                      : 'Aún sin sellos registrados'}
                  </p>
                </div>
              </div>

              {activeCampaigns.length === 0 ? (
                <p className="text-xs opacity-60 text-center py-2">
                  No hay campañas activas.
                </p>
              ) : (
                <div className="space-y-2">
                  {activeCampaigns.map((camp) => {
                    const count = Number(lookupCard?.progress?.[camp.id] || 0);
                    const ready = count >= camp.requiredQuantity;
                    return (
                      <div
                        key={camp.id}
                        className="apple-well border rounded-2xl p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate">{camp.name}</p>
                          <p className="text-xs tabular-nums opacity-70">
                            {count}/{camp.requiredQuantity} {stampLabel}s
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={updatingCard}
                            onClick={() => handleStaffStampOrRedeem(camp, 'add')}
                            className="apple-press px-3 py-1.5 rounded-xl bg-brand-gold text-brand-blue-dark font-semibold text-xs inline-flex items-center gap-1"
                          >
                            <Plus size={13} /> 1
                          </button>
                          {ready && (
                            <button
                              type="button"
                              disabled={updatingCard}
                              onClick={() => handleStaffStampOrRedeem(camp, 'redeem')}
                              className="apple-press px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold text-xs inline-flex items-center gap-1"
                            >
                              <Trophy size={13} /> Canjear
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <QrMenuCustomizerModal
        isOpen={customizerOpen}
        onClose={() => setCustomizerOpen(false)}
        isDark={isDark}
        businessName={tenant.name || 'Mi Negocio'}
        businessType={tenant.type || 'generic'}
        currencyDecimals={storeSettings.currencyDecimals ?? 0}
        categories={categories}
        products={products}
        initialValues={{
          backgroundPresetId,
          hiddenProductIds,
          customDescriptions,
        }}
        onSaveAndPublish={(values) => handleSyncMenu(menuDoc ? menuDoc.isPublished : true, values)}
      />
    </div>
  );
}

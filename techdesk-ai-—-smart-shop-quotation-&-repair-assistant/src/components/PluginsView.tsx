import React, { useState } from 'react';
import {
  ArrowRight,
  Globe,
  Languages,
  Link2,
  Loader2,
  MessageSquare,
  Plug,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

export interface PluginItem {
  id: string;
  name: string;
  enabled: boolean;
  url?: string;
  isCustom?: boolean;
}

export interface PluginLead {
  id: string;
  pluginId: 'whatsapp' | 'instagram' | 'odoo';
  sender: string;
  context: string;
  time: string;
  inquiry: string;
}

export const INITIAL_PLUGINS: PluginItem[] = [
  { id: 'whatsapp', name: 'WhatsApp', enabled: false },
  { id: 'instagram', name: 'Instagram', enabled: false },
  { id: 'odoo', name: 'Odoo', enabled: false },
  { id: 'google-merchant', name: 'Google Merchant', enabled: false },
];

export const PLUGIN_LEADS: PluginLead[] = [
  // WhatsApp morning customer messages
  {
    id: 'wa-1',
    pluginId: 'whatsapp',
    sender: 'Suresh Kumar (+91 98204-11234)',
    context: 'Morning WhatsApp Inquiry',
    time: '09:12 AM',
    inquiry:
      'Good morning bhaiya, Dell laptop ke liye ek 512GB SSD aur ek 65W charger chahiye, aur general service bhi karwani hai',
  },
  {
    id: 'wa-2',
    pluginId: 'whatsapp',
    sender: 'Meera Nair (+91 97650-44819)',
    context: 'Morning WhatsApp Inquiry',
    time: '09:38 AM',
    inquiry:
      'Hi, need 2 wireless keyboard mouse combos, 3 lan cables and 1 dual band wifi router for clinic reception',
  },
  {
    id: 'wa-3',
    pluginId: 'whatsapp',
    sender: 'Faizan Shaikh (+91 98921-77302)',
    context: 'Morning WhatsApp Inquiry',
    time: '10:05 AM',
    inquiry:
      'Bhaiya Lenovo ThinkPad ki battery kharab ho gayi hai, new battery aur 1 64gb pendrive ka price batao',
  },

  // Instagram DMs and reel price comments
  {
    id: 'ig-1',
    pluginId: 'instagram',
    sender: '@arjun_codes_pune',
    context: 'Comment on "Refurbished Core i5 Reel"',
    time: '10:18 AM',
    inquiry:
      'Price pls? Looking for 1 refurbished i5 laptop for coding, 1 wired mouse and 1 64gb pendrive',
  },
  {
    id: 'ig-2',
    pluginId: 'instagram',
    sender: '@kajal_designs',
    context: 'Instagram DM · Laptop Upgrade Reel',
    time: '10:42 AM',
    inquiry:
      'Hi! Saw your SSD speed test reel. Mere laptop me 256GB SSD lagwana hai aur thermal paste cleaning bhi chahiye',
  },

  // Odoo business website orders
  {
    id: 'odoo-1',
    pluginId: 'odoo',
    sender: 'Order #SO-2094 · Apex Coaching Classes',
    context: 'Odoo Business Website',
    time: '10:55 AM',
    inquiry:
      '1 inkjet printer, 2 1TB HDD, 4 hdmi cables and 2 wireless keyboard mouse combos',
  },
  {
    id: 'odoo-2',
    pluginId: 'odoo',
    sender: 'Order #SO-2095 · Neha Kapoor',
    context: 'Odoo Business Website',
    time: '11:10 AM',
    inquiry:
      '1 Refurbished Core i5 Laptop, 1 65W charger and 1 64GB USB 3.0 Pendrive',
  },
];

interface PluginsViewProps {
  plugins: PluginItem[];
  onTogglePlugin: (id: string) => void;
  onAddCustomPlugin: (name: string, url?: string) => void;
  onRemoveCustomPlugin: (id: string) => void;
  onLoadInquiry: (inquiry: string) => void;
}

function getPluginIcon(id: string) {
  switch (id) {
    case 'whatsapp':
      return <MessageSquare className="w-4 h-4 text-emerald-400" />;
    case 'instagram':
      return <Globe className="w-4 h-4 text-pink-400" />;
    case 'odoo':
      return <ShoppingBag className="w-4 h-4 text-amber-400" />;
    case 'google-merchant':
      return <Store className="w-4 h-4 text-sky-400" />;
    default:
      return <Link2 className="w-4 h-4 text-[#94A3B8]" />;
  }
}

export const PluginsView: React.FC<PluginsViewProps> = ({
  plugins,
  onTogglePlugin,
  onAddCustomPlugin,
  onRemoveCustomPlugin,
  onLoadInquiry,
}) => {
  const { t, currentLanguage, languageCode, translateDynamicText } = useI18n();
  const [showAddForm, setShowAddForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');

  // Per-lead translation state keyed by `${leadId}:${languageCode}`
  const [translatedLeads, setTranslatedLeads] = useState<Record<string, string>>({});
  const [translatingLeadId, setTranslatingLeadId] = useState<string | null>(null);
  const [leadTranslateErrors, setLeadTranslateErrors] = useState<Record<string, string>>({});

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customName.trim();
    if (!trimmedName) return;
    onAddCustomPlugin(trimmedName, customUrl.trim() || undefined);
    setCustomName('');
    setCustomUrl('');
    setShowAddForm(false);
  };

  const handleTranslateLead = async (lead: PluginLead) => {
    const key = `${lead.id}:${languageCode}`;
    if (translatedLeads[key]) {
      // Toggle off
      setTranslatedLeads((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return;
    }

    setTranslatingLeadId(lead.id);
    setLeadTranslateErrors((prev) => {
      const next = { ...prev };
      delete next[lead.id];
      return next;
    });

    try {
      const translated = await translateDynamicText(lead.inquiry);
      setTranslatedLeads((prev) => ({ ...prev, [key]: translated }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to translate message.';
      setLeadTranslateErrors((prev) => ({ ...prev, [lead.id]: msg }));
    } finally {
      setTranslatingLeadId((prev) => (prev === lead.id ? null : prev));
    }
  };

  const whatsappEnabled = plugins.some((p) => p.id === 'whatsapp' && p.enabled);
  const instagramEnabled = plugins.some((p) => p.id === 'instagram' && p.enabled);
  const odooEnabled = plugins.some((p) => p.id === 'odoo' && p.enabled);
  const merchantEnabled = plugins.some((p) => p.id === 'google-merchant' && p.enabled);

  const whatsappLeads = PLUGIN_LEADS.filter((l) => l.pluginId === 'whatsapp');
  const instagramLeads = PLUGIN_LEADS.filter((l) => l.pluginId === 'instagram');
  const odooLeads = PLUGIN_LEADS.filter((l) => l.pluginId === 'odoo');

  const anyLeadFeedActive = whatsappEnabled || instagramEnabled || odooEnabled;

  const renderLeadCard = (lead: PluginLead, quoted = true) => {
    const translationKey = `${lead.id}:${languageCode}`;
    const translatedText = translatedLeads[translationKey];
    const isTranslating = translatingLeadId === lead.id;
    const errText = leadTranslateErrors[lead.id];

    return (
      <div
        key={lead.id}
        className="rounded-xl bg-[#0B1120] border border-[#334155] p-4 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <span className="text-sm font-semibold text-[#F8FAFC]">{lead.sender}</span>
          <span className="text-xs text-[#94A3B8] font-mono-num">
            {lead.context} · {lead.time}
          </span>
        </div>

        <p className="text-sm text-[#CBD5E1] leading-relaxed">
          {quoted ? `“${lead.inquiry}”` : lead.inquiry}
        </p>

        {translatedText && (
          <div className="rounded-lg bg-[#1E293B] border border-[#FACC15]/40 px-3.5 py-2.5 space-y-1">
            <span className="text-[11px] font-semibold text-[#FACC15] block">
              {t('plugins.translatedLabel', { language: currentLanguage.name })}
            </span>
            <p className="text-sm text-[#F8FAFC] leading-relaxed">{translatedText}</p>
          </div>
        )}

        {errText && (
          <div className="rounded-lg bg-red-500/10 border border-red-400/40 px-3 py-2 text-xs text-red-300">
            {errText}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            disabled={isTranslating}
            onClick={() => void handleTranslateLead(lead)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#334155] bg-[#1E293B] hover:border-[#FACC15]/70 text-xs font-medium text-[#F8FAFC] transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {isTranslating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FACC15]" />
                {t('plugins.translatingText')}
              </>
            ) : (
              <>
                <Languages className="w-3.5 h-3.5 text-[#FACC15]" />
                {translatedText ? t('plugins.showOriginal') : t('plugins.translateText')}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onLoadInquiry(lead.inquiry)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FACC15] hover:bg-[#fde047] text-[#0F172A] text-xs font-semibold transition-colors whitespace-nowrap"
          >
            {t('plugins.loadInQuote')}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Clean vertical Plugins control card */}
      <section className="lg:col-span-5">
        <div className="bg-[#1E293B] border border-[#334155] rounded-xl overflow-hidden">
          {/* Header with plug icon and title "Plugins" */}
          <div className="px-5 py-4 border-b border-[#334155] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#0B1120] border border-[#334155] text-[#FACC15] inline-flex items-center justify-center">
                <Plug className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-[#F8FAFC]">{t('plugins.title')}</h2>
                <p className="text-xs text-[#94A3B8]">{t('plugins.subtitle')}</p>
              </div>
            </div>
            <span className="text-xs font-mono-num text-[#94A3B8]">
              {t('plugins.activeRatio', {
                on: plugins.filter((p) => p.enabled).length,
                total: plugins.length,
              })}
            </span>
          </div>

          {/* Vertical list of plugin rows */}
          <div className="divide-y divide-[#334155]/80">
            {plugins.map((plugin) => (
              <div
                key={plugin.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#0B1120]/30 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-[#0B1120] border border-[#334155] inline-flex items-center justify-center shrink-0">
                    {getPluginIcon(plugin.id)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F8FAFC] truncate">{plugin.name}</p>
                    {plugin.url && (
                      <p className="text-xs text-[#94A3B8] truncate">{plugin.url}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {plugin.isCustom && (
                    <button
                      type="button"
                      onClick={() => onRemoveCustomPlugin(plugin.id)}
                      className="p-1.5 rounded-lg text-[#94A3B8] hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      aria-label={`Remove ${plugin.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <span
                    className={`text-[11px] font-mono-num font-semibold w-7 text-right ${
                      plugin.enabled ? 'text-[#FACC15]' : 'text-[#64748B]'
                    }`}
                  >
                    {plugin.enabled ? t('plugins.on') : t('plugins.off')}
                  </span>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={plugin.enabled}
                    aria-label={`Toggle ${plugin.name}`}
                    onClick={() => onTogglePlugin(plugin.id)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
                      plugin.enabled ? 'bg-[#FACC15]' : 'bg-[#334155]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-[#0F172A] shadow transition-transform ${
                        plugin.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Inline Custom App / Link Form */}
          {showAddForm && (
            <form
              onSubmit={handleAddSubmit}
              className="px-5 py-4 bg-[#0B1120]/70 border-t border-[#334155] space-y-3"
            >
              <div>
                <label htmlFor="custom-plugin-name" className="block text-xs text-[#94A3B8] mb-1">
                  {t('plugins.appNameLabel')}
                </label>
                <input
                  id="custom-plugin-name"
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder={t('plugins.appNamePlaceholder')}
                  className="w-full rounded-lg bg-[#1E293B] border border-[#334155] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#FACC15]"
                />
              </div>
              <div>
                <label htmlFor="custom-plugin-url" className="block text-xs text-[#94A3B8] mb-1">
                  {t('plugins.appUrlLabel')}
                </label>
                <input
                  id="custom-plugin-url"
                  type="text"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg bg-[#1E293B] border border-[#334155] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#FACC15]"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC]"
                >
                  {t('plugins.cancelBtn')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#FACC15] hover:bg-[#fde047] text-[#0F172A] text-xs font-semibold transition-colors"
                >
                  {t('plugins.saveAppBtn')}
                </button>
              </div>
            </form>
          )}

          {/* Bottom full-width button "+ Add link or App" */}
          <div className="p-4 border-t border-[#334155] bg-[#1E293B]">
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#334155] bg-[#0B1120] hover:border-[#FACC15] hover:text-[#FACC15] text-sm font-medium text-[#F8FAFC] transition-colors"
            >
              <Plus className="w-4 h-4 text-[#FACC15]" />
              {t('plugins.addLinkOrApp')}
            </button>
          </div>
        </div>
      </section>

      {/* Right: Incoming Leads & Orders from active Plugins */}
      <section className="lg:col-span-7 space-y-5">
        {!anyLeadFeedActive && !merchantEnabled && (
          <div className="bg-[#1E293B] border border-dashed border-[#334155] rounded-xl p-10 text-center space-y-2.5">
            <Plug className="w-8 h-8 text-[#64748B] mx-auto" />
            <h3 className="text-base font-semibold text-[#F8FAFC]">{t('plugins.emptyTitle')}</h3>
            <p className="text-sm text-[#94A3B8] max-w-md mx-auto">{t('plugins.emptyDesc')}</p>
          </div>
        )}

        {whatsappEnabled && (
          <div className="bg-[#1E293B] border border-[#334155] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-[#334155] pb-3">
              <div className="flex items-center gap-2.5">
                <MessageSquare className="w-4 h-4 text-emerald-400" />
                <h3 className="text-base font-semibold text-[#F8FAFC]">{t('plugins.waHeading')}</h3>
              </div>
              <span className="text-xs text-[#94A3B8] font-mono-num">
                {t('plugins.incomingCount', { count: whatsappLeads.length })}
              </span>
            </div>

            <div className="space-y-3">{whatsappLeads.map((lead) => renderLeadCard(lead, true))}</div>
          </div>
        )}

        {instagramEnabled && (
          <div className="bg-[#1E293B] border border-[#334155] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-[#334155] pb-3">
              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-pink-400" />
                <h3 className="text-base font-semibold text-[#F8FAFC]">{t('plugins.igHeading')}</h3>
              </div>
              <span className="text-xs text-[#94A3B8] font-mono-num">
                {t('plugins.incomingCount', { count: instagramLeads.length })}
              </span>
            </div>

            <div className="space-y-3">
              {instagramLeads.map((lead) => renderLeadCard(lead, true))}
            </div>
          </div>
        )}

        {odooEnabled && (
          <div className="bg-[#1E293B] border border-[#334155] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-[#334155] pb-3">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-amber-400" />
                <h3 className="text-base font-semibold text-[#F8FAFC]">
                  {t('plugins.odooHeading')}
                </h3>
              </div>
              <span className="text-xs text-[#94A3B8] font-mono-num">
                {t('plugins.ordersCount', { count: odooLeads.length })}
              </span>
            </div>

            <div className="space-y-3">{odooLeads.map((lead) => renderLeadCard(lead, false))}</div>
          </div>
        )}

        {merchantEnabled && (
          <div className="bg-[#1E293B] border border-[#334155] rounded-xl p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Store className="w-5 h-5 text-sky-400 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-[#F8FAFC]">
                  {t('plugins.merchantTitle')}
                </h3>
                <p className="text-xs text-[#94A3B8] mt-0.5">{t('plugins.merchantDesc')}</p>
              </div>
            </div>
            <span className="text-xs font-mono-num font-semibold text-emerald-300 shrink-0">
              {t('plugins.merchantSynced')}
            </span>
          </div>
        )}
      </section>
    </div>
  );
};

import { useEffect, useState } from 'react';
import { Plug, Printer, Settings, Wrench } from 'lucide-react';
import {
  INITIAL_REPAIR_JOBS,
  QuoteLineItem,
  RepairJob,
  SHOP_CATALOG,
} from './data/catalog';
import { QuotationWorkspace } from './components/QuotationWorkspace';
import { CatalogView } from './components/CatalogView';
import { RepairTracker } from './components/RepairTracker';
import { INITIAL_PLUGINS, PluginItem, PluginsView } from './components/PluginsView';
import { SettingsModal } from './components/SettingsModal';
import { useI18n } from './i18n/I18nContext';

type ActiveTab = 'quotation' | 'catalog' | 'tracker' | 'plugins';

const STORAGE_JOBS_KEY = 'techdesk_repair_jobs_v1';
const STORAGE_PLUGINS_KEY = 'techdesk_plugins_v1';

function loadSavedJobs(): RepairJob[] {
  try {
    const raw = localStorage.getItem(STORAGE_JOBS_KEY);
    if (!raw) return INITIAL_REPAIR_JOBS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_REPAIR_JOBS;
  } catch {
    return INITIAL_REPAIR_JOBS;
  }
}

function loadSavedPlugins(): PluginItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_PLUGINS_KEY);
    if (!raw) return INITIAL_PLUGINS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_PLUGINS;
  } catch {
    return INITIAL_PLUGINS;
  }
}

export default function App() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<ActiveTab>('quotation');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [inquiryText, setInquiryText] = useState('');
  const [pendingAutoParse, setPendingAutoParse] = useState(false);
  const [quoteItems, setQuoteItems] = useState<QuoteLineItem[]>([]);
  const [repairJobs, setRepairJobs] = useState<RepairJob[]>(loadSavedJobs);
  const [plugins, setPlugins] = useState<PluginItem[]>(loadSavedPlugins);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_JOBS_KEY, JSON.stringify(repairJobs));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [repairJobs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PLUGINS_KEY, JSON.stringify(plugins));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [plugins]);

  const handleAddCatalogItem = (catalogId: string) => {
    const found = SHOP_CATALOG.find((c) => c.id === catalogId);
    if (!found) return;

    setQuoteItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.catalogId === found.id);
      if (existingIndex >= 0) {
        return prev.map((item, idx) =>
          idx === existingIndex ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: `${found.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          catalogId: found.id,
          name: found.name,
          qty: 1,
          unitPrice: found.unitPrice,
        },
      ];
    });
  };

  const handleTogglePlugin = (id: string) => {
    setPlugins((prev) =>
      prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
    );
  };

  const handleAddCustomPlugin = (name: string, url?: string) => {
    setPlugins((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        url,
        enabled: true,
        isCustom: true,
      },
    ]);
  };

  const handleRemoveCustomPlugin = (id: string) => {
    setPlugins((prev) => prev.filter((p) => p.id !== id));
  };

  const handleLoadLeadInQuote = (leadInquiry: string) => {
    setInquiryText(leadInquiry);
    setPendingAutoParse(true);
    setActiveTab('quotation');
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-[#F8FAFC] flex flex-col">
      {/* Top Bar Contract: 3 zones (Brand wordmark | Single-line nav links | 1 primary action) */}
      <header className="border-b border-[#334155] bg-[#0B1120]/95 backdrop-blur sticky top-0 z-20 no-print">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Single-element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('quotation')}
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] rounded-lg"
          >
            <span className="w-8 h-8 rounded-lg bg-[#FACC15] text-[#0F172A] inline-flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </span>
            TechDesk AI
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary sections"
            className="hidden lg:flex items-center gap-5 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setActiveTab('quotation')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'quotation'
                  ? 'border-[#FACC15] text-[#FACC15]'
                  : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {t('nav.quotation')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'catalog'
                  ? 'border-[#FACC15] text-[#FACC15]'
                  : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {t('nav.catalog')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tracker')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'tracker'
                  ? 'border-[#FACC15] text-[#FACC15]'
                  : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {t('nav.tracker')} ({repairJobs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('plugins')}
              className={`inline-flex items-center gap-1.5 py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'plugins'
                  ? 'border-[#FACC15] text-[#FACC15]'
                  : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Plug className="w-3.5 h-3.5" />
              {t('nav.plugins')}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className={`inline-flex items-center gap-1.5 py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                settingsOpen
                  ? 'border-[#FACC15] text-[#FACC15]'
                  : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              {t('nav.settings')}
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                if (activeTab !== 'quotation') {
                  setActiveTab('quotation');
                } else {
                  window.print();
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FACC15] hover:bg-[#fde047] text-[#0F172A] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              {activeTab === 'quotation' ? t('nav.printBill') : t('nav.goToQuote')}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Tab Switcher */}
        <div className="lg:hidden border-t border-[#334155]/70 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('quotation')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeTab === 'quotation'
                ? 'bg-[#FACC15] text-[#0F172A]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            {t('nav.quotation')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeTab === 'catalog'
                ? 'bg-[#FACC15] text-[#0F172A]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            {t('nav.catalog')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tracker')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeTab === 'tracker'
                ? 'bg-[#FACC15] text-[#0F172A]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            {t('nav.tracker')} ({repairJobs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('plugins')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeTab === 'plugins'
                ? 'bg-[#FACC15] text-[#0F172A]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Plug className="w-3.5 h-3.5" />
            {t('nav.plugins')}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
              settingsOpen
                ? 'bg-[#FACC15] text-[#0F172A]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            {t('nav.settings')}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Compact Workspace Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 no-print">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#F8FAFC] tracking-tight">
              {activeTab === 'quotation'
                ? t('page.quotation.title')
                : activeTab === 'catalog'
                  ? t('page.catalog.title')
                  : activeTab === 'tracker'
                    ? t('page.tracker.title')
                    : t('page.plugins.title')}
            </h1>
            <p className="text-sm text-[#94A3B8] mt-0.5">
              {activeTab === 'quotation'
                ? t('page.quotation.subtitle')
                : activeTab === 'catalog'
                  ? t('page.catalog.subtitle')
                  : activeTab === 'tracker'
                    ? t('page.tracker.subtitle')
                    : t('page.plugins.subtitle')}
            </p>
          </div>
          {quoteItems.length > 0 && activeTab !== 'quotation' && (
            <button
              type="button"
              onClick={() => setActiveTab('quotation')}
              className="text-xs font-medium text-[#FACC15] hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              {t('nav.viewActiveQuote', { count: quoteItems.length })} →
            </button>
          )}
        </div>

        {activeTab === 'quotation' && (
          <QuotationWorkspace
            items={quoteItems}
            setItems={setQuoteItems}
            inquiryText={inquiryText}
            setInquiryText={setInquiryText}
            onAddCatalogItem={handleAddCatalogItem}
            pendingAutoParse={pendingAutoParse}
            onClearPendingAutoParse={() => setPendingAutoParse(false)}
          />
        )}

        {activeTab === 'catalog' && (
          <CatalogView onAddCatalogItem={handleAddCatalogItem} />
        )}

        {activeTab === 'tracker' && (
          <RepairTracker jobs={repairJobs} setJobs={setRepairJobs} />
        )}

        {activeTab === 'plugins' && (
          <PluginsView
            plugins={plugins}
            onTogglePlugin={handleTogglePlugin}
            onAddCustomPlugin={handleAddCustomPlugin}
            onRemoveCustomPlugin={handleRemoveCustomPlugin}
            onLoadInquiry={handleLoadLeadInQuote}
          />
        )}
      </main>

      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

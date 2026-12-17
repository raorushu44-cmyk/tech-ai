import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  FileText,
  Loader2,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  AlertCode,
  CompatibilityAlert,
  QuoteLineItem,
  SAMPLE_PRESETS,
  SHOP_CATALOG,
  formatINR,
} from '../data/catalog';
import { TranslationKey } from '../i18n/dictionary';
import { useI18n } from '../i18n/I18nContext';
import { computeCompatibilityAlerts, parseInquiryWithRules } from '../utils/parser';

interface QuotationWorkspaceProps {
  items: QuoteLineItem[];
  setItems: React.Dispatch<React.SetStateAction<QuoteLineItem[]>>;
  inquiryText: string;
  setInquiryText: React.Dispatch<React.SetStateAction<string>>;
  onAddCatalogItem: (catalogId: string) => void;
  pendingAutoParse?: boolean;
  onClearPendingAutoParse?: () => void;
}

const PRESET_LABEL_KEYS: Record<string, TranslationKey> = {
  'preset-slow-laptop': 'parser.preset1',
  'preset-office-bulk': 'parser.preset2',
  'preset-college-laptop': 'parser.preset3',
};

const ALERT_I18N_KEYS: Record<AlertCode, { title: TranslationKey; message: TranslationKey }> = {
  ssd: { title: 'alerts.ssd.title', message: 'alerts.ssd.message' },
  charger: { title: 'alerts.charger.title', message: 'alerts.charger.message' },
  battery: { title: 'alerts.battery.title', message: 'alerts.battery.message' },
  cable: { title: 'alerts.cable.title', message: 'alerts.cable.message' },
};

export const QuotationWorkspace: React.FC<QuotationWorkspaceProps> = ({
  items,
  setItems,
  inquiryText,
  setInquiryText,
  onAddCatalogItem,
  pendingAutoParse = false,
  onClearPendingAutoParse,
}) => {
  const { t } = useI18n();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [includeGst, setIncludeGst] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parseNotice, setParseNotice] = useState<{
    type: 'gemini' | 'fallback' | 'error';
    key: TranslationKey;
    vars?: Record<string, string | number>;
  } | null>(null);
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  // Custom item addition state
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customQty, setCustomQty] = useState(1);
  const [customPrice, setCustomPrice] = useState('');
  const [selectedQuickCatalogId, setSelectedQuickCatalogId] = useState(SHOP_CATALOG[0].id);

  // Compatibility alerts dynamically reflect both inquiry text and current line items
  const activeAlerts: CompatibilityAlert[] = useMemo(() => {
    return computeCompatibilityAlerts(inquiryText, items).filter(
      (alert) => !dismissedAlerts.includes(alert.code)
    );
  }, [inquiryText, items, dismissedAlerts]);

  // Deterministic billing math
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + Math.max(0, item.qty) * Math.max(0, item.unitPrice), 0),
    [items]
  );
  const gstAmount = useMemo(() => (includeGst ? Math.round(subtotal * 0.18) : 0), [subtotal, includeGst]);
  const grandTotal = subtotal + gstAmount;

  const quoteNumber = useMemo(() => {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `TD-${now.getFullYear()}-${mm}${dd}`;
  }, []);

  const todayFormatted = useMemo(() => {
    return new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }, []);

  const runParseInquiry = async (textToParse: string) => {
    const trimmed = textToParse.trim();
    if (!trimmed) {
      setParseNotice({
        type: 'error',
        key: 'parser.errEmpty',
      });
      return;
    }

    setIsParsing(true);
    setDismissedAlerts([]);
    setParseNotice(null);

    try {
      const response = await fetch('/api/parse-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inquiry: trimmed }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok || !Array.isArray(payload.items)) {
        throw new Error(payload.error || `Server responded with status ${response.status}`);
      }

      if (payload.items.length === 0) {
        const ruleResult = parseInquiryWithRules(trimmed);
        setItems(ruleResult.items);
        setParseNotice({
          type: 'fallback',
          key: ruleResult.items.length > 0 ? 'parser.noticeRules' : 'parser.noticeNoMatch',
        });
      } else {
        setItems(payload.items);
        setParseNotice({
          type: 'gemini',
          key: 'parser.noticeGemini',
          vars: { count: payload.items.length },
        });
      }
    } catch (err: unknown) {
      const reason = err instanceof Error ? err.message : 'Network unavailable';
      const fallback = parseInquiryWithRules(trimmed);
      setItems(fallback.items);
      setParseNotice({
        type: 'fallback',
        key: fallback.items.length > 0 ? 'parser.noticeFallback' : 'parser.noticeFallbackEmpty',
        vars: { reason, count: fallback.items.length },
      });
    } finally {
      setIsParsing(false);
    }
  };

  const handlePresetClick = (inquiry: string) => {
    setInquiryText(inquiry);
    void runParseInquiry(inquiry);
  };

  useEffect(() => {
    if (pendingAutoParse && inquiryText.trim()) {
      onClearPendingAutoParse?.();
      void runParseInquiry(inquiryText);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAutoParse, inquiryText]);

  const handleQtyChange = (id: string, nextQty: number) => {
    const safeQty = Math.max(1, Math.min(999, Math.round(nextQty) || 1));
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, qty: safeQty } : item)));
  };

  const handlePriceChange = (id: string, nextPrice: number) => {
    const safePrice = Math.max(0, Math.round(nextPrice) || 0);
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, unitPrice: safePrice } : item)));
  };

  const handleNameChange = (id: string, nextName: string) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, name: nextName } : item)));
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customName.trim();
    const numericPrice = Math.max(0, Math.round(Number(customPrice) || 0));
    if (!trimmedName) return;

    setItems((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmedName,
        qty: Math.max(1, customQty),
        unitPrice: numericPrice,
      },
    ]);
    setCustomName('');
    setCustomQty(1);
    setCustomPrice('');
    setShowCustomForm(false);
  };

  const handleResetAll = () => {
    setInquiryText('');
    setItems([]);
    setCustomerName('');
    setCustomerPhone('');
    setDismissedAlerts([]);
    setParseNotice(null);
  };

  const handleCopyWhatsAppQuote = async () => {
    if (items.length === 0) return;

    const lines: string[] = [];
    lines.push(t('waQuote.header'));
    lines.push(t('waQuote.quoteMeta', { quoteNumber, date: todayFormatted }));
    if (customerName.trim()) {
      const customerLabel = `${customerName.trim()}${
        customerPhone.trim() ? ` (${customerPhone.trim()})` : ''
      }`;
      lines.push(t('waQuote.customer', { customer: customerLabel }));
    }
    lines.push('--------------------------------');
    items.forEach((item, index) => {
      const lineTotal = item.qty * item.unitPrice;
      lines.push(
        `${index + 1}. ${item.name} — ${item.qty} x ${formatINR(item.unitPrice)} = *${formatINR(lineTotal)}*`
      );
    });
    lines.push('--------------------------------');
    lines.push(t('waQuote.subtotal', { amount: formatINR(subtotal) }));
    if (includeGst) {
      lines.push(t('waQuote.gstApplied', { amount: formatINR(gstAmount) }));
    } else {
      lines.push(t('waQuote.gstNotIncluded'));
    }
    lines.push(t('waQuote.grandTotal', { amount: formatINR(grandTotal) }));

    if (activeAlerts.length > 0) {
      lines.push('');
      lines.push(t('waQuote.confirmHeader'));
      activeAlerts.forEach((alert) => {
        lines.push(`• ${t(ALERT_I18N_KEYS[alert.code].message)}`);
      });
    }

    lines.push('');
    lines.push(t('waQuote.footer'));

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedWhatsApp(true);
      setTimeout(() => setCopiedWhatsApp(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = lines.join('\n');
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedWhatsApp(true);
      setTimeout(() => setCopiedWhatsApp(false), 2500);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT PANEL: Messy Inquiry Parser + Compatibility Alerts */}
      <section className="lg:col-span-5 space-y-5 no-print">
        <div className="bg-[#1E293B] border border-[#334155] rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#F8FAFC]">{t('parser.title')}</h2>
              <p className="text-sm text-[#94A3B8] mt-0.5">{t('parser.subtitle')}</p>
            </div>
            {inquiryText && (
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-lg border border-[#334155] hover:bg-[#0B1120]"
                title={t('parser.reset')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('parser.reset')}
              </button>
            )}
          </div>

          {/* 3 Sample Preset Buttons */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#94A3B8] block">
              {t('parser.presetsLabel')}
            </span>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset.inquiry)}
                  className="text-left text-xs font-medium px-3 py-2 rounded-lg bg-[#0B1120] text-[#F8FAFC] border border-[#334155] hover:border-[#FACC15]/70 hover:text-[#FACC15] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
                >
                  {PRESET_LABEL_KEYS[preset.id] ? t(PRESET_LABEL_KEYS[preset.id]) : preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Inquiry Textarea */}
          <div>
            <label htmlFor="customer-inquiry" className="sr-only">
              {t('parser.title')}
            </label>
            <textarea
              id="customer-inquiry"
              rows={5}
              value={inquiryText}
              onChange={(e) => setInquiryText(e.target.value)}
              placeholder={t('parser.placeholder')}
              className="w-full rounded-xl bg-[#0B1120] border border-[#334155] px-4 py-3 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#FACC15] focus:ring-1 focus:ring-[#FACC15] resize-y leading-relaxed"
            />
          </div>

          {/* Generate Quote CTA */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={isParsing}
              onClick={() => void runParseInquiry(inquiryText)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#fde047] text-[#0F172A] font-semibold text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#1E293B] focus-visible:ring-[#FACC15]"
            >
              {isParsing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t('parser.parsing')}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {t('parser.generateQuote')}
                </>
              )}
            </button>

            <span className="text-xs text-[#94A3B8] hidden sm:inline">
              {t('parser.engineBadge')}
            </span>
          </div>

          {/* Transparent Parser Feedback Notice */}
          {parseNotice && (
            <div
              role="status"
              className={`rounded-lg px-3.5 py-2.5 text-xs border ${
                parseNotice.type === 'error'
                  ? 'bg-red-500/10 border-red-400/40 text-red-300'
                  : parseNotice.type === 'fallback'
                    ? 'bg-sky-500/10 border-sky-400/30 text-sky-200'
                    : 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
              }`}
            >
              {t(parseNotice.key, parseNotice.vars)}
            </div>
          )}
        </div>

        {/* Smart Compatibility & Missing-Info Alerts */}
        {activeAlerts.length > 0 && (
          <div className="space-y-2.5" aria-live="polite">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-semibold text-[#F8FAFC]">{t('alerts.heading')}</h3>
              <span className="text-xs text-[#94A3B8]">
                {t('alerts.count', { count: activeAlerts.length })}
              </span>
            </div>
            {activeAlerts.map((alert) => {
              const keys = ALERT_I18N_KEYS[alert.code];
              return (
                <div
                  key={alert.code}
                  className="flex items-start justify-between gap-3 rounded-xl bg-amber-500/10 border border-amber-400/40 text-amber-300 px-4 py-3"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-300" />
                    <div>
                      <p className="text-xs font-semibold text-amber-200">{t(keys.title)}</p>
                      <p className="text-xs text-amber-300/90 mt-0.5 leading-relaxed">
                        {t(keys.message)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDismissedAlerts((prev) => [...prev, alert.code])}
                    className="text-amber-300/70 hover:text-amber-200 p-1 rounded transition-colors shrink-0"
                    aria-label={`Dismiss ${t(keys.title)}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Quick Catalog Item Picker */}
        <div className="bg-[#1E293B] border border-[#334155] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">{t('quickAdd.title')}</h3>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <select
              aria-label={t('quickAdd.title')}
              value={selectedQuickCatalogId}
              onChange={(e) => setSelectedQuickCatalogId(e.target.value)}
              className="flex-1 min-w-0 rounded-xl bg-[#0B1120] border border-[#334155] px-3 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#FACC15]"
            >
              {SHOP_CATALOG.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} — {formatINR(cat.unitPrice)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onAddCatalogItem(selectedQuickCatalogId)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#334155] bg-[#0B1120] hover:border-[#FACC15] hover:text-[#FACC15] text-sm font-medium text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              {t('quickAdd.button')}
            </button>
          </div>
        </div>
      </section>

      {/* RIGHT PANEL: Interactive Quotation Table & Printable Bill */}
      <section className="lg:col-span-7">
        <div className="bg-[#1E293B] border border-[#334155] rounded-xl p-5 sm:p-6 space-y-5 print-surface">
          {/* Print-only Shop Header */}
          <div className="hidden print-only border-b border-slate-300 pb-4 mb-4">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  {t('quote.printShopTitle')}
                </h1>
                <p className="text-xs text-slate-600 mt-1">{t('quote.printShopSubtitle')}</p>
              </div>
              <div className="text-right text-xs text-slate-700 font-mono-num">
                <p className="font-semibold">{quoteNumber}</p>
                <p>{todayFormatted}</p>
              </div>
            </div>
            {(customerName.trim() || customerPhone.trim()) && (
              <div className="mt-3 pt-2 border-t border-slate-200 text-xs text-slate-800">
                <span className="font-semibold">{t('quote.printCustomerLabel')} </span>
                <span>{customerName.trim() || t('quote.printWalkIn')}</span>
                {customerPhone.trim() && <span> · {customerPhone.trim()}</span>}
              </div>
            )}
          </div>

          {/* Screen Quotation Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
            <div>
              <h2 className="text-lg font-semibold text-[#F8FAFC]">{t('quote.title')}</h2>
              <div className="flex items-center gap-2 text-xs text-[#94A3B8] mt-0.5 font-mono-num">
                <span>{quoteNumber}</span>
                <span aria-hidden="true">·</span>
                <span>{todayFormatted}</span>
                <span aria-hidden="true">·</span>
                <span>{t('quote.lineItemsCount', { count: items.length })}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowCustomForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#334155] bg-[#0B1120] hover:border-[#FACC15]/70 text-xs font-medium text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5 text-[#FACC15]" />
              {t('quote.addCustomItem')}
            </button>
          </div>

          {/* Optional Customer Details (Screen) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 no-print">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={t('quote.customerNamePlaceholder')}
              aria-label={t('quote.customerNamePlaceholder')}
              className="rounded-lg bg-[#0B1120] border border-[#334155] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#FACC15]"
            />
            <input
              type="text"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder={t('quote.customerPhonePlaceholder')}
              aria-label={t('quote.customerPhonePlaceholder')}
              className="rounded-lg bg-[#0B1120] border border-[#334155] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#FACC15] font-mono-num"
            />
          </div>

          {/* Inline Custom Item Form */}
          {showCustomForm && (
            <form
              onSubmit={handleAddCustomItem}
              className="rounded-xl bg-[#0B1120] border border-[#334155] p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end no-print"
            >
              <div className="sm:col-span-6">
                <label className="block text-xs text-[#94A3B8] mb-1">
                  {t('quote.customNameLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder={t('quote.customNamePlaceholder')}
                  className="w-full rounded-lg bg-[#1E293B] border border-[#334155] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#FACC15]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#94A3B8] mb-1">{t('quote.qtyLabel')}</label>
                <input
                  type="number"
                  min={1}
                  value={customQty}
                  onChange={(e) => setCustomQty(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-lg bg-[#1E293B] border border-[#334155] px-3 py-2 text-sm text-[#F8FAFC] font-mono-num focus:outline-none focus:border-[#FACC15]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#94A3B8] mb-1">{t('quote.priceLabel')}</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)}
                  placeholder="1400"
                  className="w-full rounded-lg bg-[#1E293B] border border-[#334155] px-3 py-2 text-sm text-[#F8FAFC] font-mono-num focus:outline-none focus:border-[#FACC15]"
                />
              </div>
              <div className="sm:col-span-2 flex gap-1.5">
                <button
                  type="submit"
                  className="w-full py-2 px-3 rounded-lg bg-[#FACC15] text-[#0F172A] font-semibold text-xs hover:bg-[#fde047] transition-colors"
                >
                  {t('quote.addBtn')}
                </button>
              </div>
            </form>
          )}

          {/* Quotation Table or Empty State */}
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#334155] bg-[#0B1120]/60 py-12 px-6 text-center space-y-3 no-print">
              <FileText className="w-8 h-8 text-[#64748B] mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-[#F8FAFC]">{t('quote.emptyTitle')}</p>
                <p className="text-xs text-[#94A3B8] max-w-md mx-auto">{t('quote.emptyDesc')}</p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#334155] print-border text-xs font-medium text-[#94A3B8] print-text-muted">
                    <th className="py-2.5 pr-3">{t('quote.colDescription')}</th>
                    <th className="py-2.5 px-2 text-center w-28">{t('quote.colQty')}</th>
                    <th className="py-2.5 px-2 text-right w-32">{t('quote.colUnitPrice')}</th>
                    <th className="py-2.5 pl-2 text-right w-28">{t('quote.colTotal')}</th>
                    <th className="py-2.5 pl-2 w-9 no-print" aria-label="Remove"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#334155]/70 print-border">
                  {items.map((item) => {
                    const lineTotal = item.qty * item.unitPrice;
                    return (
                      <tr key={item.id} className="group hover:bg-[#0B1120]/40 transition-colors">
                        <td className="py-3 pr-3 align-middle">
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => handleNameChange(item.id, e.target.value)}
                            aria-label={t('quote.colDescription')}
                            className="w-full min-w-[180px] bg-transparent border border-transparent hover:border-[#334155] focus:border-[#FACC15] focus:bg-[#0B1120] rounded-lg px-2 py-1 text-sm text-[#F8FAFC] print-input focus:outline-none"
                          />
                        </td>
                        <td className="py-3 px-2 align-middle">
                          <div className="inline-flex items-center justify-center rounded-lg border border-[#334155] bg-[#0B1120] print-surface mx-auto">
                            <button
                              type="button"
                              onClick={() => handleQtyChange(item.id, item.qty - 1)}
                              className="p-1.5 text-[#94A3B8] hover:text-[#FACC15] transition-colors no-print"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="number"
                              min={1}
                              value={item.qty}
                              onChange={(e) => handleQtyChange(item.id, Number(e.target.value))}
                              aria-label={t('quote.colQty')}
                              className="w-10 text-center bg-transparent text-sm text-[#F8FAFC] font-mono-num focus:outline-none print-input"
                            />
                            <button
                              type="button"
                              onClick={() => handleQtyChange(item.id, item.qty + 1)}
                              className="p-1.5 text-[#94A3B8] hover:text-[#FACC15] transition-colors no-print"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-2 align-middle text-right">
                          <div className="inline-flex items-center justify-end gap-1 rounded-lg border border-[#334155] bg-[#0B1120] px-2 py-1 print-surface print-input">
                            <span className="text-xs text-[#94A3B8] print-text-muted">₹</span>
                            <input
                              type="number"
                              min={0}
                              value={item.unitPrice}
                              onChange={(e) => handlePriceChange(item.id, Number(e.target.value))}
                              aria-label={t('quote.colUnitPrice')}
                              className="w-20 text-right bg-transparent text-sm text-[#F8FAFC] font-mono-num focus:outline-none print-input"
                            />
                          </div>
                        </td>
                        <td className="py-3 pl-2 align-middle text-right text-sm font-semibold text-[#F8FAFC] print-text-dark font-mono-num whitespace-nowrap">
                          {formatINR(lineTotal)}
                        </td>
                        <td className="py-3 pl-2 align-middle text-right no-print">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Billing Breakdown + Grand Total */}
          <div className="border-t border-[#334155] print-border pt-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              {/* 18% GST Toggle */}
              <div className="flex items-center gap-3 no-print">
                <button
                  type="button"
                  role="switch"
                  aria-checked={includeGst}
                  onClick={() => setIncludeGst((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
                    includeGst ? 'bg-[#FACC15]' : 'bg-[#334155]'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-[#0F172A] shadow transition-transform ${
                      includeGst ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
                <div>
                  <span className="text-sm font-medium text-[#F8FAFC]">{t('quote.gstLabel')}</span>
                  <span className="block text-xs text-[#94A3B8]">
                    {includeGst ? t('quote.gstActive') : t('quote.gstInactive')}
                  </span>
                </div>
              </div>

              {/* Subtotal & GST Lines */}
              <div className="sm:ml-auto w-full sm:w-72 space-y-2 text-sm">
                <div className="flex items-center justify-between text-[#94A3B8] print-text-muted">
                  <span>{t('quote.subtotal')}</span>
                  <span className="font-mono-num text-[#F8FAFC] print-text-dark">
                    {formatINR(subtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#94A3B8] print-text-muted">
                  <span>{t('quote.gstLine')}</span>
                  <span className="font-mono-num text-[#F8FAFC] print-text-dark">
                    {includeGst ? formatINR(gstAmount) : t('quote.gstNotApplied')}
                  </span>
                </div>
              </div>
            </div>

            {/* Grand Total Highlight Box */}
            <div className="rounded-xl bg-[#FACC15] text-[#0F172A] px-5 py-4 flex items-center justify-between gap-4 print-total-box">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
                  {t('quote.grandTotal')}
                </p>
                <p className="text-xs opacity-75 mt-0.5">
                  {includeGst ? t('quote.grandTotalGst') : t('quote.grandTotalNet')}
                </p>
              </div>
              <div className="text-2xl sm:text-3xl font-bold font-mono-num tracking-tight">
                {formatINR(grandTotal)}
              </div>
            </div>

            {/* Print-only footer note */}
            <div className="hidden print-only pt-3 text-xs text-slate-600 border-t border-slate-200">
              {t('quote.printFooter')}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1 no-print">
              <button
                type="button"
                disabled={items.length === 0}
                onClick={() => void handleCopyWhatsAppQuote()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FACC15] hover:bg-[#fde047] text-[#0F172A] font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {copiedWhatsApp ? (
                  <>
                    <Check className="w-4 h-4" />
                    {t('quote.copiedWhatsApp')}
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    {t('quote.copyWhatsApp')}
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={items.length === 0}
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-[#334155] bg-[#0B1120] hover:border-[#FACC15] hover:text-[#FACC15] text-[#F8FAFC] font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                {t('quote.printPdf')}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

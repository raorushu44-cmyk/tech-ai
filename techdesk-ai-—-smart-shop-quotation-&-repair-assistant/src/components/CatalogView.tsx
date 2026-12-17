import React, { useMemo, useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import { CatalogItem, SHOP_CATALOG, formatINR } from '../data/catalog';
import { TranslationKey } from '../i18n/dictionary';
import { useI18n } from '../i18n/I18nContext';

interface CatalogViewProps {
  onAddCatalogItem: (catalogId: string) => void;
}

const CATEGORIES: Array<'All' | CatalogItem['category']> = [
  'All',
  'Storage',
  'Power & Battery',
  'Peripherals',
  'Networking',
  'Cables',
  'Printers',
  'Laptops',
  'Services',
];

const CATEGORY_KEY_MAP: Record<'All' | CatalogItem['category'], TranslationKey> = {
  All: 'catalog.catAll',
  Storage: 'catalog.catStorage',
  'Power & Battery': 'catalog.catPower',
  Peripherals: 'catalog.catPeripherals',
  Networking: 'catalog.catNetworking',
  Cables: 'catalog.catCables',
  Printers: 'catalog.catPrinters',
  Laptops: 'catalog.catLaptops',
  Services: 'catalog.catServices',
};

export const CatalogView: React.FC<CatalogViewProps> = ({ onAddCatalogItem }) => {
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | CatalogItem['category']>('All');
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SHOP_CATALOG.filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        (item.notes?.toLowerCase().includes(q) ?? false);
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  const handleAdd = (id: string) => {
    onAddCatalogItem(id);
    setRecentlyAddedId(id);
    setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === id ? null : prev));
    }, 1400);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#1E293B] border border-[#334155] rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[#F8FAFC]">{t('catalog.title')}</h2>
            <p className="text-sm text-[#94A3B8] mt-0.5">{t('catalog.subtitle')}</p>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('catalog.searchPlaceholder')}
              aria-label={t('catalog.searchPlaceholder')}
              className="w-full rounded-xl bg-[#0B1120] border border-[#334155] pl-9 pr-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#FACC15]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === category
                  ? 'bg-[#FACC15] text-[#0F172A]'
                  : 'bg-[#0B1120] text-[#94A3B8] border border-[#334155] hover:text-[#F8FAFC]'
              }`}
            >
              {t(CATEGORY_KEY_MAP[category])}
            </button>
          ))}
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="bg-[#1E293B] border border-[#334155] rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-[#F8FAFC]">{t('catalog.emptyTitle')}</p>
          <p className="text-xs text-[#94A3B8]">{t('catalog.emptyDesc')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const isJustAdded = recentlyAddedId === item.id;
            return (
              <div
                key={item.id}
                className="bg-[#1E293B] border border-[#334155] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#475569] transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-[#94A3B8] flex items-center gap-2">
                    <span>{t(CATEGORY_KEY_MAP[item.category])}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{item.sku}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#F8FAFC] leading-snug">
                    {item.name}
                  </h3>
                  {item.notes && <p className="text-xs text-[#94A3B8]">{item.notes}</p>}
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#334155]/70">
                  <span className="text-lg font-bold text-[#FACC15] font-mono-num">
                    {formatINR(item.unitPrice)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAdd(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isJustAdded
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'bg-[#FACC15] hover:bg-[#fde047] text-[#0F172A]'
                    }`}
                  >
                    {isJustAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        {t('catalog.addedToQuote')}
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        {t('catalog.addToQuote')}
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

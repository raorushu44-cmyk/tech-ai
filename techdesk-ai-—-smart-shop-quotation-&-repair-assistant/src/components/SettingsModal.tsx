import React, { useMemo, useState } from 'react';
import { Check, Globe, Loader2, RotateCcw, Search, Settings, X } from 'lucide-react';
import { INDIAN_LANGUAGES, TOP_LANGUAGE_CODES } from '../data/languages';
import { useI18n } from '../i18n/I18nContext';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const {
    languageCode,
    currentLanguage,
    cachedLanguageCodes,
    isTranslatingUI,
    translationError,
    selectLanguage,
    t,
  } = useI18n();

  const [searchQuery, setSearchQuery] = useState('');

  const quickLanguages = useMemo(
    () =>
      TOP_LANGUAGE_CODES.map((code) => INDIAN_LANGUAGES.find((l) => l.code === code)).filter(
        (l): l is NonNullable<typeof l> => Boolean(l)
      ),
    []
  );

  const filteredLanguages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return INDIAN_LANGUAGES;
    return INDIAN_LANGUAGES.filter(
      (lang) =>
        lang.name.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q) ||
        (lang.region?.toLowerCase().includes(q) ?? false)
    );
  }, [searchQuery]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-[#1E293B] border border-[#334155] rounded-xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#334155] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-[#0B1120] border border-[#334155] text-[#FACC15] inline-flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 id="settings-modal-title" className="text-base font-semibold text-[#F8FAFC] truncate">
                {t('settings.title')}
              </h2>
              <p className="text-xs text-[#94A3B8] truncate">{t('settings.subtitle')}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#0B1120] transition-colors shrink-0"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          {/* Section Title + Active Indicator */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#FACC15]" />
              <h3 className="text-sm font-semibold text-[#F8FAFC]">
                {t('settings.languageTitle')}
              </h3>
              <span className="text-xs text-[#94A3B8] font-mono-num">
                · {t('settings.languageCount', { count: INDIAN_LANGUAGES.length })}
              </span>
            </div>

            <div className="text-xs text-[#94A3B8]">
              {t('settings.activeLanguage')}{' '}
              <span className="text-[#FACC15] font-semibold">
                {currentLanguage.name} ({currentLanguage.nativeName})
              </span>
            </div>
          </div>

          {/* Live Translation Progress or Error */}
          {isTranslatingUI && (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-xl bg-[#0B1120] border border-[#FACC15]/50 px-4 py-3 text-xs text-[#FACC15]"
            >
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>
                {t('settings.translatingNotice', {
                  language: `${currentLanguage.name} (${currentLanguage.nativeName})`,
                })}
              </span>
            </div>
          )}

          {translationError && (
            <div
              role="alert"
              className="rounded-xl bg-red-500/10 border border-red-400/40 px-4 py-3 text-xs text-red-300"
            >
              {translationError}
            </div>
          )}

          {/* Quick-Select Top Languages */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#94A3B8] block">
              {t('settings.quickSelect')}
            </span>
            <div className="flex flex-wrap gap-2">
              {quickLanguages.map((lang) => {
                const isSelected = lang.code === languageCode;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    disabled={isTranslatingUI}
                    onClick={() => void selectLanguage(lang.code)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[#FACC15] text-[#0F172A] font-semibold'
                        : 'bg-[#0B1120] text-[#F8FAFC] border border-[#334155] hover:border-[#FACC15]/70'
                    }`}
                  >
                    <span>{lang.name}</span>
                    {lang.name !== lang.nativeName && (
                      <span className={isSelected ? 'text-[#0F172A]/80' : 'text-[#94A3B8]'}>
                        · {lang.nativeName}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('settings.searchPlaceholder')}
              aria-label={t('settings.searchPlaceholder')}
              className="w-full rounded-xl bg-[#0B1120] border border-[#334155] pl-10 pr-4 py-2.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#FACC15]"
            />
          </div>

          {/* Scrollable 121 Languages List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>{t('settings.allLanguages')}</span>
              <span className="font-mono-num">
                {filteredLanguages.length} / {INDIAN_LANGUAGES.length}
              </span>
            </div>

            <div className="rounded-xl border border-[#334155] bg-[#0B1120] divide-y divide-[#334155]/70 max-h-72 overflow-y-auto">
              {filteredLanguages.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#94A3B8]">
                  {t('settings.noResults')}
                </div>
              ) : (
                filteredLanguages.map((lang) => {
                  const isSelected = lang.code === languageCode;
                  const isCached = cachedLanguageCodes.includes(lang.code);
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      disabled={isTranslatingUI}
                      onClick={() => void selectLanguage(lang.code)}
                      className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                        isSelected
                          ? 'bg-[#FACC15]/10 text-[#FACC15]'
                          : 'hover:bg-[#1E293B]/70 text-[#F8FAFC]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium">{lang.name}</span>
                          <span className="text-xs text-[#94A3B8]">{lang.nativeName}</span>
                        </div>
                        {lang.region && (
                          <span className="text-[11px] text-[#64748B] block">{lang.region}</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        {isCached && lang.code !== 'en' && (
                          <span className="text-[11px] text-[#94A3B8]">
                            {t('settings.cachedBadge')}
                          </span>
                        )}
                        {isSelected && <Check className="w-4 h-4 text-[#FACC15]" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#334155] bg-[#0B1120]/60 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={languageCode === 'en' || isTranslatingUI}
            onClick={() => void selectLanguage('en')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] disabled:opacity-40 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('settings.resetEnglish')}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#FACC15] hover:bg-[#fde047] text-[#0F172A] text-xs font-semibold transition-colors"
          >
            {t('settings.done')}
          </button>
        </div>
      </div>
    </div>
  );
};

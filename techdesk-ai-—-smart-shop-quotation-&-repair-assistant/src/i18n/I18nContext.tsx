import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INDIAN_LANGUAGES, IndianLanguage } from '../data/languages';
import {
  EN_UI_DICTIONARY,
  HINGLISH_UI_DICTIONARY,
  TranslationKey,
  UIDictionary,
} from './dictionary';

const SELECTED_LANG_KEY = 'techdesk_selected_language_v1';
const UI_CACHE_KEY = 'techdesk_ui_translations_v1';
const TEXT_CACHE_KEY = 'techdesk_text_translations_v1';

type TranslationCacheMap = Record<string, Partial<UIDictionary>>;
type TextCacheMap = Record<string, string>;

interface I18nContextValue {
  languageCode: string;
  currentLanguage: IndianLanguage;
  cachedLanguageCodes: string[];
  isTranslatingUI: boolean;
  translationError: string | null;
  selectLanguage: (code: string) => Promise<void>;
  translateDynamicText: (text: string, overrideCode?: string) => Promise<string>;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function loadSelectedLanguage(): string {
  try {
    const saved = localStorage.getItem(SELECTED_LANG_KEY);
    if (saved && INDIAN_LANGUAGES.some((l) => l.code === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

function loadUiCache(): TranslationCacheMap {
  const base: TranslationCacheMap = {
    en: EN_UI_DICTIONARY,
    hinglish: HINGLISH_UI_DICTIONARY,
  };
  try {
    const raw = localStorage.getItem(UI_CACHE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as TranslationCacheMap;
    return {
      ...parsed,
      en: EN_UI_DICTIONARY,
      hinglish: HINGLISH_UI_DICTIONARY,
    };
  } catch {
    return base;
  }
}

function loadTextCache(): TextCacheMap {
  try {
    const raw = localStorage.getItem(TEXT_CACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as TextCacheMap;
  } catch {
    return {};
  }
}

function hasCompleteDictionary(entry?: Partial<UIDictionary>): boolean {
  if (!entry) return false;
  const requiredKeys = Object.keys(EN_UI_DICTIONARY) as TranslationKey[];
  return requiredKeys.every((k) => typeof entry[k] === 'string' && entry[k]!.length > 0);
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [languageCode, setLanguageCode] = useState<string>(loadSelectedLanguage);
  const [uiCache, setUiCache] = useState<TranslationCacheMap>(loadUiCache);
  const [textCache, setTextCache] = useState<TextCacheMap>(loadTextCache);
  const [isTranslatingUI, setIsTranslatingUI] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);

  const currentLanguage = useMemo(
    () => INDIAN_LANGUAGES.find((l) => l.code === languageCode) ?? INDIAN_LANGUAGES[0],
    [languageCode]
  );

  const cachedLanguageCodes = useMemo(() => Object.keys(uiCache), [uiCache]);

  const fetchAndCacheUiTranslation = useCallback(
    async (lang: IndianLanguage) => {
      setIsTranslatingUI(true);
      setTranslationError(null);
      try {
        const response = await fetch('/api/translate-ui', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetLanguageName: lang.name,
            targetNativeName: lang.nativeName,
            dictionary: EN_UI_DICTIONARY,
          }),
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok || !payload.translations) {
          throw new Error(payload.error || `Translation failed (${response.status})`);
        }

        setUiCache((prev) => {
          const updated = {
            ...prev,
            [lang.code]: payload.translations as Partial<UIDictionary>,
          };
          try {
            localStorage.setItem(UI_CACHE_KEY, JSON.stringify(updated));
          } catch {
            // Ignore quota errors
          }
          return updated;
        });
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Unable to reach Gemini translation service.';
        setTranslationError(message);
      } finally {
        setIsTranslatingUI(false);
      }
    },
    []
  );

  // If the user reloaded with a non-English language whose cache was cleared or incomplete, fetch it
  useEffect(() => {
    if (languageCode !== 'en' && !hasCompleteDictionary(uiCache[languageCode])) {
      void fetchAndCacheUiTranslation(currentLanguage);
    }
  }, [languageCode, uiCache, currentLanguage, fetchAndCacheUiTranslation]);

  const selectLanguage = useCallback(
    async (code: string) => {
      const target = INDIAN_LANGUAGES.find((l) => l.code === code);
      if (!target) return;

      setLanguageCode(code);
      setTranslationError(null);
      try {
        localStorage.setItem(SELECTED_LANG_KEY, code);
      } catch {
        // Ignore storage error
      }

      if (code === 'en' || hasCompleteDictionary(uiCache[code])) {
        return;
      }

      await fetchAndCacheUiTranslation(target);
    },
    [uiCache, fetchAndCacheUiTranslation]
  );

  const translateDynamicText = useCallback(
    async (text: string, overrideCode?: string): Promise<string> => {
      const code = overrideCode ?? languageCode;
      const trimmed = text.trim();
      if (!trimmed) return text;

      const cacheKey = `${code}::${trimmed}`;
      if (textCache[cacheKey]) {
        return textCache[cacheKey];
      }

      const lang = INDIAN_LANGUAGES.find((l) => l.code === code) ?? currentLanguage;
      const response = await fetch('/api/translate-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          targetLanguageName: lang.name,
          targetNativeName: lang.nativeName,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok || typeof payload.translatedText !== 'string') {
        throw new Error(payload.error || `Translation failed (${response.status})`);
      }

      const translated = payload.translatedText.trim();
      setTextCache((prev) => {
        const updated = { ...prev, [cacheKey]: translated };
        try {
          localStorage.setItem(TEXT_CACHE_KEY, JSON.stringify(updated));
        } catch {
          // Ignore quota error
        }
        return updated;
      });

      return translated;
    },
    [languageCode, currentLanguage, textCache]
  );

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>): string => {
      const activeDict = uiCache[languageCode];
      let template = activeDict?.[key] || EN_UI_DICTIONARY[key];
      if (vars) {
        for (const [varName, varVal] of Object.entries(vars)) {
          template = template.replace(new RegExp(`\\{${varName}\\}`, 'g'), String(varVal));
        }
      }
      return template;
    },
    [uiCache, languageCode]
  );

  const value: I18nContextValue = {
    languageCode,
    currentLanguage,
    cachedLanguageCodes,
    isTranslatingUI,
    translationError,
    selectLanguage,
    translateDynamicText,
    t,
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}

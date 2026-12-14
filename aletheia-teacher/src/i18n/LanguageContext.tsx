import { createContext, useContext, useState, type ReactNode } from 'react';
import {
  translateUi,
  type TranslationKey,
  type UiLanguage,
} from './translations';

const UI_LANG_STORAGE_KEY = 'aletheia-ui-language-v1';

interface LanguageContextValue {
  lang: UiLanguage;
  setLang: (next: UiLanguage) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  t: (key) => translateUi('en', key),
});

function readStoredUiLanguage(): UiLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(UI_LANG_STORAGE_KEY);
    return saved === 'af' ? 'af' : 'en';
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<UiLanguage>(() => readStoredUiLanguage());

  const setLang = (next: UiLanguage) => {
    setLangState(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(UI_LANG_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
    }
  };

  const t = (key: TranslationKey) => translateUi(lang, key);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n(): LanguageContextValue {
  return useContext(LanguageContext);
}

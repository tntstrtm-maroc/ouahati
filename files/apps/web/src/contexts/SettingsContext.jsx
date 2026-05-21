import React, { createContext, useContext, useEffect, useState } from 'react';
import { db } from '@/lib/firebaseClient';
import { doc, onSnapshot } from 'firebase/firestore';
import { useAuth } from '@/contexts/AuthContext';

import { translations } from '@/lib/translations.js';

const SettingsContext = createContext();

export const useSettings = () => useContext(SettingsContext);

export const SettingsProvider = ({ children }) => {
  const { user } = useAuth();
  const [language, setLanguage] = useState('ar');
  const [appearance, setAppearance] = useState('light');

  // Load from Local Storage initially if not logged in
  useEffect(() => {
    const localLang = localStorage.getItem('appLang');
    const localApp = localStorage.getItem('appAppearence');
    if (localLang) setLanguage(localLang);
    if (localApp) setAppearance(localApp);
  }, []);

  // Sync with Firebase User Profile
  useEffect(() => {
    if (!user?.uid) return;
    const unsub = onSnapshot(doc(db, 'user_profiles', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.language) {
          setLanguage(data.language);
          localStorage.setItem('appLang', data.language);
        }
        if (data.appearance) {
          setAppearance(data.appearance);
          localStorage.setItem('appAppearence', data.appearance);
        }
      }
    });
    return () => unsub();
  }, [user]);

  // Apply Appearance
  useEffect(() => {
    const root = document.documentElement;
    if (appearance === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [appearance]);

  // Apply Language Direction
  useEffect(() => {
    const root = document.documentElement;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    root.lang = language;
  }, [language]);

  const t = (key) => {
    const keys = key.split('.');
    let result = translations[language];
    
    for (const k of keys) {
      if (result && result[k]) {
        result = result[k];
      } else {
        // Fallback to Arabic if key missing in current language
        let fallback = translations['ar'];
        for (const fk of keys) {
          if (fallback && fallback[fk]) {
            fallback = fallback[fk];
          } else {
            fallback = null;
            break;
          }
        }
        return fallback || key;
      }
    }
    return result;
  };

  const setLanguageAndPersist = (lang) => {
    setLanguage(lang);
    localStorage.setItem('appLang', lang);
  };

  const setAppearanceAndPersist = (mode) => {
    setAppearance(mode);
    localStorage.setItem('appAppearence', mode);
  };

  return (
    <SettingsContext.Provider
      value={{
        language,
        appearance,
        setLanguage: setLanguageAndPersist,
        setAppearance: setAppearanceAndPersist,
        t,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatArabicDate } from '@/utils/formatArabicDate';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { getDir } from '@/lib/i18nUtils.js';

const fadeVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.28 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

export default function WeatherCard({ cityName, days, todayIndex, loading, error }) {
  const { t, language } = useSettings();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const hasSyncedToday = useRef(false);

  useEffect(() => {
    if (!days?.length) {
      hasSyncedToday.current = false;
      return;
    }
    if (typeof todayIndex === 'number' && todayIndex >= 0 && !hasSyncedToday.current) {
      setSelectedIndex(todayIndex);
      hasSyncedToday.current = true;
    }
  }, [todayIndex, days]);

  const weather = days?.[selectedIndex];
  const canGoPrev = days?.length > 0 && selectedIndex > 0;
  const canGoNext = days?.length > 0 && selectedIndex < days.length - 1;

  const formatDate = (date) => {
    if (language === 'ar') return formatArabicDate(date);
    const d = new Date(date);
    const locale = language === 'fr' ? 'fr-FR' : 'en-US';
    return d.toLocaleDateString(locale, { weekday: 'long', month: 'short', day: 'numeric' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="backdrop-blur-lg bg-white/60 border border-white/50 shadow-[0_8px_32px_rgba(0,0,0,0.08)] rounded-[15px] p-5 sm:p-6"
      dir={getDir(language)}
    >
      <div className="flex items-stretch justify-center gap-1 sm:gap-2 mb-3" dir="ltr">
        <button
          type="button"
          onClick={() => canGoPrev && setSelectedIndex((i) => i - 1)}
          disabled={!canGoPrev || loading}
          className="min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-full text-[var(--green-deep)] hover:bg-white/50 active:bg-white/70 disabled:opacity-35 disabled:pointer-events-none transition-colors touch-manipulation"
          aria-label={t('weather_card.prev_day')}
        >
          <ChevronLeft className="w-6 h-6" strokeWidth={2.25} />
        </button>

        <div className="flex-1 flex flex-col items-center justify-center text-center min-w-0 px-1">
          {weather && (
            <p className="text-sm sm:text-[0.95rem] font-cairo font-semibold text-gray-600 leading-snug">
              {formatDate(weather.date)}
            </p>
          )}
          {loading && !weather && (
            <p className="text-sm font-cairo text-gray-500">…</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => canGoNext && setSelectedIndex((i) => i + 1)}
          disabled={!canGoNext || loading}
          className="min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-full text-[var(--green-deep)] hover:bg-white/50 active:bg-white/70 disabled:opacity-35 disabled:pointer-events-none transition-colors touch-manipulation"
          aria-label={t('weather_card.next_day')}
        >
          <ChevronRight className="w-6 h-6" strokeWidth={2.25} />
        </button>
      </div>

      <h3 className="text-xl font-bold font-cairo text-[var(--green-deep)] mb-4 text-center">
        {t('weather_card.title_in_city')} {cityName}
      </h3>

      {loading && <p className="text-center text-[var(--green-mid)] font-cairo">{t('weather_card.loading')}</p>}
      {error && <p className="text-center text-red-600 font-cairo">{t('weather_card.error_prefix')} {error}</p>}

      <AnimatePresence mode="wait">
        {weather && !loading && (
          <motion.div
            key={selectedIndex}
            variants={fadeVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center"
          >
            <div>
              <p className="text-4xl font-bold text-[var(--green-deep)]">{weather.temperature}°C</p>
              <p className="text-sm text-gray-600 font-cairo">{t('weather_card.temperature')}</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-blue-600">{weather.humidity}%</p>
              <p className="text-sm text-gray-600 font-cairo">{t('weather_card.humidity')}</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-orange-600">{weather.windSpeed} {language === 'ar' ? 'م/ث' : 'm/s'}</p>
              <p className="text-sm text-gray-600 font-cairo">{t('weather_card.wind')}</p>
            </div>
            <div className="sm:col-span-3 mt-4">
              <p className="text-xl font-bold text-[var(--green-deep)] font-cairo">{weather.condition}</p>
              {weather.precipitation > 0 && (
                <p className="text-sm text-blue-600 mt-1 font-cairo">
                  {t('weather_card.precipitation_label')}: {weather.precipitation} {t('weather_card.mm')}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

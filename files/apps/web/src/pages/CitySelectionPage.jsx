import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { MapPin, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CITIES } from '@/constants/cities.js';
import { useCity } from '@/contexts/CityContext.jsx';
import { useSettings } from '@/contexts/SettingsContext.jsx';

const CitySelectionPage = () => {
  const { language } = useSettings();
  const navigate = useNavigate();
  const { selectedCity, updateCity } = useCity();
  const [selectedCityName, setSelectedCityName] = useState(selectedCity?.name || '');

  const handleContinue = () => {
    if (selectedCityName) {
      // البحث عن الكائن المدينة الكامل
      const cityObj = CITIES.find(c => c.name === selectedCityName);
      if (cityObj) {
        // تحديث Context بالمدينة الجديدة
        updateCity(cityObj);
        navigate('/');
      }
    }
  };

  return (
    <>
      <Helmet>
        <title>اختيار المدينة - واحتي</title>
      </Helmet>

      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 text-foreground" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-3xl shadow-xl border border-border p-8 md:p-12 max-w-2xl w-full text-center"
        >
          <div className="w-20 h-20 bg-[var(--green-pale)] rounded-full flex items-center justify-center mx-auto mb-6">
            <MapPin className="w-10 h-10 text-[var(--green-deep)]" />
          </div>

          <h1 className="text-3xl md:text-4xl font-bold font-amiri text-[var(--green-deep)] dark:text-green-400 mb-4">
            مرحباً بك في واحتي
          </h1>
          <p className="text-muted-foreground font-cairo mb-8 text-lg">
            يرجى اختيار مدينتك أو واحتك لتقديم معلومات زراعية مخصصة لمنطقتك
          </p>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-10">
            {CITIES.map((city) => (
              <motion.button
                key={city.id}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedCityName(city.name)}
                className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${selectedCityName === city.name
                    ? 'border-[var(--green-mid)] bg-[var(--green-pale)]/30 dark:bg-green-950/30 shadow-md'
                    : 'border-border bg-card hover:border-[var(--green-light)]'
                  }`}
              >
                <span className="text-3xl">{city.icon}</span>
                <span className="font-cairo font-bold text-card-foreground">{city.name}</span>
                <span className="text-xs font-cairo text-muted-foreground">{city.region}</span>
              </motion.button>
            ))}
          </div>

          <Button
            onClick={handleContinue}
            disabled={!selectedCityName}
            className="w-full md:w-auto px-12 py-6 text-lg font-cairo bg-[var(--green-mid)] hover:bg-[var(--green-deep)] text-white rounded-xl shadow-lg disabled:opacity-50"
          >
            متابعة
            <ArrowLeft className="mr-2 w-5 h-5" />
          </Button>
        </motion.div>
      </div>
    </>
  );
};

export default CitySelectionPage;
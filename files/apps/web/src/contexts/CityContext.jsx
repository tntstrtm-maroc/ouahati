import React, { createContext, useContext, useState, useEffect } from 'react';
import { DEFAULT_CITY } from '@/constants/cities';

const CityContext = createContext(null);

export const CityProvider = ({ children }) => {
  const [selectedCity, setSelectedCity] = useState(DEFAULT_CITY);
  const [loading, setLoading] = useState(true);

  // تحميل المدينة المحفوظة عند بدء التطبيق
  useEffect(() => {
    const loadCity = () => {
      try {
        const stored = localStorage.getItem('selectedCity');
        if (stored) {
          const parsedCity = JSON.parse(stored);
          setSelectedCity(parsedCity);
        }
      } catch (error) {
        console.error('خطأ في قراءة المدينة المحفوظة:', error);
        setSelectedCity(DEFAULT_CITY);
      } finally {
        setLoading(false);
      }
    };

    loadCity();
  }, []);

  // تحديث المدينة وحفظها في localStorage
  const updateCity = (city) => {
    if (city && city.name) {
      setSelectedCity(city);
      localStorage.setItem('selectedCity', JSON.stringify(city));
      
      // إرسال حدث مخصص للمكونات الأخرى
      window.dispatchEvent(new CustomEvent('cityChanged', { detail: city }));
    }
  };

  // إعادة تعيين المدينة إلى الافتراضية
  const resetCity = () => {
    setSelectedCity(DEFAULT_CITY);
    localStorage.removeItem('selectedCity');
  };

  const value = {
    selectedCity,
    updateCity,
    resetCity,
    loading,
  };

  return (
    <CityContext.Provider value={value}>
      {children}
    </CityContext.Provider>
  );
};

export const useCity = () => {
  const context = useContext(CityContext);
  if (!context) {
    throw new Error('useCity يجب أن يُستخدم داخل CityProvider');
  }
  return context;
};

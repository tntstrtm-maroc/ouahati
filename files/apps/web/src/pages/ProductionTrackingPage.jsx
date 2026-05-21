import React from 'react';
import { Helmet } from 'react-helmet';
import Header from '@/components/Header.jsx';
import ProductionTracking from '@/components/ProductionTracking.jsx';
import { BarChart3 } from 'lucide-react';
import { useSettings } from '@/contexts/SettingsContext.jsx';

const ProductionTrackingPage = () => {
  const { language } = useSettings();
  return (
    <>
      <Helmet>
        <title>تتبع الإنتاج - واحتي</title>
        <meta name="description" content="تتبع إنتاجك الزراعي وإيراداتك بسهولة في منصة واحتي" />
      </Helmet>

      <div className="min-h-screen bg-background text-foreground" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <Header />

        <main className="container mx-auto px-4 py-8">
          <div className="mb-8 text-center md:text-right">
            <h1 className="text-3xl md:text-4xl font-bold font-amiri text-[var(--green-deep)] dark:text-green-400 mb-2 flex items-center gap-3 justify-center md:justify-end">
              <BarChart3 className="w-8 h-8 text-[var(--gold)] dark:text-yellow-500" />
              تتبع الإنتاج
            </h1>
            <p className="font-cairo text-muted-foreground">
              سجّل وتابع إنتاجك الزراعي وإيراداتك بدقة
            </p>
          </div>

          <ProductionTracking />
        </main>
      </div>
    </>
  );
};

export default ProductionTrackingPage;

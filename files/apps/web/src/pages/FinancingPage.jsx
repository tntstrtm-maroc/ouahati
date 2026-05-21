import React from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { ExternalLink, CheckCircle, Calendar, FileText, Banknote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Header from '@/components/Header.jsx';
import { useSettings } from '@/contexts/SettingsContext.jsx';

const FinancingPage = () => {
  const { t, language } = useSettings();
  
  const programs = [
    {
      id: 'youth',
      link: 'https://www.agriculture.gov.ma/',
    },
    {
      id: 'oasis',
      link: 'https://www.draea.gov.ma/',
    },
    {
      id: 'irrigation',
      link: 'https://www.draea.gov.ma/',
    },
    {
      id: 'marketing',
      link: 'https://www.agriculture.gov.ma/',
    },
  ].map(p => ({
    ...p,
    name: t(`financing.programs.${p.id}.name`),
    type: t(`financing.programs.${p.id}.type`),
    description: t(`financing.programs.${p.id}.description`),
    conditions: t(`financing.programs.${p.id}.conditions`) || [],
    documents: t(`financing.programs.${p.id}.documents`) || [],
    deadline: t(`financing.programs.${p.id}.deadline`),
    amount: t(`financing.programs.${p.id}.amount`),
  }));

  return (
    <>
      <Helmet>
        <title>{t('financing.title')} - {t('common.app_name')}</title>
        <meta name="description" content={t('financing.subtitle')} />
      </Helmet>

      <div className="min-h-screen bg-background pb-20 md:pb-0" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <Header />

        <main className="container mx-auto px-4 py-8 md:py-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center md:text-right mb-10 md:mb-16"
          >
            <div className="inline-flex items-center justify-center p-3 bg-[var(--gold)]/10 rounded-full mb-4">
              <Banknote className="w-8 h-8 text-[var(--gold)]" />
            </div>
            <h1 className="text-3xl md:text-5xl font-bold font-amiri text-[var(--green-deep)] dark:text-green-400 mb-4">
              {t('financing.title')}
            </h1>
            <p className="text-base md:text-xl font-cairo text-muted-foreground max-w-2xl mx-auto md:mx-0">
              {t('financing.subtitle')}
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
            {programs.map((program, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-card rounded-2xl shadow-sm border border-border hover:shadow-md transition-all overflow-hidden flex flex-col group text-right"
              >
                <div className="p-5 md:p-8 flex-grow">
                  <div className="flex items-start justify-between mb-4">
                    <h3 className="text-xl md:text-2xl font-bold font-cairo text-[var(--green-deep)] dark:text-green-400 group-hover:text-[var(--green-mid)] transition-colors">
                      {program.name}
                    </h3>
                    <span className="px-3 py-1 bg-[var(--gold)]/10 text-[var(--gold)] dark:text-yellow-500 text-xs md:text-sm font-cairo font-bold rounded-full whitespace-nowrap">
                      {program.type}
                    </span>
                  </div>

                  <p className="font-cairo text-muted-foreground mb-6 text-sm md:text-base leading-relaxed">
                    {program.description}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div>
                      <h4 className="font-cairo font-bold text-[var(--green-mid)] mb-3 flex items-center gap-2 text-sm md:text-base">
                        <CheckCircle className="w-4 h-4" />
                        {t('financing.conditions')}:
                      </h4>
                      <ul className="space-y-2">
                        {program.conditions.map((condition, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-[var(--gold)] dark:text-yellow-500 mt-1 text-xs">•</span>
                            <span className="font-cairo text-xs md:text-sm text-foreground">
                              {condition}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    <div>
                      <h4 className="font-cairo font-bold text-[var(--green-mid)] mb-3 flex items-center gap-2 text-sm md:text-base">
                        <FileText className="w-4 h-4" />
                        {t('financing.documents')}:
                      </h4>
                      <ul className="space-y-2">
                        {program.documents.map((doc, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-[var(--gold)] dark:text-yellow-500 mt-1 text-xs">•</span>
                            <span className="font-cairo text-xs md:text-sm text-foreground">
                              {doc}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 text-xs md:text-sm font-cairo text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30 p-3 rounded-xl border border-orange-100 dark:border-orange-900/50">
                    <Calendar className="w-4 h-4 shrink-0" />
                    <span className="font-bold">{t('financing.deadline')}:</span> {program.deadline}
                  </div>
                </div>

                <div className="bg-muted p-5 md:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border">
                  <div className="text-center sm:text-right w-full sm:w-auto">
                    <p className="text-xs font-cairo text-muted-foreground mb-1">{t('financing.available_amount')}</p>
                    <p className="text-lg md:text-xl font-bold font-cairo text-[var(--green-deep)] dark:text-green-400">
                      {program.amount}
                    </p>
                  </div>
                  <Button
                    onClick={() => window.open(program.link, '_blank')}
                    className="w-full sm:w-auto bg-[var(--green-mid)] hover:bg-[var(--green-deep)] text-white font-cairo rounded-xl"
                  >
                    {t('financing.apply_now')}
                    <ExternalLink className="mr-2 h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        </main>
      </div>
    </>
  );
};

export default FinancingPage;
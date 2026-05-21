import React from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, CheckCircle, Calendar, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { getDir, textAlignStart, isRtl } from '@/lib/i18nUtils.js';

const PROGRAM_IDS = ['youth', 'oasis', 'irrigation', 'marketing'];

const FinancingSection = () => {
  const { t, language } = useSettings();
  const align = textAlignStart(language);
  const dir = getDir(language);
  const rtl = isRtl(language);

  const programs = PROGRAM_IDS.map((id) => ({
    id,
    link: id === 'youth' || id === 'marketing' ? 'https://www.agriculture.gov.ma/' : 'https://www.draea.gov.ma/',
    name: t(`financing.programs.${id}.name`),
    type: t(`financing.programs.${id}.type`),
    description: t(`financing.programs.${id}.description`),
    conditions: translationsSafeArray(t, `financing.programs.${id}.conditions`),
    documents: translationsSafeArray(t, `financing.programs.${id}.documents`),
    deadline: t(`financing.programs.${id}.deadline`),
    amount: t(`financing.programs.${id}.amount`),
  }));

  return (
    <section id="financing" className="py-12 bg-white" dir={dir}>
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold font-amiri text-[var(--green-deep)] mb-3">
            💰 {t('financing.title')}
          </h2>
          <p className="text-lg font-cairo text-gray-600">
            {t('financing.subtitle')}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {programs.map((program, index) => (
            <motion.div
              key={program.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="bg-gradient-to-br from-white to-[var(--sand)] rounded-xl shadow-lg border-t-4 border-[var(--gold)] hover:shadow-xl transition-shadow overflow-hidden flex flex-col"
            >
              <div className="p-6 flex-grow">
                <div className="flex items-start justify-between mb-4 gap-2">
                  <h3 className={`text-2xl font-bold font-cairo text-[var(--green-deep)] ${align}`}>
                    {program.name}
                  </h3>
                  <span className="px-3 py-1 bg-[var(--gold)] text-white text-sm font-cairo rounded-full whitespace-nowrap">
                    {program.type}
                  </span>
                </div>

                <p className={`font-cairo text-gray-700 mb-6 text-lg ${align}`}>{program.description}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <h4 className={`font-cairo font-bold text-[var(--green-mid)] mb-3 flex items-center gap-2 ${align}`}>
                      <CheckCircle className="w-5 h-5" />
                      {t('financing.conditions')}:
                    </h4>
                    <ul className="space-y-2">
                      {program.conditions.map((condition, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-[var(--gold)] mt-1">•</span>
                          <span className={`font-cairo text-sm text-gray-700 ${align}`}>{condition}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className={`font-cairo font-bold text-[var(--green-mid)] mb-3 flex items-center gap-2 ${align}`}>
                      <FileText className="w-5 h-5" />
                      {t('financing.documents')}:
                    </h4>
                    <ul className="space-y-2">
                      {program.documents.map((doc, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-[var(--gold)] mt-1">•</span>
                          <span className={`font-cairo text-sm text-gray-700 ${align}`}>{doc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className={`flex items-center gap-2 text-sm font-cairo text-orange-600 bg-orange-50 p-3 rounded-lg mb-4 ${align}`}>
                  <Calendar className="w-4 h-4 shrink-0" />
                  <span className="font-bold">{t('financing.deadline')}:</span> {program.deadline}
                </div>
              </div>

              <div className="bg-[var(--green-deep)] p-4 flex items-center justify-between mt-auto gap-4">
                <div className={align}>
                  <p className="text-sm font-cairo text-white/80">{t('financing.available_amount')}</p>
                  <p className="text-xl font-bold font-cairo text-[var(--gold-light)]">{program.amount}</p>
                </div>
                <Button
                  onClick={() => window.open(program.link, '_blank')}
                  className="bg-[var(--gold)] hover:bg-[var(--gold-light)] text-white font-cairo text-lg px-6 shrink-0"
                >
                  {t('financing.apply_now')}
                  <ExternalLink className={`h-5 w-5 ${rtl ? 'mr-2' : 'ml-2'}`} />
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

function translationsSafeArray(t, key) {
  const val = t(key);
  return Array.isArray(val) ? val : [];
}

export default FinancingSection;

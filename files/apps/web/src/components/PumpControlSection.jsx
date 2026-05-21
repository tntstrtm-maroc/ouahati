import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Power, Clock, Settings, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { usePumpLogs } from '@/hooks/usePumpLogs.js';
import { db } from '@/lib/firebaseClient';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { useSettings } from '@/contexts/SettingsContext.jsx';
import { getDir, textAlignStart } from '@/lib/i18nUtils.js';

const timeLocale = { ar: 'ar-MA', en: 'en-US', fr: 'fr-FR' };

const PumpControlSection = ({ currentWaterLevel }) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { t, language } = useSettings();
  const { logs, loading: logsLoading, refetch: refetchLogs } = usePumpLogs();
  const align = textAlignStart(language);
  const dir = getDir(language);

  const [isPumpOn, setIsPumpOn] = useState(false);
  const [isAutoMode, setIsAutoMode] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAutoMode && isPumpOn && currentWaterLevel >= 100) {
      handlePumpToggle(false, 'auto_stop');
      toast({
        title: `🛑 ${t('pump_control.auto_stop')}`,
        description: t('pump_control.auto_stop_desc'),
      });
    }
  }, [currentWaterLevel, isAutoMode, isPumpOn]);

  const handlePumpToggle = async (newState, reason = 'manual') => {
    try {
      setLoading(true);
      await new Promise(resolve => setTimeout(resolve, 1000));

      await addDoc(collection(db, 'pump_logs'), {
        action: newState ? 'start' : 'stop',
        mode: isAutoMode ? 'auto' : 'manual',
        reason: reason,
        timestamp: serverTimestamp()
      });

      setIsPumpOn(newState);
      refetchLogs();

      toast({
        title: newState ? `✅ ${t('pump_control.pump_started')}` : `🛑 ${t('pump_control.pump_stopped')}`,
        description: `${t('pump_control.mode_label')}: ${isAutoMode ? t('pump_control.mode_auto') : t('pump_control.mode_manual')}`,
      });
    } catch (error) {
      toast({
        title: t('common.error'),
        description: t('pump_control.pump_error'),
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleAutoMode = (checked) => {
    setIsAutoMode(checked);
    toast({
      title: checked ? `🤖 ${t('pump_control.auto_enabled')}` : `✋ ${t('pump_control.manual_enabled')}`,
      description: checked ? t('pump_control.auto_enabled_desc') : t('pump_control.manual_enabled_desc'),
    });
  };

  const locale = timeLocale[language] || 'en-US';

  return (
    <div className="bg-white rounded-xl shadow-lg p-6" dir={dir}>
      <div className="flex items-center justify-between mb-6">
        <h3 className={`text-2xl font-bold font-cairo text-[var(--green-deep)] flex items-center gap-2 ${align}`}>
          <Settings className="w-6 h-6" />
          {t('pump_control.title')}
        </h3>
        <div className="flex items-center gap-2">
          <Label htmlFor="auto-mode" className="font-cairo text-sm text-gray-600">
            {t('pump_control.auto_mode')}
          </Label>
          <Switch
            id="auto-mode"
            checked={isAutoMode}
            onCheckedChange={toggleAutoMode}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="flex flex-col items-center justify-center p-8 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handlePumpToggle(!isPumpOn)}
            disabled={loading || (isAutoMode && currentWaterLevel >= 100)}
            className={`w-32 h-32 rounded-full flex flex-col items-center justify-center gap-2 shadow-xl transition-colors ${
              isPumpOn
                ? 'bg-red-500 hover:bg-red-600 text-white'
                : 'bg-[var(--green-mid)] hover:bg-[var(--green-deep)] text-white'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <Power className="w-10 h-10" />
            <span className="font-cairo font-bold text-lg">
              {isPumpOn ? t('pump_control.off') : t('pump_control.on')}
            </span>
          </motion.button>

          {isAutoMode && currentWaterLevel >= 100 && (
            <p className={`mt-4 text-sm font-cairo text-orange-600 flex items-center gap-1 ${align}`}>
              <AlertCircle className="w-4 h-4" />
              {t('pump_control.tank_full')}
            </p>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <h4 className={`font-cairo font-bold text-gray-800 mb-3 flex items-center gap-2 ${align}`}>
              <Clock className="w-5 h-5 text-[var(--green-mid)]" />
              {t('pump_control.schedule_title')}
            </h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 bg-[var(--sand)] rounded-lg">
                <span className="font-cairo">{t('pump_control.morning')}</span>
                <Switch defaultChecked disabled={!isAutoMode} />
              </div>
              <div className="flex items-center justify-between p-3 bg-[var(--sand)] rounded-lg">
                <span className="font-cairo">{t('pump_control.evening')}</span>
                <Switch defaultChecked disabled={!isAutoMode} />
              </div>
            </div>
          </div>

          <div>
            <h4 className={`font-cairo font-bold text-gray-800 mb-3 ${align}`}>{t('pump_control.recent_logs')}</h4>
            <div className="bg-gray-50 rounded-lg p-3 h-40 overflow-y-auto space-y-2">
              {logsLoading ? (
                <p className="text-center text-gray-500 font-cairo text-sm py-4">{t('common.loading')}</p>
              ) : logs.length === 0 ? (
                <p className="text-center text-gray-500 font-cairo text-sm py-4">{t('production_tracking.no_records')}</p>
              ) : (
                logs.slice(0, 5).map((log) => (
                  <div key={log.id} className="flex items-center justify-between text-sm font-cairo border-b border-gray-200 pb-2 last:border-0">
                    <div className="flex items-center gap-2">
                      {log.action === 'start' ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                      ) : (
                        <Power className="w-4 h-4 text-red-500" />
                      )}
                      <span className={log.action === 'start' ? 'text-green-700' : 'text-red-700'}>
                        {log.action === 'start' ? t('pump_control.action_start') : t('pump_control.action_stop')}
                      </span>
                      <span className="text-gray-500 text-xs">
                        ({log.mode === 'auto' ? t('pump_control.mode_auto') : t('pump_control.mode_manual')})
                      </span>
                    </div>
                    <span className="text-gray-500" dir="ltr">
                      {log.timestamp?.toDate ? new Date(log.timestamp.toDate()).toLocaleTimeString(locale) : ''}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PumpControlSection;

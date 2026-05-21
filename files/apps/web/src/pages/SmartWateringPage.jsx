import React, { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { Droplets, Power, Thermometer, RefreshCw, Waves, AlertCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import Header from '@/components/Header.jsx';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { db } from '@/lib/firebaseClient';
import { doc, getDoc } from 'firebase/firestore';
import useWeather from '@/hooks/useWeather';
import { DEFAULT_CITY } from '@/constants/cities';
import { Button } from '@/components/ui/button';
import { useSettings } from '@/contexts/SettingsContext.jsx';

const SmartWateringPage = () => {
  const { t, language } = useSettings();
  const { user } = useAuth();
  const { days, todayIndex, loading: weatherLoading, error: weatherError } = useWeather(DEFAULT_CITY);
  
  const getWeatherRecommendation = () => {
    if (weatherLoading) return t('smart_irrigation.loading_weather');
    if (weatherError || !days || todayIndex < 0) return t('smart_irrigation.error_weather');

    const today = days[todayIndex];
    const tomorrow = days[todayIndex + 1];
    const yesterday = todayIndex > 0 ? days[todayIndex - 1] : null;

    // حالة الأمطار الغزيرة اليوم
    if (today.precipitation > 5) {
      return t('smart_irrigation.rain_heavy');
    }

    // حالة الأمطار الخفيفة اليوم
    if (today.precipitation > 0) {
      return t('smart_irrigation.rain_light');
    }

    // حالة توقع أمطار غداً
    if (tomorrow && tomorrow.precipitation > 3) {
      return t('smart_irrigation.rain_tomorrow');
    }

    // أمطار البارحة
    if (yesterday && yesterday.precipitation > 10) {
        return t('smart_irrigation.rain_yesterday');
    }

    // الحرارة والجفاف
    if (today.temperature > 35 && today.humidity < 30) {
      return t('smart_irrigation.weather_hot');
    }

    // الحرارة المرتفعة
    if (today.temperature > 32) {
      return t('smart_irrigation.weather_warm');
    }

    // الرياح القوية الجافة
    if (today.windSpeed > 25 && today.humidity < 40) {
        return t('smart_irrigation.weather_windy');
    }

    // حالة الطقس المعتدل
    return t('smart_irrigation.weather_stable');
  };
  
  // حالات البيانات (Real-time States)
  const [isConnected, setIsConnected] = useState(false);
  const [data, setData] = useState({ temp: "--", humidity: "--", moisture: 0 });
  const [history, setHistory] = useState([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [parcels, setParcels] = useState([]);
  const [selectedParcelId, setSelectedParcelId] = useState(null);

  // مراجع التحكم (Refs) - ضرورية لمنع أخطاء المنفذ المفتوح
  const portRef = useRef(null);
  const readerRef = useRef(null);
  const writerRef = useRef(null);

  // Auto/Manual Mode State
  const [isAutoMode, setIsAutoMode] = useState(true);
  const autoModeRef = useRef(isAutoMode);
  useEffect(() => { autoModeRef.current = isAutoMode; }, [isAutoMode]);

  // Pump State
  const [pumpStatus, setPumpStatus] = useState("OFF");
  const pumpStatusRef = useRef(pumpStatus);

  const [wateringMsg, setWateringMsg] = useState(t('smart_irrigation.waiting_data'));

  // 1. دالة الاتصال الرئيسية
  const connectSerial = async () => {
    if (isConnected) {
      await disconnectSerial();
      return;
    }

    try {
      // طلب المنفذ من المتصفح
      const port = await navigator.serial.requestPort();
      await port.open({ baudRate: 9600 });
      portRef.current = port;

      // إعداد القارئ بنظام السلسلة النصية
      const textDecoder = new TextDecoderStream();
      port.readable.pipeTo(textDecoder.writable);
      const reader = textDecoder.readable.getReader();
      readerRef.current = reader;

      // إعداد الكاتب للمنفذ السيريال (Bypass locking issues via Encoder)
      const textEncoder = new TextEncoderStream();
      textEncoder.readable.pipeTo(port.writable);
      const writer = textEncoder.writable.getWriter();
      writerRef.current = writer;

      setIsConnected(true);
      console.log("تم الاتصال بنجاح! جاري مراقبة البيانات...");

      let accumulator = ""; // لتجميع أجزاء البيانات الواصلة

      // حلقة القراءة المستمرة
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        if (value) {
          accumulator += value;

          // معالجة البيانات فقط عند اكتمال السطر (وجود \n)
          if (accumulator.includes('\n')) {
            const lines = accumulator.split('\n');
            // اترك الجزء غير المكتمل للمرة القادمة
            accumulator = lines.pop(); 

            // معالجة كل سطر مكتمل وصل من الأردوينو
            lines.forEach(line => {
              const cleanLine = line.trim();
              if (cleanLine.length > 0) {
                console.log("البيانات المستلمة:", cleanLine);
                processIncomingData(cleanLine);
              }
            });
          }
        }
      }
    } catch (error) {
      console.error("خطأ في الاتصال:", error);
      setIsConnected(false);
      alert("فشل الاتصال: تأكد من إغلاق أي برنامج آخر يستخدم الأردوينو (مثل Serial Monitor)");
    }
  };

  // 2. دالة قطع الاتصال الآمن
  const disconnectSerial = async () => {
    try {
      if (readerRef.current) {
        await readerRef.current.cancel();
        readerRef.current = null;
      }
      if (writerRef.current) {
        await writerRef.current.close();
        writerRef.current = null;
      }
      if (portRef.current) {
        await portRef.current.close();
        portRef.current = null;
      }
      setIsConnected(false);
      console.log("تم قطع الاتصال.");
    } catch (err) {
      console.error("خطأ أثناء الإغلاق:", err);
    }
  };

  const sendCommand = async (cmd) => {
    if (writerRef.current) {
      try {
        await writerRef.current.write(cmd + "\n");
        console.log("Sent command:", cmd);
      } catch (err) {
        console.error("خطأ في إرسال الأمر:", err);
      }
    }
  };

  const smartParcels = parcels.filter(p => p.isSmartIrrigation);
  useEffect(() => {
    if (smartParcels.length > 0) {
      if (!selectedParcelId || !smartParcels.find(p => p.id === selectedParcelId)) {
        setSelectedParcelId(smartParcels[0].id);
      }
    }
  }, [smartParcels, selectedParcelId]);

  const activeParcel = smartParcels.find(p => p.id === selectedParcelId) || smartParcels[0];

  // 3. معالجة النص وتحويله لأرقام وعرضها
  const processIncomingData = (line) => {
    const parts = line.split(',');
    if (parts.length === 3) {
      const t = parts[0];
      const h = parts[1];
      const mRaw = parseInt(parts[2]);

      // تحويل قيمة الحساس (0-1024) لنسبة مئوية (100% رطب - 0% جاف)
      const mPercent = Math.round(100 - (mRaw / 1024 * 100));

      setData({ temp: t, humidity: h, moisture: mPercent });

      // تطبيق منطق الري
      if (autoModeRef.current) {
        if (mPercent < 35 && pumpStatusRef.current === 'OFF') {
          sendCommand("PUMP_ON");
          pumpStatusRef.current = "ON";
          setPumpStatus("ON");
          setWateringMsg(t('smart_irrigation.should_water_now'));
        } else if (mPercent >= 45 && pumpStatusRef.current === 'ON') {
          sendCommand("PUMP_OFF");
          pumpStatusRef.current = "OFF";
          setPumpStatus("OFF");
          setWateringMsg(t('smart_irrigation.water_success'));
        } else if (pumpStatusRef.current === 'OFF' && mPercent >= 35) {
          setWateringMsg(t('smart_irrigation.soil_moist_auto'));
        }
      } else {
        // الوضع اليدوي
        if (mPercent < 35 && pumpStatusRef.current === 'OFF') {
          setWateringMsg(t('smart_irrigation.waiting_for_pump'));
        } else if (mPercent >= 45 && pumpStatusRef.current === 'ON') {
          setWateringMsg(t('smart_irrigation.stopping_pump'));
        } else if (pumpStatusRef.current === 'ON') {
          setWateringMsg(t('smart_irrigation.watering_manual'));
        } else {
          setWateringMsg(t('smart_irrigation.soil_moist_manual'));
        }
      }

      // تحديث الرسم البياني (آخر 20 قراءة)
      setHistory(prev => [
        ...prev.slice(-19),
        {
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          moisture: mPercent
        }
      ]);
    }
  };

  // جلب البيانات الأساسية من الفايربيس عند التشغيل
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user?.uid) return;
      try {
        const refDoc = doc(db, 'user_profiles', user.uid);
        const snap = await getDoc(refDoc);
        if (snap.exists()) setParcels(snap.data().parcels || []);
      } finally {
        setLoadingProfile(false);
      }
    };
    fetchProfile();
    return () => disconnectSerial(); // إغلاق المنفذ عند مغادرة الصفحة
  }, [user?.uid]);

  return (
    <>
      <Helmet><title>{t('smart_irrigation.title')} | واحتي</title></Helmet>
      <div className="min-h-screen bg-background font-cairo text-right text-foreground" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <Header />
        
        <main className="container mx-auto px-4 py-12 max-w-5xl">
          
          {/* Header & Connection Button */}
          <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-6 bg-card p-8 rounded-3xl shadow-sm border border-border">
            <div>
              <h1 className="text-4xl font-black font-amiri text-[var(--green-deep)] dark:text-green-400">{t('smart_irrigation.title')}</h1>
              <div className="flex items-center gap-2 mt-2">
                <span className={`h-3 w-3 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></span>
                <p className="text-muted-foreground text-sm">
                  {isConnected ? t('smart_irrigation.connected') : t('smart_irrigation.disconnected')}
                </p>
              </div>
            </div>
            {activeParcel && (
              <Button 
                onClick={connectSerial}
                className={`px-10 py-7 rounded-2xl text-xl font-bold shadow-xl transition-transform hover:scale-105 ${
                  isConnected ? 'bg-red-500 hover:bg-red-600' : 'bg-[#4A7856] hover:bg-[#2D5A27]'
                } text-white`}
              >
                {isConnected ? <RefreshCw className="ml-3 animate-spin" /> : <Power className="ml-3" />}
                {isConnected ? t('smart_irrigation.stop_link') : t('smart_irrigation.start_link')}
              </Button>
            )}
          </div>

          {!activeParcel ? (
            <div className="bg-orange-50 border border-orange-200 text-orange-800 p-8 rounded-2xl mb-10 text-center shadow-sm">
              <AlertCircle className="w-16 h-16 mx-auto mb-4 text-orange-400" />
              <h2 className="text-2xl font-bold font-amiri mb-2">{t('smart_irrigation.no_parcels_title')}</h2>
              <p className="font-cairo text-lg text-orange-700 max-w-lg mx-auto">
                {t('smart_irrigation.no_parcels_desc')}
              </p>
            </div>
          ) : (
            <>
              {/* Parcel Switcher Tabs */}
              {smartParcels.length > 1 && (
                <div className="flex items-center gap-3 mb-6 overflow-x-auto pb-2 px-1 scrollbar-hide">
                  <span className="font-bold text-foreground whitespace-nowrap">{t('smart_irrigation.selected_parcel')}:</span>
                  {smartParcels.map(parcel => (
                    <button
                      key={parcel.id}
                      onClick={() => setSelectedParcelId(parcel.id)}
                      className={`px-4 py-2 rounded-xl font-bold text-sm transition-all whitespace-nowrap ${
                        selectedParcelId === parcel.id 
                          ? 'bg-[var(--green-mid)] text-white shadow-md transform scale-105' 
                          : 'bg-card text-muted-foreground border border-border hover:bg-muted'
                      }`}
                    >
                      {t('smart_irrigation.parcel_number')} #{parcel.number} ({parcel.crop})
                    </button>
                  ))}
                </div>
              )}

              {/* Parcel Info & Controls */}
              <div className="bg-[var(--green-pale)]/30 dark:bg-green-950 border border-[var(--green-pale)] dark:border-green-800 p-6 rounded-2xl mb-10 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6">
                <div>
                  <h3 className="text-2xl font-bold font-amiri text-[var(--green-deep)] dark:text-green-400">{t('smart_irrigation.parcel_number')} {activeParcel.number} ({activeParcel.crop})</h3>
                  <p className="font-cairo text-sm text-foreground mt-1">{t('smart_irrigation.weather_recommendation')}: <span className="font-bold text-[var(--green-deep)] dark:text-green-400">{getWeatherRecommendation()}</span></p>
                  
                  <div className="mt-4 flex items-center gap-3 bg-card p-3 rounded-xl border border-border shadow-sm max-w-md">
                    <div className="flex-1">
                      <p className="font-cairo text-sm font-bold text-card-foreground">{t('smart_irrigation.watering_status')}: {pumpStatus === 'ON' ? t('smart_irrigation.pump_running') : t('smart_irrigation.pump_stopped')}</p>
                      <p className="font-cairo text-xs text-muted-foreground mt-1">{wateringMsg}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 min-w-[200px]">
                  <div className="flex bg-card rounded-lg p-1 border border-border shadow-inner">
                    <button 
                      onClick={() => setIsAutoMode(true)}
                      className={`flex-1 py-2 rounded-md font-cairo font-bold text-sm transition-colors ${isAutoMode ? 'bg-[#4A7856] text-white shadow' : 'text-muted-foreground hover:bg-muted'}`}
                    >
                      {t('smart_irrigation.auto_mode')}
                    </button>
                    <button 
                      onClick={() => setIsAutoMode(false)}
                      className={`flex-1 py-2 rounded-md font-cairo font-bold text-sm transition-colors ${!isAutoMode ? 'bg-orange-500 text-white shadow' : 'text-muted-foreground hover:bg-muted'}`}
                    >
                      {t('smart_irrigation.manual_mode')}
                    </button>
                  </div>

                  {!isAutoMode && (
                    <div className="flex gap-2">
                      <Button 
                        onClick={() => { sendCommand("PUMP_ON"); pumpStatusRef.current = "ON"; setPumpStatus("ON"); }}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 font-cairo"
                      >
                        {t('smart_irrigation.pump_on')}
                      </Button>
                      <Button 
                        onClick={() => { sendCommand("PUMP_OFF"); pumpStatusRef.current = "OFF"; setPumpStatus("OFF"); }}
                        className="flex-1 bg-red-600 hover:bg-red-700 font-cairo"
                      >
                        {t('smart_irrigation.pump_off')}
                      </Button>
                    </div>
                  )}
                </div>
              </div>

          {/* Real-time Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            <div className="bg-card p-8 rounded-[2rem] shadow-lg border-b-8 border-orange-400">
              <Thermometer className="text-orange-500 mb-4" size={40} />
              <h3 className="text-muted-foreground font-bold">{t('smart_irrigation.temperature')}</h3>
              <p className="text-5xl font-black text-card-foreground">{data.temp}°C</p>
            </div>

            <div className="bg-card p-8 rounded-[2rem] shadow-lg border-b-8 border-blue-400">
              <Droplets className="text-blue-500 mb-4" size={40} />
              <h3 className="text-muted-foreground font-bold">{t('smart_irrigation.humidity')}</h3>
              <p className="text-5xl font-black text-card-foreground">{data.humidity}%</p>
            </div>

            <div className={`p-8 rounded-[2rem] shadow-lg border-b-8 border-green-500 ${data.moisture < 35 ? 'bg-red-50 dark:bg-red-950/50' : 'bg-card'}`}>
              <Waves className="text-green-600 mb-4" size={40} />
              <h3 className="text-muted-foreground font-bold">{t('smart_irrigation.soil_moisture')}</h3>
              <p className={`text-4xl font-black ${data.moisture < 35 ? 'text-red-600 dark:text-red-400' : 'text-card-foreground'}`}>
                {data.moisture}%
              </p>
            </div>
          </div>

          {/* Central Gauge */}
          <div className="relative mx-auto mb-20 w-72 h-72 md:w-96 md:h-96">
            <div className="absolute inset-0 rounded-full border-[15px] border-border shadow-inner" />
            <div
              className="absolute inset-0 rounded-full transition-all duration-500"
              style={{
                background: `conic-gradient(#3b82f6 ${data.moisture * 3.6}deg, #e5e7eb 0deg)`,
                clipPath: 'circle(50% at 50% 50%)'
              }}
            />
            <div className="absolute inset-8 rounded-full bg-card flex flex-col items-center justify-center shadow-lg">
              <div className="text-7xl md:text-9xl font-black text-card-foreground leading-none">{data.moisture}</div>
              <div className="text-xl md:text-2xl font-bold text-muted-foreground">%</div>
            </div>
          </div>

          {/* Chart Section */}
          <div className="bg-card rounded-[2.5rem] shadow-2xl p-8 border border-border h-[450px]">
            <h3 className="text-2xl font-bold font-amiri mb-6 text-center text-card-foreground">{t('smart_irrigation.realtime_analysis')}</h3>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="time" hide />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="moisture" 
                  stroke="#3b82f6" 
                  strokeWidth={5} 
                  dot={false} 
                  isAnimationActive={false} 
                />
              </LineChart>
          </ResponsiveContainer>
          </div>
            </>
          )}
        </main>
      </div>
    </>
  );
};

export default SmartWateringPage;
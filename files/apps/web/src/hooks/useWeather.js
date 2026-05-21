import { useState, useEffect, useCallback } from 'react';
import { DEFAULT_CITY } from '@/constants/cities';

export default function useWeather(selectedCity = DEFAULT_CITY) {
  const [days, setDays] = useState(null);
  const [todayIndex, setTodayIndex] = useState(-1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const timezone = 'Africa/Casablanca';

  const fetchWeather = useCallback(async () => {
    try {
      setLoading(true);
      const { lat, lon } = selectedCity;
      const params = new URLSearchParams({
        latitude: String(lat),
        longitude: String(lon),
        timezone,
        daily: [
          'temperature_2m_max',
          'temperature_2m_min',
          'relative_humidity_2m_mean',
          'relative_humidity_2m_max',
          'relative_humidity_2m_min',
          'wind_speed_10m_max',
          'precipitation_sum',
          'weather_code',
        ].join(','),
        past_days: '7',
        forecast_days: '7',
      });

      const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('مشكلة في جلب الطقس');

      const data = await res.json();
      const d = data.daily;
      if (!d?.time?.length) throw new Error('لا توجد بيانات طقس');

      const todayStr = getTodayInTimezone(timezone);
      const idxToday = d.time.findIndex((t) => t === todayStr);
      setTodayIndex(idxToday >= 0 ? idxToday : d.time.length > 7 ? 7 : 0);

      const parsed = d.time.map((dateStr, i) => {
        const tMax = d.temperature_2m_max[i];
        const tMin = d.temperature_2m_min[i];
        const hum = resolveHumidity(d, i);
        return {
          date: dateStr,
          temperature: Math.round((tMax + tMin) / 2),
          humidity: hum,
          windSpeed: Math.round(d.wind_speed_10m_max[i] ?? 0),
          precipitation: d.precipitation_sum[i] ?? 0,
          condition: getCondition(d.weather_code[i]),
        };
      });

      setDays(parsed);
      setError(null);
    } catch (err) {
      setError(err.message || 'خطأ في الاتصال');
      setDays(null);
      setTodayIndex(-1);
    } finally {
      setLoading(false);
    }
  }, [selectedCity]);

  useEffect(() => {
    fetchWeather();
    const interval = setInterval(fetchWeather, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchWeather]);

  return { days, todayIndex, loading, error };
}

function resolveHumidity(d, i) {
  const mean = d.relative_humidity_2m_mean?.[i];
  if (mean != null && !Number.isNaN(mean)) return Math.round(mean);
  const hmax = d.relative_humidity_2m_max?.[i];
  const hmin = d.relative_humidity_2m_min?.[i];
  if (hmax != null && hmin != null) return Math.round((hmax + hmin) / 2);
  if (hmax != null) return Math.round(hmax);
  if (hmin != null) return Math.round(hmin);
  return 0;
}

function getTodayInTimezone(tz) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = fmt.formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  if (!y || !m || !d) return new Date().toISOString().slice(0, 10);
  return `${y}-${m}-${d}`;
}

function getCondition(code) {
  if (code === 0) return 'سماء صافية ☀️';
  if ([1, 2, 3].includes(code)) return 'غائم جزئياً ☁️';
  if (code >= 45 && code <= 48) return 'ضباب 🌫️';
  if (code >= 51 && code <= 67) return 'مطر خفيف إلى متوسط 🌧️';
  if (code >= 71 && code <= 77) return 'ثلج خفيف ❄️';
  if (code >= 80 && code <= 86) return 'زخات مطر 🌦️';
  if (code >= 95) return 'عاصفة رعدية ⛈️';
  return 'غير معروف';
}

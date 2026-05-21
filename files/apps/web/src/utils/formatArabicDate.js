const WEEKDAYS_AR = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

const MONTHS_AR = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

/**
 * @param {string} isoDate - YYYY-MM-DD from Open-Meteo
 * @returns {string} e.g. "السبت، 28 مارس 2026"
 */
export function formatArabicDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const weekday = WEEKDAYS_AR[date.getDay()];
  const monthName = MONTHS_AR[m - 1];
  return `${weekday}، ${d} ${monthName} ${y}`;
}

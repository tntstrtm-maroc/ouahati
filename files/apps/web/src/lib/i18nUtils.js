/** @param {'ar'|'en'|'fr'|string} language */
export function isRtl(language) {
  return language === 'ar';
}

export function getDir(language) {
  return isRtl(language) ? 'rtl' : 'ltr';
}

export function textAlign(language) {
  return isRtl(language) ? 'text-right' : 'text-left';
}

export function textAlignStart(language) {
  return isRtl(language) ? 'text-right' : 'text-left';
}

/** Border accent for summary cards */
export function borderAccent(language) {
  return isRtl(language) ? 'border-r-4' : 'border-l-4';
}

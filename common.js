const BEST_PREFIX = 'multigame.best.';
const safeGet = key => { try { return localStorage.getItem(key); } catch { return null; } };
const safeSet = (key, value) => { try { localStorage.setItem(key, value); return true; } catch { return false; } };
export function getBest(id) {
  let value = safeGet(BEST_PREFIX + id);
  if (id === 'number-guess' && value === null) {
    const old = safeGet('guess100.best');
    if (old && Number.isInteger(Number(old)) && Number(old) > 0) { safeSet(BEST_PREFIX + id, old); value = old; }
  }
  if (value === null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}
export function setBest(id, value, mode = 'high') {
  if (!Number.isFinite(value) || value < 0) return false;
  const current = getBest(id);
  if (current !== null && (mode === 'low' ? value >= current : value <= current)) return false;
  return safeSet(BEST_PREFIX + id, String(value));
}
export const getRecent = () => safeGet('multigame.recent');
export const setRecent = id => safeSet('multigame.recent', id);
export const getLanguage = () => ['ko', 'en', 'zh'].includes(safeGet('multigame.language')) ? safeGet('multigame.language') : 'ko';
export const setLanguage = lang => safeSet('multigame.language', lang);

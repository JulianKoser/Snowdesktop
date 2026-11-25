import {translateText} from './localization.js';
// MARK: Explicit language choices work across full page loads and embedded apps.
export const CORE_LANGUAGES = ['de', 'en', 'th', 'ja', 'ko'];
const accepted = new Set([...CORE_LANGUAGES, 'fr','es','it','pt','nl','pl','tr','ru','zh','ar']);
const preference = 'snow-language';

export function languageCookie(cookie = '') {
  for (const field of cookie.split(';')) {
    const [key, code] = field.trim().split('=');
    if (key === preference && accepted.has(code)) return code;
  }
  return null;
}

export function readLanguageChoice() {
  const query = new URLSearchParams(location.search).get('lang');
  if (accepted.has(query) || query === 'auto') return query;
  try {
    const saved = localStorage.getItem(preference);
    if (accepted.has(saved) || saved === 'auto') return saved;
  } catch {}
  try { return languageCookie(document.cookie) || 'auto'; } catch { return 'auto'; }
}

export function saveLanguageChoice(code) {
  if (!(accepted.has(code) || code === 'auto')) return;
  try { localStorage.setItem(preference, code); } catch {}
  try {
    const age = code === 'auto' ? 0 : 31536000;
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = preference + '=' + (age ? code : '') + '; Path=/; SameSite=Lax; Max-Age=' + age + secure;
  } catch {}
}

export function automaticLanguage({ enabled, country = [], browser = [], fallback = 'de' }) {
  const choices = new Set(enabled);
  const languages = browser.map(value => String(value).toLowerCase().split('-')[0]);
  return languages.find(code => choices.has(code) && country.includes(code))
    || country.find(code => choices.has(code)) || languages.find(code => choices.has(code)) || fallback;
}

// Server error strings come from older as well as current releases. Use the same catalog in modular pages and compiled projects.
export async function localizedServerError(message, language, fallback) {
  if (typeof message !== 'string' || !message.trim()) return fallback;
  if (language === 'de') return message;
  try {
    const translation = translateText(message, language);
    if (translation !== message) return translation;
  } catch {}
  return fallback;
}

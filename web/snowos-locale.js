import { automaticLanguage, readLanguageChoice, saveLanguageChoice } from '/language-choice.js';
import { languages, panelText } from './snowos-strings.js';

const names = { de:'Deutsch', en:'English', th:'ไทย', ja:'日本語', ko:'한국어' };
export async function setupPanelLocale(suggested) {
  const choice = readLanguageChoice();
  let language = choice;
  if (!languages.includes(choice)) {
    let country = suggested?.languages;
    if (!Array.isArray(country) || !country.length) {
      try {
        const response = await fetch('/visitor-locale', { cache:'no-store' });
        if (response.ok) country = (await response.json()).languages;
      } catch {}
    }
    language = automaticLanguage({
      enabled: languages, country: Array.isArray(country) ? country : [],
      browser: navigator.languages || [navigator.language], fallback: 'en'
    });
  }
  const t = (key, values) => panelText(language, key, values);
  document.documentElement.lang = language;
  for (const element of document.querySelectorAll('[data-t]')) element.textContent = t(element.dataset.t);
  for (const element of document.querySelectorAll('[data-aria]')) element.setAttribute('aria-label', t(element.dataset.aria));
  for (const element of document.querySelectorAll('[data-placeholder]')) element.placeholder = t(element.dataset.placeholder);
  const select = document.getElementById('panelLanguage');
  select.replaceChildren(new Option(t('auto'), 'auto'), ...languages.map(code => new Option(names[code], code)));
  select.value = languages.includes(choice) ? choice : 'auto';
  select.addEventListener('change', () => {
    saveLanguageChoice(select.value);
    const url = new URL(location.href);
    if (select.value === 'auto') url.searchParams.delete('lang');
    else url.searchParams.set('lang', select.value);
    location.assign(url);
  });
  return { t, language };
}

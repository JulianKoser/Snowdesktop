// Migrate a preference saved by earlier releases so direct entry points see it too.
import {languageCookie, readLanguageChoice, saveLanguageChoice} from './language-choice.js';
const locationURL = new URL(location.href);
if (!locationURL.searchParams.has('lang')) {
  const choice = readLanguageChoice();
  if (choice !== 'auto') {
    let current = null;
    try { current = languageCookie(document.cookie); } catch {}
    if (current !== choice) {
      saveLanguageChoice(choice);
      if (document.documentElement.lang !== choice) {
        locationURL.searchParams.set('lang', choice);
        location.replace(locationURL.href);
      }
    }
  }
}

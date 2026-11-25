import { museumCatalog, museumLabels } from './museum-catalog.js';

const languageNames = { de: 'Deutsch', en: 'English', th: 'ไทย', ja: '日本語', ko: '한국어' };
const copy = {
  de: ['Exponate durchsuchen', 'Alle Kategorien', 'Keine passenden Exponate.', 'Kategorie'],
  en: ['Search exhibits', 'All categories', 'No matching exhibits.', 'Category'],
  th: ['ค้นหาวัตถุจัดแสดง', 'ทุกประเภท', 'ไม่พบวัตถุจัดแสดงที่ตรงกัน', 'ประเภท'],
  ja: ['展示品を検索', 'すべてのカテゴリー', '該当する展示品がありません。', 'カテゴリー'],
  ko: ['전시품 검색', '모든 분류', '일치하는 전시품이 없습니다.', '분류']
};
const modelParts = {
  wii: '<i class="slot"></i><i class="power"></i><i class="reset"></i><i class="cover"></i><i class="eject"></i><em>Wii</em>',
  macintosh: '<i class="bezel"><i class="display"><b class="window"></b><b class="menu"></b></i></i><i class="slot"></i><i class="mark"></i>',
  ipod: '<i class="display"><b></b><b></b><b></b></i><i class="wheel"><b></b></i>',
  'game-boy': '<i class="bezel"><i class="display"><b></b></i></i><i class="dpad"></i><i class="a"></i><i class="b"></i><i class="select"></i><i class="start"></i><i class="speaker"></i>',
  iphone: '<i class="earpiece"></i><i class="display"><b></b></i><i class="homebutton"></i>',
  switch: '<i class="joy leftjoy"><b class="stick"></b><b class="buttons"></b></i><i class="display"></i><i class="joy rightjoy"><b class="stick"></b><b class="buttons"></b></i>'
};

function escape(value) {
  const characters = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, char => characters[char]);
}

function view(item, label) {
  const classic = Object.hasOwn(modelParts, item.id);
  const hintId = 'museum-model-hint';
  return `<figure class="model-panel" id="museum-model" data-model="${item.id}">
    <div class="stage" aria-label="${escape(label.model + ' · ' + item.name)}" aria-describedby="${hintId}" role="img">
      <span class="floor-shadow"></span>
      ${classic ? `<div class="turntable"><div class="object device-${item.id}" aria-hidden="true">
        <div class="face front">${modelParts[item.id]}</div><div class="face back"><i></i></div>
        <div class="face left"></div><div class="face right"></div><div class="face top"></div><div class="face bottom"></div>
        ${item.id === 'wii' ? '<div class="stand"></div>' : ''}
      </div></div>` : '<canvas class="exhibit-render" width="720" height="480" aria-hidden="true"></canvas>'}
      <span class="model-label">${escape(label.model)}</span>
    </div>
    <figcaption><p id="${hintId}">${escape(label.hint)}</p>
      <div class="rotation-controls" hidden>
        <label class="angle"><span>${escape(label.angle)}</span><input id="museum-angle" type="range" min="0" max="359" step="1" value="0"><output for="museum-angle">0°</output></label>
        <button type="button" id="museum-spin" data-play="${escape(label.play)}" data-pause="${escape(label.pause)}">${escape(label.play)}</button>
        <button type="button" id="museum-reset">${escape(label.reset)}</button>
      </div>
    </figcaption></figure>`;
}

export function renderMuseum(language = 'de', itemId = 'wii', choice = 'auto') {
  const lang = Object.hasOwn(museumLabels, language) ? language : 'en';
  const selectedChoice = Object.hasOwn(languageNames, choice) ? choice : 'auto';
  const label = museumLabels[lang];
  const [searchText, all, empty, category] = copy[lang];
  const items = [...museumCatalog].sort((a, b) => a.year - b.year || a.name.localeCompare(b.name, lang));
  const item = items.find(entry => entry.id === itemId) || items.find(entry => entry.id === 'wii');
  const itemText = item.text[lang];
  const nameOf = entry => entry.text[lang].name || entry.name;
  const pinnedLang = selectedChoice === 'auto' ? '' : '&amp;lang=' + selectedChoice;
  const option = (value, title) => `<option value="${escape(value)}"${value === selectedChoice ? ' selected' : ''}>${escape(title)}</option>`;
  const links = items.map(entry => `<a href="/museum?item=${entry.id}${pinnedLang}" data-category="${escape(entry.category)}" data-search="${escape([nameOf(entry), entry.name, entry.maker, entry.year, label[entry.category], entry.text[lang].description, entry.text[lang].technology].join(' '))}"${entry.id === item.id ? ' aria-current="page"' : ''}><span>${escape(nameOf(entry))}</span><small>${entry.year}</small></a>`).join('');
  const categories = [...new Set(items.map(entry => entry.category))];
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${escape(nameOf(item))} · ${escape(label.museum)} · SnowDesktop</title><link rel="stylesheet" href="/museum.css"></head>
  <body class="museum-page"><div class="museum-window">
    <header class="titlebar"><a href="/" target="_top" class="home" aria-label="${escape(label.home)}"><span aria-hidden="true">⌂</span> ${escape(label.home)}</a><span class="brand">SnowDesktop</span>
      <label class="locale" hidden><span class="sr">${escape(label.language)}</span><select id="museum-language" aria-label="${escape(label.language)}">${option('auto',label.auto)}${Object.entries(languageNames).map(([code, name])=>option(code,name)).join('')}</select></label>
    </header>
    <main><div class="museum-heading"><h1>${escape(label.museum)}</h1><button class="mobile-switch" id="museum-list-toggle" type="button" aria-expanded="true" aria-controls="museum-directory" hidden>${escape(label.collection)}</button></div>
    <div class="layout"><aside class="directory" id="museum-directory"><h2>${escape(label.collection)}</h2>
      <div class="filters" hidden><label><span class="sr">${escape(searchText)}</span><input id="museum-search" type="search" placeholder="${escape(searchText)}"></label>
      <label><span class="sr">${escape(category)}</span><select id="museum-filter"><option value="">${escape(all)}</option>${categories.map(key=>`<option value="${escape(key)}">${escape(label[key])}</option>`).join('')}</select></label></div>
      <nav aria-label="${escape(label.collection)}" class="exhibits">${links}</nav><p class="no-results" hidden role="status">${escape(empty)}</p>
    </aside>
    <article aria-labelledby="exhibit-name" class="exhibit">${view(item,label)}
      <section class="record"><h2 id="exhibit-name">${escape(nameOf(item))}</h2>
        <p class="description">${escape(itemText.description)}</p>
        <dl><div><dt>${escape(label.year)}</dt><dd>${item.year}</dd></div>
        <div><dt>${escape(label.maker)}</dt><dd>${escape(item.maker)}</dd></div>
        <div><dt>${escape(label.technology)}</dt><dd>${escape(itemText.technology)}</dd></div></dl>
        <details class="sources"><summary>${escape(label.sources)}</summary><ul>${item.sources.map(source=>`<li><a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer">${escape(source.name)}</a></li>`).join('')}</ul></details>
      </section>
    </article></div></main></div><script type="module" src="/museum.js"></script></body></html>`;
}

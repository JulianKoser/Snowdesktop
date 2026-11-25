import {automaticLanguage, readLanguageChoice, saveLanguageChoice} from '/language-choice.js';
import {LANGUAGES,APPEARANCE} from '/model.js';
import {translateText} from '/localization.js';
// MARK: Published website and browser language preferences
const DATA={"de":{"home":"Schreibtisch","discover":"Entdecken","about":"Info","editor":"Entwickler-Tool","language":"Sprache","auto":"Automatisch (Browser)","languageNote":"14 Sprachen · Auswahl wird auf diesem Gerät gespeichert.","loading":"Wird geladen …","failure":"Die Inhalte sind gerade nicht erreichbar.","retry":"Erneut versuchen","preview":"Entwurf-Vorschau · Noch nicht veröffentlicht","heading":"Hallo, Nostalgie.","intro":"Ein vertrauter Ort. Neue Möglichkeiten.","hint":"Deine Tabs. Immer einen Klick entfernt.","homeBody":"Ein kleines Stück 2009.\n\nEin Universum voller Nostalgie und Platz für neue Ideen.","aboutBody":"SnowDesktop ist eine Hommage an Mac OS X Snow Leopard.\n\nSilberne Fenster. Ein glänzendes Dock. Und der Sternenhimmel von damals.\n\nEin unabhängiges Projekt. Kein Apple-Produkt.","close":"Schließen","minimize":"Minimieren","maximize":"Vergrößern"},"en":{"home":"Desktop","discover":"Explore","about":"About","editor":"Developer tool","language":"Language","auto":"Automatic (browser)","languageNote":"14 languages · Your choice is saved on this device.","loading":"Loading …","failure":"Content is currently unavailable.","retry":"Try again","preview":"Draft preview · Not published yet","heading":"Hello, nostalgia.","intro":"A familiar place. New possibilities.","hint":"Your tabs. Always one click away.","homeBody":"A little piece of 2009.\n\nA universe of nostalgia and room for new ideas.","aboutBody":"SnowDesktop is a tribute to Mac OS X Snow Leopard.\n\nSilver windows. A glossy Dock. The starry sky you remember.\n\nAn independent project. Not an Apple product.","close":"Close","minimize":"Minimize","maximize":"Maximize"},"fr":{"home":"Bureau","discover":"Découvrir","about":"À propos","editor":"Outil développeur","language":"Langue","auto":"Automatique (navigateur)","languageNote":"14 langues · Choix enregistré sur cet appareil.","loading":"Chargement…","failure":"Contenu momentanément indisponible.","retry":"Réessayer","preview":"Aperçu du brouillon · Non publié","heading":"Bonjour, nostalgie.","intro":"Un lieu familier. De nouvelles possibilités.","hint":"Vos onglets, à portée de clic.","homeBody":"Un petit morceau de 2009.\n\nUn univers de nostalgie et de nouvelles idées.","aboutBody":"Un hommage à Mac OS X Snow Leopard.\n\nFenêtres argentées, Dock brillant et ciel étoilé.\n\nProjet indépendant. Aucun lien avec Apple.","close":"Fermer","minimize":"Réduire","maximize":"Agrandir"},"es":{"home":"Escritorio","discover":"Explorar","about":"Información","editor":"Herramienta de desarrollo","language":"Idioma","auto":"Automático (navegador)","languageNote":"14 idiomas · La elección se guarda en este dispositivo.","loading":"Cargando…","failure":"El contenido no está disponible.","retry":"Reintentar","preview":"Vista previa · Sin publicar","heading":"Hola, nostalgia.","intro":"Un lugar familiar. Nuevas posibilidades.","hint":"Tus pestañas, a un clic.","homeBody":"Un pedacito de 2009.\n\nNostalgia y espacio para nuevas ideas.","aboutBody":"Un homenaje a Mac OS X Snow Leopard.\n\nVentanas plateadas, Dock brillante y cielo estrellado.\n\nProyecto independiente. No es un producto de Apple.","close":"Cerrar","minimize":"Minimizar","maximize":"Maximizar"},"it":{"home":"Scrivania","discover":"Esplora","about":"Informazioni","editor":"Strumento sviluppatore","language":"Lingua","auto":"Automatico (browser)","languageNote":"14 lingue · Scelta salvata su questo dispositivo.","loading":"Caricamento…","failure":"Contenuto non disponibile.","retry":"Riprova","preview":"Anteprima bozza · Non pubblicata","heading":"Ciao, nostalgia.","intro":"Un luogo familiare. Nuove possibilità.","hint":"Le tue schede, a un clic.","homeBody":"Un piccolo pezzo del 2009.\n\nNostalgia e spazio per nuove idee.","aboutBody":"Un omaggio a Mac OS X Snow Leopard.\n\nFinestre argentate, Dock lucido e cielo stellato.\n\nProgetto indipendente. Non è un prodotto Apple.","close":"Chiudi","minimize":"Riduci","maximize":"Ingrandisci"},"pt":{"home":"Mesa","discover":"Explorar","about":"Sobre","editor":"Ferramenta de desenvolvimento","language":"Idioma","auto":"Automático (navegador)","languageNote":"14 idiomas · Escolha guardada neste dispositivo.","loading":"A carregar…","failure":"Conteúdo indisponível.","retry":"Tentar novamente","preview":"Pré-visualização · Não publicado","heading":"Olá, nostalgia.","intro":"Um lugar familiar. Novas possibilidades.","hint":"Os seus separadores, a um clique.","homeBody":"Um pedacinho de 2009.\n\nNostalgia e espaço para novas ideias.","aboutBody":"Uma homenagem ao Mac OS X Snow Leopard.\n\nJanelas prateadas, Dock brilhante e céu estrelado.\n\nProjeto independente. Não é um produto Apple.","close":"Fechar","minimize":"Minimizar","maximize":"Maximizar"},"nl":{"home":"Bureaublad","discover":"Ontdekken","about":"Over","editor":"Ontwikkelaarstool","language":"Taal","auto":"Automatisch (browser)","languageNote":"14 talen · Keuze opgeslagen op dit apparaat.","loading":"Laden…","failure":"Inhoud is tijdelijk niet beschikbaar.","retry":"Opnieuw proberen","preview":"Conceptvoorbeeld · Niet gepubliceerd","heading":"Hallo, nostalgie.","intro":"Een vertrouwde plek. Nieuwe mogelijkheden.","hint":"Je tabbladen, één klik verwijderd.","homeBody":"Een stukje 2009.\n\nNostalgie en ruimte voor nieuwe ideeën.","aboutBody":"Een eerbetoon aan Mac OS X Snow Leopard.\n\nZilveren vensters, een glanzend Dock en sterrenhemel.\n\nOnafhankelijk project. Geen Apple-product.","close":"Sluiten","minimize":"Minimaliseren","maximize":"Maximaliseren"},"pl":{"home":"Biurko","discover":"Odkrywaj","about":"Informacje","editor":"Narzędzie dewelopera","language":"Język","auto":"Automatycznie (przeglądarka)","languageNote":"14 języków · Wybór zapisany na tym urządzeniu.","loading":"Ładowanie…","failure":"Treść jest chwilowo niedostępna.","retry":"Spróbuj ponownie","preview":"Podgląd szkicu · Nieopublikowany","heading":"Witaj, nostalgio.","intro":"Znajome miejsce. Nowe możliwości.","hint":"Twoje karty, jedno kliknięcie dalej.","homeBody":"Odrobina roku 2009.\n\nNostalgia i miejsce na nowe pomysły.","aboutBody":"Hołd dla Mac OS X Snow Leopard.\n\nSrebrne okna, lśniący Dock i gwiaździste niebo.\n\nNiezależny projekt. To nie jest produkt Apple.","close":"Zamknij","minimize":"Minimalizuj","maximize":"Maksymalizuj"},"tr":{"home":"Masaüstü","discover":"Keşfet","about":"Hakkında","editor":"Geliştirici aracı","language":"Dil","auto":"Otomatik (tarayıcı)","languageNote":"14 dil · Seçiminiz bu cihazda saklanır.","loading":"Yükleniyor…","failure":"İçerik şu anda kullanılamıyor.","retry":"Tekrar dene","preview":"Taslak önizlemesi · Yayımlanmadı","heading":"Merhaba, nostalji.","intro":"Tanıdık bir yer. Yeni olanaklar.","hint":"Sekmeleriniz bir tık uzağınızda.","homeBody":"2009’dan küçük bir parça.\n\nNostalji ve yeni fikirlere yer.","aboutBody":"Mac OS X Snow Leopard’a bir saygı duruşu.\n\nGümüş pencereler, parlak Dock ve yıldızlı gökyüzü.\n\nBağımsız proje. Apple ürünü değildir.","close":"Kapat","minimize":"Küçült","maximize":"Büyüt"},"ru":{"home":"Рабочий стол","discover":"Обзор","about":"О сайте","editor":"Инструмент разработчика","language":"Язык","auto":"Автоматически (браузер)","languageNote":"14 языков · Выбор сохраняется на этом устройстве.","loading":"Загрузка…","failure":"Содержимое временно недоступно.","retry":"Повторить","preview":"Предпросмотр черновика · Не опубликовано","heading":"Привет, ностальгия.","intro":"Знакомое место. Новые возможности.","hint":"Ваши вкладки — в одном клике.","homeBody":"Маленькая частичка 2009 года.\n\nНостальгия и новые идеи.","aboutBody":"Посвящение Mac OS X Snow Leopard.\n\nСеребряные окна, блестящий Dock и звёздное небо.\n\nНезависимый проект. Не продукт Apple.","close":"Закрыть","minimize":"Свернуть","maximize":"Развернуть"},"ja":{"home":"デスクトップ","discover":"見つける","about":"このサイトについて","editor":"開発者ツール","language":"言語","auto":"自動（ブラウザ）","languageNote":"14言語 · このデバイスに設定を保存します。","loading":"読み込み中…","failure":"現在コンテンツを取得できません。","retry":"再試行","preview":"下書きプレビュー · 未公開","heading":"懐かしさに、こんにちは。","intro":"懐かしい場所。新しい可能性。","hint":"タブは、いつもワンクリック。","homeBody":"2009年の小さなかけら。\n\n懐かしさと新しいアイデア。","aboutBody":"Mac OS X Snow Leopardへのオマージュ。\n\n銀色のウインドウ、輝くDock、懐かしい星空。\n\n独立したプロジェクトです。Apple製品ではありません。","close":"閉じる","minimize":"最小化","maximize":"拡大"},"ko":{"home":"데스크탑","discover":"둘러보기","about":"정보","editor":"개발자 도구","language":"언어","auto":"자동 (브라우저)","languageNote":"14개 언어 · 이 기기에 선택 사항을 저장합니다.","loading":"불러오는 중…","failure":"현재 콘텐츠를 불러올 수 없습니다.","retry":"다시 시도","preview":"초안 미리보기 · 게시되지 않음","heading":"안녕, 그리운 시절.","intro":"익숙한 곳. 새로운 가능성.","hint":"탭을 클릭 한 번으로.","homeBody":"2009년의 작은 조각.\n\n추억과 새로운 아이디어를 위한 공간.","aboutBody":"Mac OS X Snow Leopard에 바치는 오마주.\n\n은빛 창, 반짝이는 Dock과 별이 빛나는 하늘.\n\n독립 프로젝트이며 Apple 제품이 아닙니다.","close":"닫기","minimize":"최소화","maximize":"최대화"},"zh":{"home":"桌面","discover":"探索","about":"关于","editor":"开发者工具","language":"语言","auto":"自动（浏览器）","languageNote":"14 种语言 · 选择将保存在此设备上。","loading":"正在加载…","failure":"暂时无法获取内容。","retry":"重试","preview":"草稿预览 · 尚未发布","heading":"你好，怀旧时光。","intro":"熟悉的地方，全新的可能。","hint":"你的标签页，一点即达。","homeBody":"来自 2009 年的一小段时光。\n\n怀旧，以及新想法的空间。","aboutBody":"向 Mac OS X Snow Leopard 致敬。\n\n银色窗口、闪亮的 Dock 和记忆中的星空。\n\n独立项目，并非 Apple 产品。","close":"关闭","minimize":"最小化","maximize":"最大化"},"ar":{"home":"سطح المكتب","discover":"استكشاف","about":"حول الموقع","editor":"أداة المطور","language":"اللغة","auto":"تلقائي (المتصفح)","languageNote":"14 لغة · يتم حفظ اختيارك على هذا الجهاز.","loading":"جارٍ التحميل…","failure":"المحتوى غير متاح حاليًا.","retry":"إعادة المحاولة","preview":"معاينة المسودة · لم تُنشر بعد","heading":"مرحبًا بالحنين.","intro":"مكان مألوف. إمكانيات جديدة.","hint":"علامات تبويبك على بُعد نقرة.","homeBody":"قطعة صغيرة من عام 2009.\n\nحنين ومساحة لأفكار جديدة.","aboutBody":"تحية إلى Mac OS X Snow Leopard.\n\nنوافذ فضية وشريط Dock لامع وسماء مرصعة بالنجوم.\n\nمشروع مستقل. ليس منتجًا من Apple.","close":"إغلاق","minimize":"تصغير","maximize":"تكبير"}};
DATA.th=Object.fromEntries(Object.entries(DATA.de).map(([key,value])=>[key,translateText(value,'th')]));
const AUTO_LABEL={th:'อัตโนมัติ (ประเทศ)',de:'Automatisch (Land)',en:'Automatic (country)',fr:'Automatique (pays)',es:'Automático (país)',it:'Automatico (paese)',pt:'Automático (país)',nl:'Automatisch (land)',pl:'Automatycznie (kraj)',tr:'Otomatik (ülke)',ru:'Автоматически (страна)',ja:'自動（国）',ko:'자동 (국가)',zh:'自动（国家/地区）',ar:'تلقائي (البلد)'};
const $=id=>document.getElementById(id),node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
let choice=readLanguageChoice();
let lang='de',config,active,session={owner:false},visitorLocale={country:null,languages:[]},preview=new URLSearchParams(location.search).has('preview');
const previewRevision=new URLSearchParams(location.search).get('revision');
const tabViews=new Map();
const activeFrame=()=>tabViews.get(active)?.querySelector('iframe');
const t=k=>DATA[lang]?.[k]||DATA.en[k]||k;
const local=(key,fallback)=>config.translations?.[lang]?.[key]||translateText(fallback,lang);
function setLocale() {
 const settings=config?.locale || {enabled:Object.keys(LANGUAGES),default:'auto',fallback:'en'};
 const selected=choice || settings.default;
 const browser=navigator.languages || [navigator.language];
 lang=selected==='auto'?automaticLanguage({enabled:settings.enabled,country:visitorLocale.languages || [],browser,fallback:settings.fallback}):settings.enabled.includes(selected)?selected:settings.fallback;
 document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
}
function tabText(tab,key){const originals={home:'Schreibtisch',discover:'Entdecken',about:'Info'};let value=tab[key];if(lang!=='de'&&originals[tab.id]===tab.title){if(key==='title')value=t(tab.id);if(key==='body'&&['home','about'].includes(tab.id)&&value===DATA.de[tab.id+'Body'])value=t(tab.id+'Body')}return local(tab.id+'.'+key,value)}
function newsAPI(params={}){const q=new URLSearchParams(params);if(preview){q.set('preview','1');if(previewRevision)q.set('revision',previewRevision)}return '/api/news?'+q}
async function api(url){const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);try{const r=await fetch(url,{signal:controller.signal});if(!r.ok)throw Error('fetch');return await r.json()}finally{clearTimeout(timeout)}}
function link(title,url,cls,newTab=true){const a=node('a',title,cls);a.href=url;if(!url.startsWith('#')&&newTab){a.target='_blank';a.rel='noopener noreferrer'}return a}
function imageSource(src){return src?.startsWith('media:')?config.media.find(m=>m.id===src.slice(6))?.data||'':src||''}
function visibleTabs(){const tabs=config.tabs.filter(t=>t.enabled).map(tab=>['apple-museum','museum'].includes(tab.id)?{...tab,title:'Museum',kind:'html'}:tab);if(!config.tabs.some(t=>['apple-museum','museum'].includes(t.id)))tabs.push({id:'apple-museum',title:'Museum',icon:'🏛',kind:'html',enabled:true,frameHeight:780,align:'left'});if(!config.tabs.some(t=>t.id==='ipod'))tabs.push({id:'ipod',title:'iPod',icon:'♫',kind:'html',enabled:true,frameHeight:780,align:'left'});return tabs}
// MARK: Every appearance setting maps to the public website
function appearance(){const a=config.appearance,root=document.documentElement;root.dataset.theme=a.theme||'classic';for(const [key,v]of Object.entries(config.palette))root.style.setProperty('--'+key,v);root.style.setProperty('--accent',config.accent);
 const fonts={classic:"'Lucida Grande','Helvetica Neue',Arial,sans-serif",system:'system-ui,sans-serif',serif:'Georgia,serif',mono:'ui-monospace,monospace'};root.style.setProperty('--font',fonts[a.font]);
 for(const k of ['fontSize','headingSize','windowWidth','windowRadius','padding','contentHeight','dockSize','dockGap'])root.style.setProperty('--'+k,a[k]+'px');root.style.setProperty('--lineHeight',a.lineHeight);
 for(const [id,key]of [['hero','showHero'],['dockWrap','showDock'],['toolbar','showToolbar'],['footer','showFooter'],['hint','showHint'],['lights','showControls']])$(id).hidden=!a[key];
 document.body.classList.toggle('classic-first-icon',a.firstIconClassic);$('close').hidden=$('minimize').hidden=!a.showDock;document.body.classList.toggle('dock-labels',a.dockLabels);document.body.classList.toggle('dock-hover',a.dockHover);document.body.classList.toggle('no-hero',!a.showHero);document.body.classList.toggle('no-dock',!a.showDock);
 $('wallpaper').dataset.mode=a.background;const w=$('wallpaper').style;w.background='';w.backgroundSize='';w.backgroundPosition='';w.backgroundRepeat='';
 if(a.background==='solid')w.background=a.backgroundColor;
 if(a.background==='gradient')w.background='linear-gradient(145deg,'+a.backgroundColor+','+a.gradientEnd+')';
 if(a.background==='image'){const src=imageSource(a.backgroundImage);w.backgroundColor=a.backgroundColor;w.backgroundImage=src?'url('+JSON.stringify(src)+')':'none';w.backgroundSize='cover';w.backgroundPosition='center';w.backgroundRepeat='no-repeat'}
 $('stars').hidden=!a.stars;$('stars').style.opacity=a.starOpacity/100;size();
}
function render(){tabViews.clear();$('panel').replaceChildren();setLocale();document.title=config.title;appearance();$('menuApp').textContent=config.title;$('brandSymbol').textContent=config.identity.symbol;$('eyebrow').textContent=local('identity.eyebrow',config.identity.eyebrow);$('heroHeading').textContent=local('heading',config.heading===DATA.de.heading?t('heading'):config.heading);$('heroIntro').textContent=local('intro',config.intro===DATA.de.intro?t('intro'):config.intro);
 $('menuHome').textContent=local('identity.menuHome',config.identity.menuHome)||t('home');$('editorLink').textContent=t('editor');$('editorLink').hidden=!session.canEdit||!config.showEditor||preview;$('footerStatus').textContent=local('identity.footerText',config.identity.footerText)||'● '+config.title;$('footerNote').textContent=local('identity.footerNote',config.identity.footerNote);$('hint').textContent=local('identity.hint',config.identity.hint)||t('hint');$('languageLabel').textContent=t('language');$('languageNote').textContent=t('languageNote').replace('14',String(config.locale.enabled.length));$('globe').ariaLabel=t('language');for(const k of ['close','minimize','maximize'])$(k).ariaLabel=t(k);
 $('previewBanner').hidden=!preview;$('previewBanner').textContent=t('preview');$('languageSelect').replaceChildren(new Option(AUTO_LABEL[lang]||t('auto'),'auto'),...config.locale.enabled.map(v=>new Option(LANGUAGES[v],v)));$('languageSelect').value=choice==='auto'||config.locale.enabled.includes(choice)?choice:config.locale.default;
 $('footerLinks').replaceChildren(...config.footerLinks.map((l,i)=>link(local('footer.link.'+i,l.title),l.url,'',l.newTab)));
 $('dock').replaceChildren();$('tabnav').replaceChildren();document.querySelectorAll('.snow-all-tabs').forEach(n=>n.remove());for(const tab of visibleTabs()){const title=tabText(tab,'title'),b=node('button');b.ariaLabel=title;b.dataset.tab=tab.id;const icon=node('span',tab.icon,'icon');icon.dataset.kind=tab.id;setAquaIcon(icon,tab.id);if(tab.color)icon.style.background=tab.color;b.append(icon,node('span',title,'dock-label'));b.onclick=()=>navigate(tab.id);$('dock').append(b);const nav=node('button',title);const smallIcon=node('span',undefined,'tab-symbol');setAquaIcon(smallIcon,tab.id);smallIcon.setAttribute('aria-hidden','true');nav.prepend(smallIcon);nav.dataset.tab=tab.id;nav.onclick=()=>navigate(tab.id);$('tabnav').append(nav)}
 if(visibleTabs().length>4){const more=node('button',local('navigation.allTabs','Alle Tabs')+' ▾');more.className='snow-all-tabs';more.setAttribute('aria-controls','tabnav');more.setAttribute('aria-expanded',String($('tabnav').classList.contains('snow-expanded')));more.onclick=()=>{const nav=$('tabnav');nav.classList.toggle('snow-expanded');more.setAttribute('aria-expanded',String(nav.classList.contains('snow-expanded')));more.textContent=nav.classList.contains('snow-expanded')?local('navigation.fewerTabs','Weniger Tabs')+' ▴':local('navigation.allTabs','Alle Tabs')+' ▾'};$('tabnav').parentElement?.appendChild(more)}
 if(session.canEdit&&config.showEditor&&!preview){const b=node('button');b.ariaLabel=t('editor');b.append(node('span','⚙','icon'),node('span',t('editor'),'dock-label'));b.onclick=()=>location.assign('/editor');$('dock').append(b)}

 document.querySelector('.appearance-switch')?.setAttribute('aria-label',translateText('Darstellung',lang));
 for(const mode of ['light','dark']){const button=document.querySelector('[data-color-mode-value="'+mode+'"]');if(button){button.title=translateText(mode==='light'?'Heller Modus':'Dunkler Modus',lang);button.setAttribute('aria-label',translateText(mode==='light'?'Hellen Modus aktivieren':'Dunklen Modus aktivieren',lang))}}
 renderBanner();renderAppleTicker();openTab(visibleTabs().some(x=>x.id===active)?active:config.homePage);tick();
}
function navigate(id){if(location.hash.slice(1)!==id)location.hash=id;else openTab(id)}
function notifyView(view,visible){
 const frame=view.querySelector('iframe');
 frame?.contentWindow?.postMessage({type:'snow-page-visibility',visible:visible&&!document.hidden},'*');
}
// MARK: Theme-aware loading sheet, tied to real resource completion.
function tabLoading(view,title,retry){
 const layer=node('div',undefined,'page-loading'),sheet=node('section',undefined,'tab-load-sheet');
 layer.setAttribute('role','status');layer.setAttribute('aria-live','polite');
 const symbol=node('div','❄','tab-load-icon'),copy=node('div',undefined,'tab-load-copy');
 const heading=node('strong',title+' …','tab-load-title'),detail=node('p',t('loading'),'tab-load-detail');
 const bar=node('div',undefined,'tab-load-track');bar.setAttribute('role','progressbar');bar.setAttribute('aria-label',t('loading'));bar.append(node('span'));
 copy.append(heading,detail,bar);sheet.append(symbol,copy);layer.append(sheet);view.append(layer);view.setAttribute('aria-busy','true');
 let settled=false;
 const timer=setTimeout(()=>{if(settled||!view.isConnected)return;detail.textContent=t('failure');bar.hidden=true;const again=node('button',t('retry'),'classic-btn tab-load-retry');again.onclick=retry;copy.append(again);layer.classList.add('load-failed');},25000);
 return ()=>{if(settled)return;settled=true;clearTimeout(timer);view.classList.remove('frame-loading');view.setAttribute('aria-busy','false');layer.remove()};
}
function openTab(id){
 const tab=visibleTabs().find(x=>x.id===id)||visibleTabs().find(x=>x.id===config.homePage)||visibleTabs()[0];
 if(!tab)return;
 active=tab.id;document.body.dataset.designTab=tab.id;
 document.body.classList.toggle('community-active',tab.id==='community');
 $('mainWindow').classList.remove('minimized');$('mainWindow').ariaLabel=tabText(tab,'title');
 document.querySelectorAll('[data-tab]').forEach(n=>{n.classList.toggle('active',n.dataset.tab===active);n.setAttribute('aria-pressed',String(n.dataset.tab===active))});
 $('windowTitle').textContent=tabText(tab,'title');
 const panel=$('panel'),embedded=tab.kind==='html';
 panel.classList.toggle('embedded-page',embedded);$('mainWindow').classList.toggle('embedded-window',embedded);panel.style.textAlign=tab.align;
 for(const [key,view]of tabViews){view.hidden=key!==active;notifyView(view,key===active)}
 let view=tabViews.get(active);
 if(view){
  // Refresh recency without detaching the iframe: Safari keeps its browsing context.
  tabViews.delete(active);tabViews.set(active,view);
  if(embedded)activeFrame()?.contentWindow?.postMessage({type:'snow-apple-update'},'*');
  return;
 }
 view=node('div',undefined,'tab-view'+(embedded?' embedded-view':''));
 tabViews.set(active,view);panel.append(view);
 if(tab.showTitle&&!embedded)view.append(node('h2',tabText(tab,'title')));
 if(tab.body&&!embedded)view.append(node('p',tabText(tab,'body'),'text-content'));
 if(tab.image&&!embedded){const img=node('img');img.src=imageSource(tab.image);img.alt=tab.imageAlt||tab.title;img.className='page-image';img.loading='eager';view.append(img)}
 if(tab.kind==='links'){const grid=node('div',undefined,'link-grid');for(const [i,l]of tab.links.entries())grid.append(link(local(tab.id+'.link.'+i,l.title),l.url,'',l.newTab));view.append(grid)}
 if(tab.kind==='blocks'){const grid=node('div',undefined,'block-grid');grid.style.setProperty('--columns',tab.columns);grid.style.gap=tab.gap+'px';for(const b of tab.blocks.filter(b=>b.enabled))grid.append(renderBlock(b));view.append(grid)}
 if(!embedded){const images=[...view.querySelectorAll('img')].filter(img=>!img.complete&&img.loading!=='lazy');if(images.length){const finish=tabLoading(view,tabText(tab,'title'),()=>{view.remove();tabViews.delete(tab.id);openTab(tab.id)});Promise.all(images.map(img=>new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});if(img.complete)resolve()}))).then(finish)}}
 if(embedded){
  const f=node('iframe');view.classList.add('frame-loading');
  const finishLoading=tabLoading(view,tabText(tab,'title'),()=>{finishLoading();view.remove();tabViews.delete(tab.id);openTab(tab.id)});
  f.className='custom-frame';f.style.height=tab.frameHeight+'px';f.title=tabText(tab,'title');
  f.setAttribute('sandbox',['community','ipod','museum','apple-museum'].includes(tab.id)?'allow-scripts allow-same-origin allow-forms allow-popups allow-top-navigation-by-user-activation':'allow-scripts allow-popups allow-popups-to-escape-sandbox');
  const frameURL=new URL(tab.id==='community'?'/forum':['museum','apple-museum'].includes(tab.id)?'/museum':'/functions/'+encodeURIComponent(tab.id),location.href);
  if(tab.id==='community')frameURL.searchParams.set('embed','1');
  frameURL.searchParams.set('lang',lang);
  if(preview){frameURL.searchParams.set('preview','1');if(previewRevision)frameURL.searchParams.set('revision',previewRevision)}
  frameURL.searchParams.set('colorMode',document.documentElement.dataset.colorMode||'light');f.src=frameURL.href;
  f.onload=()=>{finishLoading();notifyView(view,!view.hidden)};
  view.append(f);
  // Bound the number of retained browsing contexts on memory-constrained phones.
  const frames=[...tabViews].filter(([,v])=>v.classList.contains('embedded-view'));
  while(frames.length>3){const [key,old]=frames.shift();old.remove();tabViews.delete(key)}
 }
}
document.addEventListener('visibilitychange',()=>{for(const [key,view]of tabViews)notifyView(view,key===active)});

function renderBlock(b){const wrap=node('div',undefined,'block block-'+b.type);wrap.style.textAlign=b.align;if(b.wide)wrap.style.gridColumn='1/-1';const value=k=>local(b.id+'.'+k,b[k]);
 if(b.type==='heading')wrap.append(node(b.level,value('title')));
 if(b.type==='text')wrap.append(node('p',value('text'),'text-content'));
 if(b.type==='image'){const src=imageSource(b.src);if(src){const figure=node('figure'),img=node('img');img.src=src;img.alt=value('alt');img.loading='lazy';img.style.width=b.width+'%';figure.append(img);if(value('caption'))figure.append(node('figcaption',value('caption')));wrap.append(figure)}}
 if(b.type==='button'&&b.url)wrap.append(link(value('title')||b.url,b.url,'action-button',b.newTab));
 if(b.type==='list'){const ul=node('ul');for(const line of value('text').split('\n').filter(Boolean))ul.append(node('li',line));wrap.append(ul)}
 if(b.type==='callout'){wrap.classList.add('tone-'+b.tone);if(value('title'))wrap.append(node('strong',value('title')));wrap.append(node('p',value('text'),'text-content'))}
 if(b.type==='divider')wrap.append(node('hr'));
 if(b.type==='spacer')wrap.style.height=b.height+'px';
 if(b.type==='details'){const d=node('details');d.append(node('summary',value('title')),node('p',value('text'),'text-content'));wrap.append(d)}
 return wrap;
}
function tick(){const c=config?.clock||{show:true,seconds:true};$('clock').hidden=!c.show;const opts={hour:'2-digit',minute:'2-digit',...(c.seconds?{second:'2-digit'}:{}),...(c.date?{day:'2-digit',month:'2-digit'}:{}),hour12:c.hour12,...(c.timeZone?{timeZone:c.timeZone}:{})};$('clock').textContent=new Intl.DateTimeFormat(lang,opts).format(new Date());$('clock').dateTime=new Date().toISOString();$('clock').title=new Intl.DateTimeFormat(lang,{dateStyle:'full',...(c.timeZone?{timeZone:c.timeZone}:{})}).format(new Date())}
$('globe').onclick=()=>{const open=$('languagePopover').hidden;$('languagePopover').hidden=!open;$('globe').setAttribute('aria-expanded',String(open));if(open)$('languageSelect').focus()};document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('languagePopover').hidden=true;$('globe').setAttribute('aria-expanded','false')}});document.addEventListener('click',e=>{if(!e.target.closest('.lang-picker')&&e.target!==$('globe')){$('languagePopover').hidden=true;$('globe').setAttribute('aria-expanded','false')}});$('languageSelect').onchange=e=>{choice=e.target.value;saveLanguageChoice(choice);const target=new URL(location.href);if(choice==='auto')target.searchParams.delete('lang');else target.searchParams.set('lang',choice);location.assign(target.href)};$('menuHome').onclick=()=>navigate(config.homePage);$('close').onclick=$('minimize').onclick=()=>$('mainWindow').classList.add('minimized');$('maximize').onclick=()=>{$('mainWindow').classList.toggle('expanded');position={x:0,y:0};$('mainWindow').style.transform=''};
window.addEventListener('hashchange',()=>{if(config)openTab(location.hash.slice(1))});
// MARK: Configurable stars, reduced motion, and window interaction
const canvas=$('stars'),ctx=canvas.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)');let points=[],raf,last=0;
const animation=()=>!reduced.matches&&(config?.appearance.animateStars??true);
function draw(t=0){
 if(!ctx)return;ctx.clearRect(0,0,canvas.width,canvas.height);const moving=animation(),seconds=t*.001;
 for(const p of points){
  const pulse=moving?.35+.65*(.5+.5*Math.sin(seconds*p.s*2+p.p)):1;
  const x=moving?(p.x+seconds*p.speed+Math.sin(seconds*.25+p.p)*9)%canvas.width:p.x;
  const y=moving?(p.y+seconds*p.speed*.32)%canvas.height:p.y;
  ctx.globalAlpha=p.a*pulse;ctx.fillStyle=p.blue?'#c8ddff':'#fff5f2';ctx.beginPath();ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fill();
  if(p.r>1.25){ctx.globalAlpha=p.a*pulse*.25;ctx.beginPath();ctx.arc(x,y,p.r*3,0,Math.PI*2);ctx.fill();}
 }
 ctx.globalAlpha=1;
 if(moving){const cycle=(seconds%12)/12;if(cycle<.12){const u=cycle/.12,x=canvas.width*(.15+u*.7),y=canvas.height*(.15+u*.22);const g=ctx.createLinearGradient(x-100,y-40,x,y);g.addColorStop(0,'transparent');g.addColorStop(1,'#e2edff');ctx.strokeStyle=g;ctx.globalAlpha=Math.sin(u*Math.PI)*.8;ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(x-100,y-40);ctx.lineTo(x,y);ctx.stroke();ctx.globalAlpha=1;}}
}
function frame(t){if(t-last>30){draw(t);last=t}raf=requestAnimationFrame(frame)}
function restart(){cancelAnimationFrame(raf);draw();if(ctx&&animation()&&(config?.appearance.stars??true)&&!document.hidden)raf=requestAnimationFrame(frame)}
function size(){const bounds=$('wallpaper').getBoundingClientRect();const width=Math.ceil(bounds.width),height=Math.ceil(bounds.height),count=Math.min(1200,Math.round((config?.appearance.starCount??400)*1.6));if(canvas.width===width&&canvas.height===height&&points.length===count){restart();return;}canvas.width=width;canvas.height=height;let seed=42;const r=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646};points=Array.from({length:count},()=>({x:r()*canvas.width,y:r()*canvas.height,r:.35+r()*1.25,a:.3+r()*.65,p:r()*6.28,s:.6+r()*1.5,speed:1.5+r()*6,blue:r()>.5}));restart()}
window.addEventListener('resize',size);reduced.addEventListener('change',restart);document.addEventListener('visibilitychange',()=>{restart();tick()});size();setLocale();tick();setInterval(tick,1000);
// MARK: Keep draggable windows inside the usable desktop.
let drag,position={x:0,y:0};
const compactDesktop=matchMedia('(max-width:700px), (pointer:coarse) and (max-height:500px)');
function desktopBounds(){
 const menu=document.querySelector('.menu').getBoundingClientRect();
 const dock=$('dockWrap');const d=dock.getBoundingClientRect();
 const top=Math.max(menu.bottom,...['appleNewsTicker','siteAnnouncement'].map(id=>{const el=$(id);return el&&!el.hidden&&getComputedStyle(el).display!=='none'?el.getBoundingClientRect().bottom:0}));
 return {left:8,right:innerWidth-8,top:top+8,bottom:dock.hidden||getComputedStyle(dock).display==='none'?innerHeight-8:d.top-8};
}
$('titlebar').onpointerdown=e=>{
 if(!config?.appearance.draggable||compactDesktop.matches||$('mainWindow').classList.contains('expanded')||e.button!==0||e.target.closest('button'))return;
 const r=$('mainWindow').getBoundingClientRect();
 drag={x:e.clientX,y:e.clientY,px:position.x,py:position.y,left:r.left,top:r.top,width:r.width,height:r.height};
 $('titlebar').setPointerCapture(e.pointerId);
};
$('titlebar').onpointermove=e=>{
 if(!drag)return;const b=desktopBounds();
 const dx=Math.max(b.left-drag.left,Math.min(b.right-drag.width-drag.left,e.clientX-drag.x));
 const dy=Math.max(b.top-drag.top,Math.min(Math.max(b.top,b.bottom-drag.height)-drag.top,e.clientY-drag.y));
 position={x:drag.px+dx,y:drag.py+dy};$('mainWindow').style.transform=`translate(${position.x}px,${position.y}px)`;
};
$('titlebar').onpointerup=$('titlebar').onpointercancel=$('titlebar').onlostpointercapture=()=>drag=null;
$('titlebar').addEventListener('dblclick',e=>{if(!e.target.closest('button')&&!compactDesktop.matches)$('maximize').click()});
// Measure actual chrome, including dock size preferences and safe-area padding.
let layoutFrame=0;
function scheduleLayout(){if(!layoutFrame)layoutFrame=requestAnimationFrame(()=>{
 layoutFrame=0;const root=document.documentElement;
 root.style.setProperty('--menu-bottom',document.querySelector('.menu').getBoundingClientRect().bottom+'px');
 const b=desktopBounds();
 root.style.setProperty('--desktop-top',b.top+'px');
 root.style.setProperty('--desktop-bottom',Math.max(8,innerHeight-b.bottom)+'px');
 root.style.setProperty('--desktop-height',Math.max(100,b.bottom-b.top)+'px');
});}
const chromeObserver=new ResizeObserver(scheduleLayout);
chromeObserver.observe(document.querySelector('.menu'));chromeObserver.observe($('dockWrap'));
new MutationObserver(scheduleLayout).observe(document.body,{attributes:true,attributeFilter:['class'],childList:true});
addEventListener('resize',scheduleLayout);window.visualViewport?.addEventListener('resize',scheduleLayout);
scheduleLayout();

async function boot(){try{let data;if(!preview){[session,data]=await Promise.all([api('/api/session').catch(()=>({})),api('/api/content')])}else{session=await api('/api/session');data=await api(preview&&session.canEdit?(previewRevision?'/api/editor/version?id='+encodeURIComponent(previewRevision):'/api/editor'):'/api/content')}if(preview&&!session.canEdit){preview=false;history.replaceState(null,'','/')}visitorLocale=session.visitorLocale||visitorLocale;config=data.config;active=location.hash.slice(1)||'community';render()}catch{$('panel').replaceChildren(node('p',t('failure'),'error-box'));const retry=node('button',t('retry'),'classic-btn');retry.onclick=boot;$('panel').append(retry)}}boot();
window.addEventListener('resize',()=>{position={x:0,y:0};$('mainWindow').style.transform=''})

// MARK: Owner-authored announcements, disabled by default; never fetch external news.
let dismissedBanner='';
function renderBanner(){
 let banner=document.getElementById('siteAnnouncement');if(banner)banner.remove();
 const b=config.banner;if(b?.text==='Newsroom · Nachrichten und Quellen entdecken')return;if(!b||!b.enabled||!b.text||b.text===dismissedBanner)return;const now=Date.now();if(b.start&&now<Date.parse(b.start)||b.end&&now>=Date.parse(b.end))return;
 banner=node('aside');banner.id='siteAnnouncement';banner.className='announcement tone-'+b.tone;banner.setAttribute('aria-label',translateText('Mitteilung',lang));
 const text=local('banner.text',b.text);banner.append(b.url?link(text,b.url,'',!b.url.startsWith('#')):node('span',text));
 if(b.dismissible){const close=node('button','×');close.setAttribute('aria-label',translateText('Mitteilung schließen',lang));close.onclick=()=>{dismissedBanner=b.text;banner.remove()};banner.append(close)}
 document.body.append(banner);
}

// Narrow bridge for sandboxed newsroom: fixed server-side feed allowlist.
addEventListener('message',async event=>{
 const frame=[...tabViews.values()].map(v=>v.querySelector('iframe')).find(f=>f&&event.source===f.contentWindow);if(!frame||event.data?.type!=='snow-feed')return;
 const {id,feed}=event.data;if(typeof id!=='string'||id.length>80||typeof feed!=='string')return;
 try{const r=await fetch(newsAPI({feed,channel:'newsroom'}));const data=await r.json();event.source.postMessage({type:'snow-feed-result',id,data},'*')}catch{event.source.postMessage({type:'snow-feed-result',id,data:{status:'unavailable',items:[]}},'*')}
});

// Shared Apple feed for the headline strip and newsroom source cards.
let appleItems=[],appleIndex=0,appleRefresh,appleRotate,appleLoading;
function paintAppleTicker(){
 const strip=$('appleNewsTicker');if(!strip)return;strip.replaceChildren();
 const badge=node('span','APPLE NEWS','apple-news-badge');strip.append(badge);
 if(!appleItems.length){strip.append(node('span',translateText(appleLoading?'Aktuelle Apple-News werden geladen …':'Apple-News momentan nicht erreichbar.',lang),'apple-news-title'));return;}
 const item=appleItems[appleIndex%appleItems.length];
 const a=link(item.source+' · '+item.title,item.link,'apple-news-title');a.title=item.title;strip.append(a);
 strip.append(node('span',translateText(item.sourceId==='apple'?'Offiziell':'News',lang),'apple-news-label'));
}
async function refreshAppleNews(){
 if(appleLoading)return;appleLoading=true;paintAppleTicker();
 try{const data=await api(newsAPI({channel:'banner'}));if(Array.isArray(data.items)){appleItems=data.items;appleIndex=appleItems.length?appleIndex%appleItems.length:0;const frame=activeFrame();frame?.contentWindow?.postMessage({type:'snow-apple-update'},'*');}}
 catch{}finally{appleLoading=false;paintAppleTicker();}
}
function renderAppleTicker(){
 const enabled=config.news?.bannerEnabled&&config.news.sources.some(s=>s.enabled&&s.banner&&s.feed);if(!enabled){$('appleNewsTicker')?.remove();document.body.classList.remove('has-apple-news');clearInterval(appleRefresh);clearInterval(appleRotate);appleRefresh=null;appleItems=[];return;}
 if(!$('appleNewsTicker')){const strip=node('aside');strip.id='appleNewsTicker';strip.className='apple-news-ticker';strip.setAttribute('aria-label','Aktuelle Apple-News');document.body.append(strip);document.body.classList.add('has-apple-news');}
 $('appleNewsTicker').setAttribute('aria-label',translateText('Aktuelle Apple-News',lang));
 if(!appleRefresh){refreshAppleNews();appleRefresh=setInterval(()=>{if(!document.hidden)refreshAppleNews()},60000);appleRotate=setInterval(()=>{if(!document.hidden&&appleItems.length){appleIndex++;paintAppleTicker()}},9000);}
 paintAppleTicker();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&config&&$('appleNewsTicker'))refreshAppleNews()});

// MARK: Scalable Aqua icons shared by the dock and tab navigation.
function setAquaIcon(container,id){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 32 32');svg.setAttribute('aria-hidden','true');
 const paths=id==='ipod'?['M7 2h18v28H7z','M10 5h12v10H10z','M21 23a5 5 0 1 0-10 0 5 5 0 0 0 10 0','M17 23a1 1 0 1 0-2 0 1 1 0 0 0 2 0']:id==='about'?['M16 13v12','M16 7v1']:id==='community'?['M16 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10','M7 29v-4a9 9 0 0 1 18 0v4','M5 13a4 4 0 1 0 0-8','M27 13a4 4 0 1 0 0-8','M2 24v-3a6 6 0 0 1 4-5','M30 24v-3a6 6 0 0 0-4-5']:['M5 4h22v24H5z','M9 9h14','M9 14h14','M9 19h6','M19 19h4','M9 23h6','M19 23h4'];
 for(const d of paths){const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',d);svg.append(path)}container.replaceChildren(svg);
}


/* MARK: SnowDesktop OS isolated local preview */
{
 const start=()=>{const menu=document.querySelector('.menu'),desktop=document.querySelector('.desktop');if(!menu||!desktop)return;
 const key='snowdesktop-os-preview-1';let s={space:1,windows:[],installed:['Notes','Finder','Store'],notes:'',events:[]};try{const v=JSON.parse(localStorage.getItem(key));if(v&&Array.isArray(v.windows)&&Array.isArray(v.installed))s={...s,...v}}catch{}
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(s))}catch{}};
 const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
 const btn=(label,fn)=>{const b=make('button',label);b.type='button';b.className='classic-btn';b.addEventListener('click',fn);return b};
 const layer=make('section');layer.id='snow-os-preview';layer.hidden=true;Object.assign(layer.style,{position:'absolute',inset:'0',zIndex:'7',background:'transparent',overflow:'hidden'});desktop.append(layer);
 const controls=make('div');Object.assign(controls.style,{position:'absolute',top:'40px',left:'15px',right:'15px',display:'flex',gap:'6px',flexWrap:'wrap',zIndex:'999'});layer.append(controls);
 const area=make('div');Object.assign(area.style,{position:'absolute',inset:'85px 8px 115px'});layer.append(area);
 let z=10;const catalog=['Notes','Finder','Store','Calculator','Clock','SnowCreator',...snowPublicApps().map(a=>a.id)];const event=t=>{s.events.unshift(t);s.events=s.events.slice(0,20);save()};
 const open=a=>{let w=s.windows.find(v=>v.a===a&&v.space===s.space);if(!w){w={a,space:s.space,x:25+s.windows.length%4*25,y:15+s.windows.length%4*20,w:a==='Store'||a==='SnowCreator'?760:350,h:a==='Store'||a==='SnowCreator'?480:230};s.windows.push(w);event(a+' geöffnet')}w.min=false;save();render(w)};
 const panel=(title,items)=>{const p=make('section');p.className='window';Object.assign(p.style,{position:'absolute',top:'5px',left:'10px',width:'min(450px,95%)',margin:'0',zIndex:'998',padding:'15px',maxHeight:'95%',overflow:'auto'});p.append(make('h3',title),btn('Schließen',()=>p.remove()));for(const [t,fn] of items)p.append(btn(t,()=>{p.remove();fn()}));area.append(p)};
 function render(focus){area.replaceChildren();controls.replaceChildren(btn('Zur normalen Ansicht',()=>{layer.hidden=true;document.getElementById('mainWindow').style.visibility='';}),btn('Exposé',()=>panel('Fenster',s.windows.map(w=>[w.a+' · Space '+w.space,()=>{s.space=w.space;w.min=false;save();render(w)}]))),btn('Space '+s.space,()=>panel('Spaces',[1,2,3].map(n=>['Space '+n,()=>{s.space=n;save();render()}]))),btn('🔔',()=>panel('Benachrichtigungen',s.events.map(t=>[t,()=>{}]))));for(const a of s.installed)controls.append(btn(a,()=>open(a)));
 for(const w of s.windows.filter(v=>v.space===s.space&&!v.min)){const e=make('section');e.className='window';Object.assign(e.style,{position:'absolute',margin:'0',left:Math.max(0,Math.min(w.x,area.clientWidth-200))+'px',top:Math.max(0,Math.min(w.y,area.clientHeight-100))+'px',width:Math.min(w.w,area.clientWidth)+'px',height:Math.min(w.h,area.clientHeight)+'px',display:'flex',flexDirection:'column',zIndex:String(w===focus?++z:10)});const h=make('div');h.className='titlebar';h.style.flexShrink='0';h.append(make('span',w.a));const lights=make('div');lights.className='lights';for(const [label,cls,fn] of [['Schließen','light',()=>{s.windows=s.windows.filter(v=>v!==w);save();render()}],['Minimieren','light yellow',()=>{w.min=true;save();render()}],['Maximieren','light green',()=>{if(w.old){Object.assign(w,w.old);delete w.old}else{w.old={x:w.x,y:w.y,w:w.w,h:w.h};Object.assign(w,{x:0,y:0,w:area.clientWidth,h:area.clientHeight})}save();render(w)}]]){const b=btn('',fn);b.className=cls;b.setAttribute('aria-label',label);lights.append(b)}h.append(lights);e.append(h);const c=make('div');Object.assign(c.style,{padding:'15px',overflow:'auto',flex:'1',color:'#222',background:'#f5f5f5'});e.append(c);const grip=make('div','◢');Object.assign(grip.style,{position:'absolute',right:'0',bottom:'0',cursor:'nwse-resize',touchAction:'none',padding:'4px'});e.append(grip);e.addEventListener('pointerdown',()=>e.style.zIndex=String(++z));
 const drag=(el,resize)=>{el.style.touchAction='none';el.addEventListener('pointerdown',p=>{if(p.target.closest('button'))return;p.preventDefault();el.setPointerCapture(p.pointerId);const x=p.clientX,y=p.clientY,o={...w};el.onpointermove=q=>{const dx=q.clientX-x,dy=q.clientY-y;if(resize){w.w=Math.max(200,Math.min(area.clientWidth-w.x,o.w+dx));w.h=Math.max(120,Math.min(area.clientHeight-w.y,o.h+dy));e.style.width=w.w+'px';e.style.height=w.h+'px'}else{w.x=Math.max(0,Math.min(area.clientWidth-200,o.x+dx));w.y=Math.max(0,Math.min(area.clientHeight-100,o.y+dy));e.style.left=w.x+'px';e.style.top=w.y+'px'}};el.onpointerup=el.onpointercancel=()=>{el.onpointermove=null;save()}})};drag(h,false);drag(grip,true);
 if(snowPublicApps().some(a=>a.id===w.a)){snowPublicRun(c,w.a)}else if(w.a==='SnowCreator'){snowCreatorPreview(c)}else if(w.a==='Notes'){const t=make('textarea');t.value=s.notes;t.style.width='100%';t.style.height='100%';t.oninput=()=>{s.notes=t.value;save()};c.append(t)}else if(w.a==='Store'){snowStoreGallery(c,catalog,s.installed,a=>{if(!s.installed.includes(a)){s.installed.push(a);save()}open(a)})}else if(w.a==='Finder'){for(const a of (w.a==='Store'?catalog:s.installed)){const p=make('p',a+' ');p.append(btn('Verwenden',()=>{if(!s.installed.includes(a)){s.installed.push(a);event(a+' hinzugefügt');render(w)}else open(a)}));c.append(p)}}else if(w.a==='Clock'){c.textContent=new Date().toLocaleString()}else if(w.a==='Calculator'){const a=make('input'),b=make('input'),op=make('select'),out=make('p');a.type=b.type='number';for(const v of ['+','-','×','÷'])op.append(new Option(v,v));c.append(a,op,b,btn('=',()=>{const x=Number(a.value),y=Number(b.value);out.textContent=String(op.value==='+'?x+y:op.value==='-'?x-y:op.value==='×'?x*y:y===0?'Nicht definiert':x/y)}),out)}area.append(e)}}
 menu.append(btn('SnowDesktop OS · Preview',()=>{layer.hidden=!layer.hidden;document.getElementById('mainWindow').style.visibility=layer.hidden?'':'hidden';if(!layer.hidden)render()}));const launchStore=()=>{layer.hidden=false;document.getElementById('mainWindow').style.visibility='hidden';if(!s.installed.includes('Store'))s.installed.push('Store');open('Store')};document.addEventListener('snowstore-open',launchStore);const dock=document.getElementById('dock');if(dock){const addSDK=()=>{if(dock.querySelector('[data-snow-sdk]'))return;const b=btn('SDK',launchStore);b.dataset.snowSdk='true';b.title='SnowStore SDK';b.setAttribute('aria-label','SnowStore SDK');b.style.cssText='min-width:58px;min-height:48px;border-radius:13px;background:linear-gradient(#b9e8ff,#2476c4);color:white;font-weight:bold;text-shadow:0 1px 2px #174778;box-shadow:inset 0 1px 1px white,0 3px 6px #0005';dock.append(b)};addSDK();new MutationObserver(addSDK).observe(dock,{childList:true});dock.style.setProperty('background','linear-gradient(180deg,rgba(255,255,255,.83),rgba(178,190,206,.62) 48%,rgba(99,117,142,.75))','important');dock.style.border='1px solid rgba(255,255,255,.7)';dock.style.borderRadius='19px';dock.style.boxShadow='inset 0 1px 1px white,0 8px 22px #0005';dock.style.backdropFilter='blur(18px)';}const storeLaunch=document.getElementById('snowstore-launch');if(storeLaunch&&dock)storeLaunch.parentElement.hidden=true;if(storeLaunch){storeLaunch.onclick=null;storeLaunch.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();launchStore()},true);}
 };if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
}



/* MARK: SnowCreator private static preview */
function snowCreatorPreview(c){
 const el=(tag,t)=>{const e=document.createElement(tag);if(t)e.textContent=t;return e};
 const key='snowcreator-draft-v1';let draft={name:'My App',html:'<h1>Hello SnowDesktop</h1>',css:'h1 { color: navy; }',js:''};
 try{const d=JSON.parse(localStorage.getItem(key));if(d&&['name','html','css','js'].every(k=>typeof d[k]==='string'))draft=d}catch{}
 const fields={};const report=el('pre','Noch nicht geprüft. Veröffentlichung gesperrt.');report.style.whiteSpace='pre-wrap';
 const frame=el('iframe');frame.setAttribute('sandbox','');frame.title='Isolated static preview';frame.style.cssText='width:100%;height:150px;background:white;border:1px solid #aaa';
 c.append(el('h3','SnowCreator SDK · Private Preview'),el('p','Lokaler Entwurf. JavaScript wird nicht ausgeführt. Keine Store-Freigabe.'));
 for(const k of ['name','html','css','js']){const label=el('label',k.toUpperCase());label.style.display='block';const t=el(k==='name'?'input':'textarea');t.value=draft[k];t.maxLength=30000;t.style.width='100%';if(k!=='name')t.rows=3;label.append(t);c.append(label);fields[k]=t;t.oninput=()=>{report.textContent='Entwurf geändert. Prüfung ungültig. Veröffentlichung gesperrt.';frame.srcdoc='';};}
 const button=(t,fn)=>{const b=el('button',t);b.type='button';b.className='classic-btn';b.onclick=fn;c.append(b);return b};
 const read=()=>Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value]));
 button('Entwurf speichern',()=>{try{localStorage.setItem(key,JSON.stringify(read()));report.textContent='Lokal gespeichert. Nicht freigegeben.'}catch{report.textContent='Speichern fehlgeschlagen.'}});
 button('Sicherheits-Vorprüfung',()=>{const d=read();const issues=[];if(d.js.trim())issues.push('JavaScript benötigt isolierte Laufzeitprüfung.');if(/<\s*(script|iframe|object|embed|form|meta|link|base|svg|math|style)\b|\bon\w+\s*=|\b(src|href|action|srcset)\s*=/i.test(d.html))issues.push('Aktive Elemente oder externe Referenzen erkannt.');if(/url\s*\(|@import|<|\\/i.test(d.css))issues.push('CSS enthält nicht erlaubte Referenzen.');if(d.html.length+d.css.length+d.js.length>30000)issues.push('Größenlimit überschritten.');report.textContent=(issues.length?issues.join('\n'):'Statische Vorprüfung ohne Treffer (keine Sicherheitsfreigabe).')+'\nLaufzeitprüfung: ausstehend\nRegressionstests: ausstehend\nDeveloper-Freigabe: ausstehend\nSnowStore: gesperrt';});
 button('Statische Vorschau',()=>{const d=read();const doc=new DOMParser().parseFromString(d.html,'text/html');const allowed=new Set(['H1','H2','H3','P','DIV','SPAN','B','STRONG','I','EM','UL','OL','LI','BR','PRE','CODE']);const clean=n=>{if(n.nodeType===3)return document.createTextNode(n.textContent);if(n.nodeType!==1||!allowed.has(n.tagName))return document.createTextNode('');const e=document.createElement(n.tagName);for(const child of n.childNodes)e.append(clean(child));return e};const root=el('div');for(const n of doc.body.childNodes)root.append(clean(n));const css=/url\s*\(|@import|<|\\/i.test(d.css)?'':d.css;frame.srcdoc='<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><style>'+css+'</style>'+root.innerHTML;});
 button('Prüfpaket exportieren',()=>{const d=read();const author=prompt('Öffentlicher Entwicklername (nicht verifiziert):','');if(author===null)return;if(!d.name.trim()||!author.trim()||JSON.stringify(d).length>35000){report.textContent='Name fehlt oder Projekt zu groß.';return}const blob=new Blob([JSON.stringify({schema:1,author:author.trim().slice(0,80),version:'1.0.0',...d},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download='snowcreator-review.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);report.textContent='Prüfpaket exportiert. Zur manuellen Developer-Prüfung weitergeben. Nicht veröffentlicht.';});
 const publish=button('SnowStore – Freigabe erforderlich',()=>{});publish.disabled=true;c.append(report,frame);
}

/* MARK: SnowStore Aqua gallery */
function snowStoreGallery(c,catalog,installed,activate){
 const make=(tag,t)=>{const e=document.createElement(tag);if(t)e.textContent=t;return e};
 const apps={Notes:['📝','Produktivität','Private Notizen erstellen'],Finder:['📁','System','Installierte Anwendungen finden'],Store:['🛍️','System','Anwendungen entdecken'],Calculator:['🧮','Werkzeuge','Berechnungen durchführen'],Clock:['🕰️','Werkzeuge','Datum und Uhrzeit'],SnowCreator:['🛠️','Entwicklung','Eigene HTML-, CSS- und JavaScript-Projekte entwickeln']};
 const button=(t,fn)=>{const b=make('button',t);b.type='button';b.className='classic-btn';b.onclick=fn;return b};
 const header=make('div');header.style.cssText='padding:16px;background:linear-gradient(#fff,#c9d9ee);border:1px solid #a6b7ca;border-radius:7px';header.append(make('h2','SnowStore'),make('p','Entdecke Apps für SnowDesktop'),button('Eigene App entwickeln',()=>{if(!installed.includes('SnowCreator')){activate('SnowCreator');return}activate('SnowCreator')}));c.append(header);
 const bar=make('div');bar.style.cssText='display:flex;gap:5px;flex-wrap:wrap;margin:12px 0';const search=make('input');search.placeholder='Apps suchen';search.type='search';bar.append(search);c.append(bar);const grid=make('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px';c.append(grid);let category='Alle';
 function draw(){grid.replaceChildren();for(const id of catalog){const published=snowPublicApps().find(a=>a.id===id);const [icon,cat,desc]=apps[id]||(published?['📦','Community',published.description]:['📦','Sonstige',id]);if(category==='Meine Apps'&&!installed.includes(id)||category!=='Alle'&&category!=='Meine Apps'&&cat!==category)continue;if(!(id+' '+desc).toLowerCase().includes(search.value.toLowerCase()))continue;const card=make('article');card.style.cssText='padding:12px;border:1px solid #bbb;border-radius:8px;background:linear-gradient(white,#e9edf2);color:#222';const i=make('div',icon);i.style.fontSize='36px';card.append(i,make('strong',published?published.name:id),make('p',desc),make('small',published?cat+' · '+published.author+' · '+published.version:cat),make('br'),button('Verwenden',()=>activate(id)));grid.append(card)}if(!grid.children.length)grid.append(make('p','Keine passenden Apps gefunden.'))}
 for(const cat of ['Alle','Produktivität','Werkzeuge','Entwicklung','Community','Meine Apps'])bar.append(button(cat,()=>{category=cat;draw()}));search.oninput=draw;draw();
}

/* MARK: Reviewed public catalog — maintained only through reviewed Git commits.
 * No browser write path. Only static text apps supported by this runtime.
 * Each entry requires a separate human-reviewed source change and preview tests.
 */
function snowPublicApps(){
 return Object.freeze([
  // Approved community releases are added here by a maintainer after review.
 ]);
}
function snowPublicRun(container,id){
 const app=snowPublicApps().find(a=>a.id===id);
 if(!app)return;
 const heading=document.createElement('h2');heading.textContent=app.name;
 const author=document.createElement('p');author.textContent=app.author+' · '+app.version;
 const body=document.createElement('pre');body.style.whiteSpace='pre-wrap';body.textContent=String(app.text||'').slice(0,30000);
 container.append(heading,author,body);
}

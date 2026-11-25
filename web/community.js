import {communityLanguage, communityText} from './community-i18n.js';
import {localizedServerError,readLanguageChoice,saveLanguageChoice} from './language-choice.js';

const $ = id => document.getElementById(id);
const queryLanguage = new URLSearchParams(location.search).get('lang');
const language = communityLanguage((queryLanguage !== 'auto' && queryLanguage) || document.documentElement.lang || navigator.language);
const t = (key, values) => communityText(language, key, values);
const number = new Intl.NumberFormat(language);
const dateFormat = new Intl.DateTimeFormat(language, {dateStyle: 'medium', timeStyle: 'short'});
const date = value => {
  const time = new Date(value);
  return Number.isNaN(time.getTime()) ? '' : dateFormat.format(time);
};
const navigation = [
  ['home','🏠'], ['discover','🧭'], ['friends','👥'], ['groups','🌐'],
  ['notifications','🔔'], ['messages','✉️'], ['bookmarks','🔖'], ['moderation','🛡️'],
];
const privateViews = new Set(['friends','messages','notifications','bookmarks','moderation']);
const symbols = {Apple:'💻', Gaming:'🎮', Anime:'🌸', Community:'✨', 'Mac & macOS':'💻', 'iPhone & iOS':'📱', 'iPad & iPadOS':'📱', 'Watch & Zubehör':'⌚', 'Apps & Entwicklung':'🧩', SnowDesktop:'❄️', 'Allgemeine Hilfe':'💬'};
const categoryKeys = {Gaming:'catGaming', Anime:'catAnime', Community:'catCommunity', 'Watch & Zubehör':'catWatch', 'Apps & Entwicklung':'catApps', 'Allgemeine Hilfe':'catHelp'};
const topicLabel = name => categoryKeys[name] ? t(categoryKeys[name]) : name;
const moderatorActions = {rights:'rights',hide:'hide',restore:'restore',edit:'edit',lock:'lock',pin:'pin',dismiss:'dismiss',ban:'timeout','permanent-ban':'ban',timeout:'timeout',unban:'unban',warn:'warning'};
let session = {signedIn:false,rights:[],categories:[]};
let sequence = 0;
let searchTimer;
let authReady = false;
const can = right => session.rights.includes(right);
const el = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined && text !== null) element.textContent = String(text);
  return element;
};
const glyph = value => { const span = el('span','glyph',value); span.setAttribute('aria-hidden','true'); return span; };
const para = value => el('p', '', value);
const empty = key => el('p','empty',t(key));
const localizedHref = pathname => {
  const u = new URL(pathname, location.origin);
  if (queryLanguage) u.searchParams.set('lang', queryLanguage);
  return u;
};
function link(text, href, top = false) {
  const a = el('a', 'text-link', text);
  a.href = href;
  if (top) a.target = '_top';
  return a;
}
function showError(error) {
  const message = error?.message || t('service');
  const target = $('dialog').open ? $('dialogBody').querySelector('.form-error') : null;
  if (target) target.textContent = message;
  else $('status').textContent = message;
}
function button(label, fn, className = 'aqua') {
  const b = el('button', className, label);
  b.type = 'button';
  b.addEventListener('click', async () => {
    if (b.disabled) return;
    b.disabled = true;
    try { await fn(); } catch (error) { showError(error); } finally { b.disabled = false; }
  });
  return b;
}
function input(type, placeholder, limit) {
  const i = el('input');
  i.type = type;
  if (placeholder) { i.placeholder = placeholder; i.setAttribute('aria-label', placeholder); }
  if (limit) i.maxLength = limit;
  return i;
}
function label(text, field) { const wrapper = el('label','',text); wrapper.append(field); return wrapper; }
function errorLine() { const error = el('p','form-error'); error.setAttribute('role','alert'); return error; }
function dialog(title, ...content) {
  $('dialogTitle').textContent = title;
  $('dialogBody').replaceChildren(...content);
  if (!$('dialog').open) $('dialog').showModal();
}
function closeDialog() { if ($('dialog').open) $('dialog').close(); }
function form(submitLabel, fields, onSubmit) {
  const node = el('form','form-grid');
  const error = errorLine();
  const submit = el('button','aqua', submitLabel);
  submit.type = 'submit';
  node.append(...fields, error, submit);
  node.onsubmit = async e => {
    e.preventDefault();
    if (submit.disabled || !node.reportValidity()) return;
    error.textContent = '';
    submit.disabled = true;
    try { await onSubmit(); } catch (failure) { error.textContent = failure?.message || t('service'); }
    finally { submit.disabled = false; }
  };
  return node;
}
function panel(title) {
  const node = el('section','sheet');
  node.append(el('h2','',title));
  return node;
}
function stack(...items) { const row = el('div','stack-row'); row.append(...items); return row; }
function actions(...items) { const row = el('div','row-actions'); row.append(...items); return row; }
async function api(path, data) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    let response;
    try {
      const endpoint = new URL('/api/forum' + path,location.origin);
      endpoint.searchParams.set('lang',language);
      response = await fetch(endpoint, {
        method: data === undefined ? 'GET' : 'POST',
        credentials: 'same-origin', cache: 'no-store', signal: controller.signal,
        ...(data === undefined ? {} : {headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)}),
      });
    } catch { throw Error(t('offline')); }
    const value = await response.json().catch(() => null);
    if (response.ok && value) return value;
    const key = {400:'badInput',401:'joinText',403:'forbidden',404:'missing',409:'conflict',422:'badInput',428:'signIn',429:'rate'}[response.status];
    throw Error(await localizedServerError(value?.error,language,t(key || 'service')));
  } finally { clearTimeout(timer); }
}
const qp = values => new URLSearchParams(Object.entries(values).filter(([,v])=>v !== '' && v !== null && v !== undefined)).toString();
function current() {
  const u = new URL(location.href);
  const p = u.searchParams;
  let view = p.get('view') || 'home';
  if (!navigation.some(([name])=>name === view)) view = 'home';
  const id = p.get('post') || u.hash.slice(1);
  return {view, id, q:(p.get('q')||'').slice(0,100), category:p.get('category')||'', sort:['popular','top'].includes(p.get('sort')) ? p.get('sort') : 'latest',
    page:Math.max(0, Math.min(500, parseInt(p.get('page'), 10) || 0)), handle:(p.get('handle')||'').slice(0,80)};
}
function navigate(params = {}, {replace=false,focus=false}={}) {
  const u = new URL(location.href);
  for (const k of ['view','post','q','category','sort','page','handle']) u.searchParams.delete(k);
  u.hash = '';
  for (const [key,value] of Object.entries(params)) if (value !== '' && value !== null && value !== undefined) u.searchParams.set(key,String(value));
  if (u.href !== location.href) history[replace ? 'replaceState' : 'pushState']({},'',u);
  closeDialog();
  toggleMobile(false);
  if (focus) $('main').focus({preventScroll:true});
  return render();
}
function goView(view) { return navigate(view === 'home' ? {} : {view}, {focus:true}); }
function feedParams(state) { return {view:state.view,sort:state.sort,q:state.q,category:state.category,page:state.page}; }
function threadLink(id) { const u=localizedHref('/forum');u.searchParams.set('post',id);return u; }
function classicLink(id) { const u=localizedHref('/forum/classic');u.hash=id || '';return u; }
function toggleMobile(open) {
  $('sidebarContents').classList.toggle('open',open);
  $('toggleMenu').setAttribute('aria-expanded',String(open));
}
function joinPanel() { const p = panel(t('signIn'));p.append(para(t('joinText')),link(t('signIn'), localizedHref('/account'),true));return p; }
function profileForm() {
  const handle = input('text',t('handle'),24);
  handle.required=true;handle.minLength=3;handle.pattern='[A-Za-z0-9_\\-]+';
  dialog(t('setHandle'),form(t('confirm'),[label(t('handle'),handle)],async()=>{
    await api('/profile',{handle:handle.value.trim()});session=await api('/session');closeDialog();await render();
  }));
}
function readyToWrite() {
  if (!session.signedIn) { dialog(t('signIn'),para(t('joinText')),link(t('signIn'),localizedHref('/account'),true));return false; }
  if (session.ban) { dialog(t('moderation'),para(restrictionText(session.ban)));return false; }
  if (!session.profile) { profileForm();return false; }
  return true;
}
function restrictionText(member) {
  const end = Number(member.until_ms);
  const permanent = member.permanent || end >= Date.UTC(9990,0,1);
  return (permanent ? t('permanentlyBanned') : t('bannedUntil',{date:date(end)})) + (member.reason ? ' · ' + member.reason : '');
}
function refreshNav(state) {
  $('identity').textContent=session.profile?.handle || (session.signedIn ? t('setHandle') : t('guest'));
  $('navigation').replaceChildren(...navigation.filter(([name])=>name !== 'moderation'||session.moderator).map(([name,icon])=>{
    const b=button('',()=>goView(name),'nav-item');b.append(glyph(icon),el('span','',t(name)));
    if(state.view===name && !state.id)b.setAttribute('aria-current','page');
    return b;
  }));
  $('topics').replaceChildren(...['Apple','Gaming','Anime'].map(name=>{
    const b=button('',()=>navigate({category:state.category===name ? '' : name}),'topic');
    b.setAttribute('aria-pressed',String(state.category===name));
    b.append(glyph(name==='Apple'?'🍎':symbols[name]),el('span','',topicLabel(name)));
    return b;
  }));
  $('classicLink').href=classicLink(state.id);
  const feed = !state.id && ['home','discover','bookmarks'].includes(state.view);
  $('toolbar').hidden=!feed;
  $('composeLine').hidden=!feed || state.view==='bookmarks';
  if ($('search').value !== state.q) $('search').value=state.q;
  $('sortBar').hidden=state.view==='bookmarks';
  $('sortBar').replaceChildren(...[['latest','✦'],['popular','⌁'],['top','↑']].map(([sort,icon])=>{
    const b=button('',()=>navigate({...feedParams(state),sort,page:0}),'plain');
    b.setAttribute('aria-pressed',String(state.sort===sort));b.append(glyph(icon),document.createTextNode(' '+t(sort)));return b;
  }));
  const warning=session.warnings?.[0];
  $('notice').hidden=!session.ban && !warning;
  $('notice').textContent=session.ban ? restrictionText(session.ban) : warning ? t('warning')+' · '+warning.reason : '';
}
async function imageData(file) {
  if(!file) return '';
  if(!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>15_000_000) throw Error(t('errorImage'));
  const blob=URL.createObjectURL(file), image=new Image();
  try {
    await new Promise((resolve,reject)=>{ image.onload=resolve; image.onerror=()=>reject(Error(t('errorImage'))); image.src=blob; });
    for(const maxSize of [1200,900,640,420]){
      const scale=Math.min(1,maxSize/Math.max(image.naturalWidth,image.naturalHeight));
      const canvas=el('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      const ctx=canvas.getContext('2d');if(!ctx)throw Error(t('errorImage'));
      ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const encoded=canvas.toDataURL('image/jpeg',.76);
      if(encoded.length<=260000 && encoded.startsWith('data:image/jpeg;base64,'))return encoded;
    }
    throw Error(t('errorLimit'));
  } finally {URL.revokeObjectURL(blob);}
}
function composer() {
  if(!readyToWrite()) return;
  const title=input('text','',160);title.required=true;title.minLength=1;
  const body=el('textarea');body.required=true;body.maxLength=20000;body.rows=7;
  const select=el('select');
  for(const name of session.categories) select.append(new Option(topicLabel(name),name));
  if(session.categories.includes(current().category)) select.value=current().category;
  else if(session.categories.includes('Community')) select.value='Community';
  const attachment=input('file');attachment.accept='image/png,image/jpeg,image/webp';
  const preview=el('img');preview.alt=t('image');preview.hidden=true;
  let encodedPromise=Promise.resolve('');
  const remove=button(t('removeImage'),()=>{
    attachment.value='';encodedPromise=Promise.resolve('');preview.hidden=true;preview.removeAttribute('src');remove.hidden=true;
  },'plain');
  remove.hidden=true;
  const f=form(t('publish'),[label(t('title'),title),label(t('category'),select),label(t('body'),body),label(t('attach'),attachment),preview,remove],async()=>{
    const image=await encodedPromise;
    const result=await api('/post',{title:title.value.trim(),body:body.value.trim(),category:select.value,image});
    await navigate({post:result.id});
  });
  attachment.onchange=async()=>{
    const pending=imageData(attachment.files[0]);encodedPromise=pending;
    f.querySelector('.form-error').textContent='';preview.hidden=true;remove.hidden=!attachment.files[0];
    try {const data=await pending;if(pending!==encodedPromise)return;if(data){preview.src=data;preview.hidden=false;}}
    catch(error){if(pending===encodedPromise)f.querySelector('.form-error').textContent=error.message;}
  };
  dialog(t('create'),f);title.focus();
}
async function sharePost(post) {
  const url=threadLink(post.parent_id||post.id).href;
  if(typeof navigator.share==='function') {
    try {await navigator.share({title:post.title||'SnowCommunity',url});return;} catch(error) {if(error.name==='AbortError')return;}
  }
  try {await navigator.clipboard.writeText(url);$('status').textContent=t('copied');}
  catch {
    const field=input('url',t('share'));field.className='copy-field';field.value=url;field.readOnly=true;
    const select=()=>{field.focus();field.select();};
    dialog(t('share'),field,button(t('copy'),async()=>{
      select();const copied=document.execCommand?.('copy');if(copied){closeDialog();$('status').textContent=t('copied');}
    }));select();
  }
}
async function profile(handle) {
  if(!handle) {if(session.signedIn)profileForm();else readyToWrite();return;}
  const data=await api('/profile?'+qp({handle}));
  const box=el('div');box.append(para(t('since',{date:date(data.profile.created_at)})),para(t('writtenPosts')+' · '+number.format(Number(data.stats?.posts||0))));
  if(handle === session.profile?.handle)box.append(link(t('manageAccount'),localizedHref('/account'),true));
  if(data.posts?.length)box.append(el('h3','',t('memberPosts',{name:handle})));
  for(const post of data.posts||[])box.append(stack(button(post.title||post.body.slice(0,100),()=>navigate({post:post.parent_id||post.id}),'plain')));
  dialog(handle,box);
}
function reasonDialog(title, fn) {
  const reason=el('textarea');reason.rows=4;reason.minLength=5;reason.maxLength=1000;reason.required=true;
  dialog(title,form(t('confirm'),[label(t('reason'),reason)],()=>fn(reason.value.trim())));
}
function postMenu(p) {
  const box=el('div','form-grid'),id=p.parent_id||p.id;
  if(!p.parent_id)box.append(button(t(p.following?'unsave':'save'),async()=>{
    if(!readyToWrite())return;await api('/follow',{id:p.id,enabled:!p.following});p.following=!p.following;closeDialog();if(current().view==='bookmarks')await render();
  }));
  box.append(button(t('report'),()=>{
    if(!readyToWrite())return;
    reasonDialog(t('report'),async reason=>{await api('/report',{id:p.id,reason});closeDialog();$('status').textContent=t('reported');});
  }));
  if(p.mine||can('posts'))box.append(button(t('hide'),()=>reasonDialog(t('hide'),async reason=>{
    await api('/delete',{id:p.id,reason});closeDialog();if(current().id===p.id)await goView('home');else await render();
  })));
  if(can('members'))box.append(button(t('history'),()=>memberHistory({handle:p.handle})));
  if(p.mine||can('edit')){
    box.append(button(t('edit'),()=>{
      const title=input('text','',160);title.required=!p.parent_id;title.value=p.title||'';
      const text=el('textarea');text.rows=6;text.maxLength=20000;text.required=true;text.value=p.body||'';
      const fields=p.parent_id?[]:[label(t('title'),title)];fields.push(label(t('body'),text));
      dialog(t('edit'),form(t('confirm'),fields,async()=>{await api('/edit',{id:p.id,title:title.value.trim(),body:text.value.trim()});closeDialog();await render();}));
    }));
  }
  if(!p.parent_id && can('threads')) {
    for(const [route,field,on,off] of [['lock','locked','lock','topicOpen'],['pin','pinned','pin','unpin']]){
      box.append(button(t(p[field]?off:on),async()=>{await api('/'+route,{id:p.id,enabled:!p[field]});closeDialog();await render();}));
    }
  }
  box.append(link(t('classic'),classicLink(id)));
  dialog(t('moreOptions'),box,errorLine());
}
function commentRow(comment) {
  const item=el('div','comment');
  const author=el('strong','',comment.handle);
  item.append(author,document.createTextNode(' · '+comment.body));
  return item;
}
function countText(count,singular,plural) {
  return t(count===1?singular:plural,{n:number.format(count)});
}
function card(p, threadView=false, fullData=null) {
  const node=el('article','post-card');
  const top=el('div','author-row'), icon=el('span','avatar',symbols[p.category]||'👤');
  icon.setAttribute('aria-hidden','true');
  const author=el('div','author-block');author.append(button(p.handle,()=>profile(p.handle),'author-button flat'));
  const byline=[p.category?topicLabel(p.category):'',date(p.created_at),p.pinned?t('pinned'):'',p.locked?t('locked'):''].filter(Boolean);
  author.append(el('small','byline',byline.join(' · ')));
  const menu=button('•••',()=>postMenu(p),'plain more-actions');menu.setAttribute('aria-label',t('moreOptions'));
  top.append(icon,author,menu);node.append(top);
  const body=el('div','post-text');
  if(p.title)body.append(el('strong','',p.title),document.createTextNode(' — '));
  body.append(document.createTextNode(p.body||''));
  node.append(body);
  if(p.image && /^data:image\/(?:png|jpeg|webp);base64,/i.test(p.image)){
    const img=el('img','post-image');img.src=p.image;img.alt=t('image');img.loading='lazy';node.append(img);
  } else if(!p.parent_id) {
    const cover=el('div','cover');cover.setAttribute('aria-hidden','true');cover.append(el('span','symbol',symbols[p.category]||'✨'));node.append(cover);
  }
  const count=()=>Number(p.votes||0);
  const like=button('',async()=>{
    if(!readyToWrite())return;
    const enabled=!p.voted;
    await api('/vote',{id:p.id,enabled});
    p.votes=Math.max(0,count()+(enabled?1:-1));p.voted=enabled;likeText();
  },'action');
  function likeText(){like.setAttribute('aria-pressed',String(!!p.voted));like.replaceChildren(glyph(p.voted?'♥':'♡'),document.createTextNode(countText(count(),'likeOne','likes')));}
  likeText();
  const replies=el('div','comment-list');
  let loaded=threadView, expanded=threadView, answerPage=0;
  const allAnswers=(fullData?.answers||[]).slice();
  let visible=(p.comments||[]).slice(0,2);
  let moreAnswers=!!fullData?.more;
  let pendingComments=false;
  const replyInput=input('text',t('comment'),20000);replyInput.required=true;replyInput.minLength=1;
  const comments=button('',async()=>{
    if(threadView){replyInput.focus();return;}
    if(!loaded){
      const data=await api('/thread?'+qp({id:p.id}));allAnswers.splice(0,allAnswers.length,...(data.answers||[]));moreAnswers=!!data.more;loaded=true;
    }
    expanded=!expanded;drawReplies();comments.setAttribute('aria-expanded',String(expanded));
    if(expanded && !p.replies) replyInput.focus();
  },'action');
  function commentsText(){comments.replaceChildren(glyph('💬'),document.createTextNode(countText(Number(p.replies||0),'commentOne','comments')));}
  commentsText();comments.setAttribute('aria-expanded',String(expanded));
  const share=button('',()=>sharePost(p),'action');share.append(glyph('↗'),document.createTextNode(t('share')));
  const bar=el('div','actions');bar.append(like,comments,share);node.append(bar,replies);
  function drawReplies(){
    const data=expanded?allAnswers:visible;
    replies.replaceChildren(...data.map(commentRow));
    if(expanded&&moreAnswers)replies.append(button(t('moreComments'),async()=>{
      const next=await api('/thread?'+qp({id:p.id,page:answerPage+1}));answerPage++;allAnswers.push(...next.answers);moreAnswers=!!next.more;drawReplies();
    },'plain'));
  }
  drawReplies();
  if(p.locked&&!can('threads')) {node.append(para(t('readOnly')));return node;}
  const f=el('form','comment-form'),send=el('button','send','➤');send.type='submit';send.setAttribute('aria-label',t('send'));
  f.append(replyInput,send);node.append(f);
  f.onsubmit=async e=>{
    e.preventDefault();if(pendingComments||!readyToWrite())return;
    const value=replyInput.value.trim();if(!value)return;
    send.disabled=true;pendingComments=true;
    try {
      const data=await api('/post',{parent:p.id,body:value});
      const c={id:data.id,body:value,handle:session.profile.handle,created_at:new Date().toISOString()};
      if(loaded){allAnswers.push(c);}
      visible=[...visible,c].slice(-2);p.replies=Number(p.replies||0)+1;commentsText();drawReplies();replyInput.value='';
    } catch(error){showError(error);} finally {send.disabled=false;pendingComments=false;}
  };
  return node;
}
function memberSearch(initial, onSearch) {
  const f=el('form','member-search'), field=input('search',t('searchPeople'),80), submit=el('button','aqua',t('find'));
  field.value=initial;submit.type='submit';f.append(field,submit);
  f.onsubmit=async e=>{e.preventDefault();if(submit.disabled)return;submit.disabled=true;try{await onSearch(field.value.trim());}catch(err){showError(err);}finally{submit.disabled=false;}};
  return f;
}
function confirmation(title, content, fn) {dialog(title,para(content),form(t('confirm'),[],fn));}
function friendAction(handle, action, labelKey) {
  const run=async()=>{await api('/friend',{handle,action});closeDialog();await render();};
  return button(t(labelKey),()=>action==='remove'?confirmation(t(labelKey),handle,run):run(),'plain');
}
async function friends(state) {
  const data=await api('/friends?'+qp({q:state.q}));
  const box=panel(t('friends'));box.append(memberSearch(state.q,q=>navigate({view:'friends',q})));
  const accepted=new Set(data.friends.map(u=>u.handle));
  const incoming=new Set(data.incoming.map(u=>u.handle)), outgoing=new Set(data.outgoing.map(u=>u.handle));
  const person=u=>button(u.handle,()=>profile(u.handle),'author-button flat');
  if(state.q){box.append(el('h3','',t('searchResults')));if(!data.people?.length)box.append(empty('noResults'));
    for(const u of data.people||[]){const row=stack(person(u));
      if(u.handle!==session.profile?.handle&&!accepted.has(u.handle)&&!incoming.has(u.handle)&&!outgoing.has(u.handle))row.append(friendAction(u.handle,'request','friendRequest'));box.append(row);}
  }
  if(data.incoming.length)box.append(el('h3','',t('requests')));
  for(const u of data.incoming)box.append(stack(person(u),actions(friendAction(u.handle,'accept','accept'),friendAction(u.handle,'decline','decline'))));
  if(data.outgoing.length)box.append(el('h3','',t('sentRequests')));
  for(const u of data.outgoing)box.append(stack(person(u),friendAction(u.handle,'cancel','cancelRequest')));
  box.append(el('h3','',t('friends')));
  if(!data.friends.length)box.append(empty('noFriends'));
  for(const u of data.friends)box.append(stack(person(u),actions(button(t('writeMessage'),()=>navigate({view:'messages',handle:u.handle}),'plain'),friendAction(u.handle,'remove','removeFriend'))));
  return box;
}
async function groups() {
  const data=await api('/groups');const box=panel(t('groups'));
  for(const g of data.groups) {
    const name=g.name;
    const row=stack(el('strong','',(g.icon||symbols[name]||'🌐')+' '+topicLabel(name)),para(t('membership',{n:number.format(Number(g.members||0))})));
    row.append(actions(button(t(g.joined?'groupLeave':'groupJoin'),async()=>{
      if(!readyToWrite())return;await api('/group',{name,joined:!g.joined});await render();
    }),button(t('groupPosts'),()=>navigate({category:name}),'plain')));
    box.append(row);
  }
  if(!data.groups.length)box.append(empty('noActivity'));
  return box;
}
async function chooseRecipient() {
  const data=await api('/friends');
  if(!data.friends.length){dialog(t('newMessage'),empty('noFriends'),button(t('friends'),()=>goView('friends')));return;}
  const select=el('select');select.required=true;
  for(const f of data.friends)select.append(new Option(f.handle,f.handle));
  dialog(t('newMessage'),form(t('continue'),[label(t('chooseFriend'),select)],()=>navigate({view:'messages',handle:select.value})));
}
async function messages(state) {
  const box=panel(state.handle ? state.handle : 'SnowChat');
  if(!state.handle) {
    const data=await api('/messages');box.append(button(t('newMessage'),chooseRecipient));
    for(const c of data.conversations||[])box.append(stack(button(c.handle,()=>navigate({view:'messages',handle:c.handle}),'author-button flat'),para(c.body),el('small','byline',date(c.created_at))));
    if(!data.conversations?.length)box.append(empty('noThreads'));
    return box;
  }
  const data=await api('/messages?'+qp({handle:state.handle}));
  box.append(button(t('messages'),()=>goView('messages'),'plain'));
  const stream=el('div');
  const messageRow=msg=>stack(el('strong','',msg.mine?t('you'):msg.handle),para(msg.body),el('small','byline',date(msg.created_at)));
  const chronological=data.messages||[];
  const seen=new Set(chronological.map(m=>m.id));
  if(data.unread)api('/chat-read',{handle:state.handle}).catch(()=>{});
  let refreshing=false;
  const timer=setInterval(async()=>{
    if(!stream.isConnected){clearInterval(timer);return;}
    if(document.hidden||refreshing)return;
    refreshing=true;
    try{const latest=await api('/messages?'+qp({handle:state.handle}));if(latest.unread)await api('/chat-read',{handle:state.handle});for(const m of latest.messages||[]){if(!seen.has(m.id)){seen.add(m.id);stream.append(messageRow(m));}}}catch(error){$('status').textContent=error.message;}finally{refreshing=false;}
  },5000);
  stream.append(...chronological.map(messageRow));
  let oldest=chronological[0]?.created_at;
  const previous=button(t('olderMessages'),async()=>{
    if(!oldest)return;
    const earlier=await api('/messages?'+qp({handle:state.handle,before:oldest}));
    stream.prepend(...earlier.messages.filter(m=>!seen.has(m.id)).map(m=>{seen.add(m.id);return messageRow(m);}));
    oldest=earlier.messages[0]?.created_at;
    previous.hidden=!earlier.more||!oldest;
  },'plain');
  previous.hidden=!data.more||!oldest;box.append(previous,stream);
  const body=el('textarea');body.maxLength=4000;body.required=true;body.rows=3;
  box.append(form(t('send'),[label(t('writeMessage'),body)],async()=>{
    await api('/message',{handle:state.handle,body:body.value.trim()});await render();
  }));
  return box;
}
const noticeKeys={like:'noticeLike',comment:'noticeComment','friend-request':'noticeRequest','friend-accepted':'noticeAccepted',message:'noticeMessage',mention:'noticeMention'};
async function notifications() {
  const data=await api('/notifications');const box=panel(t('notifications'));
  if(!data.items?.length){box.append(empty('noNotices'));return box;}
  if(data.items.some(item=>!item.read))box.append(button(t('markRead'),async()=>{await api('/notifications/read',{});await render();}));
  for(const item of data.items) {
    const key=noticeKeys[item.kind];
    const row=stack(el('strong','',key?t(key,{name:item.handle||'SnowCommunity'}):t('notifications')),el('small','byline',date(item.created_at)));
    if(!item.read)row.append(el('span','pill',t('unread')));
    if(item.post_id)row.append(button(t('view'),()=>navigate({post:item.post_id}),'plain'));
    else if(item.kind==='message')row.append(button(t('read'),()=>navigate({view:'messages',handle:item.handle}),'plain'));
    else if(item.kind==='friend-request'||item.kind==='friend-accepted')row.append(button(t('friends'),()=>goView('friends'),'plain'));
    box.append(row);
  }
  return box;
}
function logItem(e) {
  const key=moderatorActions[e.action];
  const row=stack(el('strong','',key?t(key):t('moderation')),el('small','byline',date(e.created_at)));
  if(e.reason)row.append(para(e.reason));
  return row;
}
async function memberHistory(member) {
  const data=await api('/history?'+qp(member.user_id?{userId:member.user_id}:{handle:member.handle}));
  const u=data.member;const box=el('section');
  box.append(el('h3','',u.handle));
  if(Number(u.until_ms)>Date.now())box.append(para(restrictionText(u)));
  const run=async(action,settings={})=>{
    await api('/'+action,{userId:u.user_id,...settings});
    await memberHistory(u);
  };
  const sanctions=actions(button(t('warn'),()=>reasonDialog(t('warn'),reason=>run('warn',{reason}))),
    button(t('timeout'),()=>{
      const reason=el('textarea');reason.required=true;reason.minLength=5;reason.maxLength=1000;reason.rows=3;
      const select=el('select');
      for(const h of [1,6,24,72,168,720,8760])select.append(new Option(h<24?t('hours',{n:number.format(h)}):t('days',{n:number.format(h/24)}),String(h)));
      dialog(t('timeout')+' · '+u.handle,form(t('confirm'),[label(t('reason'),reason),label(t('duration'),select)],()=>run('ban',{reason:reason.value.trim(),hours:Number(select.value)})));
    }),button(t('ban'),()=>reasonDialog(t('ban')+' · '+u.handle,reason=>run('ban',{permanent:true,reason}))));
  if(Number(u.until_ms)>Date.now())sanctions.append(button(t('unban'),()=>confirmation(t('unban'),u.handle,()=>run('unban'))));
  box.append(sanctions);
  for(const [key,items] of [['reportHistory',data.reports],['events',data.events],['writtenPosts',data.posts]]) {
    if(key==='reportHistory'&&!can('reports'))continue;
    box.append(el('h3','',t(key)));
    if(!items?.length){box.append(empty('noActivity'));continue;}
    for(const item of items) {
      if(key==='events'){box.append(logItem(item));continue;}
      const row=stack(el('small','byline',date(item.created_at)),para(item.reason||item.title||item.body||''));
      if(item.title&&item.body)row.append(para(item.body));
      if(key==='writtenPosts'&&!item.hidden)row.append(button(t('view'),()=>navigate({post:item.parent_id||item.id}),'plain'));
      box.append(row);
    }
  }
  dialog(t('history'),box,errorLine());
}
async function moderatorMembers(q='',page=0) {
  const data=await api('/members?'+qp({q,page}));
  const box=el('section');
  box.append(memberSearch(q,value=>moderatorMembers(value)));
  for(const u of data.members||[]){
    const row=stack(el('strong','',u.handle),button(t('history'),()=>memberHistory(u),'plain'));
    if(Number(u.until_ms)>Date.now())row.append(para(restrictionText(u)));
    box.append(row);
  }
  if(!data.members?.length)box.append(empty('noResults'));
  if(page||data.more)box.append(actions(...[page?button(t('prev'),()=>moderatorMembers(q,page-1)):null,data.more?button(t('continue'),()=>moderatorMembers(q,page+1)):null].filter(Boolean)));
  dialog(t('manageMembers'),box,errorLine());
}
async function moderation() {
  if(!session.moderator)throw Error(t('forbidden'));
  const [data,reported]=await Promise.all([api('/moderation'),can('reports')?api('/reports'):{reports:[]}]);
  const box=panel(t('moderation'));
  if(can('members'))box.append(button(t('manageMembers'),()=>moderatorMembers()));
  if(can('reports')) {
    box.append(el('h3','',t('reports')));
    if(!reported.reports.length)box.append(empty('noActivity'));
    for(const r of reported.reports){
      const row=stack(el('strong','',r.title||r.handle),el('small','byline',r.handle+' · '+date(r.created_at)),para(r.body),para(t('reportReason')+' · '+r.reason));
      const controls=actions(button(t('view'),()=>navigate({post:r.parent_id||r.post_id}),'plain'),
        button(t('dismiss'),()=>confirmation(t('dismiss'),r.reason,async()=>{await api('/dismiss',{id:r.post_id});closeDialog();await render();}),'plain'));
      if(can('members'))controls.append(button(t('history'),()=>memberHistory({user_id:r.user_id,handle:r.handle}),'plain'));
      if(can('posts'))controls.append(button(t('hide'),()=>reasonDialog(t('hide'),async reason=>{await api('/delete',{id:r.post_id,reason});closeDialog();await render();}),'plain'));
      row.append(controls);box.append(row);
    }
  }
  if(can('posts')){
    box.append(el('h3','',t('hidden')));if(!data.hidden.length)box.append(empty('noActivity'));
    for(const p of data.hidden)box.append(stack(el('strong','',p.title||p.handle),para(p.body),button(t('restore'),async()=>{await api('/restore',{id:p.id});await render();},'plain')));
  }
  box.append(el('h3','',t('events')));if(!data.events.length)box.append(empty('noActivity'));
  for(const e of data.events){const row=logItem(e);if(e.target)row.append(el('small','muted',e.target));box.append(row);}
  return box;
}
async function feed(state) {
  const data=await api('/threads?'+qp({q:state.q,category:state.category,filter:state.view==='bookmarks'?'following':state.sort,page:state.page}));
  const content=document.createDocumentFragment();
  if(state.view==='discover'){
    const topics=el('div','row-actions discover-topics');
    const all=button(t('chooseTopic'),()=>navigate({...feedParams(state),category:'',page:0}),'plain');all.setAttribute('aria-pressed',String(!state.category));topics.append(all);
    for(const c of session.categories){const b=button(topicLabel(c),()=>navigate({...feedParams(state),category:c,page:0}),'plain');b.setAttribute('aria-pressed',String(state.category===c));topics.append(b);}
    content.append(topics);
  } else if(state.category||state.view==='bookmarks') {
    const heading=el('h2','section-title',state.category?topicLabel(state.category):t('bookmarks'));
    content.append(heading);
  }
  if(!data.threads.length)content.append(empty(state.q||state.category?'noResults':state.view==='bookmarks'?'noBookmarks':'noPosts'));
  for(const p of data.threads)content.append(card(p));
  if(state.page||data.more){
    const pages=el('nav','pagination');
    if(state.page)pages.append(button(t('prev'),()=>navigate({...feedParams(state),page:state.page-1},{focus:true})));
    if(data.more)pages.append(button(t('more'),()=>navigate({...feedParams(state),page:state.page+1},{focus:true})));
    content.append(pages);
  }
  return content;
}
async function render() {
  const revision=++sequence,state=current();
  refreshNav(state);
  const region=$('content');region.setAttribute('aria-busy','true');
  $('status').textContent='';
  try {
    let content;
    if(state.id){
      const data=await api('/thread?'+qp({id:state.id}));content=document.createDocumentFragment();
      content.append(button(t('home'),()=>goView('home'),'plain'),card(data.thread,true,data));
    } else if(privateViews.has(state.view)&&!session.signedIn)content=joinPanel();
    else if(state.view==='friends')content=await friends(state);
    else if(state.view==='groups')content=await groups();
    else if(state.view==='notifications')content=await notifications();
    else if(state.view==='messages')content=await messages(state);
    else if(state.view==='moderation')content=await moderation();
    else content=await feed(state);
    if(revision===sequence)region.replaceChildren(content);
  } catch(error) {
    if(revision===sequence){
      region.replaceChildren(button(t('tryAgain'),boot));
      showError(error);
    }
  } finally {if(revision===sequence)region.setAttribute('aria-busy','false');}
}
function initControls() {
  for(const node of document.querySelectorAll('[data-t]'))node.textContent=t(node.dataset.t);
  for(const [id,key] of [['leaveWindow','homeLink'],['minimize','minimize'],['maximize','maximize'],['dialogClose','close'],['search','search'],['sortBar','sort'],['topics','topics']])$(id).setAttribute('aria-label',t(key));
  const languagePicker=$('language');
  for(const [code,name] of [['auto',t('automatic')],['de','Deutsch'],['en','English'],['th','ไทย'],['ja','日本語'],['ko','한국어']])languagePicker.append(new Option(name,code));
  const saved=readLanguageChoice();
  languagePicker.value=[...languagePicker.options].some(o=>o.value===saved)?saved:'auto';
  languagePicker.onchange=()=>{
    const choice=languagePicker.value;saveLanguageChoice(choice);const url=new URL(location.href);
    if(choice==='auto')url.searchParams.delete('lang');else url.searchParams.set('lang',choice);
    location.assign(url.href);
  };
  $('search').placeholder=t('search');
  $('leaveWindow').href=localizedHref('/');
  $('dialogClose').onclick=closeDialog;
  $('toggleMenu').onclick=()=>toggleMobile($('toggleMenu').getAttribute('aria-expanded')!=='true');
  $('minimize').onclick=()=>{const layout=$('layout');layout.hidden=!layout.hidden;$('minimize').setAttribute('aria-expanded',String(!layout.hidden));$('minimize').setAttribute('aria-label',t(layout.hidden?'restoreWindow':'minimize'));};
  $('maximize').onclick=()=>{if($('layout').hidden)$('minimize').click();const w=$('window');const expanded=w.classList.toggle('expanded');$('maximize').setAttribute('aria-pressed',String(expanded));};
  $('brand').href=localizedHref('/forum');
  $('brand').onclick=e=>{e.preventDefault();goView('home');};
  $('myProfile').onclick=()=>profile(session.profile?.handle).catch(showError);
  for(const id of ['newPost','composePrompt','composeQuick'])$(id).onclick=composer;
  $('search').oninput=()=>{
    clearTimeout(searchTimer);
    const state=current(),q=$('search').value,href=location.href;
    searchTimer=setTimeout(()=>{if(location.href===href)navigate({...feedParams(state),q,page:0},{replace:true});},240);
  };
  let previousUrl=location.href;
  const onLocation=()=>{if(previousUrl===location.href&&authReady)return;previousUrl=location.href;clearTimeout(searchTimer);closeDialog();toggleMobile(false);if(authReady)render();};
  window.addEventListener('popstate',()=>{previousUrl='';onLocation();});
  window.addEventListener('hashchange',onLocation);
  window.addEventListener('pageshow',event=>{if(event.persisted)boot();});
  window.addEventListener('pagehide',()=>{closeDialog();++sequence;$('content').replaceChildren();$('notice').hidden=true;$('identity').textContent='';});
}
async function boot() {
  try {
    const data=await api('/session');
    session={...data,rights:data.rights||[],categories:data.categories||[]};
    authReady=true;
    await render();
  } catch(error) {
    $('content').setAttribute('aria-busy','false');$('content').replaceChildren(button(t('tryAgain'),boot));showError(error);
  }
}
initControls();
boot();

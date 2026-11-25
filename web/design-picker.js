// MARK: Inspect the rendered draft without triggering the selected control.
(() => {
  if(window===parent||new URLSearchParams(location.search).get('inspect')!=='1')return;
  const outline=document.createElement('div');
  Object.assign(outline.style,{position:'fixed',pointerEvents:'none',zIndex:'2147483647',border:'2px solid #1679db',background:'#3694f51a',boxSizing:'border-box',display:'none'});
  document.body.append(outline);
  const stable=name=>/^[a-z_][\w-]{0,65}$/i.test(name);
  function selectorFor(element){
    if(stable(element.id))return '#'+element.id;
    const parts=[];
    for(let node=element;node&&node!==document.documentElement;node=node.parentElement){
      const cls=[...node.classList].find(c=>stable(c)&&!['active','selected','hidden'].includes(c));
      parts.unshift(stable(node.id)?'#'+node.id:node.localName+(cls?'.'+cls:''));
      const path=parts.join(' > ');
      if(path.length>150){parts.shift();break}
      if(document.querySelectorAll(path).length===1||cls||stable(node.id))break;
    }
    return parts.join(' > ')||'body';
  }
  document.addEventListener('pointermove',event=>{
    if(!(event.target instanceof Element))return;
    const r=event.target.getBoundingClientRect();
    Object.assign(outline.style,{display:'block',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
  },true);
  document.addEventListener('click',event=>{
    const element=event.target;
    if(!(element instanceof Element)||element===outline)return;
    event.preventDefault();event.stopImmediatePropagation();
    parent.postMessage({type:'snow-design-picked',selector:selectorFor(element)},new URL(location.href).origin);
  },true);
})();

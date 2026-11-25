export function themedHTML(source,theme='classic'){
 const value=theme==='modern'?'modern':'classic';
 return source.replace(/<html\b([^>]*)>/i,(_,attrs)=>'<html'+attrs.replace(/\sdata-theme\s*=\s*["'][^"']*["']/gi,'')+' data-theme="'+value+'">').replace('</head>','<script src="/appearance.js"></script><link rel="stylesheet" href="/theme.css"><link rel="stylesheet" href="/sakura.css"></head>');
}

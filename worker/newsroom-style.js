// Own Top Sites presentation; the desktop supplies the single Aqua window frame.
export const NEWSROOM_STYLE=`
html,body{margin:0!important;padding:0!important;width:100%;min-height:100%;background:#000!important;-webkit-text-size-adjust:100%;overflow-x:hidden}
.safari{width:100%;min-height:100dvh;margin:0;border:0;border-radius:0;box-shadow:none}
.safari>.titlebar,.toolbar .address,.toolbar-search,#topSearch,#bottomSearch{display:none!important}
.toolbar{min-height:31px;padding:3px 9px;gap:5px;background:linear-gradient(#dedede,#b6b6b6)}
.nav-buttons{gap:2px}.chrome-button{height:23px;min-width:27px;font-size:12px}
.bookmarks{min-height:25px;padding:2px 8px;gap:2px;background:linear-gradient(#d1d1d1,#aaa);border-bottom:1px solid #777}
.bookmarks button{font-size:10px;padding:3px 7px;white-space:nowrap}.bookmarks button.active{background:#0002;color:#222;text-shadow:0 1px #fff6}
.stage{background:#000;overflow:visible;isolation:isolate;padding-bottom:3px}.stage:before{z-index:-1;background:radial-gradient(ellipse at center,#181818,transparent 70%)}
.stage-heading{padding:18px 10px 22px}.stage-heading h1{font:500 20px 'Lucida Grande',Arial,sans-serif;letter-spacing:0;color:#bfc1c6;text-shadow:0 1px 3px #fff4}.stage-heading p{display:none}
.top-sites-scene{width:94%;margin:0 auto;perspective:1000px;perspective-origin:50% 40%}
.top-sites-grid{display:grid;grid-auto-rows:clamp(110px,15vw,190px);grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 12px;transform:none;transform-style:flat;align-items:stretch}
.site{position:relative;display:block;width:100%;height:100%;min-height:110px;aspect-ratio:auto;transform-style:flat;filter:none;transform:perspective(900px) rotateY(var(--rotation,0deg));transition:transform .25s;backface-visibility:visible;-webkit-backface-visibility:visible}
.site:nth-child(4n+1){--rotation:17deg;--depth:-22px}.site:nth-child(4n+2){--rotation:6deg;--depth:8px}.site:nth-child(4n+3){--rotation:-6deg;--depth:8px}.site:nth-child(4n){--rotation:-17deg;--depth:-22px}
.site:hover,.site:focus-within{transform:perspective(900px) rotateY(0deg) scale(1.025);filter:none}
.site:after{display:none}.site-link{position:relative;inset:auto;display:flex;width:100%;height:100%;min-height:110px;overflow:hidden;border:1px solid #8d8d8d;background:#fafafa;box-shadow:0 1px 4px #000,0 8px 18px #0009;border-radius:1px}
.site-header{height:16%;padding:3px 7px;font-size:clamp(8px,1.4vw,13px);letter-spacing:-.3px;background:linear-gradient(#fff,#e8e8e8);color:var(--source-color);text-shadow:none;border-bottom:3px solid var(--source-color)}
.site-content{padding:6px;grid-template-columns:minmax(0,1fr) .25fr;gap:5px;background:linear-gradient(#fff,#f0f0f0)}
.site-main{gap:5px}.site-image{flex:.85;background:linear-gradient(135deg,#e4ecf4,#a7bcd2 60%,#607c9a);min-height:18px}
.site-image.no-image:before{content:'';position:absolute;height:76%;width:27%;left:35%;bottom:6%;background:linear-gradient(145deg,#151a28,#44556b);border:2px solid #eef2f8;border-radius:6px;box-shadow:9px 3px 0 -2px #171e2c88;transform:rotate(-11deg)}
.site-image.no-image:after{content:'';position:absolute;height:7%;width:35%;left:31%;bottom:2%;background:#38526c66;border-radius:50%;filter:blur(2px)}
.site:nth-child(3n+2) .site-image{background:linear-gradient(130deg,#e8d8ed,#b4a1c8 55%,#65758f)}
.site:nth-child(3n+3) .site-image{background:linear-gradient(130deg,#e4e6df,#b2c1b9 55%,#647f77)}
.site-headline{font-size:clamp(8px,1.15vw,12px);font-weight:650;line-height:1.25;-webkit-line-clamp:3;color:#282828}
.site-sidebar{display:flex;gap:4px}.fake-line{height:3px;background:#bec6cf}.fake-block{min-height:10px;background:linear-gradient(140deg,#d8dfe7,#a4b3c3)}
.site-footer{height:12%;font-size:7px;padding:2px 5px;line-height:1.3;background:#eee;color:#777}
.favorite{border-top-width:30px;border-left-width:30px}.favorite:after{top:-29px;right:2px;font-size:14px}
.reflection-floor{display:block!important;height:clamp(54px,11vw,100px);margin-top:7px;overflow:hidden;opacity:.6;-webkit-mask-image:linear-gradient(#000,transparent 90%);mask-image:linear-gradient(#000,transparent 90%)}
.reflection-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;transform:scaleY(-1);transform-origin:center;opacity:.38;-webkit-mask-image:none;mask-image:none}
.reflection-card{position:relative;aspect-ratio:1.55;border:1px solid #777;background:#ddd;overflow:hidden;pointer-events:none}
.reflection-card .site-link{position:absolute;inset:0;min-height:0;pointer-events:none}
.bottom-controls{padding:4px 13px 8px;justify-content:flex-start}.bottom-controls button{padding:2px 11px;font-size:10px;background:linear-gradient(#424242,#171717);border:1px solid #666;color:#ccc}
.status{font-size:9px;color:#777;padding:0 10px 8px}.message{grid-column:1/-1}
@media(max-width:600px){.top-sites-scene{width:91%;perspective:none}.top-sites-grid{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:clamp(120px,36vw,215px);gap:12px 10px;transform:none}.site:nth-child(2n+1){--rotation:11deg;--depth:-4px}.site:nth-child(2n){--rotation:-11deg;--depth:-4px}.site{aspect-ratio:auto;min-height:120px;transform:skewY(var(--portrait-tilt,0deg));filter:none}.site:nth-child(2n+1){--portrait-tilt:2deg}.site:nth-child(2n){--portrait-tilt:-2deg}.site:hover,.site:focus-within{transform:skewY(var(--portrait-tilt,0deg))}.site-link{min-height:120px}.reflection-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.site-headline{font-size:10px}.site-header{font-size:10px}.stage-heading{padding:15px 8px 18px}.site-footer{font-size:7px}.site-content{grid-template-columns:minmax(0,1fr) .22fr}.site-sidebar{display:flex}}
@media(prefers-reduced-motion:reduce){.site{transition:none}.site:hover,.site:focus-within{transform:perspective(900px) rotateY(var(--rotation,0deg))}}
`;

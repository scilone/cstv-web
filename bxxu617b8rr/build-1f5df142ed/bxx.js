/* CSTV Web BXX, essai « Wrapped ». Code séparé de l'application. */
globalThis.CW={CSS:":host{color-scheme:dark;--bg:#060608;--s1:#0f0f13;--s2:#16161d;--s3:#1e1e24;--s4:#2c2c35;--accent:#9c86ff;--accent2:#b3a3ff;--tonal:#9c86ff29;--on-tonal:#d4cbff;--ink:#f6f6fa;--dim:#9a9aa8;--gut:max(20px,env(safe-area-inset-left),env(safe-area-inset-right));--tp:calc(env(safe-area-inset-top) + 74px);--bt:calc(env(safe-area-inset-bottom) + 84px);--dis:Bricolage,Hanken,system-ui,sans-serif}\n*{box-sizing:border-box;min-width:0;-webkit-tap-highlight-color:transparent}\n:host{color:var(--ink);font:400 16px/1.45 Hanken,system-ui,sans-serif;overflow-x:clip;overscroll-behavior:none}\nh1,h2,h3,p,ul,dl,dd,figure{margin:0;padding:0}ul{list-style:none}h1,h2,h3{text-wrap:balance}\nbutton{font:inherit;color:inherit;background:0 0;border:0;padding:0;cursor:pointer}\n[hidden]{display:none!important}\n.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}\n:focus{outline:0}:focus-visible{outline:3px solid #fff;outline-offset:3px;box-shadow:0 0 0 3px #060608}\n.btn{display:inline-flex;white-space:nowrap;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:8px 22px;border-radius:8px;background:var(--s4);color:var(--ink);font-weight:600;font-size:15px;line-height:20px}\n.btn.main{background:var(--accent);color:#120a2e;font-weight:700}.btn.wide{width:100%}\n.i{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}\n.av{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:50%;color:#111;font:700 16px Hanken,sans-serif}\n.ic{display:grid;place-items:center;width:48px;height:48px;border-radius:50%;font-size:18px;flex:none}\n\n/* ---- récit ---- */\n#story{position:fixed;inset:0;overflow:hidden;color:var(--fg);user-select:none;-webkit-user-select:none}\n#stage{position:absolute;inset:0;touch-action:pan-y;-webkit-touch-callout:none}\n#stage:focus-visible{outline:0;box-shadow:none}#stage:focus-visible::after{content:\"\";position:absolute;inset:5px;border:2px solid var(--fg);border-radius:10px;opacity:.55;pointer-events:none;z-index:3}\n#topb{position:absolute;inset:0 0 auto;padding:calc(env(safe-area-inset-top) + 10px) var(--gut) 0;pointer-events:none}#topb>*{pointer-events:auto}\n#prog{display:flex;gap:4px}#prog i{flex:1;height:4px;border-radius:4px;overflow:hidden;position:relative}#prog i::before,#prog i::after{content:\"\";position:absolute;inset:0;background:currentColor;border-radius:4px}#prog i::before{opacity:.28}#prog i::after{transform-origin:0 50%;transform:scaleX(var(--p))}\n.line{display:flex;justify-content:space-between;align-items:center;margin-top:4px}\n.who-b{display:flex;align-items:center;gap:10px;text-align:left;min-height:48px;border-radius:26px;padding-right:12px}.who-b b{display:block;font-size:15px;line-height:18px}.who-b small{display:block;font-size:13px;line-height:16px;opacity:.82}\n.line .ic{margin-right:-12px}\n#bar{position:absolute;inset:auto 0 0;padding:0 var(--gut) calc(env(safe-area-inset-bottom) + 14px);display:grid;grid-template-columns:1fr auto 1fr;align-items:center}\n#bar .mid{display:flex;gap:6px;align-items:center}#bar .big{width:56px;height:56px;background:var(--fg)}#bar .big .i{color:#150d1f}[data-tone=light] #bar .big .i{color:#f7ead0}\n#bar .tx{white-space:nowrap;justify-self:start;min-height:48px;font-weight:600;font-size:14px;text-align:left;border-radius:8px;padding:0 4px;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}#bar .end{justify-self:end;text-align:right}\n#bar [aria-disabled=true]{opacity:.3}.lg{display:none}\n#topb,#bar{transition:opacity .2s}.held #topb,.held #bar{opacity:0}\n\n.sc{position:absolute;inset:0;overflow:hidden;color:var(--fg);padding:var(--tp) var(--gut) var(--bt);display:flex;flex-direction:column;gap:min(2.4vh,24px)}\n.sc>*{position:relative}.sc .art{flex:1;min-height:0;display:grid;place-items:center}.sc .art>svg{width:100%;height:100%}\n.sc .txt{display:grid;gap:min(1.3vh,14px);justify-items:start;padding-top:1.2vh}\n.sc p{font-size:clamp(16px,min(4.3vw,2.3vh),19px);max-width:36em}.sc .lead{font-weight:600;font-size:clamp(16px,min(4.6vw,2.5vh),21px)}.sc .note{font-size:clamp(14px,min(3.8vw,2vh),16px);opacity:.86}\n.sc h2{font:700 clamp(28px,min(8vw,5vh),44px)/1.02 var(--dis);letter-spacing:-.02em}.sc h2.xl{font-size:clamp(34px,min(13.2vw,7.6vh),76px);line-height:.94}\n.sc h2.huge{font-size:min(33vw,22vh);line-height:.8;letter-spacing:-.05em;margin:.05em 0 .06em -.05em;white-space:nowrap}.huge small{font-size:.34em;letter-spacing:-.02em}\n.cnt{font-variant-numeric:tabular-nums}.sw{display:inline-block;width:12px;height:15px;background:#9c86ff;border:1.5px solid #fff;margin-right:8px;vertical-align:-2px}\n.sc .bot{margin-bottom:calc(var(--bt)*-1 + 78px);align-items:end}\n.sc.sky{background:linear-gradient(#2b1a6b,#1a1140 45%,#0a0618)!important}.sky .bot{margin-inline:-8px}\n.reels{grid-template-columns:repeat(4,1fr);gap:4px 10px;align-content:space-evenly}.sc .reels>div{display:grid;justify-items:center;text-align:center;font-size:14px;line-height:1.2;width:100%}.reels svg,.nodata{height:calc(min(17vw,11.4vh)*var(--s));width:auto!important;margin-block:auto}.reels>div{grid-template-rows:min(17vw,11.4vh) auto auto}.reels em{font-style:normal;font-size:13px}.nodata{aspect-ratio:1;border:2px dashed;border-radius:50%;opacity:.5}.reels .top b,.reels .top em{color:#fff7e6;background:#150d1f;padding:1px 6px}\n.posters{grid-template-columns:repeat(4,1fr);gap:min(1.2vh,10px) 10px;align-content:center;margin-inline:-4px}.posters.n1,.posters.n2,.posters.n3{grid-template-columns:repeat(3,1fr)}.posters.n9,.posters.n5,.posters.n6{grid-template-columns:repeat(3,1fr)}\n.sc .posters{grid-template-rows:repeat(var(--rows),minmax(0,1fr))}.posters .fall{height:min(100%,17vh);aspect-ratio:2/3;rotate:var(--r)}\n.poster{position:relative;aspect-ratio:2/3;height:100%;overflow:hidden;border-radius:6px;background:var(--pb);box-shadow:0 6px 16px #0004}.poster svg{display:block;width:100%;height:100%}.poster figcaption{position:absolute;inset:auto 0 0;padding:14px 7px 7px;color:var(--pf);background:linear-gradient(transparent,var(--pb) 34%);font:700 clamp(11px,1.45vh,14px)/1.05 var(--dis);text-align:left;overflow-wrap:break-word;hyphens:auto}\n.duo .half{position:absolute;inset:0}.duo .half.b{background:#ffa6bd;clip-path:polygon(0 60%,100% 69%,100% 100%,0 100%)}.duo .gl{position:absolute;width:min(58vw,27vh);aspect-ratio:1}.duo .gl svg{width:100%;height:100%;display:block}.duo .a .gl{right:3vw;top:42vh}.duo .b .gl{left:5vw;bottom:11.5vh}\n.duo .txt{z-index:2}.names{display:grid}.names i{font-style:normal;font-size:.6em;line-height:1}\n.who .art{margin-inline:calc(var(--gut)*-1)}.mara .art{align-items:center;margin-inline:-8px}.mara .arc{overflow:visible}.mara .al{fill:currentColor;font:700 21px Hanken,sans-serif}.mara{background:linear-gradient(#0f0a2c,#241758 70%,#5b2f78)!important}\n.sc li{font-size:clamp(15px,min(4vw,2.1vh),18px)}.mara li{display:flex;gap:10px;align-items:baseline;font-weight:600}.mara li+li{margin-top:4px}.mara li i{width:12px;height:12px;border-radius:50%;flex:none}\n.hour .dial{max-width:min(100%,50vh)}\n.gaps ul{align-content:start!important;gap:0!important;place-items:stretch!important}.gaps li{display:grid;gap:2px;padding:min(1.6vh,14px) 0;border-top:2px solid}.gaps li b{font:700 clamp(20px,2.8vh,26px)/1.1 var(--dis);text-decoration:line-through;text-decoration-thickness:2px}\n.ev li{display:grid;grid-template-columns:minmax(7.4em,auto) 1fr;gap:12px;padding:min(.8vh,8px) 0;border-top:1.5px solid #150d1f55;line-height:1.3;align-items:baseline}.ev{width:100%}.port .obj{max-height:44vh}\n.port h2.xl{font-size:clamp(32px,min(12vw,7.4vh),76px)}.cta{display:flex;gap:10px;flex-wrap:wrap}.empty .txt{gap:14px}\n.cardsc .txt{order:2;padding:0;gap:min(1.3vh,12px);width:100%}.cardsc h2{font-size:clamp(24px,3.4vh,40px)}.cardsc h2.xl{font-size:clamp(34px,min(12vw,6.6vh),72px)}.cardsc .sub{color:var(--dim);font-size:15px}.cardsc .art{order:1}\n.preview{width:100%;container-type:size}.preview canvas{display:block;height:min(100cqh,177.7cqw);aspect-ratio:9/16;border-radius:10px;box-shadow:0 14px 44px #0009;margin:auto}.preview:focus-visible{outline:0;box-shadow:none}.preview:focus-visible canvas{outline:3px solid #fff;outline-offset:3px}\n.opts{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.sws{display:flex;margin-left:-6px}.swb{width:40px;height:44px;border-radius:50%;display:grid;place-items:center}.swb::before{content:\"\";width:28px;height:28px;border-radius:50%;background:var(--c)}.swb[aria-pressed=true]::before{box-shadow:0 0 0 3px #060608,0 0 0 5px #fff}\n.opt{min-height:44px;padding:8px 11px;border-radius:99px;background:var(--s3);border:1px solid #ffffff2e;font-size:14px;font-weight:600}.opt[aria-pressed=true]{background:var(--tonal);color:var(--on-tonal);border-color:var(--accent)}.opt[aria-pressed=true]::before{content:\"✓ \"}\n.cardsc .cta .btn{flex:1 1 auto}.status{font-size:14px!important;color:var(--on-tonal);min-height:1.4em}.cardsc .status{margin-top:-4px}\n\n/* entrées */\n@keyframes rise{from{opacity:0;transform:translateY(28px)}}@keyframes lit{from{opacity:0}}@keyframes fall{from{opacity:0;transform:translateY(-60vh) rotate(24deg)}}@keyframes spin{to{transform:rotate(360deg)}}@keyframes ga{from{transform:translate(70vw,-10vh) rotate(50deg)}}@keyframes gb{from{transform:translate(-70vw,10vh) rotate(-50deg)}}@keyframes come{from{opacity:0;transform:translateY(24%)}}@keyframes ray{from{transform:scale(.4);opacity:0}}@keyframes seg{from{stroke-dashoffset:1}}@keyframes moon{from{transform:translateY(130px)}}@keyframes north{0%{transform:rotate(-250deg)}60%{transform:rotate(30deg)}80%{transform:rotate(-12deg)}}@keyframes swing{from{transform:rotate(-17deg)}to{transform:rotate(17deg)}}@keyframes beam{50%{opacity:.35}}\n.in{animation:rise .65s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i)*.13s + .3s)}.in2{animation:come .9s .35s cubic-bezier(.2,.8,.2,1) both}\n.building .lit{animation:lit .35s both;animation-delay:calc(var(--d) + .5s)}.fall{animation:fall .6s cubic-bezier(.2,.9,.3,1) both;animation-delay:calc(var(--i)*.09s + .4s)}\n.reel{animation:spin 9s linear infinite}.duo .a .gl{animation:ga .9s .3s cubic-bezier(.2,.9,.2,1) both}.duo .b .gl{animation:gb .9s .45s cubic-bezier(.2,.9,.2,1) both}\n.ray{transform-origin:200px 200px;animation:ray .5s both;animation-delay:calc(var(--d) + .5s)}.seg{stroke-dasharray:1;animation:seg .5s both;animation-delay:var(--d)}.moon{animation:moon 1.6s .3s cubic-bezier(.2,.8,.2,1) both}\n.needle{transform-origin:200px 216px;animation:north 2.4s .5s ease-in-out both}.arm{transform-origin:200px 330px;animation:swing 1.1s ease-in-out infinite alternate}.beam{animation:beam 3s infinite}\n.settled .in,.settled .in2,.settled .fall,.settled .lit,.settled .gl,.settled .ray,.settled .seg,.settled .moon,.settled .needle{animation:none!important}.paused .reel,.paused .arm,.paused .beam,.settled .reel,.settled .arm,.settled .beam,.held *{animation-play-state:paused}\n\n\n/* paysage : ordinateur et télévision */\n@media (min-aspect-ratio:1/1){:host{--gut:max(4.4vw,env(safe-area-inset-left),env(safe-area-inset-right));--tp:calc(env(safe-area-inset-top) + 82px);--bt:88px}\n.sc{display:grid;grid-template-columns:minmax(0,43fr) minmax(0,57fr);gap:4vw;align-items:center}.sc .txt{padding:0;gap:min(2.4vh,24px)}.sc .art{height:100%;min-height:0}.sc .bot{margin-bottom:calc(var(--bt)*-1 + 0px);height:calc(100% + var(--bt))}\n.sc p{font-size:clamp(16px,min(1.6vw,2.7vh),26px)}.sc .lead{font-size:clamp(16px,min(1.8vw,3vh),30px)}.sc .note{font-size:clamp(14px,min(1.35vw,2.3vh),22px)}.sc li{font-size:clamp(15px,min(1.45vw,2.5vh),24px)}\n.sc h2.xl{font-size:min(6.4vw,11.5vh)}.sc h2.huge{font-size:min(13.6vw,34vh)}\n.sky{grid-template-columns:minmax(0,34fr) minmax(0,66fr)}.sky h2.xl{font-size:min(5.6vw,11vh)}.sky .bot{padding-bottom:78px}\n.reels{grid-template-columns:repeat(4,1fr);gap:1vh 1.4vw}.reels>div{grid-template-rows:min(9vw,16.5vh) auto auto}.reels svg,.nodata{height:calc(min(9vw,16.5vh)*var(--s))}.sc .reels>div{font-size:clamp(14px,2vh,20px)}.reels em{font-size:clamp(13px,1.8vh,18px)}\n.sc .posters,.sc .posters.n9,.sc .posters.n5,.sc .posters.n6{grid-template-columns:repeat(4,auto);gap:2vh 1.6vh;justify-content:center;align-content:center}.sc .posters{grid-template-rows:repeat(var(--rl),minmax(0,25vh))}.sc .posters .fall{height:100%;width:auto}.posters .poster figcaption{font-size:clamp(11px,2vh,20px);padding:20px 10px 10px}\n.duo .half.b{clip-path:polygon(74% 0,100% 0,100% 100%,60% 100%)}.duo .gl{width:min(27vw,50vh)}.duo .a .gl{right:auto;left:42vw;top:10vh}.duo .b .gl{left:auto;right:1vw;bottom:9vh}.names{font-size:min(6vw,11vh)!important}\n.who .art{margin-inline:0}.hour .dial{max-width:none}.port .obj{max-height:none}.gaps ul{align-content:center!important}.mara .art{align-items:center}\n.cardsc .txt{order:0}.cardsc .art{order:0}.cardsc h2:not(.xl){font-size:min(4.6vw,8vh)}.cardsc .sub{font-size:clamp(16px,2.6vh,22px)}.cardsc .cta .btn{flex:none}.cardsc .sws{width:100%}\n.lg{display:inline}.sm{display:none}#bar .tx{font-size:16px}.preview{height:100%}}\n\n/* ---- feuilles ---- */\ndialog{border:0;padding:0;color:var(--ink);background:var(--s2)}dialog::backdrop{background:#000b}\n#sheet{position:fixed;inset:auto 0 0;margin:0 auto;width:100%;max-width:640px;max-height:86dvh;border-radius:24px 24px 0 0;overflow:auto;overscroll-behavior:contain}\n.in-s{padding:8px 20px calc(24px + env(safe-area-inset-bottom));display:grid;gap:14px}.sh{display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;background:var(--s2);z-index:2;padding-top:8px}.sh h2{font:700 24px/28px var(--dis)}.sh .ic{margin-right:-10px}\n.radios{display:grid;gap:6px}.radio,.set{display:flex;align-items:center;gap:12px;width:100%;text-align:left;min-height:58px;padding:8px 14px;border-radius:8px;background:var(--s3);border:1px solid #0000}.radio b,.set b{display:block;font-size:15px;line-height:20px}.radio small,.set small{display:block;color:var(--dim);font-size:13px;line-height:17px}.radio[aria-checked=true]{background:var(--tonal);border-color:var(--accent)}.radio[aria-checked=true] small{color:var(--on-tonal)}.set span{flex:1}\n.tgl{flex:none;width:52px;height:32px;border-radius:99px;border:2px solid var(--dim);position:relative}.tgl::after{content:\"\";position:absolute;top:6px;left:6px;width:16px;height:16px;border-radius:50%;background:var(--dim)}[aria-checked=true]>.tgl{background:var(--accent);border-color:var(--accent)}[aria-checked=true]>.tgl::after{background:#fff;left:26px}\n.calc{display:grid;gap:12px;line-height:1.5;border-radius:6px}.calc h3{font:700 19px/24px var(--dis);margin-top:14px}.calc table{border-collapse:collapse;width:100%;font-size:15px}.calc th{text-align:left;color:var(--dim);font-size:13px;font-weight:600}.calc td,.calc th{padding:7px 8px 7px 0;border-bottom:1px solid #ffffff1c}.calc td:last-child,.calc th:last-child{text-align:right;padding-right:0}.dup{color:#ff9aa8}.dup td:nth-child(1),.dup td:nth-child(3){text-decoration:line-through}\n.sumup{font:600 20px/1.3 var(--dis)}.three{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}.three>div{background:var(--s3);border-radius:10px;padding:12px}.three .ok{background:var(--accent);color:#120a2e}.three dt{font-size:14px;font-weight:600}.three dd{font:700 26px/1.15 var(--dis);margin:2px 0 4px}.three p{font-size:14px;line-height:1.35}\n.rows div{display:flex;justify-content:space-between;gap:16px;padding:7px 0;border-bottom:1px solid #ffffff1c}.rows dd{font-weight:700;white-space:nowrap}.rules{display:grid;gap:2px}.rules dt{font-weight:700;margin-top:8px}.rules dd{color:#c9c9d4}\n#full{position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:#000}#full[open]{display:flex;flex-direction:column;align-items:center}#full img{flex:1;min-height:0;max-width:100%;object-fit:contain;-webkit-touch-callout:default;user-select:auto}.fb{display:flex;gap:14px;align-items:center;justify-content:center;padding:10px 16px calc(12px + env(safe-area-inset-bottom));font-size:14px}\n#toast{position:fixed;left:50%;bottom:110px;translate:-50%;background:var(--s4);color:var(--ink);border-radius:8px;padding:12px 18px;font-size:14px;font-weight:600;opacity:0;transition:opacity .2s;pointer-events:none;z-index:9}#toast.on{opacity:1}\n@media (min-width:900px){#sheet{inset:0;margin:auto;height:max-content;border-radius:14px}}\n@media (min-aspect-ratio:1/1) and (max-height:620px){:host{--tp:66px;--bt:70px}#bar{padding-bottom:6px}#topb{padding-top:6px}.sky .bot{padding-bottom:64px}}\n@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}\n/* le duo a deux fonds : les commandes prennent l'encre là où le papier est rose */\n#story[data-id=duo] #bar{color:#150d1f}#story[data-id=duo] #bar .big{background:#150d1f}#story[data-id=duo] #bar .big .i{color:#f7ead0}\n@media (min-aspect-ratio:1/1){#story[data-id=duo] #bar{color:inherit}#story[data-id=duo] #bar .big{background:var(--fg)}#story[data-id=duo] #bar .big .i{color:#150d1f}#story[data-id=duo] #bar .end,#story[data-id=duo] .line .ic{color:#150d1f}}\n@media (min-aspect-ratio:1/1){.port h2.xl{font-size:min(5.6vw,10.4vh)}}\n.kid .btn.main{background:#150d1f;color:#f7ead0}\n/* téléviseur : les commandes se lisent de loin */\n@media (min-aspect-ratio:1/1) and (min-width:1700px){#bar .tx{font-size:21px}.who-b b{font-size:20px;line-height:24px}.who-b small{font-size:17px;line-height:20px}.btn,.opt{font-size:20px;min-height:58px}.cardsc .status,.cardsc .sub{font-size:22px!important}}\n@media (min-aspect-ratio:1/1) and (max-height:460px){:host{--tp:58px;--bt:62px}.sc .txt{gap:6px}.ev li{padding:3px 0}.ev li:nth-child(n+3),.port .txt>p:nth-of-type(2){display:none}}\n.who-b .av{box-shadow:0 0 0 1.5px #150d1f}\n/* petits téléphones, puis téléphone couché */\n@media (max-aspect-ratio:1/1) and (max-height:720px){#bar .mid{gap:0}#bar .tx{font-size:13px}.reels>div{grid-template-rows:min(15vw,8.4vh) auto auto}.reels svg,.nodata{height:calc(min(15vw,8.4vh)*var(--s))}.sc .reels{align-content:start}.sc .reels>div{font-size:13px}.duo .gl{width:min(50vw,22vh)}.duo .a .gl{top:49vh}.poster figcaption{font-size:10px}.opt{padding-inline:9px;font-size:13px}.sws{margin-left:-8px}.swb{width:36px}}\n@media (max-height:460px){.posters figcaption,.reels em{display:none}.reels>div{grid-template-rows:14vh auto}.reels svg,.nodata{height:calc(14vh*var(--s))}}\n@media (min-aspect-ratio:1/1) and (max-width:899px){.hb{inset:auto 16px -30px 44%}.hero{min-height:260px}.ht{width:46%}}\n@media (max-aspect-ratio:1/1) and (max-height:720px){.time .txt{gap:5px;padding-top:0}.sc h2.huge{font-size:min(29vw,17vh)}.sc p{font-size:15px}}\n@media (max-height:460px){.sky .note,.kid .lead{display:none}.kid h2.xl{font-size:9.6vh!important}}\n@media (max-height:460px){.empty .txt>p:nth-of-type(2){display:none}}\n.opts .opt[aria-pressed=true]{padding-inline:3px}\n\n/* Ajouts pour les vraies données */\n#story{z-index:50}\n.poster .aff{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0}.poster.ok .aff{opacity:1}\n.sc .bobine{align-content:center}.sc .bobine svg{width:min(72vw,40vh);height:auto}\n.medaillon{align-content:center}.sc .medaillon::before{content:\"\";grid-area:1/1;width:min(68vw,42vh);aspect-ratio:1;border-radius:50%;background:#ff5a3d}.medaillon b{grid-area:1/1;position:relative;font:700 min(24vw,15vh)/1 var(--dis);color:#150d1f}.medaillon img{grid-area:1/1;position:relative;width:min(68vw,42vh);aspect-ratio:1;border-radius:50%;object-fit:cover;object-position:50% 20%;opacity:0}.medaillon.ok img{opacity:1}.medaillon.ok b{visibility:hidden}\n@media (min-aspect-ratio:1/1){.sc .bobine svg{width:min(40vw,62vh)}.sc .medaillon::before,.medaillon img{width:min(40vw,64vh)}.medaillon b{font-size:min(14vw,22vh)}}\n.gaps .cta{padding-top:4px}\n"};
/* Moteur CSTV Wrapped (POC). Fonctions pures : événements -> résultats. Aucun accès au DOM, au réseau ni à une horloge. */
globalThis.CW = globalThis.CW || {};
{
const MIN = 60e3, H = 3600e3, DAY = 86400e3;
/* Seuils : documentés dans TESTER.md et affichés dans « Comment c'est calculé ? ». */
const T = {
  silence: 15 * MIN,      // sans nouvelle du lecteur au-delà : le temps suivant n'est pas compté
  finished: 0.9,          // part DISTINCTE de l'œuvre réellement passée à l'écran
  counted: 10 * MIN,      // en dessous, un titre est « ouvert », pas « commencé »
  marathon: 3 * H, marathonGap: 30 * MIN, marathonItems: 2,
  eveningCut: 5,          // une soirée court jusqu'à 5 h du matin
  duoDays: 3, duoLift: 1.3,
  faceDays: 3, known: 0.6, // casting et genres : connus pour 60 % du temps au moins
  habitH: 8 * H, habitDays: 10,
  portraitH: 15 * H, portraitDays: 15,
};

/* ---------- Heure locale ---------- */
const fmts = {}, offs = {};
function offset(t, tz) { // décalage UTC, constant à l'intérieur d'une heure
  const k = Math.floor(t / H), c = offs[tz] || (offs[tz] = new Map());
  if (c.has(k)) return c.get(k);
  const f = fmts[tz] || (fmts[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
  const p = {}; for (const x of f.formatToParts(k * H)) p[x.type] = +x.value;
  const o = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - k * H;
  c.set(k, o); return o;
}
function local(t, tz) {
  const d = new Date(t + offset(t, tz));
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), dow: d.getUTCDay() };
}
function toUtc(tz, y, m, d, h = 0, mi = 0) { // m : 0 à 11
  const g = Date.UTC(y, m, d, h, mi); let t = g - offset(g, tz); return g - offset(t, tz);
}
const doy = (y, m, d) => Math.round((Date.UTC(y, m, d) - Date.UTC(y, 0, 1)) / DAY);

/* ---------- 1. Isolement du profil et dédoublonnage ---------- */
function clean(events, profileId) {
  const ids = new Set(), sigs = new Set(), out = []; let foreign = 0, dup = 0;
  for (const e of events) {
    if (e.p !== profileId) { foreign++; continue; }
    const sig = [e.s, e.k, e.t, e.pos].join('|');
    if (ids.has(e.id) || sigs.has(sig)) { dup++; continue; }
    ids.add(e.id); sigs.add(sig); out.push(e);
  }
  return { events: out, duplicates: dup, foreign };
}

/* ---------- 2. Événements -> intervalles de lecture mesurés ---------- */
const RANK = { stop: 0, pause: 1, seek: 2, beat: 3, play: 4 };
function segments(events) {
  const by = new Map(); let silences = 0;
  for (const e of events) { if (!by.has(e.s)) by.set(e.s, []); by.get(e.s).push(e); }
  const out = [];
  for (const [s, list] of by) {
    list.sort((a, b) => a.t - b.t || RANK[a.k] - RANK[b.k]);
    let cur = null;
    for (const e of list) {
      if (cur) {
        const dt = e.t - cur.t;
        if (dt > T.silence) silences++;
        else if (dt > 0) {
          const dp = e.pos - cur.pos, ok = dp >= 0 && dp <= dt / 1000 * 2.05 + 10; // vitesse 2× au plus
          out.push({ s, w: e.w, e: e.e, d: e.d, a: cur.t, b: e.t, p0: cur.pos, p1: ok ? e.pos : cur.pos + dt / 1000 });
        }
      }
      if (e.k === 'play' || e.k === 'beat') cur = (e.k === 'play' || cur) ? { t: e.t, pos: e.pos } : null;
      else if (e.k === 'seek') cur = cur ? { t: e.t, pos: e.to } : null;
      else cur = null;
    }
    if (cur) silences++; // jamais d'arrêt reçu : on s'en tient au dernier signe de vie
  }
  return { segs: out.sort((a, b) => a.a - b.a || a.b - b.b), silences };
}

/* ---------- 3. Chevauchements : une minute de ta vie ne compte qu'une fois ---------- */
function flatten(segs) {
  let end = -Infinity, overlap = 0; const out = [];
  for (const g of segs) {
    const a = Math.max(g.a, end); overlap += Math.max(0, Math.min(g.b, a) - g.a);
    if (g.b > a) { out.push({ ...g, a }); end = g.b; }
  }
  return { segs: out, overlap };
}
const clip = (segs, a, b) => segs.filter(g => g.b > a && g.a < b).map(g => ({ ...g, a: Math.max(g.a, a), b: Math.min(g.b, b) }));
const sum = segs => segs.reduce((n, g) => n + g.b - g.a, 0);
const itemKey = g => g.e == null ? g.w : g.w + '#' + g.e;

/* ---------- 4. Couverture : quelle part DISTINCTE de l'œuvre est passée à l'écran ---------- */
function coverage(segs, dur) { // renvoie la couverture et l'instant où le seuil est franchi
  let iv = [], cov = 0, at = null;
  for (const g of segs) {
    iv.push([g.p0, Math.min(g.p1, dur || Infinity)]); iv.sort((x, y) => x[0] - y[0]);
    const m = []; for (const [a, b] of iv) { const l = m[m.length - 1]; if (l && a <= l[1] + 1) l[1] = Math.max(l[1], b); else m.push([a, b]); }
    iv = m; cov = iv.reduce((n, [a, b]) => n + b - a, 0);
    if (at == null && dur && cov >= dur * T.finished) at = g.b;
  }
  return { sec: cov, ratio: dur ? cov / dur : null, at };
}

/* ---------- 5. Analyse complète d'une année pour UN profil ---------- */
function analyse({ events, positions = [], catalog, profile, year, asOf }) {
  const tz = profile.tz, y0 = toUtc(tz, year, 0, 1), y1 = Math.min(toUtc(tz, year + 1, 0, 1), asOf ?? Infinity);
  const c = clean(events, profile.id), raw = segments(c.events.filter(e => e.t <= y1 + T.silence));
  const past = raw.segs.filter(g => g.a < y1).map(g => g.b > y1 ? { ...g, b: y1, p1: g.p0 + (g.p1 - g.p0) * (y1 - g.a) / (g.b - g.a) } : g);
  const flat = flatten(past), yr = clip(flat.segs, y0, y1);
  const work = id => catalog[id] || {};
  const durOf = g => { const w = work(g.w); return g.e == null ? w.dur : w.epDur; };
  const R = { profile, year, y0, y1, total: sum(yr), thresholds: T,
    audit: { received: c.events.length + c.duplicates, duplicates: c.duplicates, foreign: c.foreign, overlap: sum(clip(past, y0, y1)) - sum(yr), silences: raw.silences, before: sum(flat.segs.filter(g => g.a < y0).map(g => ({ a: g.a, b: Math.min(g.b, y0) }))) } };

  const since = profile.trackedSince && profile.trackedSince > y0 ? profile.trackedSince : null;
  R.since = since; R.partial = !!since;
  /* jours, mois, heures, jours de semaine */
  const nd = doy(year, 11, 31) + 1;
  R.days = new Array(nd).fill(0); R.months = new Array(12).fill(0); R.hours = new Array(24).fill(0); R.dows = new Array(7).fill(0);
  R.sinceDay = since ? (l => doy(l.y, l.m, l.d))(local(since, tz)) : 0;
  const eves = new Map();
  for (const g of yr) for (let a = g.a; a < g.b;) {
    const b = Math.min(g.b, (Math.floor(a / H) + 1) * H), l = local(a, tz), n = b - a;
    R.days[doy(l.y, l.m, l.d)] += n; R.months[l.m] += n; R.hours[l.h] += n; R.dows[l.dow] += n;
    const v = local(a - T.eveningCut * H, tz), k = v.y * 1e4 + v.m * 100 + v.d;
    if (!eves.has(k)) eves.set(k, new Map()); const e = eves.get(k); e.set(g.w, (e.get(g.w) || 0) + n);
    a = b;
  }
  R.activeDays = R.days.filter(x => x > 0).length;
  R.bestDay = R.days.indexOf(Math.max(...R.days));
  R.bestMonth = R.months.indexOf(Math.max(...R.months));
  let st = 0; R.streak = 0; for (const x of R.days) { st = x > 0 ? st + 1 : 0; R.streak = Math.max(R.streak, st); }
  const weeks = new Set(); R.days.forEach((x, i) => x > 0 && weeks.add(Math.min(51, Math.floor(i / 7))));
  R.weeks = weeks.size; R.weeksSeen = Math.min(52, Math.ceil((nd - R.sinceDay) / 7));

  /* œuvres et épisodes */
  const items = new Map(), perWork = new Map();
  for (const g of past) { const k = itemKey(g); if (!items.has(k)) items.set(k, { k, w: g.w, e: g.e, dur: durOf(g), segs: [], ms: 0 }); items.get(k).segs.push(g); }
  for (const g of yr) { items.get(itemKey(g)).ms += g.b - g.a; perWork.set(g.w, (perWork.get(g.w) || 0) + g.b - g.a); }
  const last = new Map(); for (const e of c.events) if (e.t <= y1) { const k = itemKey(e), o = last.get(k); if (!o || e.t >= o.t) last.set(k, { t: e.t, pos: e.k === 'seek' ? e.to : e.pos }); }
  for (const i of items.values()) { i.cov = coverage(i.segs, i.dur); i.last = last.get(i.k)?.pos; }
  const inYear = t => t != null && t >= y0 && t <= y1;
  const all = [...items.values()];
  R.films = all.filter(i => i.e == null && inYear(i.cov.at)).sort((a, b) => a.cov.at - b.cov.at);
  R.episodes = all.filter(i => i.e != null && inYear(i.cov.at));
  R.series = [];
  for (const id of new Set(all.filter(i => i.e != null).map(i => i.w))) {
    const eps = all.filter(i => i.w === id && i.cov.at != null), w = work(id);
    if (w.eps && eps.length >= w.eps) { const at = Math.max(...eps.map(i => i.cov.at)); if (inYear(at)) R.series.push({ w: id, at }); }
  }
  R.finished = [...R.films.map(i => ({ w: i.w, at: i.cov.at })), ...R.series].sort((a, b) => a.at - b.at);
  const started = all.filter(i => i.ms >= T.counted);
  R.openFilms = started.filter(i => i.e == null && i.dur && i.cov.at == null).sort((a, b) => b.ms - a.ms);
  R.noDuration = started.filter(i => !i.dur).length;
  const ended = started.filter(i => i.dur && i.cov.at != null).length, known = started.filter(i => i.dur).length;
  R.completion = known ? ended / known : null;
  R.skipped = all.filter(i => i.dur && i.cov.at == null && i.last != null && i.last >= i.dur * .95).map(i => ({ w: i.w, ratio: i.cov.ratio, last: i.last / i.dur }));
  R.works = [...perWork].filter(([, n]) => n >= T.counted).map(([w, ms]) => ({ w, ms })).sort((a, b) => b.ms - a.ms);
  R.topWork = R.works[0] || null;
  R.positionsOnly = positions.filter(p => p.p === profile.id && !all.some(i => i.k === itemKey(p))).length;

  /* genres et casting : seulement si les fiches sont assez renseignées */
  const share = f => R.total ? [...perWork].reduce((n, [w, ms]) => n + (work(w)[f]?.length ? ms : 0), 0) / R.total : 0;
  R.genreKnown = share('g'); R.castKnown = share('cast');
  const gt = {}; for (const [w, ms] of perWork) { const g = work(w).g || []; for (const x of g) gt[x] = (gt[x] || 0) + ms / g.length; }
  R.genres = Object.entries(gt).sort((a, b) => b[1] - a[1]).map(([g, ms]) => ({ g, ms }));
  const gsum = R.genres.reduce((n, x) => n + x.ms, 0);
  R.genreSpread = gsum ? Math.exp(-R.genres.reduce((n, x) => n + x.ms / gsum * Math.log(x.ms / gsum), 0)) : 0;

  const nights = [...eves.values()].map(m => [...m].filter(([, n]) => n >= T.counted).map(([w]) => w)).filter(a => a.length);
  R.evenings = nights.length;
  if (R.genreKnown >= T.known) {
    const cnt = {}, pair = {};
    for (const ws of nights) {
      const gs = [...new Set(ws.flatMap(w => work(w).g || []))].sort(); for (const g of gs) cnt[g] = (cnt[g] || 0) + 1;
      gs.forEach((A, i) => gs.slice(i + 1).forEach(B => { // deux œuvres différentes, chacune apportant son genre
        if (ws.some(x => ws.some(z => x !== z && work(x).g?.includes(A) && !work(x).g.includes(B) && work(z).g?.includes(B) && !work(z).g.includes(A)))) pair[A + '|' + B] = (pair[A + '|' + B] || 0) + 1;
      }));
    }
    R.duo = Object.entries(pair).map(([k, n]) => { const [a, b] = k.split('|'), expected = cnt[a] * cnt[b] / nights.length; return { a, b, n, na: cnt[a], nb: cnt[b], expected, lift: n / expected }; })
      .filter(x => x.n >= T.duoDays && x.lift >= T.duoLift).sort((x, z) => z.n * Math.log2(z.lift) - x.n * Math.log2(x.lift))[0] || null;
  } else R.duo = null;

  R.face = null;
  if (R.castKnown >= T.known) {
    const f = {};
    for (const m of eves.values()) { const seen = new Set(); for (const [w, n] of m) for (const a of work(w).cast || []) { const o = f[a] || (f[a] = { name: a, days: 0, ms: 0, works: new Set() }); if (n >= T.counted) { if (!seen.has(a)) o.days++; seen.add(a); o.works.add(w); } o.ms += n; } }
    const top = Object.values(f).sort((a, b) => b.days - a.days || b.ms - a.ms)[0];
    if (top && top.days >= T.faceDays) R.face = { ...top, works: [...top.works] };
  }

  /* marathon */
  let chain = null, best = null; const flush = () => { if (chain) { chain.ms = sum(chain.segs); chain.items = [...new Set(chain.segs.map(itemKey))]; if (chain.ms >= T.marathon && chain.items.length >= T.marathonItems && (!best || chain.ms > best.ms)) best = chain; } };
  for (const g of yr) { if (chain && g.a - chain.b <= T.marathonGap) { chain.segs.push(g); chain.b = Math.max(chain.b, g.b); } else { flush(); chain = { a: g.a, b: g.b, segs: [g] }; } } flush();
  R.marathon = best;

  /* habitude : meilleure fenêtre de deux heures */
  R.habit = null;
  if (R.total >= T.habitH && R.activeDays >= T.habitDays) {
    let h = 0, m = -1; for (let i = 0; i < 24; i++) { const n = R.hours[i] + R.hours[(i + 1) % 24]; if (n > m) { m = n; h = i; } }
    const dw = R.dows.indexOf(Math.max(...R.dows));
    R.habit = { h, to: (h + 2) % 24, share: m / R.total, dow: dw, dowShare: R.dows[dw] / R.total };
  }
  R.portrait = portrait(R);
  R.scenes = scenes(R);
  return R;
}

/* ---------- 6. Portrait : cinq objets, un score chacun, le plus haut gagne ---------- */
const c01 = x => Math.max(0, Math.min(1, x));
function portrait(R) {
  if (!R.total) return null;
  const night = [22, 23, 0, 1, 2, 3, 4].reduce((n, h) => n + R.hours[h], 0) / R.total, avg = R.total / R.activeDays;
  const top = R.topWork ? R.topWork.ms / R.total : 0, reg = R.weeks / R.weeksSeen;
  const m = { night, avg, top, reg };
  if (R.partial || R.total < T.portraitH || R.activeDays < T.portraitDays) return { id: 'esquisse', m, scores: null };
  const scores = { boussole: R.genreKnown >= T.known ? c01((R.genreSpread - 4) / 7) : 0, metronome: c01((reg - .6) / .4) * c01(R.activeDays / 150), ancre: c01((top - .12) / .3), comete: c01((avg / H - 2) / 2), phare: c01((night - .35) / .5) };
  const [id] = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  const h = R.habit ? R.habit.h : 20, when = h >= 22 || h < 5 ? 'nuit' : h < 11 ? 'matin' : h < 17 ? 'jour' : 'soir';
  return { id, when, scores, m };
}
function scenes(R) {
  if (!R.total) return { list: ['vide'], removed: [] };
  const list = ['fenetres', 'temps'], removed = [];
  const keep = (id, ok, why) => ok ? list.push(id) : removed.push({ id, why });
  keep('oeuvres', R.finished.length + R.episodes.length > 0, 'aucune œuvre vue à 90 %');
  keep('duo', R.duo, R.genreKnown < T.known ? `genres connus pour ${Math.round(R.genreKnown * 100)} % du temps seulement` : 'aucune association assez fréquente');
  keep('visage', R.face, R.castKnown < T.known ? `casting connu pour ${Math.round(R.castKnown * 100)} % du temps seulement` : 'personne n’est revenu assez souvent');
  keep('marathon', R.marathon, 'aucune séance de 3 h d’affilée');
  keep('heure', R.habit, 'moins de 8 h ou de 10 jours de lecture');
  if (R.partial) list.push('blancs');
  if (R.portrait.id !== 'esquisse') list.push('portrait'); else removed.push({ id: 'portrait', why: R.partial ? 'une année incomplète ne fait pas un portrait' : 'pas assez de lecture pour conclure' });
  list.push('carte');
  return { list, removed };
}

/* ---------- 7. Un exemple refait pas à pas, pour vérifier à la main ---------- */
function explain({ events, catalog, profile }, session) {
  const mine = events.filter(e => e.p === profile.id && e.s === session); if (!mine.length) return null;
  const ids = new Set(), sigs = new Set();
  const rows = mine.map(e => { const g = [e.s, e.k, e.t, e.pos].join('|'), dup = ids.has(e.id) || sigs.has(g); ids.add(e.id); sigs.add(g); return { ...e, dup }; });
  const { segs } = segments(rows.filter(r => !r.dup)), m = [];
  for (const g of segs) { const l = m[m.length - 1]; if (l && l.b === g.a) l.b = g.b; else m.push({ a: g.a, b: g.b }); }
  const w = catalog[mine[0].w], dur = mine[0].e == null ? w.dur : w.epDur, cov = coverage(segs, dur);
  return { w: mine[0].w, e: mine[0].e, rows, blocks: m, measured: sum(m), dur, cov, last: rows[rows.length - 1].pos, naive: rows.filter(r => r.k === 'pause' || r.k === 'stop').reduce((n, r) => n + r.pos, 0) };
}
const canExport = R => R.total > 0 && !R.profile.child;
Object.assign(CW, { T, H, MIN, local, toUtc, clean, segments, flatten, coverage, analyse, explain, sum, itemKey, canExport });
}

/* Illustrations en papier découpé, dessinées en SVG. Couleurs toujours explicites : les mêmes dessins servent au Canvas de la carte. */
globalThis.CW = globalThis.CW || {};
{
const INK = '#150d1f', CREAM = '#f7ead0', LAV = '#9c86ff', RED = '#ff5a3d', SUN = '#ffb92e', TEAL = '#0f5c58', PINK = '#ffa6bd', NIGHT = '#1a1140';
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const svg = (w, h, body, cls = '', x = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="${cls}" aria-hidden="true" ${x}>${body}</svg>`;

/* Un signe par genre, 100 × 100, c = forme, k = découpe */
const GLYPH = {
  Western: (c, k) => `<g fill="${c}"><rect x="40" y="8" width="20" height="86" rx="10"/><path d="M12 34a8 8 0 0 1 16 0v14h16v16H24a12 12 0 0 1-12-12zM88 24a8 8 0 0 0-16 0v20H56v16h20a12 12 0 0 0 12-12z"/></g><path d="M50 20v60" stroke="${k}" stroke-width="3" stroke-dasharray="7 9" stroke-linecap="round"/>`,
  'Comédie musicale': (c, k) => `<g fill="${c}"><path d="M36 14 86 4v22L46 34v40H36z"/><path d="M76 20h10v44H76z"/><ellipse cx="30" cy="77" rx="18" ry="14" transform="rotate(-18 30 77)"/><ellipse cx="70" cy="66" rx="18" ry="14" transform="rotate(-18 70 66)"/></g><path d="M46 24 76 18" stroke="${k}" stroke-width="3"/>`,
  Horreur: (c, k) => `<path fill="${c}" d="M14 94V46a36 36 0 0 1 72 0v48l-12-11-12 11-12-11-12 11-12-11z"/><g fill="${k}"><ellipse cx="38" cy="44" rx="6" ry="10"/><ellipse cx="62" cy="44" rx="6" ry="10"/><ellipse cx="50" cy="66" rx="7" ry="9"/></g>`,
  Documentaire: (c, k) => `<path fill="${c}" d="M2 50Q50 2 98 50 50 98 2 50z"/><circle cx="50" cy="50" r="20" fill="${k}"/><circle cx="50" cy="50" r="9" fill="${c}"/>`,
  'Science-fiction': (c, k) => `<circle cx="50" cy="50" r="28" fill="${c}"/><path d="M8 66C2 78 22 78 54 62S102 26 92 34" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/><path d="M26 60C46 56 66 46 76 36" fill="none" stroke="${k}" stroke-width="4"/>`,
  Polar: (c, k) => `<circle cx="42" cy="42" r="34" fill="${c}"/><path d="M66 66 92 92" stroke="${c}" stroke-width="15" stroke-linecap="round"/><circle cx="42" cy="42" r="22" fill="${k}"/><path d="M30 40a13 13 0 0 1 13-12" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`,
  Comédie: (c, k) => `<path fill="${c}" d="M10 12q40 14 80 0v38c0 26-20 42-40 42S10 76 10 50z"/><g fill="none" stroke="${k}" stroke-width="6" stroke-linecap="round"><path d="M24 38q8-9 16 0M60 38q8-9 16 0M28 58q22 24 44 0"/></g>`,
  Romance: (c, k) => `<path fill="${c}" d="M50 92C10 62 4 44 8 28 14 6 42 6 50 28 58 6 86 6 92 28c4 16-2 34-42 64z"/><path d="M22 32q4-12 14-11" fill="none" stroke="${k}" stroke-width="5" stroke-linecap="round"/>`,
  Animation: (c, k) => `<path fill="${c}" d="m50 4 13 30 33 3-25 22 8 33-29-18-29 18 8-33L4 37l33-3z"/><circle cx="42" cy="48" r="4" fill="${k}"/><circle cx="58" cy="48" r="4" fill="${k}"/><path d="M43 58q7 7 14 0" stroke="${k}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  Aventure: (c, k) => `<path fill="${c}" d="M2 90 36 20l18 34 12-18 32 54z"/><path fill="${k}" d="m36 20 11 21-9-3-6 6-7-2z"/><circle cx="78" cy="18" r="9" fill="${c}"/>`,
  Fantastique: (c, k) => `<path fill="${c}" d="M14 94V44l-6-8V20h10v8h8v-8h10v8h28v-8h10v8h8v-8h10v16l-6 8v50z"/><path fill="${c}" d="m38 28 12-24 12 24z"/><path fill="${k}" d="M40 94V72a10 10 0 0 1 20 0v22zM26 48h8v12h-8zM66 48h8v12h-8z"/>`,
  Historique: (c, k) => `<g fill="${c}"><path d="M8 24 50 4l42 20v8H8zM8 84h84v10H8z"/><path d="M16 36h16v44H16zM42 36h16v44H42zM68 36h16v44H68z"/></g><path d="M24 40v36M50 40v36M76 40v36" stroke="${k}" stroke-width="3"/>`,
  Thriller: (c, k) => `<path fill="${c}" d="M58 2 16 56h26L34 98l50-60H56z"/><path d="M54 18 34 46" stroke="${k}" stroke-width="4" stroke-linecap="round"/>`,
  Drame: (c, k) => `<path fill="${c}" d="M50 4c22 30 32 44 32 58a32 32 0 0 1-64 0C18 48 28 34 50 4z"/><path d="M34 62a16 16 0 0 0 14 16" fill="none" stroke="${k}" stroke-width="6" stroke-linecap="round"/>`,
  Cuisine: (c, k) => `<path fill="${c}" d="M24 60C4 58 4 30 26 32c4-26 44-26 48 0 22-2 22 26 2 28v32H24z"/><path d="M36 66v14M50 66v14M64 66v14" stroke="${k}" stroke-width="4" stroke-linecap="round"/>`,
};
const glyph = (g, c, k, cls = '') => svg(100, 100, (GLYPH[g] || GLYPH.Animation)(c, k), cls);
const HUES = [[RED, CREAM, INK], [TEAL, SUN, CREAM], [NIGHT, PINK, SUN], [SUN, INK, RED], [PINK, '#7a1f3d', CREAM], [LAV, INK, CREAM], ['#1f4bd8', CREAM, SUN], ['#2b2230', RED, CREAM], [CREAM, TEAL, RED]];

/* Affiche inventée : jamais une affiche réelle. */
function poster(w, hidden) {
  const h = hash(w.id), [bg, a, b] = HUES[h % HUES.length], g = w.g?.[0], r = h % 40 - 20, x = 4 + h % 26, y = 8 + (h >>> 5) % 30;
  const art = hidden ? `<g fill="${a}" opacity=".5"><rect x="0" y="22" width="120" height="16"/><rect x="0" y="52" width="120" height="16"/><rect x="0" y="82" width="120" height="16"/></g>`
    : `<circle cx="${(h >>> 3) % 120}" cy="${(h >>> 7) % 90}" r="${30 + h % 26}" fill="${b}" opacity=".85"/><g transform="translate(${x} ${y}) rotate(${r} 50 50) scale(1.02)">${(GLYPH[g] || GLYPH.Documentaire)(a, bg)}</g>`;
  return `<figure class="poster" style="--pb:${bg};--pf:${bg === SUN || bg === CREAM || bg === PINK || bg === LAV ? INK : CREAM}">${svg(120, 180, `<rect width="120" height="180" fill="${bg}"/>${art}`)}<figcaption>${esc(hidden ? 'Titre discret' : w.title)}</figcaption></figure>`;
}

/* Portrait en papier découpé, construit à partir du nom : ne représente personne. */
function face(name) {
  const h = hash(name), skin = ['#ff7a52', '#e9a15c', '#f4cf9b', '#c96f4a', SUN][h % 5], hair = [INK, CREAM, '#7a1f3d', LAV][(h >>> 3) % 4], coat = [LAV, SUN, CREAM, RED][(h >>> 6) % 4] === skin ? CREAM : [LAV, SUN, CREAM, RED][(h >>> 6) % 4], v = (h >>> 9) % 4, gl = (h >>> 12) % 2;
  const back = ['<path d="M92 210C70 60 330 60 308 210l14 150H78z"/>', '<g><circle cx="120" cy="150" r="52"/><circle cx="170" cy="96" r="56"/><circle cx="240" cy="98" r="58"/><circle cx="290" cy="156" r="52"/><circle cx="104" cy="206" r="40"/><circle cx="300" cy="212" r="38"/></g>', '<path d="M108 230C80 90 160 50 214 58c80 4 104 70 84 170z"/>', '<path d="M100 200C84 80 316 80 300 200v230h-46V300H146v130h-46z"/>'][v];
  const front = ['<path d="M112 190C116 110 200 96 210 100c60 4 80 46 80 92-60-6-120-30-130-60-6 28-26 50-48 58z"/>', '<path d="M116 186c14-60 70-80 100-74 44 4 68 34 72 74-50-26-110-30-172 0z"/>', '<path d="M112 196c-4-80 60-108 110-98 60 8 74 60 68 100-14-44-40-60-70-56-50 6-90 8-108 54z"/>', '<path d="M112 210c0-84 50-106 88-106v0c40 0 90 22 90 106-22-34-54-62-90-78-34 14-66 44-88 78z"/>'][v];
  return svg(400, 470, `<g fill="${hair}">${back}</g><path fill="${coat}" d="M20 470c4-96 76-116 128-126h104c52 10 124 30 128 126z"/><path fill="${skin}" d="M164 290h72v66c-14 34-58 34-72 0z"/><path fill="${INK}" opacity=".28" d="M164 318c24 22 50 22 72-4v26c-24 18-52 12-72-6z"/><path fill="${skin}" d="M112 176c0-48 40-66 88-66s88 18 88 66c0 84-40 152-88 152s-88-68-88-152z"/>
  <path fill="${INK}" opacity=".16" d="M200 120c48 0 88 -4 88 88 0 84-40 152-88 152 22-40 14-70 14-104-20-10-14-40-14-136z"/><g fill="${hair}">${front}</g>
  <g fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"><path d="M140 194q20-13 38 0M222 194q18-13 38 0M203 208l-9 42h16"/></g><g fill="${INK}"><circle cx="160" cy="215" r="8"/><circle cx="240" cy="215" r="8"/></g>
  ${gl ? `<g fill="none" stroke="${CREAM}" stroke-width="7"><circle cx="160" cy="215" r="27"/><circle cx="240" cy="215" r="27"/><path d="M187 211q13-8 26 0"/></g>` : ''}<path fill="${skin === '#ff7a52' ? INK : '#b3203a'}" d="M168 276q17-13 32-4 15-9 32 4-32 26-64 0z"/><path fill="${INK}" opacity=".2" d="M148 344 200 398l52-54 22 6-74 78-74-78z"/>`, 'face');
}

/* L'immeuble : une fenêtre par jour de l'année. */
function building(R, cols, o = {}) {
  const n = R.days.length, rows = Math.ceil(n / cols), max = Math.max(...R.days, 1), W = cols * 20 + 20, top = 34, HH = top + rows * 22 + 12; let s = '';
  s += `<path d="M10 ${top - 6}H${W - 10}V${HH}H10z" fill="#0d0820"/><path d="M4 ${top - 12}H${W - 4}v8H4z" fill="#2c1f5c"/><path d="M${W * .72} ${top - 12}V6M${W * .72 - 14} 8h28M${W * .72 - 9} 14h18" stroke="#2c1f5c" stroke-width="2.5" fill="none"/><path d="M${W * .2} ${top - 12}v-14h22v14z" fill="#2c1f5c"/>`;
  for (let i = 0; i < n; i++) {
    const x = 14 + (i % cols) * 20, y = top + Math.floor(i / cols) * 22, v = R.days[i] / max, best = i === R.bestDay && R.total, off = i < R.sinceDay;
    s += off ? `<rect x="${x + .6}" y="${y + .6}" width="10.8" height="13.8" fill="none" stroke="#5a4b94" stroke-width="1" stroke-dasharray="2 2"/>`
      : `<rect x="${x}" y="${y}" width="12" height="15" fill="#21174a"/>` + (v ? `<g class="lit" style="--d:${(i / n * 2.2).toFixed(2)}s"><rect x="${x}" y="${y}" width="12" height="15" fill="${best ? LAV : v > .5 ? '#ffd76b' : v > .22 ? SUN : '#c9742a'}"/>${best ? `<rect x="${x - 2}" y="${y - 2}" width="16" height="19" fill="none" stroke="#fff" stroke-width="1.4"/>` : hash(i + R.profile.id) % 7 === 0 ? `<path d="M${x + 3} ${y + 15}v-4a3 3 0 0 1 6 0v4z" fill="#0d0820"/>` : `<path d="M${x + 6} ${y}v15" stroke="#0d0820" stroke-width=".9" opacity=".5"/>`}</g>` : '');
  }
  return svg(W, HH, s, 'building', `preserveAspectRatio="xMidYMax meet"`);
}

const reel = (c, k, hub) => svg(100, 100, `<circle cx="50" cy="50" r="49" fill="${c}"/><g fill="${k}">${[0, 72, 144, 216, 288].map(a => `<circle cx="50" cy="23" r="12.5" transform="rotate(${a} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="7"/></g><circle cx="50" cy="50" r="45" fill="none" stroke="${hub}" stroke-width="1.5"/>`, 'reel loop');

const pt = (cx, cy, r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)].map(n => +n.toFixed(2));
function dial(R) { // 24 heures, minuit en haut
  const mx = Math.max(...R.hours); let s = `<circle cx="200" cy="200" r="196" fill="${INK}"/><path d="M200 200 ${pt(200, 200, 190, Math.PI * .5).join(' ')}A190 190 0 0 1 ${pt(200, 200, 190, Math.PI * 1.5).join(' ')}z" fill="#2a1c38"/>`;
  for (let h = 0; h < 24; h++) {
    const a = (h + .12) / 24 * 2 * Math.PI, b = (h + .88) / 24 * 2 * Math.PI, r = 74 + 98 * R.hours[h] / mx, hot = h === R.habit.h || h === R.habit.to - 1 || (R.habit.to === 0 && h === 23) || (R.habit.to === 1 && h === 0);
    const q = R.hours[h] > 0 ? r : 78; s += `<path class="ray" style="--d:${h * .03}s" d="M${pt(200, 200, 70, a)}L${pt(200, 200, q, a)}A${q} ${q} 0 0 1 ${pt(200, 200, q, b)}L${pt(200, 200, 70, b)}A70 70 0 0 0 ${pt(200, 200, 70, a)}z" fill="${R.hours[h] ? hot ? RED : CREAM : '#4a3a5c'}"/>`;
  }
  for (const [t, a] of [['0 h', 0], ['6 h', .5], ['12 h', 1], ['18 h', 1.5]]) { const [x, y] = pt(200, 200, a % 1 ? 172 : 180, a * Math.PI); s += `<text x="${x}" y="${y + 5}" text-anchor="middle" font-family="Hanken,sans-serif" font-weight="700" font-size="14" fill="${CREAM}">${t}</text>`; }
  return svg(400, 400, s, 'dial');
}

/* L'arc de la nuit : la séance marathon est dessinée à l'échelle, de son début à sa fin. */
function nightArc(M, colors, startLabel, endLabel) {
  const len = M.b - M.a, A = t => -Math.PI * .47 + (t - M.a) / len * Math.PI * .94, arc = (a, b, r) => { const p = pt(300, 312, r, a), q = pt(300, 312, r, b); return `M${p}A${r} ${r} 0 0 1 ${q}`; };
  let s = [...Array(34)].map((_, i) => { const h = hash('star' + i); return `<circle cx="${h % 600}" cy="${(h >>> 9) % 250}" r="${1 + (h >>> 4) % 3 * .7}" fill="${CREAM}" opacity="${.3 + (h >>> 6) % 6 / 10}"/>`; }).join('');
  s += `<path d="${arc(A(M.a), A(M.b), 240)}" fill="none" stroke="${CREAM}" stroke-opacity=".3" stroke-width="3" stroke-dasharray="3 8"/>`;
  const blocks = []; for (const g of M.segs) { const k = CW.itemKey(g), l = blocks[blocks.length - 1]; if (l && l.k === k && g.a - l.b < 60e3) l.b = g.b; else blocks.push({ k, a: g.a, b: g.b }); }
  blocks.forEach((g, i) => s += `<path class="seg" style="--d:${.5 + i * .16}s" pathLength="1" d="${arc(A(g.a) + .006, A(g.b) - .006, 240)}" fill="none" stroke="${colors(g.k)}" stroke-opacity="${M.items.indexOf(g.k) % 2 ? .74 : 1}" stroke-width="30"/>`);
  s += `<g class="moon"><circle cx="300" cy="206" r="66" fill="${CREAM}"/><circle cx="328" cy="190" r="56" fill="#241758"/></g>`;
  s += `<text x="60" y="348" text-anchor="middle" class="al">${startLabel}</text><text x="540" y="348" text-anchor="middle" class="al">${endLabel}</text>`;
  return svg(600, 362, s, 'arc');
}

/* Cinq objets pour cinq façons de regarder, et une esquisse quand on ne sait pas. */
const OBJ = {
  boussole: () => `<circle cx="200" cy="216" r="168" fill="${INK}"/><rect x="180" y="6" width="40" height="42" rx="12" fill="${INK}"/><circle cx="200" cy="216" r="140" fill="${CREAM}"/><circle cx="200" cy="216" r="140" fill="${INK}" opacity=".08" clip-path="inset(0 0 0 50%)"/><g fill="${INK}">${[...Array(24)].map((_, i) => `<rect x="197" y="86" width="6" height="${i % 6 ? 10 : 24}" transform="rotate(${i * 15} 200 216)"/>`).join('')}</g><g class="needle"><path d="M200 104 228 216H172z" fill="${RED}"/><path d="M200 328 228 216H172z" fill="${LAV}"/><path d="M200 104 200 328 228 216z" fill="${INK}" opacity=".22"/></g><circle cx="200" cy="216" r="13" fill="${INK}"/>`,
  metronome: () => `<path d="M150 20h100l86 360H64z" fill="${INK}"/><path d="M168 48h64l52 230H116z" fill="${CREAM}"/><path d="M200 48h32l52 230h-84z" fill="${INK}" opacity=".1"/><g stroke="${INK}" stroke-width="5">${[...Array(8)].map((_, i) => `<path d="M${188 - i % 2 * 6} ${84 + i * 24}h${24 + i % 2 * 12}"/>`).join('')}</g><g class="arm"><path d="M200 330V36" stroke="${RED}" stroke-width="11" stroke-linecap="round"/><path d="M174 96h52l-9 46h-34z" fill="${RED}"/></g><path d="M56 300h288l22 90H34z" fill="${INK}"/><circle cx="200" cy="344" r="17" fill="${SUN}"/>`,
  ancre: () => `<g fill="none" stroke="${INK}" stroke-width="34" stroke-linecap="round"><path d="M200 116v252"/><path d="M128 156h144"/></g><circle cx="200" cy="64" r="36" fill="none" stroke="${INK}" stroke-width="26"/><path d="M36 226c8 110 88 158 164 158s156-48 164-158l-54 42c-20 44-58 64-110 64s-90-20-110-64z" fill="${INK}"/><path class="rope" d="M200 64C320 74 330 170 236 206S120 268 214 304s96 60 40 96" fill="none" stroke="${CREAM}" stroke-width="15" stroke-linecap="round" stroke-dasharray="20 7"/>`,
  comete: () => `<g fill="none" stroke-linecap="round" class="tail"><path d="M20 60 236 236" stroke="${INK}" stroke-width="40"/><path d="M90 20 266 200" stroke="${CREAM}" stroke-width="22"/><path d="M14 140 200 270" stroke="${SUN}" stroke-width="22"/><path d="M170 26 290 160" stroke="${INK}" stroke-width="12"/><path d="M20 220 170 306" stroke="${INK}" stroke-width="12"/></g><circle cx="268" cy="272" r="98" fill="${RED}"/><path d="M268 174a98 98 0 0 1 0 196c40-50 40-140 0-196z" fill="${INK}" opacity=".2"/><g fill="${CREAM}"><circle cx="240" cy="250" r="15"/><circle cx="286" cy="312" r="22"/><circle cx="302" cy="236" r="9"/></g>`,
  phare: () => `<path class="beam" d="M200 92 0 10v176z" fill="${SUN}" opacity=".9"/><path class="beam" d="M200 92 400 10v176z" fill="${SUN}" opacity=".55"/><path d="M162 132h76l30 238H132z" fill="${CREAM}"/><path d="M200 132h38l30 238h-68z" fill="${INK}" opacity=".12"/><path d="m156 180 88 0 6 48H150zM144 276h112l6 48H138z" fill="${RED}"/><rect x="150" y="116" width="100" height="18" rx="4" fill="${INK}"/><rect x="170" y="66" width="60" height="50" fill="${INK}"/><circle cx="200" cy="92" r="17" fill="${CREAM}"/><path d="M160 66h80l-40-44z" fill="${INK}"/><path d="M60 400c30-46 80-44 140-44s110-2 140 44z" fill="${INK}"/>`,
  esquisse: () => `<g fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round" stroke-dasharray="4 20"><circle cx="200" cy="200" r="160"/><circle cx="200" cy="200" r="96"/><path d="M200 60v280M60 200h280"/></g><circle cx="200" cy="200" r="34" fill="${RED}"/>`,
};
const object = (id, cls = 'obj') => svg(400, 400, OBJ[id](), cls);
Object.assign(CW, { art: { glyph, poster, face, building, reel, dial, nightArc, object, GLYPH }, C: { INK, CREAM, LAV, RED, SUN, TEAL, PINK, NIGHT }, esc, hash });
}

/* Carte 1080 × 1920 dessinée dans un Canvas local. N'utilise que le résultat du profil affiché. */
globalThis.CW = globalThis.CW || {};
{
const { C, H, art } = CW, W = 1080, HH = 1920;
CW.CARD_THEMES = {
  lavande: { name: 'Lavande', bg: C.LAV, fg: C.INK, win: C.INK, lit: C.CREAM, g1: C.RED, k1: C.LAV, g2: C.CREAM, k2: C.INK },
  vermillon: { name: 'Vermillon', bg: C.RED, fg: C.INK, win: C.INK, lit: C.SUN, g1: C.CREAM, k1: C.INK, g2: C.SUN, k2: C.INK, swap: [C.RED, C.SUN] },
  creme: { name: 'Crème', bg: C.CREAM, fg: C.INK, win: C.INK, lit: C.SUN, g1: C.RED, k1: C.CREAM, g2: C.TEAL, k2: C.CREAM, swap: [C.CREAM, '#ffffff'] },
  soleil: { name: 'Soleil', bg: C.SUN, fg: C.INK, win: C.INK, lit: C.CREAM, g1: C.RED, k1: C.SUN, g2: C.INK, k2: C.SUN, swap: [C.SUN, C.CREAM] },
};
const load = (svg, s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg width="${s}" height="${s}" `)); });
function wrap(x, text, max) { const L = ['']; for (const w of text.split(' ')) { const t = (L[L.length - 1] + ' ' + w).trim(); if (x.measureText(t).width > max && L[L.length - 1]) L.push(w); else L[L.length - 1] = t; } return L; }
function fit(x, text, max, size, lines, weight = 700, fam = 'Bricolage') { for (; ; size -= 4) { x.font = `${weight} ${size}px ${fam}, Hanken, system-ui, sans-serif`; const L = wrap(x, text, max); if (size <= 40 || L.length <= lines && L.every(l => x.measureText(l).width <= max)) return { L, size }; } }

/* Ce que la carte dira, en clair : testable sans Canvas. Par défaut, ni prénom, ni titre, ni date précise. */
function cardModel(R, o = {}) {
  if (!CW.canExport(R)) throw new Error('export désactivé pour ce profil');
  const { nf, pl, name, MOIS, N } = CW.fmt, sketch = R.portrait.id === 'esquisse';
  return { head: (o.name ? `L’année de ${R.profile.name}` : 'Mon année de cinéma'), year: R.partial ? `depuis ${MOIS[CW.local(R.since, R.profile.tz).m]} ${R.year}` : String(R.year), object: R.portrait.id,
    name: sketch ? 'Une année en pointillés' : CW.portraitName(R),
    stats: [[nf(Math.floor(R.total / H)) + N + 'h', 'devant l’écran'], [nf(R.finished.length), R.finished.length > 1 ? 'œuvres finies' : 'œuvre finie'], [nf(R.activeDays), 'jours de séance']],
    duo: R.duo ? [R.duo.b, R.duo.a] : null, title: o.title && R.topWork ? (CW.fmt.work(R.topWork.w).sensitive ? 'Mon titre phare reste secret' : `Le plus regardé : ${name(R.topWork.w)}`) : null,
    lit: R.activeDays, days: R.days.length, foot: 'CSTV Wrapped, démo aux données fictives' };
}
async function drawCard(canvas, R, o = {}, alive = () => true) {
  const m = CW.cardModel(R, o), t = CW.CARD_THEMES[o.theme] || CW.CARD_THEMES.lavande;
  try { await Promise.all(['700 80px Bricolage', '400 40px Hanken', '600 40px Hanken', '700 40px Hanken'].map(f => document.fonts.load(f))); } catch { /* polices système */ }
  let s = art.object(m.object); if (t.swap) s = s.split(t.swap[0]).join(t.swap[1]);
  const [obj, ga, gb] = await Promise.all([load(s, 800), ...(m.duo ? [load(art.glyph(m.duo[0], t.g1, t.k1), 200), load(art.glyph(m.duo[1], t.g2, t.k2), 200)] : [])]);
  if (!alive()) return null;
  const off = document.createElement('canvas'); off.width = W; off.height = HH; const x = off.getContext('2d'), M = 72;
  x.fillStyle = t.bg; x.fillRect(0, 0, W, HH); x.fillStyle = t.fg; x.textBaseline = 'alphabetic';
  x.font = '700 44px Hanken, system-ui, sans-serif'; x.fillText(m.head, M, 118); x.font = '400 44px Hanken, system-ui, sans-serif'; x.textAlign = 'right'; x.fillText(m.year, W - M, 118); x.textAlign = 'left';
  x.drawImage(obj, 150, 168, 780, 780);
  const f = fit(x, m.name, W - 2 * M, 148, 2); let y = 1080 + (2 - f.L.length) * 40; for (const l of f.L) { x.fillText(l, M - 4, y); y += f.size * .98; }
  y = 1370; m.stats.forEach(([a, b], i) => { const X = M + i * 322; x.font = '700 92px Bricolage, system-ui, sans-serif'; x.fillText(a, X, y); x.font = '600 34px Hanken, system-ui, sans-serif'; x.fillText(b, X, y + 50); });
  let line = 1520;
  if (m.duo) { x.drawImage(ga, M, line - 46, 116, 116); x.drawImage(gb, M + 132, line - 46, 116, 116); const d = fit(x, `${m.duo[0]} × ${m.duo[1]}`, W - 2 * M - 280, 46, 2, 700, 'Hanken'); d.L.forEach((l, i) => x.fillText(l, M + 280, line + 28 - (d.L.length - 1) * 26 + i * 52)); }
  if (m.title) { const d = fit(x, m.title, W - 2 * M, 38, 1, 600, 'Hanken'); x.fillText(d.L[0], M, m.duo ? 1645 : 1560); }
  /* Les fenêtres sont mélangées : le nombre est vrai, les dates ne se devinent pas. */
  const cols = 73, cw = (W - 2 * M) / cols, ord = [...Array(m.days).keys()].map(i => [Math.imul(CW.hash('mix' + i * 7919) ^ i * 2654435761, 1597334677) >>> 0, i]).sort((a, b) => a[0] - b[0]).map(a => a[1]), lit = new Set(ord.slice(0, m.lit));
  x.fillStyle = t.win; x.fillRect(M - 14, 1684, W - 2 * M + 28, 132);
  for (let i = 0; i < m.days; i++) { x.globalAlpha = lit.has(i) ? 1 : .16; x.fillStyle = t.lit; x.fillRect(M + (i % cols) * cw + 2, 1697 + Math.floor(i / cols) * 22, cw - 4, 16); } x.globalAlpha = 1;
  x.fillStyle = t.fg; x.font = '400 30px Hanken, system-ui, sans-serif'; x.fillText(m.foot, M, 1868);
  canvas.width = W; canvas.height = HH; canvas.getContext('2d').drawImage(off, 0, 0); return m;
}
Object.assign(CW, { cardModel, drawCard });
}

/* Wrapped dans CSTV Web : du réel, rien d'autre. Fonctions pures, sans DOM ni stockage.
   Deux sources, jamais mélangées :
   - les « traces » : pour chaque film ou épisode, CSTV garde UNE position, UNE date (le dernier passage) et la règle « vu » ;
   - les séances mesurées, seulement si la personne a activé leur suivi (moteur de engine.js). */
globalThis.CW = globalThis.CW || {};
{
const { H, MIN, local, analyse } = CW;
const S = { duo: 3, lift: 1.3, faces: 3, known: .6, hours: 20, hourDays: 10, portrait: 15, portraitDays: 10, measured: 60 * MIN, cardHours: 20 * H, months: 12 };
const NIGHT = [22, 23, 0, 1, 2, 3, 4], c01 = x => Math.max(0, Math.min(1, x)), eve = (t, tz) => { const l = local(t - 5 * H, tz); return l.y * 1e4 + l.m * 100 + l.d; };
const doy = l => Math.round((Date.UTC(l.y, l.m, l.d) - Date.UTC(l.y, 0, 1)) / 864e5);

/** Une ligne par film ou par épisode : le passage le plus récent l'emporte, le « vu » le plus favorable aussi. */
function unique(traces) {
  const m = new Map();
  for (const t of traces) { if (!(t.at > 0)) continue; const k = t.ep == null ? t.g : t.g + '#' + t.ep, o = m.get(k); if (!o) m.set(k, { ...t, key: k }); else { if (t.at > o.at) o.at = t.at; o.seen ||= t.seen; } }
  return [...m.values()].sort((a, b) => a.at - b.at);
}

/** Ce que les traces permettent d'affirmer pour une année, un seul profil. `info(clé)` décrit une œuvre du catalogue. */
function bilan({ traces, events = [], profile, info, year, now, suivi = null, hidden = 0, lost = 0 }) {
  const tz = profile.tz, all = unique(traces).filter(t => local(t.at, tz).y === year && t.at <= now), W = new Map(), work = k => { if (!W.has(k)) W.set(k, info(k) || {}); return W.get(k); };
  const nd = Math.round((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 864e5), R = { profile, year, hidden, lost, seuils: S, items: all, work };
  R.M = events.length ? analyse({ events, catalog: new Proxy({}, { get: (_, k) => work(k) }), profile: { ...profile, trackedSince: suivi?.depuis }, year, asOf: now }) : null;
  R.total = R.M?.total || 0; R.suivi = suivi; R.compte = !!suivi && local(suivi.depuis, tz).y <= year; // comptage déjà actif pendant l'année racontée
  R.since = R.M ? Math.max(suivi?.depuis || 0, R.M.y0) : null;

  R.days = new Array(nd).fill(0); R.months = new Array(12).fill(0); R.hours = new Array(24).fill(0);
  const eves = new Map();
  for (const t of all) { const l = local(t.at, tz); R.days[doy(l)]++; R.months[l.m]++; R.hours[l.h]++; const k = eve(t.at, tz); if (!eves.has(k)) eves.set(k, new Set()); eves.get(k).add(t.g); }
  R.M?.days.forEach((ms, i) => { if (ms > 0 && !R.days[i]) R.days[i] = 1; });
  R.count = all.length; R.activeDays = R.days.filter(Boolean).length; R.bestDay = R.days.indexOf(Math.max(...R.days)); R.bestMonth = R.months.indexOf(Math.max(...R.months));
  R.films = all.filter(t => t.ep == null && t.seen); R.episodes = all.filter(t => t.ep != null && t.seen); R.open = all.filter(t => t.ep == null && !t.seen); R.openEps = all.filter(t => t.ep != null && !t.seen).length;
  const latest = new Map(); for (const t of [...R.films, ...R.episodes]) latest.set(t.g, Math.max(latest.get(t.g) || 0, t.at));
  R.wall = [...latest].sort((a, b) => a[1] - b[1]).map(([g, at]) => ({ g, at }));
  const per = new Map(); for (const t of all) per.set(t.g, (per.get(t.g) || 0) + 1); R.works = [...per].map(([g, n]) => ({ g, n })).sort((a, b) => b.n - a.n);
  const ser = new Map(); for (const t of R.episodes) ser.set(t.g, (ser.get(t.g) || 0) + 1); const s0 = [...ser].sort((a, b) => b[1] - a[1])[0]; R.topSeries = s0 && s0[1] >= 3 ? { g: s0[0], n: s0[1] } : null;

  const share = f => R.works.length ? R.works.filter(w => work(w.g)[f]?.length).length / R.works.length : 0;
  R.genreKnown = share('g'); R.castKnown = share('cast');
  const gt = {}; for (const { g } of R.works) for (const x of work(g).g || []) gt[x] = (gt[x] || 0) + 1;
  R.genres = Object.entries(gt).sort((a, b) => b[1] - a[1]).map(([g, n]) => ({ g, n }));
  const sum = R.genres.reduce((n, x) => n + x.n, 0); R.spread = sum ? Math.exp(-R.genres.reduce((n, x) => n + x.n / sum * Math.log(x.n / sum), 0)) : 0;

  R.duo = null; const nights = [...eves.values()].map(s => [...s]); R.evenings = nights.length;
  if (R.genreKnown >= S.known) {
    const cnt = {}, pair = {};
    for (const ws of nights) {
      const G = ws.map(w => work(w).g || []), gs = [...new Set(G.flat())].sort(); for (const g of gs) cnt[g] = (cnt[g] || 0) + 1;
      if (ws.length < 2) continue;
      gs.forEach((A, i) => gs.slice(i + 1).forEach(B => { const a = G.some(x => x.includes(A) && !x.includes(B)), b = G.some(x => x.includes(B) && !x.includes(A)); if (a && b) pair[A + '|' + B] = (pair[A + '|' + B] || 0) + 1; }));
    }
    R.duo = Object.entries(pair).map(([k, n]) => { const [a, b] = k.split('|'), expected = cnt[a] * cnt[b] / nights.length; return { a, b, n, expected, lift: n / expected }; }).filter(x => x.n >= S.duo && x.lift >= S.lift).sort((x, z) => z.n * Math.log2(z.lift) - x.n * Math.log2(x.lift))[0] || null;
  }
  R.face = null;
  if (R.castKnown >= S.known) {
    const f = new Map();
    for (const s of eves.values()) { const seen = new Set(); for (const w of s) for (const a of work(w).cast || []) { let o = f.get(a.n); if (!o) f.set(a.n, o = { name: a.n, eves: 0, works: new Set(), order: 99, img: '' }); if (!seen.has(a.n)) { o.eves++; seen.add(a.n); } o.works.add(w); o.order = Math.min(o.order, a.order ?? 99); o.img ||= a.img || ''; } }
    const top = [...f.values()].filter(x => x.eves >= S.faces).sort((a, b) => (b.works.size > 1) - (a.works.size > 1) || b.works.size - a.works.size || b.eves - a.eves || a.order - b.order || (a.name < b.name ? -1 : 1))[0];
    if (top) R.face = { ...top, works: [...top.works] };
  }

  R.marathon = R.M?.marathon || null;
  R.habit = null;
  if (R.M?.habit) R.habit = { ...R.M.habit, hours: R.M.hours, measured: true };
  else if (R.count >= S.hours && R.activeDays >= S.hourDays) { let h = 0, m = -1; for (let i = 0; i < 24; i++) { const n = R.hours[i] + R.hours[(i + 1) % 24]; if (n > m) { m = n; h = i; } } R.habit = { h, to: (h + 2) % 24, share: m / R.count, hours: R.hours, measured: false }; }

  const l = local(now, tz), past = l.y === year ? doy(l) + 1 : nd, wk = new Set(); R.days.forEach((x, i) => x && wk.add(Math.min(51, Math.floor(i / 7)))); R.weeks = wk.size; R.weeksSeen = Math.min(52, Math.ceil(past / 7));
  R.portrait = portrait(R); R.gaps = []; R.scenes = scenes(R); return R;
}
function portrait(R) {
  if (R.count < S.portrait || R.activeDays < S.portraitDays) return { id: 'esquisse', scores: null };
  const m = { night: NIGHT.reduce((n, h) => n + R.hours[h], 0) / R.count, avg: R.count / R.activeDays, top: R.topSeries ? R.topSeries.n / R.count : 0, reg: R.weeks / R.weeksSeen };
  const scores = { boussole: R.genreKnown >= S.known ? c01((R.spread - 4) / 6) : 0, metronome: c01((m.reg - .3) / .6), ancre: c01((m.top - .15) / .45), comete: c01((m.avg - 1.5) / 3), phare: c01((m.night - .35) / .5) };
  let h = 0, b = -1; for (let i = 0; i < 24; i++) { const n = R.hours[i] + R.hours[(i + 1) % 24]; if (n > b) { b = n; h = i; } }
  return { id: Object.entries(scores).sort((a, z) => z[1] - a[1])[0][0], when: h >= 22 || h < 5 ? 'nuit' : h < 11 ? 'matin' : h < 17 ? 'jour' : 'soir', scores, m };
}
function scenes(R) {
  if (!R.count && !R.total) return ['vide'];
  const L = ['fenetres'], keep = (id, ok, why) => ok ? L.push(id) : R.gaps.push({ id, why });
  keep('temps', R.total >= S.measured, R.compte ? 'moins d’une heure mesurée dans l’année' : 'CSTV garde l’endroit où la lecture s’est arrêtée, pas combien de temps vous avez regardé');
  if (R.count >= S.months && R.months.filter(Boolean).length > 1) L.push('mois');
  if (R.films.length + R.episodes.length) L.push('oeuvres');
  keep('duo', R.duo, R.genreKnown < S.known ? 'trop de titres sans genre connu' : 'aucune association assez fréquente');
  keep('visage', R.face, R.castKnown < S.known ? 'trop de titres sans distribution connue sur cet appareil' : 'personne n’est revenu assez souvent');
  keep('marathon', R.marathon, R.compte ? 'aucune séance de 3 h d’affilée' : 'il faut le début et la fin de chaque séance');
  keep('heure', R.habit, 'pas assez de lectures pour conclure');
  if (R.gaps.length) L.push('blancs');
  if (R.portrait.scores) L.push('portrait'); else R.gaps.push({ id: 'portrait', why: 'pas assez de lectures pour conclure' });
  L.push('carte'); return L;
}
const canExport = R => !R.profile.child && !R.profile.inconnu && (R.count > 0 || R.total > 0);
Object.assign(CW, { bilan, unique, canExport, SEUILS: S });
}

/* Le récit à partir des vraies données du profil. « Au moins » dit ce que CSTV ne peut pas exclure : il ne garde que le dernier passage. */
globalThis.CW = globalThis.CW || {};
{
const { art, C, esc, H, MIN, local } = CW, N = '\u00a0';
const MOIS = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split(' '), MC = 'Janv. Févr. Mars Avril Mai Juin Juil. Août Sept. Oct. Nov. Déc.'.split(' '), JOUR = 'dimanche lundi mardi mercredi jeudi vendredi samedi'.split(' ');
const nf = (x, d = 0) => x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[\u202f ]/g, N);
const dur = ms => { const m = Math.round(ms / MIN), h = Math.floor(m / 60); return h ? `${h}${N}h${m % 60 ? N + String(m % 60).padStart(2, '0') : ''}` : `${m}${N}min`; };
const clock = (t, tz) => { const l = local(t, tz); return `${l.h}${N}h${l.mi ? N + String(l.mi).padStart(2, '0') : ''}`; };
const date = (t, tz, wd) => { const l = local(t, tz); return (wd ? JOUR[l.dow] + ' ' : '') + (l.d === 1 ? '1er' : l.d) + N + MOIS[l.m]; };
const dayOf = (R, i) => { const d = new Date(Date.UTC(R.year, 0, 1 + i)); return (d.getUTCDate() === 1 ? '1er' : d.getUTCDate()) + N + MOIS[d.getUTCMonth()]; };
const pc = x => Math.round(x * 100) + N + '%', pl = (n, a, b = a + 's') => `${nf(n)}${N}${n > 1 ? b : a}`, cap = s => s[0].toUpperCase() + s.slice(1), low = s => s[0].toLowerCase() + s.slice(1);
const name = (R, g) => { const w = R.work(g); return w.adult ? 'Titre discret' : w.t || 'Un titre disparu du catalogue'; };
const cnt = (v, f = 'int') => `<span class="cnt" data-v="${v}" data-f="${f}">${f === 'dur' ? dur(v) : nf(v)}</span>`;
const p = (i, h, c = '') => `<p class="in ${c}" style="--i:${i}">${h}</p>`, h = (i, t, c = '') => `<h2 class="in ${c}" style="--i:${i}">${t}</h2>`;

/* Signes des genres de CSTV qui n'étaient pas dans la première démo. */
const G = art.GLYPH; Object.assign(G, {
  Policier: G.Polar, Musique: G['Comédie musicale'], Histoire: G.Historique,
  Action: (c, k) => `<path fill="${c}" d="m50 2 11 24 24-13-7 26 20 11-20 11 7 26-24-13-11 24-11-24-24 13 7-26L2 50l20-11-7-26 24 13z"/><circle cx="50" cy="50" r="15" fill="${k}"/>`,
  Familial: (c, k) => `<path fill="${c}" d="M50 6 96 46H84v46H16V46H4z"/><path fill="${k}" d="M50 80C30 66 30 50 41 50c5 0 8 4 9 7 1-3 4-7 9-7 11 0 11 16-9 30z"/>`,
  Mystère: (c, k) => `<rect x="14" y="6" width="72" height="88" rx="10" fill="${c}"/><path fill="${k}" d="M50 26a14 14 0 0 1 7 26l6 24H37l6-24a14 14 0 0 1 7-26z"/>`,
  Guerre: (c, k) => `<path fill="${c}" d="M8 62a42 42 0 0 1 84 0l6 14H2z"/><path d="M12 62h76" stroke="${k}" stroke-width="5"/><path d="M50 28v18M41 37h18" stroke="${k}" stroke-width="5"/>`,
  Téléréalité: (c, k) => `<path d="M34 4 50 24 66 4" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/><rect x="6" y="22" width="88" height="66" rx="10" fill="${c}"/><rect x="18" y="33" width="64" height="44" rx="4" fill="${k}"/>` });

const PORTRAITS = { boussole: ['La\u00a0Boussole', 'Aucun genre ne vous retient longtemps. Vous pointez partout, et vous trouvez.'], metronome: ['Le\u00a0Métronome', 'Semaine après semaine, le rendez-vous est tenu.'], ancre: ['L’Ancre', 'Quand vous trouvez votre port, vous y restez.'], comete: ['La\u00a0Comète', 'Quand vous passez, vous en enchaînez plusieurs. La nuit s’en souvient.'], phare: ['Le\u00a0Phare', 'Quand tout s’éteint autour, votre écran reste allumé.'] };
const WHEN = { nuit: 'de la nuit', soir: 'du soir', jour: 'de l’après-midi', matin: 'du matin' };
const portraitName = R => `${PORTRAITS[R.portrait.id][0]} ${WHEN[R.portrait.when]}`;
function evidence(R) {
  const m = R.portrait.m, g = R.genres[0], out = { boussole: ['Curiosité', g ? `${pl(R.genres.length, 'genre')} pour ${pl(R.works.length, 'titre')}, surtout ${low(g.g)}` : 'genres inconnus'], metronome: ['Régularité', `des traces ${R.weeks} semaines sur ${R.weeksSeen}, au moins`], ancre: ['Fidélité', R.topSeries ? `${pc(m.top)} de vos lectures pour une seule série` : 'aucune série ne domine'], comete: ['Élan', `${nf(m.avg, 1)} titres ou épisodes par jour allumé`], phare: ['Heures tardives', `${pc(m.night)} des lectures arrêtées après 22${N}h`] };
  return Object.entries(R.portrait.scores).sort((a, b) => b[1] - a[1]).map(([id, v]) => ({ id, v, label: out[id][0], text: out[id][1] }));
}
const seen = R => [R.films.length && pl(R.films.length, 'film'), R.episodes.length && pl(R.episodes.length, 'épisode')].filter(Boolean);
/* Affiche du catalogue, posée sur un papier coloré qui reste si l'image ne vient pas. */
const affiche = (R, g) => { const w = R.work(g), x = art.poster({ id: g, title: w.t || '', g: w.g }, w.adult || !w.t); return w.img && !w.adult ? x.replace('</figure>', `<img class="aff" alt="" src="${esc(w.img)}" referrerpolicy="no-referrer"></figure>`) : x; };
const batiment = (R, cols) => art.building({ days: R.days, bestDay: R.bestDay, total: R.activeDays, sinceDay: 0, profile: R.profile }, cols);

const SCENES = {
  fenetres(R) {
    const n = R.activeDays, best = R.days[R.bestDay];
    return { bg: C.NIGHT, fg: C.CREAM, t: 'iris', cls: 'sky', ms: 9500, say: `Au moins ${n} jours`, html: `<div class="txt">${p(0, `Votre année ${R.year}, vue de la rue`, 'lead')}${h(1, `${cnt(n)} ${n > 1 ? 'fenêtres allumées' : 'fenêtre allumée'}`, 'xl')}${p(3, 'Une fenêtre par jour où CSTV a gardé une trace de film ou d’épisode. Il y en a eu au moins autant.')}${best > 1 ? p(5, `<i class="sw"></i>Le ${dayOf(R, R.bestDay)} : ${best} titres ou épisodes.`, 'note') : ''}</div><div class="art bot">${batiment(R, innerHeight > innerWidth ? 15 : 27)}</div>` };
  },
  temps(R) {
    const T = R.total, d = T / 864e5, x = Math.round(T / (90 * MIN));
    return { bg: C.RED, fg: C.INK, t: 'wipe', cls: 'time', ms: 9000, say: `${dur(T)} mesurées`, html: `<div class="txt">${p(0, `Mesuré depuis le ${date(R.since, R.profile.tz)}`, 'lead')}<h2 class="in huge" style="--i:1">${cnt(Math.floor(T / H))}<small>${N}h${N}${String(Math.floor(T / MIN) % 60).padStart(2, '0')}</small></h2>${p(3, d >= 1 ? `Bout à bout, ça fait ${nf(d, 1)}${N}jours sans fermer l’œil.` : `L’équivalent de ${pl(x, 'film')} d’une heure et demie.`)}${p(5, 'Films et épisodes, pauses déduites. Le direct n’est pas compté.', 'note')}</div><div class="art bobine">${art.reel(C.INK, C.RED, C.CREAM)}</div>` };
  },
  mois(R) {
    const mx = Math.max(...R.months), n = R.months[R.bestMonth];
    return { bg: C.RED, fg: C.INK, t: 'wipe', cls: 'time', ms: 9500, say: `${MOIS[R.bestMonth]}, le mois le plus rempli`, html: `<div class="txt">${p(0, 'Le mois où tout s’est emballé', 'lead')}${h(1, cap(MOIS[R.bestMonth]), 'xl')}${p(3, `${pl(n, 'titre ou épisode', 'titres et épisodes')}, soit ${pc(n / R.count)} de l’année.`)}</div><div class="art reels">${R.months.map((m, i) => `<div class="in${i === R.bestMonth ? ' top' : ''}" style="--i:${3 + i * .5};--s:${m ? (.32 + .68 * Math.sqrt(m / mx)).toFixed(3) : .3}">${m ? art.reel(i === R.bestMonth ? C.CREAM : C.INK, C.RED, i === R.bestMonth ? C.INK : C.RED) : '<span class="nodata"></span>'}<b>${MC[i]}</b><em>${nf(m)}</em></div>`).join('')}</div>` };
  },
  oeuvres(R) {
    const f = R.wall, show = f.length > 12 ? [...Array(12)].map((_, i) => f[Math.floor(i * f.length / 12)]) : f, last = f[f.length - 1], s = seen(R);
    return { bg: C.CREAM, fg: C.INK, t: 'up', cls: 'wall', ms: 9500, say: `${s.join(' et ')} vus`, html: `<div class="txt">${p(0, 'Jusqu’au générique', 'lead')}${h(1, s.join(',<br>'), 'xl')}${p(3, R.open.length ? `${cap(pl(R.open.length, 'film'))} ${R.open.length > 1 ? 'attendent' : 'attend'} encore ${R.open.length > 1 ? 'leur' : 'sa'} fin.` : R.topSeries && f.length > 1 ? `Et ${pl(R.topSeries.n, 'épisode')} rien que pour ${esc(name(R, R.topSeries.g))}.` : 'Rien n’est resté en plan.')}${p(5, `Dernière en date : ${esc(name(R, last.g))}, le ${date(last.at, R.profile.tz)}.`, 'note')}</div><div class="art posters n${show.length}" style="--rows:${Math.ceil(show.length / (show.length < 7 || show.length === 9 ? 3 : 4))};--rl:${Math.ceil(show.length / 4)}">${show.map((x, i) => `<div class="fall" style="--i:${i};--r:${CW.hash(x.g) % 9 - 4}deg">${affiche(R, x.g)}</div>`).join('')}</div>` };
  },
  duo(R) {
    const D = R.duo;
    return { bg: C.TEAL, fg: C.CREAM, t: 'split', cls: 'duo', ms: 9500, say: `${D.a} et ${D.b}`, html: `<div class="half a"><div class="gl">${art.glyph(D.b, C.SUN, C.TEAL)}</div></div><div class="half b"><div class="gl">${art.glyph(D.a, C.RED, C.PINK)}</div></div><div class="txt">${p(0, 'Le duo que personne n’avait prévu', 'lead')}<h2 class="in xl names" style="--i:1"><span>${esc(D.b)}</span><i>×</i><span>${esc(D.a)}</span></h2>${p(4, `Au moins ${D.n} soirées ont mêlé les deux. Le hasard en prévoyait ${D.expected < 1.5 ? 'une à peine' : 'environ ' + nf(D.expected)}.`)}</div>` };
  },
  visage(R) {
    const F = R.face, i = F.name.split(/\s+/).map(x => x[0]).join('').slice(0, 3).toUpperCase();
    return { bg: C.PINK, fg: C.INK, t: 'curtain', cls: 'who', ms: 9000, say: F.name, html: `<div class="txt">${p(0, 'Un visage est revenu plus que les autres', 'lead')}${h(1, esc(F.name), 'xl')}${p(3, `${F.works.length > 1 ? `Dans ${F.works.length} titres` : `Dans ${esc(name(R, F.works[0]))}`}, sur au moins ${F.eves} soirées. ${F.eves > 60 ? 'À ce stade, c’est de la colocation.' : F.eves > 25 ? 'Presque quelqu’un de la famille.' : 'Vous commencez à reconnaître son pas dans l’escalier.'}`)}</div><div class="art in2 medaillon"><b>${esc(i)}</b>${F.img ? `<img alt="${esc(F.name)}" src="${esc(F.img)}" referrerpolicy="no-referrer">` : ''}</div>` };
  },
  marathon(R) {
    const M = R.marathon, tz = R.profile.tz, sh = local(M.a, tz).h, col = [C.SUN, C.RED, C.LAV, C.PINK, '#5fc7b5', C.CREAM, '#ff8f3d'], W = [...new Set(M.items.map(k => k.split('#')[0]))], line = W.map((w, i) => { const l = M.items.filter(k => k.split('#')[0] === w); return `<li><i style="background:${col[i % 7]}"></i>${esc(name(R, w))}${l[0].includes('#') ? `, ${pl(l.length, 'épisode')}` : ''}</li>`; });
    return { bg: '#241758', fg: C.CREAM, t: 'iris', cls: 'mara', ms: 10000, say: `Marathon de ${dur(M.ms)}`, html: `<div class="txt">${p(0, `${cap(date(M.a, tz, true))}, ${sh >= 17 ? 'la nuit est passée sans prévenir' : sh >= 12 ? 'l’après-midi a débordé' : 'la journée a filé'}`, 'lead')}${h(1, `${cnt(M.ms, 'dur')} d’affilée`, 'xl')}<ul class="in" style="--i:4">${line.slice(0, 4).join('')}</ul>${p(6, `${dur(M.b - M.a - M.ms)} de pause en tout, jamais plus de 30${N}min de suite.`, 'note')}</div><div class="art">${art.nightArc(M, k => col[W.indexOf(k.split('#')[0]) % 7], clock(M.a, tz), clock(M.b, tz))}</div>` };
  },
  heure(R) {
    const x = R.habit;
    return { bg: C.SUN, fg: C.INK, t: 'wipe', cls: 'hour', ms: 9000, say: `Entre ${x.h} h et ${x.to || 24} h`, html: `<div class="txt">${p(0, 'Si on vous cherche', 'lead')}${h(1, `entre ${x.h}${N}h et ${x.to || 24}${N}h`, 'xl')}${p(3, x.measured ? `${pc(x.share)} de votre temps mesuré tient dans ces deux heures.` : `${pc(x.share)} de vos lectures se sont arrêtées dans ces deux heures.`)}</div><div class="art">${art.dial({ hours: x.hours, habit: x })}</div>` };
  },
  blancs(R) {
    const nm = { temps: 'Votre temps d’écran', duo: 'Votre duo de genres', visage: 'Le visage de l’année', marathon: 'Votre soirée marathon', portrait: 'Votre portrait', heure: 'Votre heure favorite' };
    return { bg: C.CREAM, fg: C.INK, t: 'up', cls: 'gaps', ms: 11000, say: 'Ce qu’on ne sait pas', html: `<div class="txt">${p(0, 'La page que d’autres auraient remplie', 'lead')}${h(1, 'Ce qu’on ne sait pas', 'xl')}${R.suivi ? p(3, R.compte ? `Vos séances ne sont comptées que depuis le ${date(R.suivi.depuis, R.profile.tz)}.` : `CSTV compte vos séances depuis le ${date(R.suivi.depuis, R.profile.tz)}. Votre Wrapped ${R.year + 1} saura répondre.`) : ''}</div><ul class="art">${R.gaps.slice(0, 5).map((l, i) => `<li class="in" style="--i:${2 + i}"><b>${nm[l.id]}</b><span>${esc(cap(l.why))}.</span></li>`).join('')}</ul>` };
  },
  portrait(R) {
    return { bg: C.LAV, fg: C.INK, t: 'iris', cls: 'port', ms: 11000, say: portraitName(R), html: `<div class="txt">${p(0, 'Au fond, cette année, vous étiez', 'lead')}${h(1, esc(portraitName(R)), 'xl')}${p(3, PORTRAITS[R.portrait.id][1])}<ul class="in ev" style="--i:5">${evidence(R).slice(0, 3).map(e => `<li><b>${e.label}</b><span>${esc(e.text)}</span></li>`).join('')}</ul></div><div class="art in2">${art.object(R.portrait.id)}</div>` };
  },
  vide(R) {
    return { bg: C.NIGHT, fg: C.CREAM, t: 'iris', cls: 'sky empty', ms: 0, say: `Aucune trace en ${R.year}`, html: `<div class="txt">${h(0, 'Tout est encore éteint', 'xl')}${p(2, `Aucune trace de film ou d’épisode en ${R.year} pour ce profil. On ne va rien inventer.`)}${p(3, 'Regardez quelque chose : la première fenêtre s’allumera ce jour-là.')}<div class="in nonav cta" style="--i:5"><button class="btn main" data-do="home">Revenir à CSTV</button></div></div><div class="art bot">${batiment(R, innerHeight > innerWidth ? 15 : 27)}</div>` };
  },
  carte(R) {
    if (!CW.canExport(R)) return { bg: C.LAV, fg: C.INK, t: 'up', cls: 'cardsc kid', ms: 0, say: 'Fin', html: `<div class="txt">${p(0, 'Fin du film', 'lead')}${h(1, 'Cette carte reste à la maison', 'xl')}${p(3, R.profile.child ? 'L’export est désactivé pour les profils enfant.' : 'Reconnectez votre compte CSTV pour vérifier qu’il ne s’agit pas d’un profil enfant.')}<div class="in nonav cta" style="--i:4"><button class="btn main" data-do="again">Revoir mon année</button></div></div><div class="art in2">${art.object(R.portrait.id)}</div>` };
    return { bg: '#060608', fg: '#f6f6fa', t: 'up', cls: 'cardsc', ms: 0, say: 'Votre carte', html: `<div class="txt nonav"><h2 class="in" style="--i:0">Votre carte à montrer</h2>${p(1, R.topSeries ? 'Sans prénom ni titre, sauf si vous les ajoutez.' : 'Sans prénom, sauf si vous l’ajoutez.', 'sub')}<div class="in opts" style="--i:2"><div class="sws" role="group" aria-label="Couleur de la carte">${Object.entries(CW.CARD_THEMES).map(([k, t]) => `<button class="swb" data-theme="${k}" aria-pressed="false" aria-label="${t.name}" style="--c:${t.bg}"></button>`).join('')}</div>${R.profile.name ? '<button class="opt" data-opt="name" aria-pressed="false">Prénom</button>' : ''}${R.topSeries ? '<button class="opt" data-opt="title" aria-pressed="false">Titre phare</button>' : ''}</div><div class="in cta" style="--i:3"><button class="btn main" data-do="save">Télécharger la carte</button><button class="btn" data-do="full">Plein écran</button></div><p class="status" role="status"></p></div><button class="art preview nonav" data-do="full" aria-label="Aperçu de la carte, ouvrir en plein écran"><canvas id="card" width="1080" height="1920"></canvas></button>` };
  },
};
/* La carte ne dit que des nombres. Prénom et titre seulement à la demande, jamais un titre adulte. */
function cardModel(R, o = {}) {
  if (!CW.canExport(R)) throw new Error('export désactivé pour ce profil');
  const vus = [[R.films.length, R.films.length > 1 ? 'films vus' : 'film vu'], [R.episodes.length, R.episodes.length > 1 ? 'épisodes vus' : 'épisode vu']], big = R.total >= CW.SEUILS.cardHours;
  return { head: o.name && R.profile.name ? `L’année de ${R.profile.name}` : 'Mon année de cinéma', year: String(R.year), object: R.portrait.id, name: R.portrait.scores ? portraitName(R) : 'Une année en pointillés',
    stats: [...(big ? [[nf(Math.floor(R.total / H)) + N + 'h', 'mesurées']] : []), ...(big ? [[R.films.length + R.episodes.length, 'vus en entier']] : vus.filter(x => x[0])), [R.activeDays, 'jours, au moins']].map(([a, b]) => [typeof a === 'number' ? nf(a) : a, b]),
    duo: R.duo ? [R.duo.b, R.duo.a] : null, title: o.title && R.topSeries ? (R.work(R.topSeries.g).adult ? 'Mon titre phare reste secret' : `Ma série de l’année : ${name(R, R.topSeries.g)}`) : null, lit: R.activeDays, days: R.days.length, foot: 'CSTV Wrapped' };
}
Object.assign(CW, { SCENES, portraitName, evidence, cardModel, batiment, fmt: { nf, dur, clock, date, pc, pl, cap, name, MOIS, N } });
}

/* Wrapped greffé dans CSTV Web : stockage à part (« cstv-bxx-web »), comptage des séances toute l'année, et, en janvier seulement : popin d'accueil (une fois par an), ligne de Mon espace, page et récit plein écran.
   L'app n'est que lue. Rien n'est écrit dans « cstv-alpha », rien n'est envoyé. */
{
const { SCENES, C, esc, MIN } = CW, BASE = 'cstv-bxxu617b8rr-web', PAGE = 'wrapped', TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris', A = {};
let api, tic, prets = false; const dit = t => api.toast(t);

/* ---------- Stockage ---------- */
let ouverte; const base = () => ouverte ||= new Promise((ok, no) => { const o = indexedDB.open(BASE, 2); /* un autre essai a pu laisser une version 1 de cette base à la même adresse */ o.onupgradeneeded = () => { const d = o.result, a = d.objectStoreNames; if (!a.contains('reglages')) d.createObjectStore('reglages'); if (!a.contains('seances')) d.createObjectStore('seances', { keyPath: 'id' }).createIndex('p', 'p'); }; o.onblocked = () => { ouverte = null; no(new Error('base occupée')); }; o.onsuccess = () => { o.result.onversionchange = () => { o.result.close(); ouverte = null; }; ok(o.result); }; o.onerror = () => { ouverte = null; no(o.error); }; });
const tx = async (magasin, mode, f) => { const d = await base(); return new Promise((ok, no) => { const t = d.transaction(magasin, mode), r = f(t.objectStore(magasin)); t.oncomplete = () => ok(r?.result); t.onabort = t.onerror = () => no(t.error); }); };
const existe = async () => { try { return (await indexedDB.databases()).some(d => d.name === BASE); } catch { return true; } };
const REG = {}, vide = () => ({ depuis: 0, vu: 0 }), reg = (p = api.pid.value) => REG[p] || vide();
async function regler(x, p = api.pid.value) { REG[p] = { ...reg(p), ...x }; tic.value++; try { await tx('reglages', 'readwrite', s => s.put(REG[p], p)); } catch { /* navigation privée : gardé en mémoire */ } }
const seances = p => tx('seances', 'readonly', s => s.index('p').getAll(p)).catch(() => []);
async function effacer(garde, reglages = true) { // garde(pid) vrai : on conserve
  couper(false); if (reglages) for (const p of Object.keys(REG)) if (!garde(p)) delete REG[p];
  if (await existe()) try { if (reglages) await tx('reglages', 'readwrite', s => { s.openKeyCursor().onsuccess = e => { const c = e.target.result; if (c) { if (!garde(c.key)) s.delete(c.key); c.continue(); } }; }); await tx('seances', 'readwrite', s => { s.openCursor().onsuccess = e => { const c = e.target.result; if (c) { if (!garde(c.value.p)) c.delete(); c.continue(); } }; }); } catch { /* base indisponible : rien à effacer */ }
  if (tic) tic.value++;
}
async function charger() {
  try { if (await existe()) await tx('reglages', 'readonly', s => { s.openCursor().onsuccess = e => { const c = e.target.result; if (c) { REG[c.key] = c.value; c.continue(); } }; });
    if (Object.keys(REG).length) { const min = new Date(new Date().getFullYear() - 1, 0, 1).getTime(); await tx('seances', 'readwrite', s => { s.openCursor().onsuccess = e => { const c = e.target.result; if (c) { if (c.value.fin < min) c.delete(); c.continue(); } }; }); } } catch { /* navigation privée : réglages en mémoire */ }
  prets = true; TYPES.forEach(t => document.addEventListener(t, surVideo, true)); debuter(); tic.value++;
}

/* ---------- Comptage des séances : toujours actif, sur cet appareil ---------- */
/** Retient depuis quand ce profil est compté : avant cette date, aucun temps n'est connu. */
function debuter() { if (prets && api.total.value > 0 && !api.demo.value && !reg().depuis) regler({ depuis: Date.now() }); }
let S = null, dernier = 0;
const piste = () => { const L = api.lecteur.value, t = L?.tracks[L.at]; return !L || !t || t.k === 'live' || L.shift || api.demo.value ? null : { w: L.g.key, i: L.item.id, k: L.g.k, e: t.ep ? String(t.ep.id) : null }; };
const garder = () => S && tx('seances', 'readwrite', (r => s => s.put(r))({ ...S.r, ev: S.r.ev.slice() })).catch(() => {});
function noter(k, pos, to) { if (!S) return; const t = Date.now(), e = [k, t, Math.round(pos * 10) / 10]; if (to != null) e.push(Math.round(to * 10) / 10); S.r.ev.push(e); S.r.fin = t; dernier = t; if (S.v?.duration > 0 && Number.isFinite(S.v.duration)) S.r.d = Math.round(S.v.duration); garder(); }
function couper(ecrire = true) { if (S && ecrire) noter('stop', S.pos); S = null; }
function surVideo(e) {
  const v = e.target; if (v.tagName !== 'VIDEO' || !v.closest('.player')) return;
  const x = piste(); if (!x) return couper();
  const p = api.pid.value, cle = [p, x.w, x.e].join('|'); if (S && S.cle !== cle) couper();
  const pos = v.currentTime || 0;
  if (e.type === 'playing') { if (!S) S = { cle, v, pos, joue: false, r: { id: crypto.randomUUID?.() || String(Math.random()).slice(2) + Date.now(), p, ...x, d: 0, fin: Date.now(), ev: [] } }; S.v = v; S.pos = pos; if (!S.joue) { S.joue = true; noter('play', pos); } return; }
  if (!S || S.v !== v) return;
  if (e.type === 'timeupdate') { if (!v.seeking) S.pos = pos; if (S.joue && Date.now() - dernier >= MIN) noter('beat', pos); }
  else if (e.type === 'seeking') { if (Math.abs(pos - S.pos) > 1) { noter('seek', S.pos, pos); S.pos = pos; } }
  else if (e.type === 'pause' || e.type === 'waiting') { if (S.joue) { S.joue = false; noter('pause', S.pos); } }
  else { S.joue = false; couper(); } // ended, emptied
}
const TYPES = ['playing', 'timeupdate', 'seeking', 'pause', 'waiting', 'ended', 'emptied'];
addEventListener('pagehide', () => { if (S?.joue) noter('beat', S.pos); });

/* ---------- Lecture des données de l'app ---------- */
/** Wrapped n'existe qu'en janvier, et raconte l'année qui vient de finir. */
const janvier = () => new Date().getMonth() === 0, annees = () => new Date().getFullYear() - 1;
function traces() {
  const L = [], vu = (g, ep) => ep != null ? api.vu('ep:' + ep) : api.vu(g.key, g); let caches = 0, perdus = 0; const an = annees(), dans = t => new Date(t).getFullYear() === an;
  const poser = (key, ep, at) => { const g = key && api.groupe(key); if (!g) { if (dans(at)) perdus++; return; } L.push({ g: g.key, ep: ep == null ? null : String(ep), at, seen: vu(g, ep) }); };
  for (const e of api.moi.value?.playback || []) { if (e.k === 'live') continue; if (e.off) { if (dans(e.at)) caches++; continue; } poser(api.cle(e), e.k === 'series' ? e.ep : null, e.at); }
  const spots = Object.entries(api.soi.value.spots), serie = new Map(); for (const [k, s] of spots) if (k.startsWith('series:')) serie.set(s.at + '|' + s.pos, k);
  for (const [k, s] of spots) { if (k.startsWith('vod:')) { const g = api.groupe(k) || api.groupe(api.parId.value.get(k)); if (g) poser(g.key, null, s.at); else if (dans(s.at) && !k.includes('|')) perdus++; } else if (k.startsWith('ep:')) { const g = serie.get(s.at + '|' + s.pos); if (g) poser(g, k.slice(3), s.at); } }
  return { L, caches, perdus };
}
function fiches() {
  const cats = new Map(['vod', 'series'].flatMap(k => api.categories.value[k].map(c => [k + ':' + c.id, c.n]))), ex = api.ex(), roles = ['actor', 'director', 'creator'], m = new Map();
  const equipe = key => { const n = ex.at.get(key); if (n === undefined) return []; const c = ex.chunks[Math.floor(n / 500)]; return (c.who[n % 500] || []).filter(o => roles[Math.floor(o % 65536 / 16384)] === 'actor').map(o => ({ n: c.names[Math.floor(o / 65536)], order: o % 16384 })); };
  /* La fiche d'abord, puis l'index de l'app, puis le genre ou la catégorie du fournisseur, avec les noms de genres de CSTV. */
  const genres = (g, x) => [x?.genres, ex.genres(g.key)].map(l => l?.length ? api.genres(l.join(' , ')) : []).find(l => l.length) || api.traits(g).genres;
  return key => { if (m.has(key)) return m.get(key); const g = api.groupe(key); let w = null;
    if (g) { const x = api.rich(g), im = api.image(g), cast = x?.cast?.filter(a => !a.role || /^act/i.test(a.role)).map((a, i) => ({ n: a.n, order: i, img: a.img ? api.url(a.img, 342) : '' })); const adult = g.all.some(e => e.adult || api.adulte.test(cats.get(g.k + ':' + e.c) || '')); w = { t: g.main.t, k: g.k, g: adult ? [] : genres(g, x), cast: adult ? [] : cast?.length ? cast : equipe(key), adult, img: im ? api.url(im, 342) : '' }; }
    m.set(key, w); return w; };
}
let dernierBilan = null;
async function bilan() {
  await Promise.race([api.pret(), new Promise(r => setTimeout(r, 4000))]); const pid = api.pid.value, r = reg(pid), ss = r.depuis ? await seances(pid) : [];
  if (pid !== api.pid.value) return bilan();
  const { L, caches, perdus } = traces(), fiche = api.profils.value.find(p => p.id === pid), moi = api.moi.value;
  const events = ss.flatMap(s => s.ev.map((e, i) => ({ id: s.id + ':' + i, p: s.p, s: s.id, w: s.w, e: s.e, d: s.d, k: e[0], t: e[1], pos: e[2], to: e[3] })));
  const R = CW.bilan({ traces: L, events, info: fiches(), year: annees(), now: Date.now(), hidden: caches, lost: perdus, suivi: r.depuis ? r : null, profile: { id: pid, name: moi?.name || '', color: moi?.color || '#9c86ff', child: !!fiche?.child, inconnu: !!pid && !fiche, tz: TZ } });
  R.events = events; R.seances = ss.length; return dernierBilan = R;
}

/* ---------- Récit plein écran, isolé de l'app dans son propre arbre ---------- */
const hote = document.createElement('div'); hote.id = 'bxx-recit'; const racine = hote.attachShadow({ mode: 'open' });
racine.innerHTML = `<style>${CW.CSS}</style><div id="w"><div id="story" hidden><main id="stage" tabindex="0" aria-roledescription="récit" aria-label="Récit de l’année"></main><div id="live" class="sr" aria-live="polite"></div>
<header id="topb"><div id="prog" aria-hidden="true"></div><div class="line"><button class="who-b" data-do="profils"><i class="av"></i><span><b></b><small></small></span></button><button class="ic" data-do="home" aria-label="Fermer et revenir à CSTV">✕</button></div></header>
<footer id="bar"><button class="tx" data-do="calc"><span class="lg">Comment c’est calculé ?</span><span class="sm">Calculs</span></button><div class="mid"><button class="ic" data-do="prev" aria-label="Tableau précédent"></button><button class="ic big" data-do="pause" aria-label="Pause"></button><button class="ic" data-do="next" aria-label="Tableau suivant"></button></div><button class="tx end" data-do="end">Aller à la fin</button></footer></div>
<dialog id="sheet" aria-labelledby="sheet-t"></dialog><dialog id="full" aria-label="Carte en plein écran"></dialog></div>`;
const $ = (q, r = racine) => r.querySelector(q), $$ = (q, r = racine) => [...r.querySelectorAll(q)], stage = $('#stage'), story = $('#story'), sheet = $('#sheet'), full = $('#full'), actif = () => racine.activeElement;
const mq = matchMedia('(prefers-reduced-motion: reduce)'), still = () => mq.matches, ICON = { prev: '<path d="M15 5 8 12l7 7"/>', next: '<path d="m9 5 7 7-7 7"/>', pause: '<path d="M9 6v12M15 6v12"/>', play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>', again: '<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/>' }, ico = n => `<svg viewBox="0 0 24 24" class="i" aria-hidden="true">${ICON[n]}</svg>`;
let R = null, idx = 0, playing = true, elapsed = 0, last = 0, held = false, cur = null, jeton = 0, url = null, png = null, venuDeLaPage = false, raf = 0, avant = null; const carte = { theme: 'lavande', name: false, title: false };
const ouvert = () => !story.hidden, ids = () => R.scenes, fin = () => idx === ids().length - 1, dialogueApp = () => !!document.querySelector('dialog[open]');
const TR = { iris: ['circle(0% at 50% 62%)', 'circle(150% at 50% 62%)'], wipe: ['polygon(100% 0,140% 0,140% 100%,130% 100%)', 'polygon(-30% 0,140% 0,140% 100%,0 100%)'], up: ['inset(100% 0 0 0)', 'inset(0 0 0 0)'], curtain: ['inset(0 50% 0 50%)', 'inset(0 0 0 0)'], split: ['inset(50% 0 50% 0)', 'inset(0 0 0 0)'], back: ['inset(0 100% 0 0)', 'inset(0 0 0 0)'] };
function images(el) { $$('img', el).forEach(i => { const ok = () => i.parentNode.classList.add('ok'), non = () => i.remove(); if (i.complete) i.naturalWidth ? ok() : non(); else { i.onload = ok; i.onerror = non; } }); }
function show(i, dir = 1, focus = false) {
  idx = Math.max(0, Math.min(ids().length - 1, i)); elapsed = 0; const id = ids()[idx], sc = SCENES[id](R), el = document.createElement('section');
  $$('.sc', stage).slice(0, -1).forEach(e => e.remove()); const old = cur; el.className = `sc ${sc.cls}`; el.dataset.id = id; el.style.cssText = `background:${sc.bg};--fg:${sc.fg}`; el.innerHTML = sc.html; stage.append(el); cur = el; cur.ms = sc.ms; images(el);
  story.style.setProperty('--fg', sc.fg); story.dataset.id = id; story.dataset.tone = sc.fg === C.INK ? 'light' : 'dark'; $('#live').textContent = `Tableau ${idx + 1} sur ${ids().length}. ${sc.say}.`;
  if (old) { old.inert = true; old.classList.add('settled'); if (still() || !el.animate) old.remove(); else { const a = el.animate(TR[dir < 0 ? 'back' : sc.t].map(clipPath => ({ clipPath })), { duration: 720, easing: 'cubic-bezier(.7,0,.2,1)' }); a.onfinish = a.oncancel = () => old.remove(); } }
  if (still() || !playing) settle(); else compte(el); if (id === 'carte' && CW.canExport(R)) peindre(); chrome(); if (focus || !actif()) stage.focus({ preventScroll: true });
}
const ecrit = (c, k = 1) => { c.textContent = c.dataset.f === 'dur' ? CW.fmt.dur(c.dataset.v * k) : CW.fmt.nf(Math.round(c.dataset.v * k)); };
function compte(el) { const n = $$('.cnt', el), t0 = performance.now(), f = x => { if (el !== cur || el.classList.contains('settled')) return; const k = Math.min(1, Math.max(0, (x - t0 - 350) / 1300)); n.forEach(c => ecrit(c, 1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(f); }; if (n.length) requestAnimationFrame(f); }
function settle() { cur?.classList.add('settled'); if (cur) $$('.cnt', cur).forEach(c => ecrit(c)); }
function chrome() {
  $('#prog').innerHTML = ids().map((_, i) => `<i style="--p:${i < idx || (i === idx && !cur.ms) ? 1 : 0}"></i>`).join(''); $('.who-b b').textContent = R.profile.name || 'Cet appareil'; $('.who-b small').textContent = `Wrapped ${R.year}`; const av = $('.who-b .av'); av.textContent = (R.profile.name || 'C')[0].toUpperCase(); av.style.background = R.profile.color;
  const seul = ids().length === 1, vis = (e, v) => { e.style.visibility = v ? '' : 'hidden'; }, n = $('#bar [data-do=next],#bar [data-do=again]'), pr = $('[data-do=prev]'), pb = $('[data-do=pause]'), on = playing && !!cur.ms;
  n.dataset.do = fin() ? 'again' : 'next'; n.innerHTML = ico(n.dataset.do); n.setAttribute('aria-label', fin() ? 'Revoir depuis le début' : 'Tableau suivant'); vis(n, !seul); pr.innerHTML = ico('prev'); pr.setAttribute('aria-disabled', idx === 0); vis(pr, !seul); vis($('.tx.end'), !fin()); pb.innerHTML = ico(on ? 'pause' : 'play'); pb.setAttribute('aria-label', on ? 'Pause' : 'Lecture'); vis(pb, !!cur.ms); story.classList.toggle('paused', !playing);
}
const jouer = v => { playing = v; if (!v) settle(); chrome(); }, aller = d => { if (d > 0 && fin()) return; if (d < 0 && idx === 0) { elapsed = 0; return; } show(idx + d, d); };
function battre(t) { if (!ouvert()) return; const dt = Math.min(100, t - last); last = t; if (playing && !held && !sheet.open && !full.open && !dialogueApp() && !document.hidden && cur?.ms) { elapsed += dt; $('#prog').children[idx]?.style.setProperty('--p', Math.min(1, elapsed / cur.ms)); if (elapsed >= cur.ms) aller(1); } raf = requestAnimationFrame(battre); }
/** La liste des profils arrive un peu après le profil : sans elle, impossible de savoir s'il s'agit d'un enfant. */
const connu = () => new Promise(ok => { const t0 = Date.now(), f = () => !api.pid.value || api.profils.value.some(p => p.id === api.pid.value) || Date.now() - t0 > 3000 ? ok() : setTimeout(f, 60); f(); });
async function ouvrir() { const moi = ++jeton; await connu(); const r = await bilan(); if (moi !== jeton || !surRecit()) return; R = r; carte.name = carte.title = false; if (!hote.isConnected) document.body.append(hote); if (story.hidden) { avant = document.activeElement; document.documentElement.style.overflow = 'hidden'; } story.hidden = false; $('#w').classList.toggle('still', still()); playing = !still(); cur?.remove(); cur = null; show(0, 1, true); cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(battre); }
function fermer() { jeton++; if (story.hidden) return; lacher(); if (sheet.open) sheet.close(); story.hidden = true; cur?.remove(); cur = null; document.documentElement.style.overflow = ''; held = false; if (avant?.isConnected) avant.focus({ preventScroll: true }); }
const surRecit = () => prets && janvier() && api.total.value > 0 && api.route.value[0] === PAGE && api.route.value[1] === 'recit';
const quitter = () => { if (venuDeLaPage && history.length > 1) api.reculer(); else { history.replaceState(history.state, '', api.lien(PAGE)); dispatchEvent(new HashChangeEvent('hashchange')); } };

const feuille = html => { if (!hote.isConnected) document.body.append(hote); sheet.innerHTML = `<div class="in-s">${html}</div>`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }, tete = t => `<div class="sh"><h2 id="sheet-t">${t}</h2><button class="ic" data-do="close" aria-label="Fermer">✕</button></div>`;
const GESTE = { play: 'Lecture', pause: 'Pause', seek: 'Saut', stop: 'Arrêt' };
function calculs(B) {
  const { dur, clock, date, nf, pc, name } = CW.fmt, tz = B.profile.tz, M = B.M, ligne = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`; let ex = '';
  if (M?.total) { const id = [...new Set(B.events.map(e => e.s))].reverse().find(s => B.events.filter(e => e.s === s).length > 2), x = id && CW.explain({ events: B.events, catalog: new Proxy({}, { get: () => ({}) }), profile: B.profile }, id), sec = s => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    if (x?.measured) { const rows = x.rows.filter(r => r.k !== 'beat'); ex = `<h3>Votre dernière séance comptée</h3><p>${esc(name(B, x.w))}, le ${date(x.rows[0].t, tz)}.</p><table><thead><tr><th>Heure</th><th>Événement</th><th>Position</th></tr></thead><tbody>${rows.slice(-8).map(r => `<tr><td>${clock(r.t, tz)}</td><td>${GESTE[r.k]}</td><td>${sec(r.k === 'seek' ? r.to : r.pos)}</td></tr>`).join('')}</tbody></table><p class="sumup">${x.measured < MIN ? sec(x.measured / 1000) + ' min' : dur(x.measured)} de lecture réelle</p>`; } }
  feuille(`${tete('Comment c’est calculé ?')}<div class="calc" tabindex="0"><p>Tout vient de cet appareil, pour ce profil seulement. Rien n’est envoyé.</p>
  <h3>Ce que CSTV gardait déjà</h3><p>Pour chaque film ou épisode : la dernière position, la date du dernier passage et la règle « vu ». Un titre revu n’a qu’une date, la plus récente. D’où les « au moins ».</p>
  <dl class="rows">${ligne(`Films et épisodes passés en ${B.year}`, nf(B.count))}${ligne('Vus selon CSTV', nf(B.films.length + B.episodes.length))}${B.hidden ? ligne('Écartés, masqués de « Continuer à regarder »', nf(B.hidden)) : ''}${B.lost ? ligne('Absents du catalogue affiché', nf(B.lost)) : ''}</dl>
  <h3>Ce que vos séances ajoutent</h3>${B.seances ? `<dl class="rows">${ligne('Séances comptées', nf(B.seances))}${ligne('Temps mesuré', dur(B.total))}${M?.audit.duplicates ? ligne('Doublons ignorés', nf(M.audit.duplicates)) : ''}${M?.audit.overlap >= MIN ? ligne('Deux écrans en même temps, compté une fois', dur(M.audit.overlap)) : ''}</dl>` : `<p>${B.suivi ? `Vos séances sont comptées sur cet appareil depuis le ${date(B.suivi.depuis, tz)}. Aucune n’a encore eu lieu en ${B.year}.` : ''} Sans séance comptée, aucun temps d’écran n’est affiché : additionner des positions donnerait un chiffre faux.</p>`}${ex}
  <h3>Les règles</h3><dl class="rules"><dt>Vu</dt><dd>La règle de CSTV : position à 90${CW.fmt.N}% ou plus, ou titre marqué comme vu.</dd><dt>Temps mesuré</dt><dd>Entre lecture et pause, sauts déduits, sans le direct. Après 15 minutes de silence du lecteur, on s’arrête au dernier signe de vie. VLC n’est pas mesuré. Les séances restent sur cet appareil.</dd><dt>Soirée et duo de genres</dt><dd>Une soirée court jusqu’à 5 h du matin. Un duo compte dès 3 soirées, s’il revient 1,3 fois plus que le hasard.</dd><dt>Visage</dt><dd>L’acteur ou l’actrice présent dans le plus de titres, sur 3 soirées au moins. Il faut une distribution connue pour 60${CW.fmt.N}% des titres.</dd><dt>Marathon</dt><dd>3 h de lecture mesurée et 2 titres ou épisodes, sans pause de plus de 30 minutes.</dd><dt>Portrait</dt><dd>${B.portrait?.scores ? `Cinq scores de 0 à 100, le plus haut l’emporte. ${CW.evidence(B).map(e => `${e.label} ${Math.round(e.v * 100)}`).join(', ')}.` : 'Il faut 15 lectures sur 10 jours au moins.'}</dd></dl></div>`);
}

function lacher() { jeton++; if (url) URL.revokeObjectURL(url); url = null; png = null; if (full.open) full.close(); full.innerHTML = ''; }
const statut = t => { const s = cur && $('.status', cur); if (s) s.textContent = t; };
async function peindre() {
  lacher(); const moi = jeton, cv = $('#card', cur), vivant = () => moi === jeton && cv.isConnected; $$('[data-theme]', cur).forEach(b => b.setAttribute('aria-pressed', b.dataset.theme === carte.theme)); $$('[data-opt]', cur).forEach(b => b.setAttribute('aria-pressed', !!carte[b.dataset.opt])); cv.dataset.ready = '';
  try { const m = await CW.drawCard(cv, R, { ...carte }, vivant); if (!m) return; cv.setAttribute('aria-label', [m.name, ...m.stats.map(s => s.join(' '))].join(', ')); const j = png = new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('PNG vide')), 'image/png')); await j; cv.dataset.ready = '1'; } catch { if (vivant()) { png = null; statut('La carte n’a pas pu être dessinée sur ce navigateur.'); } }
}
async function enregistrer() { if (!CW.canExport(R)) return; if (!png) return statut('La carte se dessine, encore un instant.'); const moi = jeton, b = await png; if (moi !== jeton) return; url ||= URL.createObjectURL(b); const a = document.createElement('a'); a.href = url; a.download = `cstv-wrapped-${R.year}.png`; document.body.append(a); a.click(); a.remove(); statut('Téléchargement lancé. Rien n’arrive ? Ouvrez la carte en plein écran.'); }
async function pleinEcran() { if (!CW.canExport(R) || !png) return; const moi = jeton, b = await png, src = await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }); if (moi !== jeton) return; full.innerHTML = `<img alt="Carte Wrapped" src="${src}"><div class="fb"><p>Appui long ou clic droit pour enregistrer l’image.</p><button class="btn" data-do="close">Fermer</button></div>`; full.showModal(); $('button', full).focus(); }

const FAIRE = { prev: () => aller(-1), next: () => aller(1), again: () => { playing = !still(); show(0, 1, true); }, end: () => show(ids().length - 1, 1, true), pause: () => jouer(!playing), home: quitter, calc: () => calculs(R), close: e => e.closest('dialog').close(), save: enregistrer, full: pleinEcran,
  profils: () => { if (api.profils.value.length > 1) { settle(); api.choix.value = true; } } };
racine.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) { if (e.target === sheet) sheet.close(); if (e.target === full) full.close(); return; } if (b.dataset.theme) { carte.theme = b.dataset.theme; return void peindre(); } if (b.dataset.opt) { carte[b.dataset.opt] = !carte[b.dataset.opt]; return void peindre(); } if (b.getAttribute('aria-disabled') !== 'true') FAIRE[b.dataset.do]?.(b); });
sheet.addEventListener('close', () => { if (ouvert() && !actif()?.closest('#story')) stage.focus({ preventScroll: true }); });

let bas = null, minut;
stage.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.nonav')) return; bas = { x: e.clientX, y: e.clientY }; minut = setTimeout(() => { held = true; story.classList.add('held'); }, 280); });
const haut = (e, annule) => { if (!bas) return; clearTimeout(minut); const d = bas, tenu = held; bas = null; held = false; story.classList.remove('held'); if (annule || !ouvert()) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) return aller(dx < 0 ? 1 : -1); if (tenu || Math.hypot(dx, dy) > 14) return; aller(e.clientX < innerWidth * .32 ? -1 : 1); };
addEventListener('pointerup', e => haut(e)); addEventListener('pointercancel', e => haut(e, true)); stage.addEventListener('contextmenu', e => { if (!e.target.closest('.nonav')) e.preventDefault(); });
const cibles = r => $$('button:not([aria-disabled=true]),[tabindex="0"]', r).filter(e => e !== stage && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
function bouger(dir, zone) { const a = actif().getBoundingClientRect(), ax = a.x + a.width / 2, ay = a.y + a.height / 2, h = dir === 'ArrowLeft' || dir === 'ArrowRight', s = dir === 'ArrowRight' || dir === 'ArrowDown' ? 1 : -1; let mieux = null, bd = 1e9; for (const e of cibles(zone)) { if (e === actif()) continue; const b = e.getBoundingClientRect(), dx = b.x + b.width / 2 - ax, dy = b.y + b.height / 2 - ay, m = (h ? dx : dy) * s, o = Math.abs(h ? dy : dx); if (m < 4 || (h && o > Math.max(a.height, b.height) * .7)) continue; const d = m + o * (h ? 3 : .6); if (d < bd) { bd = d; mieux = e; } } mieux?.focus({ preventScroll: true }); return !!mieux; }
addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return; const k = e.key, fl = k.startsWith('Arrow'), dlg = full.open ? full : sheet.open ? sheet : null;
  if (dlg) { if (fl) { e.preventDefault(); if (actif()?.classList.contains('calc') || !actif() || !bouger(k, dlg)) dlg.scrollBy(0, k === 'ArrowDown' ? 120 : k === 'ArrowUp' ? -120 : 0); } return; }
  if (!ouvert() || dialogueApp()) return; const a = actif() || stage, sur = a === stage;
  if (k === 'Escape' || k === 'GoBack') { e.preventDefault(); return quitter(); } if (k === 'Home') return show(0, -1); if (k === 'End') return show(ids().length - 1, 1); if (k === 'r' || k === 'R') return FAIRE.again();
  if (k === 'Tab') { const L = [stage, ...cibles(story)], i = L.indexOf(a); e.preventDefault(); L[(i + (e.shiftKey ? -1 : 1) + L.length) % L.length].focus({ preventScroll: true }); return; }
  if ((k === 'Enter' && sur) || (k === ' ' && a.tagName !== 'BUTTON')) { e.preventDefault(); if (cur.ms) jouer(!playing); else $('.btn.main', cur)?.focus(); return; } if (!fl) return; e.preventDefault();
  if (sur) { if (k === 'ArrowRight') aller(1); else if (k === 'ArrowLeft') aller(-1); else if (k === 'ArrowUp') $('.who-b').focus(); else ($('.btn.main', cur) || (cur.ms ? $('[data-do=pause]') : $('#bar .tx'))).focus(); return; }
  const zone = a.closest('#topb,#bar,.sc'); if (k === 'ArrowLeft' || k === 'ArrowRight') return bouger(k, zone); if (zone.id === 'bar') { if (k === 'ArrowUp') ($('.sc:last-child .btn.main', stage) || stage).focus(); } else if (zone.id === 'topb') { if (k === 'ArrowDown') stage.focus(); } else if (!bouger(k, zone)) (k === 'ArrowDown' ? $('#bar .tx') : stage).focus();
});
let rz, port = innerHeight > innerWidth; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const p = innerHeight > innerWidth; if (p === port) return; port = p; if (ouvert()) { const w = playing; playing = false; cur?.remove(); cur = null; show(idx); playing = w; chrome(); } }, 150); });

/* ---------- Écrans de l'app ---------- */
function ecrans() {
  const { h, ref, watch, monte, demonte, lien, icone, chevron, retour, Feuille } = api;
  const Immeuble = icone('building-2', [['path', { d: 'M5 21V4h14v17M3 21h18M9 8h1M14 8h1M9 12h1M14 12h1M11 21v-4h2v4', key: 'bxx' }]]);
  const nom = () => `Wrapped ${annees()}`, ligne = (titre, sous, x) => h('a', { class: 'set', href: lien(PAGE), ...x }, [h(Immeuble), h('span', { class: 'grow' }, [h('b', titre), h('small', sous)]), h(chevron, { size: 24 })]);
  A.Ligne = { setup: () => () => janvier() ? ligne(nom(), 'Votre année en films et en séries.') : null };
  /** Popin d'accueil : en janvier, une seule fois par an et par profil, et seulement s'il y a quelque chose à raconter. */
  A.Popin = {
    setup() {
      const vue = ref(null); let vivant = true, minuteur;
      const libre = () => api.route.value[0] !== PAGE && !api.lecteur.value && !document.hidden && !document.querySelector('dialog[open]');
      const noter = p => { if (reg(p).vu !== annees()) return regler({ vu: annees() }, p); };
      const essayer = async () => {
        clearTimeout(minuteur); if (!vivant || vue.value) return; const p = api.pid.value, plus = () => { minuteur = setTimeout(essayer, 1200); };
        if (!janvier() || (prets && reg(p).vu === annees())) return; if (!prets || !api.total.value || !libre()) return plus();
        const b = await bilan(); if (!vivant || p !== api.pid.value || reg(p).vu === annees()) return; if (!libre()) return plus(); if (!b.count && !b.total) return;
        vue.value = Object.freeze({ b, p }); minuteur = setTimeout(() => noter(p), 3000); // un simple aller-retour de connexion ne doit pas la faire manquer
      };
      const fermer = () => { const p = vue.value?.p; clearTimeout(minuteur); vue.value = null; if (p != null) return noter(p); };
      monte(() => { minuteur = setTimeout(essayer, 900); }); demonte(() => { vivant = false; clearTimeout(minuteur); });
      watch([api.pid, tic], ([p], [q]) => { if (p !== q) { vue.value = null; clearTimeout(minuteur); minuteur = setTimeout(essayer, 900); } });
      return () => vue.value ? h(Feuille, { title: `Votre année ${annees()} est prête`, center: true, onClose: fermer }, { default: () => h('div', { class: 'bxx-pop' }, [h('div', { class: 'bxx-imm', 'aria-hidden': 'true', innerHTML: CW.batiment(vue.value.b, 27) }), h('p', 'Films, séries, habitudes : feuilletez votre Wrapped. Il reste dans Mon espace tout le mois de janvier.')]), actions: () => [h('button', { class: 'btn', onClick: fermer }, 'Plus tard'), h('button', { class: 'btn main', onClick: () => { fermer(); location.hash = lien(PAGE, 'recit'); } }, 'Voir mon année')] }) : null;
    },
  };
  A.Page = {
    setup() {
      if (!janvier()) { history.replaceState(history.state, '', lien('home')); dispatchEvent(new HashChangeEvent('hashchange')); return () => h('main', { class: 'page sheet' }); }
      if (reg().vu !== annees()) regler({ vu: annees() }); // déjà trouvée : plus besoin de la popin
      const B = ref(null), sur = ref(false); let vivant = true; const lire = async () => { const b = await bilan(); if (vivant) B.value = Object.freeze({ b }); };
      monte(lire); demonte(() => { vivant = false; }); watch([api.pid, tic, () => api.route.value[1], api.profils], lire);
      return () => { tic.value; const b = B.value?.b, dur = CW.fmt.dur, vide = b && !b.count && !b.total;
        return h('main', { class: 'page sheet bxx' }, [
          h('div', { class: 'bartitle flat' }, [h('button', { class: 'icon', 'aria-label': 'Retour', onClick: api.reculer }, h(retour)), h('h1', nom())]),
          h('section', { class: 'bxx-une' }, [h('div', { class: 'bxx-imm', innerHTML: b ? CW.batiment(b, 27) : '' }), h('div', { class: 'bxx-mot' }, [h('p', b ? (api.moi.value?.name || 'Cet appareil') : 'Lecture de votre historique…'), h('h2', vide ? 'Tout est encore éteint' : 'Votre année de cinéma est prête'), h('a', { class: 'btn main', href: lien(PAGE, 'recit'), onClick: () => { venuDeLaPage = true; } }, vide ? 'Ouvrir quand même' : 'Voir mon année')])]),
          h('div', { class: 'group' }, [
            h('button', { class: 'set', disabled: !b, onClick: () => calculs(b) }, [h('span', { class: 'grow' }, h('b', 'Comment c’est calculé ?')), h(chevron, { size: 24 })]),
            b?.seances ? h('button', { class: 'set red', onClick: () => { sur.value = true; } }, h('span', { class: 'grow' }, [h('b', 'Effacer mes séances'), h('small', b ? `${CW.fmt.pl(b.seances, 'séance')}, ${dur(b.total)} mesurées en ${b.year}` : '')])) : null]),
          h('p', { class: 'dim small' }, 'Essai BXXU617B8RR. Cette page lit l’historique du profil sans le modifier.'),
          sur.value ? h(Feuille, { title: 'Effacer mes séances ?', center: true, onClose: () => { sur.value = false; } }, { default: () => 'Le temps mesuré de ce profil disparaît de cet appareil. Le comptage repart de zéro. Votre historique CSTV ne change pas.', actions: () => [h('button', { class: 'btn', onClick: () => { sur.value = false; } }, 'Annuler'), h('button', { class: 'btn danger', onClick: async () => { sur.value = false; const p = api.pid.value; await effacer(x => x !== p, false); await regler({ depuis: Date.now() }, p); dit('Séances effacées.'); } }, 'Effacer')] }) : null]); };
    },
  };
  watch([api.route, api.pid, api.total, () => tic.value > 0 && prets], ([, p], [, q]) => { if (!surRecit()) { fermer(); if (api.route.value[0] !== PAGE) venuDeLaPage = false; } else if (!ouvert() || p !== q) ouvrir(); });
  watch(api.lecteur, l => { if (!l) couper(); }); watch([api.pid, api.total], debuter);
}
globalThis.BXX = Object.assign(A, {
  page: PAGE, brancher(x) { api = x; tic = x.ref(0); ecrans(); }, charger,
  /** Réinitialisation complète de l'app : tout part. Déconnexion du compte : les profils du compte partent, l'appareil reste. */
  effacerTout: () => effacer(() => false), effacerCompte: () => effacer(p => p === ''),
  essai: { get etat() { return { ouvert: ouvert(), idx, scene: R && ids()[idx], scenes: R?.scenes, playing, elapsed }; }, get bilan() { return dernierBilan; }, racine, seances },
});
}

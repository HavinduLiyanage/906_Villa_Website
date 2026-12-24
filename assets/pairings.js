"use strict";
const VillaPairings = (() => {
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const less = matchMedia("(prefers-reduced-motion: reduce)");
  const animate = (el, frames, duration, delay=0) => {
    if (less.matches || !el.animate) return;
    return el.animate(frames,{duration,delay,fill:"backwards",easing:"cubic-bezier(.21,.69,.2,1)"});
  };
  const number = n => String(n).padStart(2,"0");
  const cycle = (i,n) => (i+n)%n;
  const scene = one(".pair-scene");
  const plate = one(".pair-scene .plate"), pour = one(".pair-scene .pour");
  const pairs = [
    ["coastal-platter","lime","Coastal platter","lime juice"],
    ["yellow-rice","mango","Yellow rice","mango juice"],
    ["lobster","chardonnay","Grilled lobster","Chardonnay"],
    ["kottu","papaya","Kottu roti","papaya juice"],
    ["brownie","orange","Chocolate brownie","orange juice"]
  ];
  const home = document.body.classList.contains("home-page");
  const figure = one(".pairing");
  const query = new URLSearchParams(location.search);
  const storageKey = "906:pairing";
  function remembered(){
    try { return sessionStorage.getItem(storageKey); } catch { return null; }
  }
  function findPair(name){
    return Math.max(0,pairs.findIndex(([food])=>food===name));
  }
  let pair = findPair((!home && query.get("pair")) || remembered());
  let onTaste;
  function selectItem(trigger, id, label){
    trigger.setAttribute("aria-label","View "+label);
    if (home) {
      trigger.href = "menus/index.html?pair="+pairs[pair][0]+"&item="+id;
    } else {
      trigger.onclick = ()=>onTaste?.(id,trigger);
    }
  }
  function feature(step) {
    pair = cycle(pair+step,pairs.length);
    const [food,drink,meal,glass] = pairs[pair];
    for (const [button,id] of [[plate,food],[pour,drink]]) {
      selectItem(button,id,button===plate ? meal:glass);
      const image = button.querySelector("img:not(.outgoing-art)");
      button.querySelector(".outgoing-art")?.remove();
      if (step && !less.matches && image.animate) {
        const old = image.cloneNode();
        old.className="outgoing-art";
        button.prepend(old);
        animate(old,[{opacity:1},{opacity:0,translate:(-step*12)+"% -5%",scale:.94,rotate:(-step*4)+"deg"}],335).onfinish=()=>old.remove();
      }
      image.src = (home?"menus/":"")+"art/"+id+".webp";
      image.getAnimations().forEach(a=>a.cancel());
      animate(image,[{opacity:0,translate:(step*14)+"% 9%",rotate:(step*6)+"deg",scale:.89},
        {opacity:1,translate:"0 0",rotate:"0deg",scale:1}],830,(step?155:0)+(button===pour ? 90:0));
    }
    one(".pair-index").textContent = "Pairing idea "+number(pair+1)+" / "+number(pairs.length);
    const caption = one(".pair-title");
    caption.textContent = meal+" & "+glass;
    selectItem(caption,food,meal);
    if (home) one(".full-menu").href = "menus/index.html?pair="+food;
    if (!home && step && query.has("pair")) {
      const url=new URL(location.href);
      url.searchParams.set("pair",food);
      url.searchParams.delete("item");
      history.replaceState(history.state,"",url);
    }
    if (step || query.has("pair")) {
      try {sessionStorage.setItem(storageKey,food);} catch {}
    }
    animate(caption,[{opacity:0,translate:"0 6px"},{opacity:1,translate:"0 0"}],475);
  }
  one(".pairing figcaption").hidden=false;
  all("[data-pair]").forEach(el=>el.onclick=()=>feature(+el.dataset.pair));
  figure.hidden=false;
  feature(0);
  figure.addEventListener("keydown",e=>{
    if (e.key!=="ArrowLeft" && e.key!=="ArrowRight") return;
    e.preventDefault();
    feature(e.key==="ArrowLeft"?-1:1);
  });
  scene.addEventListener("dragstart",e=>e.preventDefault());
  addEventListener("pageshow",e=>{
    if (home && e.persisted && remembered()) {
      pair=findPair(remembered());
      feature(0);
    }
  });
  scene.onpointermove = e=>{
    if (less.matches || e.pointerType!=="mouse" || e.buttons) return;
    const box = scene.getBoundingClientRect();
    const x=(e.clientX-box.left)/box.width-.5;
    scene.style.setProperty("--px",x*23+"px");
    scene.style.setProperty("--py",((e.clientY-box.top)/box.height-.5)*17+"px");
    scene.style.setProperty("--twist",x*10+"deg");
  };
  scene.onpointerleave=()=>["--px","--py","--twist"].forEach(k=>scene.style.removeProperty(k));

  function swipe(area,change,visual) {
    let start, suppress = false;
    area.addEventListener("pointerdown",e=>{
      suppress=false;
      if (!e.isPrimary || e.button || e.target.closest(".remember")) return;
      start = {x:e.clientX,y:e.clientY,id:e.pointerId};
    });
    area.addEventListener("pointermove",e=>{
      if (e.pointerId!==start?.id) return;
      const dx=e.clientX-start.x,dy=e.clientY-start.y;
      if (Math.abs(dx)<9 || Math.abs(dx)<Math.abs(dy)*1.4) return;
      if (!suppress) {
        area.classList.add("dragging");
        window.getSelection()?.removeAllRanges();
      }
      area.setPointerCapture(e.pointerId);
      suppress=true;
      if (!less.matches) visual.style.translate=dx*.32+"px 0";
    });
    function release(e) {
      if (start?.id!==e.pointerId) return;
      const dx=e.clientX-start.x;
      start=null;
      area.classList.remove("dragging");
      if (suppress) window.getSelection()?.removeAllRanges();
      const offset=visual.style.translate;
      visual.style.translate="";
      if (suppress && e.type==="pointerup" && Math.abs(dx)>44) change(dx<0?1:-1);
      else if (offset) animate(visual,[{translate:offset},{translate:"0 0"}],300);
    }
    area.addEventListener("pointerup",release);
    area.addEventListener("pointercancel",release);
    area.addEventListener("click",e=>{if(suppress && e.detail){e.preventDefault();e.stopPropagation();suppress=false}},true);
  }
  swipe(scene,feature,scene);

  // Keep both illustrations over a sheet of the site's ivory paper as the
  // two documents change. The menu works normally without session storage.
  const flightKey = "906:table-transition";
  const originals = () => [plate,pour].map(el=>el.querySelector("img:not(.outgoing-art)"));
  function box(el) {
    const {left,top,width,height}=el.getBoundingClientRect();
    return {left:left+"px",top:top+"px",width:width+"px",height:height+"px"};
  }
  function clean() {
    all(".table-paper,.table-transfer").forEach(node=>node.remove());
    figure.classList.remove("in-flight");
  }
  function sheet(positions) {
    const paper=document.createElement("div");
    paper.className="table-paper";
    paper.setAttribute("aria-hidden","true");
    const images=originals().map((el,i)=>{
      const img=new Image();
      img.src=el.src;
      img.alt="";
      Object.assign(img.style,positions[i]);
      img.className="table-transfer";
      document.body.append(img);
      return img;
    });
    figure.classList.add("in-flight");
    document.body.append(paper);
    return {paper,images};
  }
  addEventListener("pagehide",clean);
  document.addEventListener("click",event=>{
    const link=event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey ||
        event.altKey || event.shiftKey || less.matches || !scene.animate || link.target) return;
    if (home ? !link.matches(".pairing a,.full-menu") : link.hash!=="#dining") return;
    const rect=scene.getBoundingClientRect();
    if (rect.bottom<=0 || rect.top>=innerHeight) return;
    if (one(".table-paper.leaving")) {event.preventDefault();return;}
    clean();
    const flight={url:link.href,time:Date.now(),food:pairs[pair][0],positions:originals().map(box)};
    try {sessionStorage.setItem(flightKey,JSON.stringify(flight));} catch {return;}
    event.preventDefault();
    const {paper}=sheet(flight.positions);
    paper.classList.add("leaving");
    const leave=paper.animate([{backgroundColor:"transparent"},{backgroundColor:"var(--paper)"}],
      {duration:240,fill:"both",easing:"ease-in-out"});
    leave.onfinish=()=>location.assign(flight.url);
  });

  async function land() {
    let flight;
    try {
      flight=JSON.parse(sessionStorage.getItem(flightKey));
      sessionStorage.removeItem(flightKey);
    } catch {return;}
    if (flight?.url!==location.href || flight.food!==pairs[pair][0] ||
        Date.now()-flight.time>8000 || less.matches || !scene.animate) return;
    const {paper,images}=sheet(flight.positions);
    originals().forEach(img=>img.getAnimations().forEach(a=>a.cancel()));
    const pause = ms => new Promise(done=>setTimeout(done,ms));
    try {
      await Promise.race([Promise.allSettled([document.fonts.ready,...images.map(img=>img.decode())]),pause(175)]);
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      if (!paper.isConnected) return;
      if (home) one("#dining").scrollIntoView({block:"start",behavior:"instant"});
      else if (scene.getBoundingClientRect().bottom > innerHeight-16) {
        scene.scrollIntoView({block:"center",behavior:"instant"});
      }
      const targets=originals().map(img=>box(img.parentNode));
      const moves=images.map((img,i)=>img.animate([flight.positions[i],targets[i]],
        {duration:580,delay:i*45,fill:"both",easing:"cubic-bezier(.32,.06,.17,1)"}).finished);
      moves.push(paper.animate([{backgroundColor:"var(--paper)"},{backgroundColor:"transparent"}],
        {duration:440,delay:135,fill:"both",easing:"ease-out"}).finished);
      await Promise.allSettled(moves);
    } finally {
      if (paper.isConnected) clean();
    }
  }
  const landed=land();
  function connect(callback) {
    onTaste=callback;
    const item=query.get("item");
    const [food,drink]=pairs[pair];
    if ((item!==food && item!==drink) || location.hash) return;
    // Consume the detail request once. Reloading or returning from a category
    // should not reopen a viewer the guest has dismissed.
    landed.then(()=>{
      const here = new URL(location.href);
      here.searchParams.delete("item");
      history.replaceState(history.state,"",here);
      if (!location.hash && pairs[pair][0]===food && !one("dialog[open]")) callback(item,item===drink?pour:plate);
    });
  }
  return {connect,swipe};
})();

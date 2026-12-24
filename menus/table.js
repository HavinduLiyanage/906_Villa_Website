"use strict";
(() => {
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const cards = all(".courses .dish");
  const byKey = new Map(cards.map(card => [card.dataset.art, card]));
  const title = card => card.querySelector("h3").firstChild.textContent.trim();
  const source = card => card.querySelector(".tasting img").src;
  const price = card => card.querySelector(".price").textContent;
  const dialog = one(".menu-view");
  if (!dialog.showModal) return;
  const less = matchMedia("(prefers-reduced-motion: reduce)");
  const animate = (el, frames, duration, delay=0) => {
    if (less.matches || !el.animate) return;
    return el.animate(frames,{duration,delay,fill:"backwards",easing:"cubic-bezier(.21,.69,.2,1)"});
  };
  const number = n => String(n).padStart(2,"0");
  const cycle = (i,n) => (i+n)%n;
  const art = one(".artwork"), body = one(".viewer-body"), notes = one(".notes");
  const list = one(".saved-list"), collection = one(".collection");
  const remember = one(".remember"), saved = one(".saved");
  const counter = one(".folio"), pager = one(".pager");
  const key = "906:menu:favourites";
  const favourites = new Set();
  try {
    const prior = JSON.parse(sessionStorage.getItem(key) || "[]");
    for (const id of prior) if (byKey.has(id)) favourites.add(id);
  } catch { /* Browsing still works without session storage. */ }
  let current, opener, closing = false;
  const fromList = () => !list.hidden;
  function sync() {
    saved.classList.toggle("has-items",!!favourites.size);
    saved.querySelector("span").textContent = favourites.size;
    for (const card of cards) {
      const marked = favourites.has(card.dataset.art);
      const button = card.querySelector(".mark");
      button.hidden = false;
      button.setAttribute("aria-pressed",marked);
      button.setAttribute("aria-label",(marked ? "Remove from favourites, " : "Save to favourites, ")+title(card));
    }
    if (current) {
      const marked = favourites.has(current.dataset.art);
      remember.setAttribute("aria-pressed",marked);
      remember.querySelector("span").textContent = marked ? "Saved" : "Save to favourites";
    }
    collection.textContent = fromList() ? "Back to menu" : "Favourites ("+favourites.size+")";
  }
  function toggle(id, button) {
    if (favourites.has(id)) favourites.delete(id);
    else favourites.add(id);
    try { sessionStorage.setItem(key,JSON.stringify([...favourites])); } catch {}
    sync();
    animate(button.querySelector("svg"),[{scale:.7},{scale:1.25},{scale:1}],360);
  }
  function openView(trigger) {
    if (dialog.open) return;
    opener = trigger;
    dialog.showModal();
    animate(dialog,[{opacity:0,transform:"translateY(24px) scale(.975)"},{opacity:1,transform:"none"}],440);
  }
  function closeView() {
    if (closing || !dialog.open) return;
    closing = true;
    dialog.classList.add("closing");
    function done(){
      dialog.close();
      dialog.classList.remove("closing");
      closing = false;
      opener?.focus({preventScroll:true});
    }
    const leave = animate(dialog,[{opacity:1},{opacity:0,translate:"0 12px"}],265);
    if (leave) leave.onfinish = done;
    else done();
  }
  function showSaved(trigger) {
    current = null;
    body.hidden = true;
    notes.querySelector("h2").removeAttribute("id");
    list.hidden = false;
    pager.hidden = true;
    list.replaceChildren();
    const heading = document.createElement("h2");
    heading.id = "taste-title";
    heading.textContent = "Your favourites.";
    const info = document.createElement("p");
    info.textContent = favourites.size
      ? "Saved in this tab. Prices are in USD, plus a 10% service charge."
      : "Tap the heart beside a dish or drink to keep it here while you browse.";
    list.append(heading, info);
    for (const id of favourites) {
      const clone = byKey.get(id).cloneNode(true);
      clone.querySelectorAll(".recipe > p, .extras").forEach(node=>node.remove());
      clone.querySelector("img").loading = "eager";
      list.append(clone);
    }
    sync();
    openView(trigger);
    list.scrollTop = 0;
    animate(list,[{opacity:0,translate:"0 12px"},{opacity:1,translate:"0 0"}],430);
  }
  // The menu itself is the only source of names, prices and additions.
  function display(card,trigger,step=0) {
    if (!card || closing) return;
    const hadList = dialog.open && fromList();
    current = card;
    list.hidden = true;
    list.replaceChildren();
    body.hidden = pager.hidden = false;
    const heading = notes.querySelector("h2");
    heading.id = "taste-title";
    heading.textContent = title(card);
    const tag = card.querySelector(".serving");
    one("[data-chapter]").textContent = card.closest(".course").querySelector("h2").textContent +
      (tag ? " · "+tag.textContent : "");
    one(".ingredients").replaceChildren(...[...card.querySelectorAll(".recipe>p,.extras")].map(node=>node.cloneNode(true)));
    one(".plate-price>span").textContent = price(card);
    counter.textContent = number(cards.indexOf(card)+1)+" / "+cards.length;
    sync();
    const next = new Image();
    next.src = source(card);
    next.alt = "";
    next.draggable = false;
    const old = art.lastElementChild;
    art.replaceChildren(next);
    openView(trigger);
    if (hadList) one(".leave").focus({preventScroll:true});
    body.scrollTop = 0;
    if (old && step && !less.matches) {
      art.prepend(old);
      const fade = animate(old,[{opacity:1},{opacity:0,translate:(-step*26)+"% 0",rotate:(-step*7)+"deg"}],340);
      if (fade) fade.onfinish = () => old.remove();
      else old.remove();
    }
    const start = {opacity:0,translate:(step*24)+"% 10px",scale:.88,rotate:(step*7)+"deg"};
    if (!step && trigger && !hadList) {
      const mount = trigger.querySelector("img")?.getBoundingClientRect();
      const dest = next.getBoundingClientRect();
      if (mount && dest.width) {
        start.translate = (mount.x+mount.width/2-dest.x-dest.width/2)+"px "+
          (mount.y+mount.height/2-dest.y-dest.height/2)+"px";
        start.scale = Math.max(.18,Math.min(.96,mount.width/dest.width));
        start.opacity = .65;
      }
    }
    animate(next,[start,{opacity:1,translate:"0 0",rotate:"0deg",scale:1}],step?620:760,step?80:0);
    notes.getAnimations().forEach(animation=>animation.cancel());
    animate(notes,[{opacity:0,translate:"0 15px"},{opacity:1,translate:"0 0"}],520,85);
    // Decode the two neighbouring watercolours before the next gesture.
    for (const dir of [-1,1]) {
      const adjacent = cards[cycle(cards.indexOf(card)+dir,cards.length)];
      adjacent.querySelector("img").loading = "eager";
    }
  }
  function move(step) {
    if (current) display(cards[cycle(cards.indexOf(current)+step,cards.length)],null,step);
  }
  for (const region of [one(".courses"),list]) {
    region.addEventListener("click",event=>{
      const card = event.target.closest(".dish");
      if (!card) return;
      const mark = event.target.closest(".mark");
      const id = card.dataset.art;
      if (mark) {
        toggle(id,mark);
        if (region === list) {
          const focus = card.nextElementSibling || card.previousElementSibling;
          card.remove();
          if (!favourites.size) showSaved();
          (focus?.querySelector(".mark") || one(".leave")).focus({preventScroll:true});
        }
      } else if (event.target.closest(".tasting") || !window.getSelection()?.toString()) {
        display(byKey.get(id),card.querySelector(".tasting"));
      }
    });
  }
  saved.onclick = () => showSaved(saved);
  collection.onclick = () => fromList() ? closeView() : showSaved();
  remember.onclick = () => toggle(current.dataset.art,remember);
  one(".leave").onclick = closeView;
  dialog.addEventListener("cancel",e=>{e.preventDefault();closeView()});
  dialog.addEventListener("click",e=>{if (e.target===dialog) closeView()});
  dialog.addEventListener("keydown",e=>{
    if (current && ["ArrowLeft","ArrowRight"].includes(e.key)) {
      e.preventDefault();
      move(e.key==="ArrowRight"?1:-1);
    }
  });
  all("[data-step]").forEach(el=>el.onclick=()=>move(+el.dataset.step));
  saved.hidden = false;
  cards.forEach(card=>{card.querySelector(".tasting").disabled=false;});
  sync();

  VillaPairings.swipe(body,move,art);
  VillaPairings.connect((id,trigger)=>display(byKey.get(id),trigger));
  if ("IntersectionObserver" in window) {
    const enter = new IntersectionObserver(entries=>{
      entries.forEach(({target,isIntersecting})=>{
        if (!isIntersecting) return;
        enter.unobserve(target);
        animate(target,[{opacity:0,scale:.86,translate:"0 15px",rotate:"-5deg"},
          {opacity:1,scale:1,translate:"0 0",rotate:"0deg"}],850);
      });
    },{threshold:.06});
    cards.forEach(card=>enter.observe(card.querySelector(".tasting img")));
  }
})();

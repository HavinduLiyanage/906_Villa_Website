"use strict";
(() => {
  const select = selector => document.querySelector(selector);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const header = select(".masthead");
  const hero = select(".cover");
  const passage = select(".passage");
  const album = select(".album-track");
  const prints = [...document.querySelectorAll(".album-photo")];
  const stamp = select(".imprint");
  // On phones each drawing stays with its answer. On wider screens the same
  // drawings share the space above the heading, including during a crossfade.
  const art = select("#explore .experience-art");
  if (art) {
    const rows = [...document.querySelectorAll('#explore details[name="explore"]')];
    const scenes = rows.map(row => {
      const scene = row.querySelector(".accordion-answer .experience-scene").cloneNode();
      art.append(scene);
      return scene;
    });
    function updateScene() {
      const active = rows.findIndex(row => row.open);
      art.classList.toggle("has-selection", active !== -1);
      scenes.forEach((scene, index) => scene.classList.toggle("selected", index === active));
    }
    rows.forEach(row => row.addEventListener("toggle", updateScene));
    updateScene();
  }
  const clamp = x => Math.max(0,Math.min(1,x));
  const pictures = [...document.querySelectorAll(".negatives > div")];
  const buttons = [...document.querySelectorAll(".passage-nav button")];
  let frame, lastView = -1, lastY = scrollY;
  if (passage) {
    passage.hidden = false;
    buttons.forEach((button, index) => button.addEventListener("click", () => {
      if (motion.matches) return show(index);
      const length = passage.offsetHeight - passage.firstElementChild.offsetHeight;
      window.scrollBy({top:passage.getBoundingClientRect().top + [.04,.5,.96][index]*length,behavior:"smooth"});
    }));
  }

  // Scroll sets camera position, never opacity. Once a threshold is crossed,
  // the shutter completes the change even if the guest stops scrolling.
  function show(position) {
    const index = Math.abs(position-lastView) < .55 ? lastView : Math.round(position);
    if (index !== lastView) {
      buttons.forEach((btn,i) => btn.setAttribute("aria-pressed",String(index === i)));
      pictures.forEach((pic,i) => {
        pic.classList.toggle("outgoing",i === lastView);
        pic.classList.toggle("selected",i === index);
      });
      lastView = index;
    }
    passage.style.setProperty("--journey", position/2);
    passage.style.setProperty("--push", (position-index).toFixed(3));
  }

  // Use native scrolling. Only update camera positions for photographs near the viewport.
  const near = new Set();
  const lenses = [...document.querySelectorAll(".photo-window:not(.door-photo),.reserve-photo,.story-hero,.policy-spread figure")];
  if ("IntersectionObserver" in window) {
    const watch = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries)
        if (isIntersecting) near.add(target); else near.delete(target);
      queue();
    },{rootMargin:"180px 0px"});
    lenses.forEach(el=>watch.observe(el));
  }
  function paint() {
    frame = 0;
    const y = Math.max(0,scrollY);
    const garden = passage?.getBoundingClientRect();
    const immersed = garden && garden.top <= 0 && garden.bottom >= header.offsetHeight;
    const atCover = hero && y < hero.offsetHeight - header.offsetHeight;
    header.classList.toggle("over-film",!!(atCover || immersed));
    if (Math.abs(y-lastY)>6 || !y) {
      header.classList.toggle("reading", y>100 && y>lastY);
      lastY = y;
    }
    if (hero) {
      const progress = motion.matches ? 0 : clamp((y-24)/(hero.offsetHeight*.78));
      hero.style.setProperty("--leaving",progress.toFixed(3));
    }
    if (!motion.matches) {
      const positions = [];
      for (const el of near) {
        const box = el.getBoundingClientRect();
        const t = clamp((innerHeight-box.top)/(innerHeight+box.height));
        positions.push([el,t]);
      }
      positions.forEach(([el,t]) => {
        const detail = el.classList.contains("dining-detail");
        el.style.setProperty("--travel", ((t-.5)*(detail ? -10 : 7)).toFixed(2)+"%");
        el.style.setProperty("--lens", (detail ? 1.12+t*.065 : 1.138-.058*t).toFixed(4));
        if (detail) {
          el.style.setProperty("--warmth", clamp(t*1.65-.3).toFixed(3));
          el.style.setProperty("--lift", ((.5-t)*14).toFixed(2)+"%");
        }
      });
    }
    if (stamp && !motion.matches) {
      const y = stamp.getBoundingClientRect().top;
      if (y < innerHeight && y > -160) stamp.style.rotate = (y/innerHeight*56-39)+"deg";
    }
    if (passage && !motion.matches) {
      const rect = garden;
      if (rect.top < innerHeight && rect.bottom > 0)
        show(2*clamp(-rect.top / Math.max(1,rect.height-passage.firstElementChild.offsetHeight)));
    }
    if (album && !motion.matches) {
      const box = album.getBoundingClientRect();
      if (box.top < innerHeight && box.bottom > 0) {
        const angles = prints.map(pic => {
          const b = pic.parentElement.getBoundingClientRect();
          return Math.max(-1,Math.min(1,(innerWidth-b.left*2-b.width)/innerWidth));
        });
        prints.forEach((pic,i) => {
          pic.style.transform = "perspective(1200px) rotateY("+angles[i]*14+"deg) rotateZ("+angles[i]*-2+"deg) scale("+(1-Math.abs(angles[i])*.065)+")";
        });
      }
    }
  }
  function queue() { if (!frame) frame = requestAnimationFrame(paint); }
  function reset() {
    prints.forEach(print => print.style.transform = "");
    lastView = -1;
    if (passage) show(0);
    paint();
  }
  addEventListener("scroll",queue,{passive:true});
  addEventListener("resize",queue);
  album?.addEventListener("scroll",queue,{passive:true});
  motion.addEventListener("change",reset);
  reset();

  // Keep the text flat and legible as the photographic mounts tilt.
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
    document.querySelectorAll(".dining-photos,.bedroom-pair figure,.journal-tease-image,.story-hero,.lead-image,.subject,.policy-spread figure").forEach(mount => {
      mount.classList.add("mounted");
      mount.addEventListener("pointermove", event => {
        if (motion.matches) return;
        const box = mount.getBoundingClientRect();
        const dx = (event.clientX-box.left)/box.width-.5;
        const dy = (event.clientY-box.top)/box.height-.5;
        mount.style.setProperty("--tilt","rotateX("+(-dy*9)+"deg) rotateY("+dx*12+"deg)");
      });
      mount.addEventListener("pointerleave",()=>mount.style.removeProperty("--tilt"));
    });
  }
  // Let each heading, its caption and the details arrive in sequence, with no scroll lock.
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      observer.unobserve(el);
      if (motion.matches || !el.animate || el.contains(document.activeElement)) return;
      if (el.matches(".etching")) {
        el.classList.add("drawing");
        return;
      }
      const isTitle = el.matches("h1,h2,h3");
      const delay = el.matches(".eyebrow") ? 0 : isTitle ? 65 : 140;
      const movement = el.animate([
        {opacity:0,transform:"translateY("+(isTitle?21:10)+"px)"},
        {opacity:1,transform:"none"}
      ], {duration:isTitle?730:580,delay,fill:"backwards",easing:"cubic-bezier(.18,.7,.2,1)"});
      el.addEventListener("focusin",()=>{if (movement.playState==="running") movement.finish();},{once:true});
    }), {threshold:.08});
    document.querySelectorAll([
      "main h2","main h3:not(.dish h3)","main .eyebrow",".etching",".story-head h1",".journal-intro h1",".policy-spread h1",
      ".arrival-copy > p:not(.eyebrow)",".dining-copy > p:not(.eyebrow)",".garden-copy > p:not(.eyebrow)",
      ".explore-copy > p:not(.eyebrow)",".section-heading p",".door-caption",".bedroom-pair figcaption",
      ".accordion-list",".journal-tease .tease-links",".arrival-info address",".reserve-copy > p:not(.eyebrow)",
      ".standfirst",".subject-grid .subject p",".policy-links",".footer-main"
    ].join(",")).forEach(el=>observer.observe(el));
  }

  // Keep native URLs and browser history. Long journeys change directly
  // under a dissolve so offscreen observers never traverse the entire page.
  const key = "906:passage";
  function veil() {
    const layer = document.createElement("div");
    layer.className = "page-veil";
    layer.setAttribute("aria-hidden","true");
    document.body.append(layer);
    return layer;
  }
  function reveal(layer) {
    layer.animate([{opacity:1},{opacity:0}],{duration:430,easing:"ease-out"}).onfinish=()=>layer.remove();
  }
  function photoRect(node) {
    const {left,top,width,height}=node.getBoundingClientRect();
    return {left:left+"px",top:top+"px",width:width+"px",height:height+"px"};
  }
  function receivePage() {
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
    } catch {return;}
    if (!saved || saved.url!==location.href || Date.now()-saved.time>8000 || motion.matches) return;
    const layer = veil();
    const destination = !location.hash && select(".story-hero");
    let print;
    if (destination && saved.rect) {
      destination.style.visibility = "hidden";
      print = new Image();
      print.src = saved.src;
      print.alt = "";
      print.className = "shared-print";
      Object.assign(print.style,saved.rect);
      document.body.append(print);
    }
    // Wait for the real text metrics before measuring the arch's destination.
    Promise.race([document.fonts.ready,new Promise(done=>setTimeout(done,250))]).then(()=>{
      requestAnimationFrame(()=>{
        reveal(layer);
        if (!print) return;
        const end = photoRect(destination);
        const move = print.animate([saved.rect,{...end,opacity:1,offset:.84},{...end,opacity:0}],
          {duration:950,easing:"cubic-bezier(.34,.06,.23,1)",fill:"forwards"});
        const revealPhoto = () => {destination.style.visibility = "";};
        // One photograph travels between the two pages, then hands off to the live image.
        setTimeout(revealPhoto,600);
        move.onfinish = () => {revealPhoto();print.remove();};
      });
    });
  }
  if (Element.prototype.animate) receivePage();

  addEventListener("pageshow", e=>{
    if (e.persisted || performance.getEntriesByType("navigation")[0]?.type==="back_forward") {
      if (!motion.matches && document.body.animate)
        document.body.animate([{opacity:.6},{opacity:1}],{duration:360,easing:"ease-out"});
      queue();
    }
  });
  addEventListener("pagehide",()=>{
    document.querySelectorAll(".page-veil,.shared-print").forEach(node=>node.remove());
    const heroPhoto = select(".story-hero");
    if (heroPhoto) heroPhoto.style.visibility = "";
  });

  document.addEventListener("click",event=>{
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
        event.altKey || event.shiftKey || link.target || link.hasAttribute("download") ||
        link.protocol!==location.protocol || link.host!==location.host) return;
    if (link.pathname === location.pathname && link.search === location.search) {
      const destination = document.getElementById(link.hash.slice(1));
      if (!destination) return;
      event.preventDefault();
      const film = link.matches(".cover-film");
      const long = Math.abs(destination.getBoundingClientRect().top)>innerHeight*1.12;
      const go = () => {
        if (location.hash!==link.hash) history.pushState(null,"",link.hash);
        const target = destination.id==="reservations" && innerWidth<700 ? select(".reserve-copy") : destination;
        target.scrollIntoView({block:film?"center":"start",behavior:motion.matches || long ? "instant":"smooth"});
        if (!destination.hasAttribute("tabindex")) destination.tabIndex=-1;
        destination.focus({preventScroll:true});
        paint();
      };
      if (long && !motion.matches && document.startViewTransition) {
        const cut = document.startViewTransition(go);
        cut.ready.catch(()=>{}); // a second tap may interrupt the first cut
      } else {
        go();
        if (long && !motion.matches && document.body.animate) reveal(veil());
      }
      if (film) destination.dispatchEvent(new Event("film-request"));
      return;
    }
    if (motion.matches || !link.pathname.endsWith(".html") || !link.animate) return;
    if (select(".page-veil")) return;
    const preview = link.closest(".lead-guide,.journal-tease")?.querySelector(".lead-image,.journal-tease-image");
    const handoff = {url:link.href,time:Date.now()};
    if (preview && !link.hash && link.pathname.includes("family-stay-hikkaduwa") &&
        preview.getBoundingClientRect().bottom>0 && preview.getBoundingClientRect().top<innerHeight) {
      handoff.rect = photoRect(preview);
      handoff.src = preview.querySelector("img").currentSrc;
    }
    try {sessionStorage.setItem(key,JSON.stringify(handoff));} catch {return;}
    event.preventDefault();
    const layer = veil();
    if (handoff.rect) {
      const print = new Image();
      print.className = "shared-print";
      print.alt = "";
      print.src = handoff.src;
      Object.assign(print.style,handoff.rect);
      document.body.append(print);
    }
    layer.animate([{opacity:0},{opacity:1}],{duration:190,fill:"both"}).onfinish=()=>location.assign(link.href);
  });

  const stay = select("#stay");
  if (!stay) return;
  const {arrival,departure,adults,children} = stay.elements;
  const notice = stay.querySelector("p");
  const link = stay.nextElementSibling;
  const base = new URL(link.href);
  const original = link.href;
  const local = new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Colombo"});
  const nextDay = date => new Date(Date.parse(date+"T00:00:00Z")+86400000).toISOString().slice(0,10);
  const dateText = date => new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(date+"T00:00:00Z"));
  function update() {
    arrival.min = local.format(new Date());
    departure.min = nextDay(arrival.value || arrival.min);
    const group = Number(adults.value)+Number(children.value);
    let error = "";
    if (arrival.validity.badInput || departure.validity.badInput) error = "Please complete the date or clear it.";
    else if (arrival.validity.rangeUnderflow) error = "Please choose today or a later arrival date.";
    else if (departure.validity.rangeUnderflow) error = "Choose a departure after arrival.";
    else if (group > 6) error = "The villa sleeps up to six guests, including children.";
    else if (children.value !== "0" && !adults.value) error = "Please select the number of adults.";
    notice.textContent = error;
    notice.hidden = !error;
    link.toggleAttribute("data-invalid",!!error);
    if (error) {
      link.removeAttribute("href");
      link.setAttribute("aria-disabled","true");
      return;
    }
    link.removeAttribute("aria-disabled");
    if (!arrival.value && !departure.value && !group) {link.href = original;return;}
    const dates = (arrival.value ? " from "+dateText(arrival.value) : "") +
      (departure.value ? " until "+dateText(departure.value) : "");
    const guests = !group ? "" : " for "+adults.value+(adults.value==="1"?" adult":" adults")+
      (+children.value ? " and "+children.value+(children.value==="1"?" child":" children") : "");
    base.searchParams.set("text","Hello 906 Hikkaduwa, I’d like to enquire about the whole villa"+dates+guests+". Could you share availability, rates and booking terms?");
    link.href = base.href;
  }
  stay.addEventListener("input",update);
  stay.addEventListener("change",update);
  addEventListener("pageshow",update);
  update();
  stay.hidden = false;
})();

"use strict";

(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scrollMode = () => reducedMotion.matches ? "instant" : "smooth";

  function enableHorizontalSwipes(element, move) {
    let start;
    element.addEventListener("touchstart", event => {
      start = null;
      if (event.touches.length !== 1 || event.target.closest("a, button")) return;
      const touch = event.touches[0];
      start = { x: touch.clientX, y: touch.clientY };
    }, { passive: true });
    element.addEventListener("touchcancel", () => { start = null; });
    element.addEventListener("touchend", event => {
      if (!start || event.touches.length) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      start = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > 1.6 * Math.abs(dy)) move(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  function setupMenu() {
    const menu = document.querySelector(".mobile-menu");
    const trigger = menu.querySelector("summary");
    const nav = menu.querySelector("nav");
    const outside = document.querySelectorAll("main, .site-footer, .mobile-dock");
    [...nav.children].forEach((item,i)=>item.style.setProperty("--order",i));
    let exit;
    function setOpen(open) {
      menu.open = open;
      document.documentElement.classList.toggle("menu-open",open);
      trigger.lastElementChild.textContent = open ? "Close" : "Menu";
      outside.forEach(el=>{
        if (el.matches(".mobile-dock")) return;
        el.inert = open;
      });
      if (open) nav.scrollTop = 0;
    }
    function dismiss(animate) {
      exit?.cancel();
      if (!animate || reducedMotion.matches || !nav.animate) return setOpen(false);
      exit = nav.animate([{opacity:1,translate:"0 0"},{opacity:0,translate:"0 -20px"}],
        {duration:280,easing:"ease-out"});
      exit.onfinish=()=>setOpen(false);
    }
    trigger.addEventListener("click",event=>{
      event.preventDefault();
      if (menu.open) dismiss(true); else setOpen(true);
    });
    document.addEventListener("click", event => {
      if (menu.open && (!menu.contains(event.target) || event.target.closest("nav a"))) dismiss(false);
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && menu.open) {
        dismiss(true);
        trigger.focus({preventScroll:true});
      }
    });
    window.matchMedia("(min-width: 960px)").addEventListener("change", () => dismiss(false));
    addEventListener("pagehide",()=>dismiss(false));
  }

  function setupCover(cover) {
    const scenes = Array.from(cover.querySelectorAll(".scene"));
    const count = cover.querySelector("[data-scene-count]");
    const caption = cover.querySelector("[data-scene-title]");
    const controls = cover.querySelector(".scene-buttons");
    let active = 0;
    let requested = 0;
    let revision = 0;
    let wipe;

    async function move(step) {
      requested = (requested + step + scenes.length) % scenes.length;
      const target = requested;
      const ticket = ++revision;
      if (target === active) return;

      const incoming = scenes[target];
      const template = incoming.querySelector("template");
      if (template) template.replaceWith(template.content.cloneNode(true));
      const image = incoming.querySelector("img");
      try {
        await image.decode();
      } catch {
        if (ticket === revision && !image.naturalWidth) {
          requested = active;
          caption.classList.add("load-error");
          caption.textContent = "This view could not load. Try again.";
        }
        if (!image.naturalWidth) return;
      }
      if (ticket !== revision) return;

      wipe?.cancel();
      const outgoing = scenes[active];
      scenes.forEach(scene => scene.classList.remove("previous", "current"));
      outgoing.classList.add("previous");
      incoming.classList.add("current");
      active = target;
      [...frames.children].forEach((button, index) =>
        button.setAttribute("aria-pressed", String(index === active)));
      count.textContent = String(active + 1).padStart(2, "0");
      caption.classList.remove("load-error");
      caption.textContent = incoming.dataset.sceneName;

      if (reducedMotion.matches || !incoming.animate) {
        outgoing.classList.remove("previous");
        return;
      }
      wipe = incoming.animate([
        {opacity:0, transform:"scale(1.045)"},
        {opacity:1, transform:"scale(1)"}
      ],{duration:900,easing:"cubic-bezier(.22,.72,.26,1)"});
      wipe.onfinish = () => { outgoing.classList.remove("previous"); };
    }

    const frames = cover.querySelector(".frames");
    frames.hidden = false;
    [...frames.children].forEach((button, index) =>
      button.addEventListener("click", () => move(index - requested)));
    controls.hidden = false;
    cover.querySelector("[data-scene-prev]").addEventListener("click", () => move(-1));
    cover.querySelector("[data-scene-next]").addEventListener("click", () => move(1));
    controls.addEventListener("keydown", event => {
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        move(event.key === "ArrowRight" ? 1 : -1);
      }
    });
    enableHorizontalSwipes(cover, move);
  }


  function setupDoorway() {
    const frame = document.querySelector(".door-photo");
    if (!frame) return;
    const button = document.querySelector("[data-door-toggle]");
    const caption = document.querySelector("[data-door-caption]");
    const entrance = frame.querySelector("picture");
    let interior;
    let inside = false;
    let busy = false;

    // Register the three planes against the 700 x 467 entrance photograph.
    function walk(opening) {
      const garden = entrance.querySelector("img");
      const w = frame.clientWidth, h = frame.clientHeight;
      const s = Math.max(w/700,h/467);
      const x = pixel => ((w-700*s)/2 + pixel*s)+"px";
      const y = pixel => ((h-467*s)/2 + pixel*s)+"px";
      const origin = x(367)+" "+y(186);
      const layer = garden.cloneNode();
      layer.loading = "eager";
      layer.alt = "";
      layer.className = "threshold";
      // Trace the four inner edges of the turquoise frame, leaving the garden behind it.
      layer.style.clipPath = "polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,"+
        [[304,72],[430,72],[427,312],[306,312],[304,72]].map(([a,b])=>x(a)+" "+y(b)).join(",")+")";
      const flowers = layer.cloneNode();
      flowers.style.clipPath = "";
      flowers.style.maskImage = "radial-gradient(ellipse "+94*s+"px "+120*s+"px at "+x(224)+" "+y(314)+",black 44%,transparent),"+
        "radial-gradient(ellipse "+94*s+"px "+140*s+"px at "+x(532)+" "+y(278)+",black 46%,transparent)";
      frame.append(layer,flowers);
      const moves = [];
      function move(el,keys) {
        moves.push(el.animate(keys,{duration:1560,direction:opening?"normal":"reverse",
          easing:"cubic-bezier(.46,.03,.22,1)",fill:"both"}));
      }
      for (const el of [layer,flowers]) {
        el.style.transformOrigin = origin;
        const near = el === flowers;
        move(el,[{transform:"scale(1)",opacity:1},
          {transform:"scale("+(near?1.65:1.56)+")",opacity:1,offset:.36},
          {transform:"scale("+(near?3.35:3)+")",opacity:near?0:1,offset:.61},
          {transform:"scale(5.2)",opacity:0,offset:.86},
          {transform:"scale(5.2)",opacity:0}]);
      }
      // Keep the garden registered to the moving aperture so the jamb
      // never appears twice. The room continues moving after the wall passes.
      entrance.style.transformOrigin = origin;
      entrance.style.clipPath = "polygon("+[[302,70],[432,70],[429,314],[304,314]].map(([a,b])=>x(a)+" "+y(b)).join(",")+")";
      move(entrance,[{transform:"scale(1)",opacity:1},
        {transform:"scale(1.56)",opacity:1,offset:.36},
        {transform:"scale(3)",opacity:0,offset:.61},
        {transform:"scale(3)",opacity:0}]);
      move(interior,[{transform:"scale(1.17) translateX(-3%)"},{transform:"scale(1.095) translateX(-1.4%)",offset:.59},
        {transform:"scale(1) translateX(0)"}]);
      return Promise.all(moves.map(m=>m.finished)).finally(()=>{
        moves.forEach(m=>m.cancel());
        entrance.style.clipPath = "";
        entrance.style.transformOrigin = "";
        layer.remove();
        flowers.remove();
      });
    }
    button.hidden = false;
    button.addEventListener("click", async () => {
      if (busy) return;
      busy = true;
      button.setAttribute("aria-busy", "true");
      try {
        if (!interior) {
          const template = frame.querySelector("template");
          template.replaceWith(template.content.cloneNode(true));
          interior = frame.querySelector("picture:last-child");
          interior.classList.add("door-interior");
          interior.hidden = true;
        }
        await interior.querySelector("img").decode();
        const opening = !inside;
        interior.hidden = false;
        if (!reducedMotion.matches && interior.animate && entrance.querySelector("img").naturalWidth) {
          frame.classList.remove("inside");
          await walk(opening);
        }
        inside = opening;
        interior.hidden = !inside;
        frame.classList.toggle("inside",inside);
        button.setAttribute("aria-expanded",String(inside));
        entrance.setAttribute("aria-hidden", String(inside));
        caption.textContent = inside ? "Inside the shared sitting room" : "The garden entrance at 906";
        button.querySelector("span").textContent = inside ? "Back to the garden" : "Step inside";
        button.querySelector(".arrow").classList.toggle("left", inside);
      } catch {
        caption.textContent = "The sitting-room photograph could not load. Please try again.";
      } finally {
        busy = false;
        button.removeAttribute("aria-busy");
      }
    });
  }

  function setupAlbum() {
    const track = document.querySelector(".album-track");
    if (!track) return;
    const cards = Array.from(track.querySelectorAll(".album-card"));
    const controls = document.querySelector(".album-controls");
    const position = controls.querySelector("[data-album-position]");
    const prev = controls.querySelector("[data-album-prev]");
    const next = controls.querySelector("[data-album-next]");
    controls.hidden = false;

    function stops() {
      const first = cards[0].getBoundingClientRect().left;
      return cards.map(card => card.getBoundingClientRect().left - first);
    }
    function advance(direction) {
      const offsets = stops();
      const farEnd = track.scrollWidth - track.clientWidth;
      const target = direction > 0
        ? offsets.find(x => x > track.scrollLeft + 5) ?? farEnd
        : offsets.reverse().find(x => x < track.scrollLeft - 5) ?? 0;
      track.scrollTo({ left: Math.min(target, farEnd), behavior: scrollMode() });
    }
    function update() {
      const bounds = track.getBoundingClientRect();
      const visible = cards.filter(card => {
        const box = card.getBoundingClientRect();
        return Math.min(box.right, bounds.right) - Math.max(box.left, bounds.left) >= box.width * .5;
      });
      const first = cards.indexOf(visible[0]) + 1;
      const last = cards.indexOf(visible.at(-1)) + 1;
      const number = n => String(n).padStart(2, "0");
      if (first > 0) position.textContent = first === last ? number(first) : number(first) + "–" + number(last);
      prev.disabled = track.scrollLeft < 3;
      next.disabled = track.scrollWidth - track.clientWidth - track.scrollLeft < 3;
    }
    prev.addEventListener("click", () => advance(-1));
    next.addEventListener("click", () => advance(1));
    track.addEventListener("keydown", event => {
      if (event.target !== track || !["ArrowRight", "ArrowLeft"].includes(event.key)) return;
      event.preventDefault();
      advance(event.key === "ArrowRight" ? 1 : -1);
    });
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();

    const dialog = document.querySelector(".lightbox");
    if (typeof dialog.showModal !== "function") return;
    const triggers = Array.from(track.querySelectorAll("[data-gallery-item]"));
    const fullPhoto = dialog.querySelector("[data-full-photo]");
    const caption = dialog.querySelector("figcaption");
    const counter = dialog.querySelector("[data-view-count]");
    const close = dialog.querySelector("[data-close]");
    let index = 0;
    let transition, drag, closing = false, request = 0, pending = 0;
    const ease = "cubic-bezier(.22,.72,.2,1)";
    const canMove = () => !reducedMotion.matches && !!fullPhoto.animate;
    const number = i => String(i+1).padStart(2,"0");
    const figure = dialog.querySelector("figure");
    fullPhoto.draggable = false;

    // Fit the actual photograph, excluding the letterbox, into the smaller
    // print's crop. Retain the original aspect ratio in both directions.
    function mount(item, reverse) {
      transition?.cancel();
      if (!canMove() || !fullPhoto.naturalWidth) return;
      const box = fullPhoto.getBoundingClientRect();
      const card = item.getBoundingClientRect();
      const x = card.left + card.width/2 - box.left - box.width/2;
      const y = card.top + card.height/2 - box.top - box.height/2;
      const fit = Math.min(box.width/fullPhoto.naturalWidth,box.height/fullPhoto.naturalHeight);
      const scale = Math.max(item.clientWidth/fullPhoto.naturalWidth,item.clientHeight/fullPhoto.naturalHeight)/fit;
      const insetX = Math.max(0,(box.width-item.clientWidth/scale)/2);
      const insetY = Math.max(0,(box.height-item.clientHeight/scale)/2);
      const angle = getComputedStyle(item).transform;
      const print = {transform:"translate("+x+"px,"+y+"px) "+(angle==="none"?"":angle)+" scale("+scale+")",
        clipPath:"inset("+insetY+"px "+insetX+"px)"};
      const screen = {transform:"none",clipPath:"inset(0px)"};
      transition = fullPhoto.animate(reverse?[screen,print]:[print,screen],
        {duration:reverse?670:780,easing:ease,fill:"both"});
      return transition.finished.catch(()=>{});
    }

    function describe(i) {
      index = pending = i;
      fullPhoto.alt = triggers[i].querySelector("img").alt;
      caption.textContent = triggers[i].dataset.caption;
      counter.textContent = number(i)+" / "+number(triggers.length-1);
    }

    async function showPhoto(step,offset = 0) {
      if (closing || !dialog.open) return;
      const id = ++request;
      const nextIndex = pending = (pending + step + triggers.length) % triggers.length;
      const nextImage = new Image();
      nextImage.src = triggers[nextIndex].href;
      try { await nextImage.decode(); } catch {
        if (id === request) {
          pending = index;
          fullPhoto.style.translate = "";
          caption.textContent = "Photograph unavailable. Please try again.";
        }
        return;
      }
      if (id !== request || closing) return;
      transition?.cancel();
      const previous = fullPhoto.cloneNode();
      fullPhoto.style.translate = "";
      previous.removeAttribute("data-full-photo");
      previous.alt = "";
      previous.className = "leaving-print";
      describe(nextIndex);
      fullPhoto.src = nextImage.src;
      if (canMove()) {
        figure.prepend(previous);
        previous.animate([{opacity:1,translate:offset+"px 0"},{opacity:0,translate:(offset-step*innerWidth*.12)+"px 0"}],
          {duration:470,easing:ease}).onfinish=()=>previous.remove();
        transition = fullPhoto.animate([
          {opacity:0,transform:"translateX("+step*14+"%) scale(1.03)"},
          {opacity:1,transform:"none"}
        ],{duration:680,easing:ease});
      }
    }

    triggers.forEach((link, i) => {
      link.setAttribute("aria-haspopup", "dialog");
      link.addEventListener("click", async event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const id = ++request;
        describe(i);
        fullPhoto.src = link.href;
        try {await fullPhoto.decode();} catch {
          if (id !== request) return;
          fullPhoto.src = link.querySelector("img").currentSrc;
        }
        if (id !== request || dialog.open) return;
        document.body.classList.add("modal-open");
        dialog.showModal();
        dialog.classList.add("displaying");
        mount(link,false);
        close.focus({preventScroll:true});
      });
    });

    async function dismiss() {
      if (closing || !dialog.open) return;
      closing = true;
      request++;
      drag = null;
      fullPhoto.style.translate = "";
      const item = triggers[index];
      const card = item.getBoundingClientRect();
      if (card.left < 0 || card.right > innerWidth) {
        track.scrollTo({left:stops()[index],behavior:"instant"});
        // Let the strip recalculate the new mount angle before the return.
        if (canMove()) await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      }
      dialog.classList.remove("displaying");
      figure.querySelectorAll(".leaving-print").forEach(el=>el.remove());
      await mount(item,true);
      dialog.close();
      transition?.cancel();
      document.body.classList.remove("modal-open");
      closing = false;
      item.focus({preventScroll:true});
    }
    close.addEventListener("click",dismiss);
    dialog.addEventListener("cancel",event=>{event.preventDefault();dismiss();});
    dialog.querySelector("[data-view-prev]").addEventListener("click", () => showPhoto(-1));
    dialog.querySelector("[data-view-next]").addEventListener("click", () => showPhoto(1));
    dialog.addEventListener("keydown", event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        showPhoto(event.key === "ArrowRight" ? 1 : -1);
      }
    });
    figure.addEventListener("pointerdown", e=>{
      if (!e.isPrimary || e.button || closing) return;
      transition?.cancel();
      drag = {x:e.clientX, id:e.pointerId};
      figure.setPointerCapture(e.pointerId);
    });
    figure.addEventListener("pointermove", e=>{
      if (drag?.id === e.pointerId && canMove())
        fullPhoto.style.translate = (e.clientX-drag.x)*.7+"px 0";
    });
    function release(e) {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX-drag.x;
      drag = null;
      if (e.type==="pointerup" && Math.abs(dx)>Math.min(64,innerWidth*.12)) {
        showPhoto(dx<0?1:-1,dx*.7);
        return;
      }
      fullPhoto.style.translate = "";
      if (canMove()) fullPhoto.animate([{translate:dx*.7+"px 0"},{translate:"0 0"}],{duration:240,easing:ease});

    }
    figure.addEventListener("pointerup",release);
    figure.addEventListener("pointercancel",release);
  }

  function setupPhotoReveals() {
    if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (reducedMotion.matches) continue;
        const el = entry.target;
        const bedroom = !!el.closest(".bedroom-pair");
        const late = el.matches(".dining-detail") || (bedroom && el.closest("figure").previousElementSibling);
        el.animate([
          {opacity:.32,clipPath:bedroom ? "inset(0 21% 0 0)" : "inset(5% 0 5% 0)",translate:bedroom ? "-3% 0":"0 10px"},
          {opacity:1,clipPath:"inset(0)",translate:"0 0"}
        ],{duration:980,delay:late?140:0,fill:"backwards",easing:"cubic-bezier(.22,.75,.25,1)"});
      }
    }, { threshold: .12 });
    document.querySelectorAll("[data-reveal],.reserve-photo,.story-hero,.lead-image,.policy-spread figure").forEach(el => observer.observe(el));
  }

  function setupScrollEffects(cover) {
    const dock = document.querySelector(".mobile-dock");
    const reserve = document.getElementById("reservations");
    const story = document.querySelector(".story-body");
    const rail = document.querySelector(".story-rail");
    if (!cover && !story) return;
    const sections = story ? Array.from(story.querySelectorAll("section[id]")) : [];
    const sectionLinks = rail ? Array.from(rail.querySelectorAll("nav a")) : [];
    const small = window.matchMedia("(max-width: 699px)");
    let scheduled = false;

    function update() {
      scheduled = false;
      if (cover) {
        const box = cover.getBoundingClientRect();
        const drift = !small.matches && !reducedMotion.matches ? Math.min(21, Math.max(0, -box.top * .065)) : 0;
        cover.style.setProperty("--drift", drift + "px");
        const cta = reserve.querySelector(".button");
        const visible = small.matches && box.bottom <= 1 &&
          cta.getBoundingClientRect().top > innerHeight-50 && reserve.querySelector(".reserve-copy").getBoundingClientRect().top > 90;
        dock.hidden = !small.matches;
        dock.inert = !visible;
        dock.classList.toggle("in-view",visible);
      }
      if (story) {
        const box = story.getBoundingClientRect();
        const top = small.matches ? 82 : 120;
        const progress = Math.max(0,Math.min(1,(top - box.top) / Math.max(1, box.height - window.innerHeight + top)));
        document.documentElement.style.setProperty("--progress", String(progress));
        const current = sections.filter(s => s.getBoundingClientRect().top <= top + 20).at(-1) ?? sections[0];
        for (const link of sectionLinks) {
          if (link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        }
      }
    }
    function schedule() {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(update);
    }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pageshow", schedule);
    reducedMotion.addEventListener("change", schedule);
    update();
  }

  function setupLocalTime() {
    const clock = document.querySelector("[data-local-time]");
    if (!clock) return;
    const format = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit" });
    function update() { clock.textContent = format.format(new Date()); }
    update();
    clock.parentElement.hidden = false;
    window.setInterval(update, 60000);
  }

  function setupAnswers() {
    // Keep native details semantics and exclusive groups. Animate the old
    // and new heights together, including rapid changes of mind.
    for (const list of document.querySelectorAll(".accordion-list")) {
      list.addEventListener("click",event=>{
        const summary = event.target.closest("summary");
        if (!summary || reducedMotion.matches || !summary.animate) return;
        event.preventDefault();
        const row = summary.parentNode;
        const current = list.querySelector("details[open]");
        const changes = new Set([row,current].filter(Boolean));
        const heights = new Map();
        for (const item of changes) {
          heights.set(item,item.getBoundingClientRect().height);
          item.motion?.cancel();
          item.querySelector(".closing-answer")?.remove();
        }
        if (current) {
          const copy = current.querySelector(".accordion-answer").cloneNode(true);
          copy.setAttribute("aria-hidden","true");
          copy.classList.add("closing-answer");
          current.querySelector("summary").append(copy);
          current.open = false;
        }
        row.open = current !== row;
        for (const item of changes) {
          const target = item.offsetHeight;
          const copy = item.querySelector(".closing-answer");
          item.motion = item.animate([{height:heights.get(item)+"px"},{height:target+"px"}],
            {duration:410,easing:"cubic-bezier(.22,.68,.22,1)"});
          item.motion.onfinish=()=>copy?.remove();
        }
      });
    }
  }

  const cover = document.querySelector(".cover");
  setupAnswers();
  setupMenu();
  if (cover) setupCover(cover);
  setupDoorway();
  setupAlbum();
  setupPhotoReveals();
  setupScrollEffects(cover);
  setupLocalTime();
})();

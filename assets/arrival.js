"use strict";
(() => {
  const player = document.getElementById("arrival");
  if (!player.showModal || !player.animate) return;
  const root = document.documentElement;
  const strip = player.querySelector(".rushes");
  const film = strip.querySelector("video");
  const less = matchMedia("(prefers-reduced-motion: reduce)");
  const isHome = () => ["", "#top", "#page-top"].includes(location.hash);
  let current;

  function finish(focus = false) {
    if (!current) return;
    const run = current;
    current = null;
    film.onended = null;
    run.timers.forEach(clearTimeout);
    run.animations.forEach(animation => animation.cancel());
    film.pause();
    player.close();
    player.classList.remove("rolling");
    root.classList.remove("arriving", "showing-villa");
    if (focus) document.getElementById("cover-title")?.focus({preventScroll:true});
  }

  function later(run,ms,fn) {
    run.timers.push(setTimeout(() => { if (current === run) fn(); }, ms));
  }

  // The four shots and their dissolves are one edit. The real homepage is the fifth shot.
  function roll(run) {
    if (current !== run || run.started) return;
    if (document.readyState==="loading" && !document.querySelector(".cover-shade")) {
      document.addEventListener("DOMContentLoaded",()=>roll(run),{once:true});
      return;
    }
    run.started = true;
    player.classList.add("rolling");
    const fade = (selector, delay, duration) => {
      const animation = player.querySelector(selector).animate([{opacity:1},{opacity:0}], {
        delay, duration, easing:"cubic-bezier(.42,0,.28,1)", fill:"forwards"
      });
      run.animations.push(animation);
      return animation;
    };
    fade(".title-card",2760,580);
    fade(".film-trace",3040,350);
    fade(".skip-film",3160,420);
    // The film and cover share a frame. Bring up the lettering while the film's
    // tint is still dissolving, then release the dialog before the fades finish.
    function revealCover() {
      if (current !== run || run.revealing) return;
      run.revealing = true;
      film.pause();
      if (less.matches) return finish();
      root.classList.add("showing-villa");
      const enter = (selector, delay, duration) => {
        const animation = document.querySelector(selector).animate([{opacity:0},{opacity:1}], {
          delay, duration, easing:"cubic-bezier(.37,0,.24,1)", fill:"backwards"
        });
        run.animations.push(animation);
        return animation;
      };
      enter(".cover-place",0,1120);
      enter(".cover h1 .type-line:first-child > span",80,1280);
      enter(".cover h1 .type-line:last-child > span",200,1280);
      enter(".home-page .masthead",220,1300);
      enter(".cover-intro",420,1150);
      enter(".cover-actions",560,1120);
      const controls = enter(".scene-rail",680,1100);
      fade(".rushes",0,780).onfinish = () => {
        if (current === run) player.close();
      };
      controls.onfinish = () => { if (current === run) finish(); };
    }
    film.onended = revealCover;
    // Also release the page if playback was blocked or stalled.
    later(run,film.paused ? 3360 : 3950,revealCover);
  }

  function play() {
    if (current && !player.open) finish();
    if (current) return;
    if (location.hash) history.replaceState(null,"","#top");
    window.scrollTo({top:0,behavior:"instant"});
    const run = current = {timers:[], animations:[]};
    root.classList.add("arriving");
    player.showModal();
    document.querySelector(".frames button")?.click();
    document.querySelector(".cover")?.classList.add("from-film");
    const crop = matchMedia("(max-aspect-ratio: 4/5)").matches ? "portrait" : "wide";
    const base = "assets/films/arrival-" + crop;
    if (film.dataset.crop !== crop) {
      film.dataset.crop = crop;
      film.poster = base + ".webp";
      film.src = base + ".mp4";
    } else {
      film.currentTime = 0;
    }
    film.muted = true;
    // If playback is disallowed, dissolve from the matching opening still.
    film.play().then(() => roll(run),()=>roll(run));
    later(run,700,() => roll(run));
    later(run,7000,() => finish());
  }

  // Preserve the page width through the dissolve, including on systems with scrollbars.
  player.addEventListener("wheel", event => {
    if (!event.ctrlKey) event.preventDefault();
  }, {passive:false});
  window.addEventListener("scroll", () => {
    if (current && player.open && window.scrollY && isHome())
      window.scrollTo({top:0,behavior:"instant"});
  }, {passive:true});
  player.querySelector("button").onclick = () => finish(true);
  player.oncancel = event => {event.preventDefault(); finish(true);};
  addEventListener("pagehide", () => finish());
  addEventListener("hashchange", () => finish());
  document.addEventListener("visibilitychange", () => { if (document.hidden) finish(); });
  less.addEventListener("change", () => { if (less.matches) finish(); });
  document.addEventListener("DOMContentLoaded", () => {
    if (current) document.querySelector(".cover").classList.add("from-film");
    document.querySelectorAll("[data-replay-arrival]").forEach(replay => {
      replay.hidden = false;
      replay.onclick = play;
    });
  });
  function openHome() {
    if (document.hidden) return;
    document.removeEventListener("visibilitychange",openHome);
    const navigation = performance.getEntriesByType("navigation")[0];
    if (navigation?.type === "back_forward" || (location.hash && navigation?.type !== "reload")) return;
    if (isHome() && !less.matches && !navigator.connection?.saveData) play();
  }
  document.addEventListener("visibilitychange",openHome);
  openHome();
})();

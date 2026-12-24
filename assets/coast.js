"use strict";

(() => {
  function prepareFilm(figure) {
    const video = figure.querySelector("video");
    const play = figure.querySelector(".film-play");
    const label = play.querySelector("[data-film-label]");
    const fallback = figure.querySelector(".film-fallback");
    if (!video.canPlayType("video/mp4")) {
      fallback.hidden = false;
      return;
    }
    const accessibleTitle = video.getAttribute("aria-label").split(",")[0];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const wide = matchMedia("(min-width: 700px)");
    let previewAvailable = figure.hasAttribute("data-in-view-film");
    let automatic = false;
    video.controls = false;
    play.hidden = false;

    async function start(asPreview) {
      previewAvailable = false;
      automatic = asPreview;
      const hadFocus = !asPreview && document.activeElement === play;
      fallback.hidden = true;
      try {
        video.muted = true;
        if (video.error) video.load();
        if (video.ended) video.currentTime = 0;
        await video.play();
        if (hadFocus && !video.paused) video.focus({preventScroll:true});
      } catch (error) {
        if (error.name === "NotAllowedError" && asPreview) {
          video.controls = false;
          play.hidden = false;
        } else if (error.name !== "AbortError") unavailable();
      }
    }
    function unavailable() {
      video.controls = true;
      play.hidden = true;
      fallback.hidden = false;
    }
    play.addEventListener("click", () => start(false));
    figure.addEventListener("film-request", () => start(false));
    video.addEventListener("pointerdown", () => { automatic = false; });
    video.addEventListener("keydown", () => { automatic = false; });
    video.addEventListener("play", () => {
      video.controls = true;
      play.hidden = true;
      fallback.hidden = true;
    });
    video.addEventListener("ended", () => {
      const wasFocused = document.activeElement === video;
      video.controls = false;
      label.textContent = "Replay film";
      play.setAttribute("aria-label", "Replay " + accessibleTitle);
      play.hidden = false;
      if (wasFocused) play.focus({preventScroll:true});
    });
    video.addEventListener("error", unavailable);
    const sources = Array.from(video.querySelectorAll("source"));
    sources.at(-1)?.addEventListener("error", unavailable);
    document.addEventListener("visibilitychange", () => { if (document.hidden) video.pause(); });
    window.addEventListener("pagehide", () => video.pause());
    reduced.addEventListener("change", () => { if (automatic && reduced.matches) video.pause(); });
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        const entry = entries[0];
        if (!entry.isIntersecting && !document.fullscreenElement && !video.webkitDisplayingFullscreen && document.pictureInPictureElement !== video) {
          video.pause();
        } else if (previewAvailable && entry.intersectionRatio >= .65 && wide.matches && !reduced.matches && !navigator.connection?.saveData && !document.hidden) {
          start(true);
        }
      }, {threshold:[0,.65]});
      observer.observe(video);
    }
  }

  document.querySelectorAll(".villa-film").forEach(prepareFilm);
})();

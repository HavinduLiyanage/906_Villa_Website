"use strict";
(() => {
  const groups = [...document.querySelectorAll(".course")];
  const links = [...document.querySelectorAll(".category-index > a")];
  const compact = document.querySelector(".compact-index");
  const picker = compact.querySelector("select");
  const download = compact.querySelector("a");
  const editions = document.querySelectorAll(".editions a");
  compact.hidden = false;

  // The desktop contents and the narrow-screen picker share the same anchors.
  picker.addEventListener("change", () => {
    const selected = picker.value;
    links.find(a => a.hash === "#"+selected)?.click();
  });
  let frame = 0, active = -1;
  function follow() {
    frame = 0;
    const top = Math.max(130,compact.getBoundingClientRect().bottom + 65);
    const i = Math.max(0,groups.findLastIndex(group => group.getBoundingClientRect().top <= top));
    if (i === active) return;
    active = i;
    links.forEach((a,n) => {
      if (n===i) a.setAttribute("aria-current","location");
      else a.removeAttribute("aria-current");
    });
    picker.value = groups[i].id;
    const source = editions[groups[i].matches("#beverages, #beverages ~ section") ? 1 : 0];
    download.href = source.href;
    download.download = source.download;
    download.firstChild.textContent = source.firstChild.textContent;
  }
  function queue() { if (!frame) frame = requestAnimationFrame(follow); }
  addEventListener("scroll",queue,{passive:true});
  addEventListener("resize",queue);
  addEventListener("pageshow",queue);
  follow();
})();

/* For the plain guide pages in howto/guide: copy buttons, bigger photos and checklists (shared with How To). */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s), KEY = "gf-howto";
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } };
  function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("on"); setTimeout(() => e.classList.remove("on"), 1800); }
  document.addEventListener("click", e => {
    const b = e.target.closest(".copy"), z = e.target.closest(".zoom");
    if (b && navigator.clipboard) navigator.clipboard.writeText(b.closest("figure").querySelector("pre").textContent)
      .then(() => { b.textContent = "Copied"; toast("Code copied"); setTimeout(() => b.textContent = "Copy", 1500); }, () => toast("Copy did not work. Select the code and copy it."));
    if (z) {
      const d = document.createElement("dialog"), i = $("img", z).cloneNode(); d.className = "big";
      i.src = i.dataset.full; i.removeAttribute("style"); i.removeAttribute("width"); i.removeAttribute("height");
      const p = document.createElement("p"), c = document.createElement("button"); p.innerHTML = $("figcaption", z.closest("figure")).innerHTML;
      c.type = "button"; c.className = "btn"; c.textContent = "Close"; d.append(i, p, c); document.body.append(d);
      d.onclick = x => { if (x.target === d || x.target === c) d.close(); }; d.onclose = () => d.remove(); d.showModal();
    }
  });
  const done = read().checks || {};
  document.querySelectorAll("[data-check]").forEach(c => {
    c.checked = !!done[c.dataset.check];
    c.onchange = () => { const m = read(); m.checks = m.checks || {}; if (c.checked) m.checks[c.dataset.check] = 1; else delete m.checks[c.dataset.check]; try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} };
  });
})();

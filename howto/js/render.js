/* Turns the guide text files into pages. */
(function () {
  "use strict";

  /* ---------- photos: who made them is in content/pics.js ---------- */
  const FROM = { own: "G-Force #19013", gm0: "Game Manual 0", ftc: "FIRST Tech Challenge docs", dash: "FTC Dashboard", pv: "Pedro Visualizer" };
  function credit(p) {
    const s = p[1] === "own" ? FROM.own : `<a href="img/CREDITS.txt">${FROM[p[1]]}</a>`;
    return p[1] === "gm0" && p[0] ? `Team ${p[0].replace(/&/g, "&amp;")}, from ${s}` : p[1] === "pv" ? `Field from ${s}, path drawn by us` : `Photo: ${s}`;
  }
  function photo(n, cap, small) {
    const p = (window.HOWTO_IMG || {})[n]; if (!p) return "";
    const c = esc(cap || p[2]), eager = small === 2;
    return `<figure class="fig photo"><button type="button" class="zoom" aria-label="Make the photo bigger: ${c}"><img src="img/${small === 1 ? "t/" : ""}${n}.jpg" data-full="img/${n}.jpg" alt="${c}" width="${p[3]}" height="${p[4]}" style="--w:${p[3]}px;--h:${(460 * p[3] / p[4]).toFixed(1)}px"${eager ? "" : ` loading="lazy"`}></button><figcaption>${cap ? inline(cap) : c} <small>${credit(p)}</small></figcaption></figure>`;
  }

  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const slug = s => s.toLowerCase().replace(/[`*]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  /* ---------- code colours ---------- */
  const JAVA = "abstract|assert|boolean|break|byte|case|catch|char|class|const|continue|default|do|double|else|enum|extends|final|finally|float|for|if|implements|import|instanceof|int|interface|long|new|package|private|protected|public|return|short|static|super|switch|synchronized|this|throw|throws|transient|try|void|volatile|while|true|false|null";
  const PY = "and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|not|or|pass|raise|return|try|while|with|yield|True|False|None";
  function paint(code, lang) {
    if (!/^(java|python|groovy|bash|yaml|json)$/.test(lang)) return esc(code);
    const hash = lang !== "java" && lang !== "groovy" && lang !== "json";
    const kw = new Set((lang === "python" ? PY : lang === "java" || lang === "groovy" ? JAVA : "true|false|null").split("|"));
    const re = new RegExp((hash ? "(#[^\\n]*)" : "(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)") +
      "|(\"(?:\\\\.|[^\"\\\\\\n])*\"|'(?:\\\\.|[^'\\\\\\n])*')|(@[A-Za-z]+)|\\b(\\d[\\d_.]*[fFdDL]?)\\b|([A-Za-z_]\\w*)", "g");
    let out = "", at = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(at, m.index));
      const t = esc(m[0]);
      out += m[1] ? `<i class="c">${t}</i>` : m[2] ? `<i class="s">${t}</i>` : m[3] ? `<i class="a">${t}</i>` :
        m[4] ? `<i class="n">${t}</i>` : kw.has(m[0]) ? `<i class="k">${t}</i>` : /^[A-Z]/.test(m[0]) && lang !== "bash" ? `<i class="t">${t}</i>` : t;
      at = re.lastIndex;
    }
    return out + esc(code.slice(at));
  }

  function inline(s) {
    const keep = [];
    s = s.replace(/`([^`]+)`/g, (_, c) => { keep.push(`<code>${esc(c)}</code>`); return "\u0001" + (keep.length - 1) + "\u0001"; });
    s = esc(s)
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) =>
        /^https?:/.test(u) ? `<a href="${u}" target="_blank" rel="noopener">${t}</a>` : `<a href="${u}">${t}</a>`);
    return s.replace(/\u0001(\d+)\u0001/g, (_, i) => keep[i]);
  }

  /* "A -> B -> C" boxes. A box may hold "Title: small text". */
  function flow(src) {
    return src.trim().split("\n").map(line => `<ol class="flow">` + line.split("->").map(x => {
      const i = x.indexOf(":"), a = (i < 0 ? x : x.slice(0, i)).trim(), b = i < 0 ? "" : x.slice(i + 1).trim();
      return `<li><b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ""}</li>`;
    }).join("") + `</ol>`).join("");
  }

  const LABEL = {
    java: ["Java", "Compiles with FTC SDK 12.0. Not run on a robot."],
    rr: ["Java", "Compiles with Road Runner 1.0 and its quickstart. Not run on a robot."],
    pedro: ["Java", "Compiles with Pedro Pathing 3.0.2. Not run on a robot."],
    frag: ["Java", "A piece of a program. Put it inside your OpMode."],
    old: ["Java", "Road Runner 0.5.x only. Will not compile with 1.0. Example, not tested by us."],
    plain: ["Java", "Example. Not tested by us."],
    pseudo: ["Pseudocode", "Shows the idea. It is not real code."],
    laptop: ["Python", "Runs on a laptop, not on the robot."],
    ll: ["Python", "Runs on the Limelight as a SnapScript. Not tested on a camera."]
  };
  function codeBlock(info, body) {
    const p = info.trim().split(/\s+/), lang = p[0] || "text";
    if (lang === "flow") return flow(body);
    const kind = p.find((x, i) => i && LABEL[x]) || (lang === "java" ? "java" : lang === "pseudo" ? "pseudo" : "");
    const file = (p.find(x => x.startsWith("file=")) || "").slice(5);
    const need = (p.find(x => x.startsWith("with=")) || "").slice(5).split(",").filter(Boolean);
    const lab = LABEL[kind] || [{ bash: "Terminal", groovy: "Gradle", yaml: "YAML", json: "JSON", python: "Python" }[lang] || "Text", ""];
    return `<figure class="code"><figcaption><span><b>${esc(file || lab[0])}</b>${lab[1] ? `<small>${lab[1]}</small>` : ""}</span>` +
      (lang === "pseudo" ? "" : `<button type="button" class="copy">Copy</button>`) +
      `</figcaption><pre tabindex="0"><code>${paint(body, lang)}</code></pre>${need.length ? `<p class="need">Also needs: ${need.map(n => `<a href="#code/${n}">${n}</a>`).join(", ")}</p>` : ""}</figure>`;
  }

  /* ---------- the little text format (a small part of Markdown) ---------- */
  function md(src, opt) {
    opt = opt || {};
    const L = src.replace(/\r/g, "").split("\n"), out = [], heads = [];
    const used = {};
    let i = 0, checks = 0;
    const special = /^(#{2,4} |```|\||[-*] |\d+\. |!?> |\{\{)/;
    while (i < L.length) {
      const l = L[i];
      if (!l.trim()) { i++; continue; }
      let m;
      if ((m = l.match(/^```(.*)$/))) {
        const b = []; i++;
        while (i < L.length && !/^```\s*$/.test(L[i])) b.push(L[i++]);
        i++; out.push(codeBlock(m[1], b.join("\n"))); continue;
      }
      if ((m = l.match(/^(#{2,4}) (.+)$/))) {
        let id = slug(m[2]); if (used[id]) id += "-" + (++used[id]); else used[id] = 1;
        const n = m[1].length; heads.push({ id, text: m[2].replace(/[`*]/g, ""), n });
        out.push(`<h${n} id="h-${id}">${inline(m[2])}</h${n}>`); i++; continue;
      }
      if ((m = l.match(/^\{\{(\w+):([\w,-]+)(?:\|(.+))?\}\}\s*$/))) {
        if (m[1] === "img") { out.push(photo(m[2], m[3])); i++; continue; }
        if (m[1] === "gallery") { const n = m[2].split(","); out.push(`<div class="gal n${Math.min(n.length, 3)}">${n.map(x => photo(x.trim(), "", 1)).join("")}</div>`); i++; continue; }
        out.push(m[1] === "tool" ? `<div class="tool-slot" data-tool="${m[2]}"></div>` : (window.HOWTO_FIGS && HOWTO_FIGS[m[2]] || "")); i++; continue;
      }
      if (l[0] === "|") {
        const r = []; while (i < L.length && L[i][0] === "|") r.push(L[i++].replace(/^\||\|\s*$/g, "").split(/\|(?=(?:[^`]*`[^`]*`)*[^`]*$)/).map(x => x.trim()));
        const hd = r[1] && r[1].every(x => /^:?-+:?$/.test(x)) ? r.shift() : null; if (hd) r.shift();
        out.push(`<div class="tw" tabindex="0"><table>${hd ? `<thead><tr>${hd.map(x => `<th scope="col">${inline(x)}</th>`).join("")}</tr></thead>` : ""}<tbody>${r.map(x => `<tr>${x.map(y => `<td>${inline(y)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
        continue;
      }
      if ((m = l.match(/^(!?)> /))) {
        const w = m[1], b = []; while (i < L.length && /^!?> ?/.test(L[i])) b.push(L[i++].replace(/^!?> ?/, ""));
        out.push(`<aside class="${w ? "warn" : "tip"}"><p>${inline(b.join(" "))}</p></aside>`); continue;
      }
      if (/^[-*] \[ \] /.test(l)) {
        const b = []; while (i < L.length && /^[-*] \[ \] /.test(L[i])) b.push(L[i++].slice(6));
        out.push(`<ul class="check">${b.map(x => `<li><label><input type="checkbox" data-check="${opt.id || ""}:${checks++}"><span>${inline(x)}</span></label></li>`).join("")}</ul>`); continue;
      }
      if ((m = l.match(/^([-*]|\d+\.) /))) {
        const ol = /\d/.test(m[1]), first = parseInt(m[1], 10), b = [];
        while (i < L.length) {
          if (/^([-*]|\d+\.) /.test(L[i])) b.push(L[i++].replace(/^([-*]|\d+\.) /, ""));
          else if (/^ {2,}\S/.test(L[i])) b[b.length - 1] += " " + L[i++].trim();
          else break;
        }
        out.push(`<${ol ? "ol" + (first > 1 ? ` start="${first}"` : "") : "ul"}>${b.map(x => `<li>${inline(x)}</li>`).join("")}</${ol ? "ol" : "ul"}>`); continue;
      }
      const b = [L[i++]]; while (i < L.length && L[i].trim() && !special.test(L[i])) b.push(L[i++]);
      out.push(`<p>${inline(b.join(" "))}</p>`);
    }
    return { html: out.join("\n"), heads };
  }

  /* ---------- read one category file into guides ---------- */
  function parse(text, cat) {
    return text.replace(/\r/g, "").split(/^=== /m).slice(1).map(b => {
      const nl = b.indexOf("\n"), cut = b.indexOf("\n---\n");
      const a = { id: b.slice(0, nl).trim(), cat, level: "Beginner", tags: [], find: [], related: [], src: [], body: b.slice(cut + 5).trim() };
      b.slice(nl + 1, cut).split("\n").forEach(l => {
        const k = l.indexOf(":"); if (k < 0) return;
        const key = l.slice(0, k).trim(), v = l.slice(k + 1).trim();
        if (key === "tags" || key === "related") a[key] = v.split(",").map(x => x.trim()).filter(Boolean);
        else if (key === "find") a.find = v.split(";").map(x => x.trim()).filter(Boolean);
        else if (key === "src") { const p = v.split("|"); a.src.push([p[0].trim(), p[1].trim()]); }
        else a[key] = v;
      });
      a.heads = []; a.code = [];
      let fence = false, info = "", buf = [];
      a.body.split("\n").forEach(l => {
        if (/^```/.test(l)) {
          if (fence) { const f = info.match(/file=(\S+)/); if (f) a.code.push([f[1], info]); }
          info = l.slice(3); fence = !fence; return;
        }
        if (fence) return;
        const m = l.match(/^(#{2,3}) (.+)$/);
        if (m) a.heads.push({ text: m[2].replace(/[`*]/g, ""), id: slug(m[2]) });
        else buf.push(l);
      });
      a.text = buf.join(" ").replace(/[`*#|{}\[\]]/g, " ");
      a.min = Math.max(1, Math.round(a.body.split(/\s+/).length / 190));
      return a;
    });
  }
  window.HT = { esc, slug, md, inline, parse, paint, photo };
})();

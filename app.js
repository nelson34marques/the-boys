(() => {
  const C = window.CONFIG, NAMES = window.CANDIDATES, GROUPS = window.GROUPS;
  const DEMO = !C.DB_URL;
  const $ = s => document.querySelector(s);
  const cats = [];
  GROUPS.forEach((g, gi) => g.c.forEach((n, ci) => cats.push({ id: `c${gi}_${ci}`, name: n, g: gi })));

  // ---------- Base de dados (Firebase REST ou localStorage em modo demo) ----------
  const LS = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };
  async function dbGet(path) {
    if (DEMO) { const db = LS.get("tba_db") || {}; return path.split("/").reduce((o, k) => (o ? o[k] : null), db) ?? null; }
    const r = await fetch(`${C.DB_URL}/${path}.json`); if (!r.ok) throw new Error("get"); return r.json();
  }
  async function dbPut(path, val) {
    if (DEMO) {
      const db = LS.get("tba_db") || {}, ks = path.split("/"); let o = db;
      ks.slice(0, -1).forEach(k => (o = o[k] = o[k] || {}));
      if (ks[0] === "votes" && o[ks.at(-1)] !== undefined) return false;
      o[ks.at(-1)] = val; LS.set("tba_db", db); return true;
    }
    const r = await fetch(`${C.DB_URL}/${path}.json`, { method: "PUT", body: JSON.stringify(val) });
    return r.ok;
  }

  // ---------- Identidade do eleitor e votos próprios ----------
  let voter = localStorage.getItem("tba_voter");
  if (!voter) { voter = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)).replace(/-/g, ""); localStorage.setItem("tba_voter", voter); }
  const mine = LS.get("tba_mine") || {};

  // ---------- Votação ----------
  function render() {
    const app = $("#app"); app.innerHTML = "";
    GROUPS.forEach((g, gi) => {
      const sec = document.createElement("section"); sec.className = "group";
      sec.innerHTML = `<h2>${g.t}</h2>`;
      cats.filter(c => c.g === gi).forEach(c => sec.appendChild(catEl(c)));
      app.appendChild(sec);
    });
    progress();
  }
  function catEl(c) {
    const done = mine[c.id] !== undefined;
    const d = document.createElement("details"); d.className = "cat" + (done ? " done" : "");
    d.innerHTML = `<summary><span>${c.name}</span><span class="tag">${done ? "Voto registado ✓" : "Por votar"}</span></summary>
      <div class="cands ${done ? "locked" : ""}" role="radiogroup" aria-label="${c.name}"></div>`;
    const box = d.querySelector(".cands");
    NAMES.forEach((n, i) => {
      const l = document.createElement("label"); l.className = "cand" + (mine[c.id] === i ? " sel" : "");
      l.innerHTML = `<input type="radio" name="${c.id}" value="${i}" ${done ? "disabled" : ""} ${mine[c.id] === i ? "checked" : ""}><span>${n}</span>`;
      box.appendChild(l);
    });
    if (!done) {
      const w = document.createElement("div"); w.className = "confirm";
      w.innerHTML = `<button type="button" disabled>Confirmar voto</button>`;
      const btn = w.firstChild;
      box.addEventListener("change", e => { box.querySelectorAll(".cand").forEach(x => x.classList.toggle("sel", x.querySelector("input").checked)); btn.disabled = false; });
      btn.addEventListener("click", async () => {
        const sel = box.querySelector("input:checked"); if (!sel) return;
        const name = NAMES[+sel.value];
        if (!confirm(`Votar em ${name} para "${c.name}"? O voto não pode ser alterado.`)) return;
        btn.disabled = true;
        try { await dbPut(`votes/${c.id}/${voter}`, +sel.value); } catch { alert("Sem ligação. Tenta novamente."); btn.disabled = false; return; }
        mine[c.id] = +sel.value; LS.set("tba_mine", mine);
        d.replaceWith(Object.assign(catEl(c), {})); progress();
      });
      box.appendChild(w);
    }
    return d;
  }
  function progress() {
    const n = Object.keys(mine).length;
    $("#progTxt").textContent = `${n} de ${cats.length} categorias votadas`;
    $("#progBar").style.width = (n / cats.length * 100) + "%";
  }

  // ---------- Resultados ----------
  let isAdmin = false, published = false;
  async function loadResults() {
    const votes = (await dbGet("votes")) || {};
    published = (await dbGet("meta/published")) === true;
    const voters = new Set(); let html = "";
    GROUPS.forEach((g, gi) => {
      html += `<h2>${g.t}</h2>`;
      cats.filter(c => c.g === gi).forEach(c => {
        const v = votes[c.id] || {}, counts = NAMES.map(() => 0);
        Object.entries(v).forEach(([vid, i]) => { counts[i]++; voters.add(vid); });
        const total = counts.reduce((a, b) => a + b, 0), max = Math.max(...counts);
        const rows = NAMES.map((n, i) => ({ n, k: counts[i] })).sort((a, b) => b.k - a.k).filter(r => r.k > 0);
        html += `<div class="rc"><h3>${c.name} <small>(${total} votos)</small></h3>` +
          (rows.length ? rows.map(r => `<div class="rr ${r.k === max ? "top" : ""}"><span>${r.n}</span><div class="b"><i style="width:${r.k / max * 100}%"></i></div><span>${r.k}</span></div>`).join("") : `<p>Sem votos ainda.</p>`) + `</div>`;
      });
    });
    $("#resBody").innerHTML = html;
    $("#totVoters").textContent = `${voters.size} eleitores`;
    $("#pubBtn").textContent = published ? "Ocultar resultados dos eleitores" : "Publicar resultados para todos";
    $("#resBtn").hidden = !published;
  }
  async function openRes(admin) {
    isAdmin = admin;
    $("#adminTools").hidden = !admin;
    $("#resTitle").textContent = admin ? "Painel do administrador" : "Resultados finais";
    $("#resBody").innerHTML = "<p>A carregar…</p>";
    $("#resDlg").showModal();
    try { await loadResults(); } catch { $("#resBody").innerHTML = "<p class='err'>Não foi possível carregar os resultados.</p>"; }
  }

  // ---------- Admin: código verificado por hash SHA-256 ----------
  async function sha256(s) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  }
  $("#adminBtn").onclick = () => { $("#code").value = ""; $("#codeErr").hidden = true; $("#codeDlg").showModal(); $("#code").focus(); };
  $("#codeCancel").onclick = () => $("#codeDlg").close();
  $("#codeForm").addEventListener("submit", async e => {
    e.preventDefault();
    if ((await sha256($("#code").value.trim())) === C.ADMIN_HASH) { $("#codeDlg").close(); openRes(true); }
    else { $("#codeErr").hidden = false; $("#code").select(); }
  });
  $("#resClose").onclick = () => $("#resDlg").close();
  $("#refBtn").onclick = () => loadResults();
  $("#pubBtn").onclick = async () => { await dbPut("meta/published", !published); await loadResults(); };
  $("#resBtn").onclick = () => openRes(false);

  // ---------- Início ----------
  if (DEMO) $("#demo").hidden = false;
  render();
  dbGet("meta/published").then(p => { $("#resBtn").hidden = p !== true; }).catch(() => {});
})();

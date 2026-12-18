import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import { getFirestore, doc, collection, onSnapshot, runTransaction, updateDoc, writeBatch } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBF-sVpwmqhzl28uFK7pi8-F2P2uQC0dZU",
  authDomain: "the-boys2026.firebaseapp.com",
  projectId: "the-boys2026",
  storageBucket: "the-boys2026.firebasestorage.app",
  messagingSenderId: "314512229552",
  appId: "1:314512229552:web:3eb4a21132c86d05b7e775",
  measurementId: "G-6JRVRZ8ZVE"
};
const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);
const configRef = doc(db, "config", "main");
const usersCol = collection(db, "users");
const votesCol = collection(db, "votes");
const app = document.querySelector("#app");
const DRAFT = "boysAwards2026:draft:";
const categories = [
  ["Personalidade e comportamento", ["O mais engraçado do grupo", "O mais dramático", "O mais convencido", "O mais teimoso", "O mais inocente (ou finge ser)", "O mais sensato"]],
  ["WhatsApp e convivência", ["O mais desaparecido", "O que visualiza e não responde", "O mais ativo no grupo", "O rei dos áudios", "O maior criador de debates", "O que manda mais memes", "O mais provável de abandonar o grupo"]],
  ["Amor e relacionamentos", ["O mais emocionado", "O maior conquistador", "O mais solteiro por opção (supostamente)", "O mais iludido", "O que mais sofre por amor", "O maior conselheiro amoroso (mas não aplica)", "O mais provável de casar primeiro", "O mais provável de voltar para a ex", "O mais romântico", "O maior especialista em desculpas amorosas"]],
  ["Categorias cómicas", ["Prémio NPC do Ano", "Prémio Cérebro em Manutenção", "Prémio Sem Salvação", "Prémio Duas Personalidades", "Prémio CEO do Caos", "Prémio Ghost do Ano", "Prémio Vergonha Nacional", "Prémio Pinóquio de Ouro", "Prémio Maior Decepção", "Prémio Sem Noção", "Prémio Herói sem Capa", "Prémio Sem Futuro, Mas com Potencial", "Prémio Lenda da Desgraça"]],
  ["Prémios especiais", ["Revelação do Ano", "Homem do Ano", "Maior Evolução Pessoal", "Melhor Personalidade", "Lenda do Grupo", "O Homem Mais Influente do Grupo"]]
];
const categoryColors = ["#f3dc8a", "#e0a3a3", "#d4af37", "#c1121f", "#b98a4a"];
const allKeys = categories.flatMap(c => c[1].map(t => c[0] + "::" + t));
const selfKey = categories.flatMap(c => c[1].filter(t => t === "Homem do Ano").map(t => c[0] + "::" + t))[0];
const provider = new GoogleAuthProvider();

let config = { open: true, adminUid: null, published: false };
let users = {}, votes = {};
let ready = false, authChecked = false, user = null, group = 0, ballot = {}, screen = "", voteSig = "", votesAllMode = false, adminView = "panel", resultsView = false, authError = "", dataError = "";
let configReady = false, usersReady = false, votesReady = false;
let subs = [];

function esc(v) { return String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c])) }
function trophyIcon() { return `<svg class="trophy-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v3h4v2c0 3-2 5-5 5.7A5 5 0 0 1 13 16v2h4v3H7v-3h4v-2a5 5 0 0 1-3-2.3C5 13 3 11 3 8V6h4V3Zm10 5v3.2c1.7-.5 2-1.5 2-2.2V8h-2ZM5 8v1c0 .7.3 1.7 2 2.2V8H5Z"/></svg>` }
function logoutIcon() { return `<svg class="button-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5H5v14h5v2H3V3h7v2Zm5.2 3.2L18 12l-2.8 3.8-1.4-1.2L15 13H9v-2h6l-1.2-1.6 1.4-1.2Z"/></svg>` }
function googleIcon() { return `<svg class="google-icon" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>` }
function header() {
  const chip = user ? `<span class="user-chip">${user.photo ? `<img src="${esc(user.photo)}" alt="">` : `<span class="avatar-fallback">${esc((user.name || "?").charAt(0).toUpperCase())}</span>`}<span class="user-name">${esc(user.name)}</span></span>` : "";
  return `<header class="header"><div class="logo"><span class="logo-mark">${trophyIcon()}</span><span>THE BOYS<small>AWARDS 2026</small></span></div><div class="header-user">${chip}<button class="btn logout-button" id="logout">${logoutIcon()}<span>Sair</span></button></div></header>`;
}
function bindLogout() {
  const b = document.querySelector("#logout");
  if (b) b.onclick = () => { saveDraft(); signOut(auth).catch(() => { }) };
}

function normalizeConfig(d) { d = d || {}; return { open: d.open !== false, adminUid: d.adminUid || null, published: d.published === true } }
function isAdmin() { return !!(user && config.adminUid && config.adminUid === user.uid) }
function voters() {
  return Object.entries(users)
    .filter(([, u]) => u && u.name)
    .map(([uid, u]) => ({ uid, name: u.name }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt"));
}
function loadDraft(uid) {
  try {
    const raw = JSON.parse(localStorage.getItem(DRAFT + uid) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch (e) { return {} }
}
function saveDraft() {
  if (!user) return;
  try { localStorage.setItem(DRAFT + user.uid, JSON.stringify(ballot)) } catch (e) { }
}
function clearDraft() {
  if (!user) return;
  try { localStorage.removeItem(DRAFT + user.uid) } catch (e) { }
}
function authMessage(err) {
  const code = (err && err.code) || "";
  if (code === "auth/unauthorized-domain") return "Este domínio não está autorizado no Firebase. Adiciona-o em Authentication → Settings → Authorized domains.";
  if (code === "auth/operation-not-allowed") return "O login com Google não está ativado no Firebase.";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return "Login cancelado.";
  if (code === "auth/network-request-failed") return "Sem ligação à internet.";
  return "Não foi possível entrar: " + ((err && err.message) || code || "erro desconhecido");
}

async function googleSignIn() {
  authError = "";
  try {
    await signInWithPopup(auth, provider);
  } catch (err) {
    if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment"].includes(err.code)) {
      try { await signInWithRedirect(auth, provider) }
      catch (e2) { authError = authMessage(e2); screen = ""; render() }
    } else {
      authError = authMessage(err); screen = ""; render();
    }
  }
}

async function ensureProfile(guser) {
  try {
    await runTransaction(db, async tx => {
      const cfgSnap = await tx.get(configRef);
      const userRef = doc(db, "users", guser.uid);
      const userSnap = await tx.get(userRef);
      if (!cfgSnap.exists()) {
        tx.set(configRef, { open: true, adminUid: guser.uid, published: false });
      } else {
        const data = cfgSnap.data() || {};
        if (!Object.prototype.hasOwnProperty.call(data, "adminUid")) tx.update(configRef, { adminUid: guser.uid });
      }
      if (!userSnap.exists()) {
        tx.set(userRef, { name: (guser.displayName || "Sem nome").slice(0, 60), photo: guser.photoURL || "" });
      }
    });
  } catch (err) {
    dataError = "Não foi possível preparar o teu perfil: " + ((err && err.message) || "erro no servidor");
    render();
  }
}

function cleanupSubs() { subs.forEach(u => u()); subs = [] }
function onDataError(err) {
  dataError = "Sem acesso à base de dados: " + ((err && err.message) || "permissão negada");
  render();
}
function subscribeData() {
  cleanupSubs();
  ready = false;
  configReady = usersReady = votesReady = false;
  const check = () => { if (configReady && usersReady && votesReady) { ready = true; render() } };
  subs.push(onSnapshot(configRef, s => {
    config = normalizeConfig(s.data());
    configReady = true;
    if ((isAdmin() || config.published) !== votesAllMode) { votesAllMode = isAdmin() || config.published; subscribeData(); return }
    check();
  }, onDataError));
  subs.push(onSnapshot(usersCol, s => {
    users = {};
    s.forEach(d => { users[d.id] = d.data() || {} });
    usersReady = true; check();
  }, onDataError));
  if (isAdmin() || config.published) {
    subs.push(onSnapshot(votesCol, s => {
      votes = {};
      s.forEach(d => { const b = (d.data() || {}).ballot; if (b && typeof b === "object") votes[d.id] = b });
      votesReady = true; check();
    }, onDataError));
  } else {
    votes = {};
    subs.push(onSnapshot(doc(db, "votes", user.uid), s => {
      votes = {};
      const b = s.exists() ? (s.data() || {}).ballot : null;
      if (b && typeof b === "object") votes[user.uid] = b;
      votesReady = true; check();
    }, onDataError));
  }
}

function render() {
  if (!authChecked) {
    app.innerHTML = `<section class="authbox"><div class="auth-mark">${trophyIcon()}</div><h1>THE BOYS AWARDS 2026</h1><p style="text-align:center;color:var(--muted)">A ligar...</p></section>`;
    return;
  }
  if (!user) {
    if (screen !== "auth") { screen = "auth"; renderAuth(); }
    return;
  }
  if (!ready) {
    app.innerHTML = `${header()}<div class="shell"><div class="hero"><h1>THE BOYS AWARDS 2026</h1><p>A carregar os dados...</p></div></div>`;
    bindLogout(); return;
  }
  if (dataError) {
    app.innerHTML = `${header()}<div class="shell"><div class="card"><p class="error" style="text-align:center">${esc(dataError)}</p></div></div>`;
    bindLogout(); return;
  }
  if (isAdmin() && adminView === "panel") { screen = "results"; renderResults(false); return; }
  if (config.published && resultsView) { screen = "results"; renderResults(true); return; }
  const sig = JSON.stringify([config.open, config.published, voters().map(p => p.uid + ":" + p.name), user.uid, !!votes[user.uid], isAdmin()]);
  if (screen !== "vote" || sig !== voteSig) { screen = "vote"; voteSig = sig; renderVote(); }
}

function renderAuth() {
  app.innerHTML = `<section class="authshell"><aside class="authinfo"><div class="brandline"><span class="logo-mark">${trophyIcon()}</span><span>THE BOYS<small>AWARDS 2026</small></span></div><h1>Os prémios mais <em>duvidosos</em> do grupo.</h1><p class="authlead">36 categorias para decidir quem é o mais dramático, o mais desaparecido e quem leva o troféu de Lenda da Desgraça.</p><ul class="authpoints"><li><span>01</span><div><strong>5 categorias</strong><small>36 prémios para distribuir</small></div></li><li><span>02</span><div><strong>Voto secreto</strong><small>Só o painel do admin vê os resultados</small></div></li><li><span>03</span><div><strong>Em tempo real</strong><small>Tudo sincronizado entre os amigos</small></div></li></ul><p class="authfoot">Edição 2026 · Feito para o grupo · Sem drama (mentira)</p></aside><div class="authpanel"><div class="authcard"><div class="auth-mark">${trophyIcon()}</div><h2>Entrar</h2><p class="authsub">Usa a tua conta Google. Se ainda não tens perfil, ele é criado automaticamente no primeiro acesso.</p><button class="btn google" id="google">${googleIcon()}<span>Continuar com Google</span></button><div class="error" id="error">${esc(authError)}</div><p class="authlegal">Uma conta por pessoa. Votos duplicados dão azar.</p></div></div></section>`;
  const g = document.querySelector("#google");
  g.onclick = async () => { g.disabled = true; await googleSignIn(); if (document.querySelector("#google")) document.querySelector("#google").disabled = false };
}

function renderVote() {
  if (!config.open) {
    app.innerHTML = `${header()}<div class="shell"><div class="hero"><h1>A VOTAÇÃO TERMINOU</h1></div><div class="card"><p style="text-align:center;color:var(--muted)">Os resultados são vistos no painel do administrador.</p></div></div>`;
    bindLogout(); return;
  }
  if (votes[user.uid]) {
    app.innerHTML = `${header()}<div class="shell"><div class="hero"><h1>VOTO ENVIADO</h1><p>Obrigado por participar.</p></div><div class="card" style="text-align:center;padding:60px 20px"><h2 style="color:var(--gold2)">A tua votação está guardada.</h2>${isAdmin() ? '<button class="btn" id="panel" style="margin-top:18px">Voltar ao painel</button>' : ""}</div></div>`;
    bindLogout();
    const p = document.querySelector("#panel");
    if (p) p.onclick = () => { adminView = "panel"; screen = ""; render() };
    return;
  }
  if (selfKey && ballot[selfKey] === user.uid) { delete ballot[selfKey]; saveDraft() }
  const people = voters();
  const valid = new Set(people.map(p => p.uid));
  const total = allKeys.length;
  const answered = allKeys.filter(k => valid.has(ballot[k])).length;
  const cat = categories[group];
  app.innerHTML = `${header()}<div class="shell"><div class="hero"><h1>THE BOYS AWARDS 2026</h1><p>Escolhe uma pessoa por categoria.</p><div class="progress"><span>${answered} de ${total} prémios escolhidos</span><div class="bar"><i style="width:${Math.round(answered / total * 100)}%"></i></div></div>${config.published ? '<button class="btn" id="viewresults" style="margin-top:12px">Ver resultados</button>' : ""}</div><nav class="nav">${categories.map((c, i) => `<button class="category category-${i} ${i === group ? "active" : ""} ${c[1].every(t => valid.has(ballot[c[0] + "::" + t])) ? "done" : ""}" data-group="${i}"><span class="category-number">${i + 1}</span><span>${esc(c[0])}</span></button>`).join("")}</nav><div class="card category-active category-active-${group}" style="--category-color:${categoryColors[group]}"><div class="cardhead"><h2>${esc(cat[0])}</h2><span>${answered}/${total} escolhas</span></div><div class="category-progress"><div style="width:${Math.round(answered / total * 100)}%"></div></div><div class="questions">${cat[1].map(title => { const key = cat[0] + "::" + title; return `<div class="question"><h3>${esc(title)}</h3><div class="options">${people.map(p => `<button class="option ${ballot[key] === p.uid ? "selected" : ""}" data-key="${esc(key)}" data-uid="${esc(p.uid)}" ${title === "Homem do Ano" && p.uid === user.uid ? "disabled" : ""}>${title === "Homem do Ano" && p.uid === user.uid ? "Não podes votar em ti" : esc(p.name)}</button>`).join("")}</div></div>` }).join("")}</div><div class="navbtns">${isAdmin() ? '<button class="btn" id="panel">Painel</button>' : ""}<button class="btn" id="prev" ${group === 0 ? "disabled" : ""}>Anterior</button>${group === categories.length - 1 ? '<button class="btn primary" id="send">Enviar voto</button>' : '<button class="btn primary" id="next">Seguinte</button>'}</div></div><p class="sitefoot">Porque nem todos podem ser vencedores, mas todos podem ser nomeados.</p></div>`;
  bindLogout();
  const viewResults = document.querySelector("#viewresults");
  if (viewResults) viewResults.onclick = () => { resultsView = true; screen = ""; render() };
  const panel = document.querySelector("#panel");
  if (panel) panel.onclick = () => { adminView = "panel"; screen = ""; render() };
  document.querySelectorAll(".category").forEach(b => b.onclick = () => { group = +b.dataset.group; renderVote() });
  document.querySelectorAll(".option").forEach(b => b.onclick = () => { ballot[b.dataset.key] = b.dataset.uid; saveDraft(); renderVote() });
  const prev = document.querySelector("#prev"); if (prev) prev.onclick = () => { if (group > 0) { group--; renderVote() } };
  const next = document.querySelector("#next"); if (next) next.onclick = () => { if (group < categories.length - 1) { group++; renderVote() } };
  const send = document.querySelector("#send");
  if (send) send.onclick = async () => {
    if (allKeys.some(k => !valid.has(ballot[k]))) { alert("Completa todas as categorias antes de enviar."); return }
    const clean = {};
    allKeys.forEach(k => clean[k] = ballot[k]);
    send.disabled = true;
    try {
      await runTransaction(db, async tx => {
        const cfg = await tx.get(configRef);
        if (cfg.exists() && cfg.data().open === false) throw new Error("closed");
        const voteRef = doc(db, "votes", user.uid);
        const voteSnap = await tx.get(voteRef);
        if (voteSnap.exists()) throw new Error("voted");
        tx.set(voteRef, { ballot: clean, at: Date.now() });
      });
      votes[user.uid] = clean;
      clearDraft();
      ballot = {};
      renderVote();
    } catch (err) {
      alert(err.message === "closed" ? "A votação já terminou." : err.message === "voted" ? "Já tinhas enviado o teu voto." : "Não foi possível enviar o voto. Tenta outra vez.");
    } finally {
      const b = document.querySelector("#send");
      if (b) b.disabled = false;
    }
  };
}

function renderResults(readonly) {
  const people = voters();
  const actions = readonly
    ? '<div class="adminactions"><button class="btn" id="backvote">Voltar</button></div>'
    : `<div class="adminactions">${votes[user.uid] ? "" : '<button class="btn" id="govote">Votar também</button>'}<button class="btn" id="publish">${config.published ? "Ocultar resultados" : "Publicar resultados"}</button><button class="btn" id="toggle">${config.open ? "Encerrar votação" : "Abrir votação"}</button><button class="btn danger" id="reset">Apagar votos</button></div>`;
  app.innerHTML = `${header()}<div class="shell"><div class="hero"><h1>${readonly ? "RESULTADOS FINAIS" : "PAINEL DO ADMINISTRADOR"}</h1><p>${Object.keys(votes).length} votação(ões) recebida(s)</p></div>${actions}${categories.map((cat, index) => `<section class="result-section" style="--category-color:${categoryColors[index]}"><h2>${esc(cat[0])}</h2><div class="results">${cat[1].map(title => { const key = cat[0] + "::" + title; const rows = people.map(p => ({ name: p.name, votes: Object.values(votes).filter(v => v && v[key] === p.uid).length })).sort((a, b) => b.votes - a.votes); const max = rows[0]?.votes || 0; return `<article class="resultbox"><h3>${esc(title)}</h3>${rows.map((r, i) => `<div class="row"><span class="rank">${i + 1}</span><span>${esc(r.name)}</span><span class="count">${r.votes}</span><div class="bar"><div class="fill" style="width:${max ? r.votes / max * 100 : 0}%"></div></div></div>`).join("")}</article>` }).join("")}</div></section>`).join("")}</div>`;
  bindLogout();
  if (readonly) {
    const back = document.querySelector("#backvote");
    if (back) back.onclick = () => { resultsView = false; screen = ""; render() };
    return;
  }
  const govote = document.querySelector("#govote");
  if (govote) govote.onclick = () => { adminView = "vote"; screen = ""; render() };
  document.querySelector("#publish").onclick = async () => {
    try { await updateDoc(configRef, { published: !config.published }) }
    catch (e) { alert("Não foi possível publicar os resultados.") }
  };
  document.querySelector("#toggle").onclick = async () => {
    try { await updateDoc(configRef, { open: !config.open }) }
    catch (e) { alert("Não foi possível alterar o estado da votação.") }
  };
  document.querySelector("#reset").onclick = async () => {
    if (!confirm("Apagar todas as votações?")) return;
    const ids = Object.keys(votes);
    if (!ids.length) return;
    const batch = writeBatch(db);
    ids.forEach(uid => batch.delete(doc(db, "votes", uid)));
    try { await batch.commit() }
    catch (e) { alert("Não foi possível apagar os votos.") }
  };
}

onAuthStateChanged(auth, guser => {
  authChecked = true;
  cleanupSubs();
  dataError = "";
  if (guser) {
    user = { uid: guser.uid, name: guser.displayName || "Sem nome", photo: guser.photoURL || "" };
    votesAllMode = false; adminView = "panel"; resultsView = false; group = 0; screen = ""; voteSig = ""; authError = "";
    ballot = loadDraft(user.uid);
    subscribeData();
    ensureProfile(guser);
  } else {
    user = null; group = 0; ballot = {}; screen = ""; voteSig = ""; votesAllMode = false; adminView = "panel"; resultsView = false; ready = false;
    config = { open: true, adminUid: null, published: false }; users = {}; votes = {};
    render();
  }
});

getRedirectResult(auth).catch(err => { authError = authMessage(err); screen = ""; render() });
render();

const canvas = document.getElementById("jogo");
const ctx = canvas.getContext("2d");
const telaInicio = document.getElementById("inicio");
const telaFim = document.getElementById("fim");
const botaoCasa = document.getElementById("casa");

/* ---------- Tipos de coisas que caem ---------- */
// bom: true  -> ganha pontos | bom: false -> perde uma vida
const TIPOS = [
  { id: "presente", bom: true,  pontos: 1, peso: 6 },
  { id: "estrela",  bom: true,  pontos: 5, peso: 1 },
  { id: "carvao",   bom: false, pontos: 0, peso: 2.2 },
  { id: "brocolis", bom: false, pontos: 0, peso: 1.6 },
];
const VIDAS_INICIAIS = 3;

/* ---------- Estado do jogo ---------- */
let L, A, dpr, tam;
let estado = "inicio";            // "inicio" | "jogando" | "fim"
let itens = [], textos = [], neve = [];
let pontos = 0, vidas = VIDAS_INICIAIS;
let tempoSpawn = 0, tremor = 0, pulso = 0;
let alvoX = 0;
let teclas = { esq: false, dir: false };
const saco = { x: 0, y: 0, l: 120, h: 96 };

let recorde = 0;
try { recorde = Number(localStorage.getItem("recorde-presentes")) || 0; } catch (e) {}

/* ---------- Tamanho da tela ---------- */
function ajustar() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  L = window.innerWidth;
  A = window.innerHeight;
  canvas.width = L * dpr;
  canvas.height = A * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  tam = Math.min(64, Math.max(40, L * 0.11));
  saco.l = Math.min(170, Math.max(100, L * 0.26));
  saco.h = saco.l * 0.8;
  saco.y = A - saco.h - 28;
  if (!saco.x) saco.x = L / 2;
  saco.x = Math.min(Math.max(saco.x, saco.l / 2), L - saco.l / 2);
  alvoX = saco.x;
}
window.addEventListener("resize", ajustar);
ajustar();

for (let i = 0; i < 60; i++) {
  neve.push({ x: Math.random() * L, y: Math.random() * A, r: Math.random() * 2 + 1, v: Math.random() * 30 + 20 });
}

/* ---------- Controles: dedo, mouse e setas do teclado ---------- */
function mover(e) { alvoX = e.clientX; }
canvas.addEventListener("pointermove", mover);
canvas.addEventListener("pointerdown", mover);
window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") teclas.esq = true;
  if (e.key === "ArrowRight") teclas.dir = true;
});
window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft") teclas.esq = false;
  if (e.key === "ArrowRight") teclas.dir = false;
});

/* ---------- Começar e terminar ---------- */
function comecar() {
  itens = []; textos = [];
  pontos = 0; vidas = VIDAS_INICIAIS; tempoSpawn = 0;
  estado = "jogando";
  telaInicio.classList.add("escondida");
  telaFim.classList.add("escondida");
  botaoCasa.classList.remove("escondida");
}

function irParaInicio() {
  estado = "inicio";
  itens = []; textos = [];
  telaFim.classList.add("escondida");
  botaoCasa.classList.add("escondida");
  telaInicio.classList.remove("escondida");
}

function terminar() {
  estado = "fim";
  botaoCasa.classList.add("escondida");
  if (pontos > recorde) {
    recorde = pontos;
    try { localStorage.setItem("recorde-presentes", String(recorde)); } catch (e) {}
  }
  document.getElementById("placar").textContent = pontos;
  document.getElementById("recorde").textContent = "Recorde: " + recorde;
  telaFim.classList.remove("escondida");
}

document.getElementById("comecar").addEventListener("click", comecar);
document.getElementById("denovo").addEventListener("click", comecar);
document.getElementById("menu").addEventListener("click", irParaInicio);
botaoCasa.addEventListener("click", irParaInicio);

/* ---------- Criar itens caindo ---------- */
function sortearTipo() {
  const total = TIPOS.reduce((s, t) => s + t.peso, 0);
  let r = Math.random() * total;
  for (const t of TIPOS) { r -= t.peso; if (r <= 0) return t; }
  return TIPOS[0];
}

function criarItem() {
  const tipo = sortearTipo();
  itens.push({
    tipo,
    x: tam + Math.random() * (L - tam * 2),
    y: -tam,
    // quanto mais pontos, mais rápido cai
    vel: (A / 700) * (150 + pontos * 3 + Math.random() * 80),
    giro: Math.random() * 2,
    variante: Math.floor(Math.random() * 4),
  });
}

function texto(x, y, msg, cor) { textos.push({ x, y, msg, cor, vida: 0.9 }); }

/* ---------- Atualizar a cada quadro ---------- */
function atualizar(dt) {
  // neve de fundo
  for (const f of neve) {
    f.y += f.v * dt;
    if (f.y > A) { f.y = -5; f.x = Math.random() * L; }
  }
  pulso = Math.max(0, pulso - dt * 4);
  tremor = Math.max(0, tremor - dt * 4);

  // mover o saco
  if (teclas.esq) alvoX -= 600 * dt;
  if (teclas.dir) alvoX += 600 * dt;
  alvoX = Math.min(Math.max(alvoX, saco.l / 2), L - saco.l / 2);
  saco.x += (alvoX - saco.x) * Math.min(1, dt * 18);

  if (estado !== "jogando") return;

  // criar itens, cada vez mais rápido
  tempoSpawn -= dt;
  if (tempoSpawn <= 0) {
    criarItem();
    tempoSpawn = Math.max(0.35, 1.0 - pontos * 0.01);
  }

  for (const it of itens) {
    it.y += it.vel * dt;
    it.giro += dt * 3;
    // entrou na boca do saco?
    const naBoca = it.y > saco.y + saco.h * 0.1 && it.y < saco.y + saco.h * 0.6;
    if (!it.pego && naBoca && Math.abs(it.x - saco.x) < saco.l * 0.45) {
      it.pego = true;
      if (it.tipo.bom) {
        pontos += it.tipo.pontos;
        pulso = 1;
        texto(it.x, saco.y - 10, "+" + it.tipo.pontos, "#7dff7a");
      } else {
        vidas--;
        tremor = 1;
        texto(it.x, saco.y - 10, "Ai!", "#ff6b6b");
        if (navigator.vibrate) navigator.vibrate(120);
        if (vidas <= 0) terminar();
      }
    }
  }
  itens = itens.filter((it) => !it.pego && it.y < A + tam);

  for (const t of textos) { t.y -= 60 * dt; t.vida -= dt; }
  textos = textos.filter((t) => t.vida > 0);
}

/* ---------- Desenhar ---------- */
function sacoForma(c, x, y, l, h) {
  c.fillStyle = "#a8743a";                       // corpo
  c.beginPath(); c.ellipse(x, y + h * 0.62, l / 2, h * 0.38, 0, 0, Math.PI * 2); c.fill();
  c.beginPath();                                  // pescoço
  c.moveTo(x - l * 0.3, y + h * 0.3); c.lineTo(x + l * 0.3, y + h * 0.3);
  c.lineTo(x + l * 0.42, y + h * 0.6); c.lineTo(x - l * 0.42, y + h * 0.6); c.fill();
  c.fillStyle = "#6e4a22";                        // boca escura
  c.beginPath(); c.ellipse(x, y + h * 0.3, l * 0.3, h * 0.09, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#c4232f";                        // fita vermelha
  c.fillRect(x - l * 0.34, y + h * 0.34, l * 0.68, h * 0.09);
  c.fillStyle = "rgba(255,255,255,0.18)";         // brilho
  c.beginPath(); c.ellipse(x - l * 0.22, y + h * 0.68, l * 0.09, h * 0.16, 0.4, 0, Math.PI * 2); c.fill();
}

function desenharSaco() {
  const { x, y, l, h } = saco;
  const esc = 1 + pulso * 0.12;
  const sx = tremor ? (Math.random() - 0.5) * 10 * tremor : 0;
  ctx.save();
  ctx.translate(x + sx, y + h);
  ctx.scale(esc, esc);
  ctx.translate(-x, -(y + h));
  sacoForma(ctx, x, y, l, h);
  ctx.restore();
}

/* ---------- Ilustrações (desenhadas, iguais em qualquer celular) ---------- */
const PRESENTES = [["#c4232f", "#f2c14e"], ["#2f6bd6", "#ffffff"], ["#1f8a4c", "#f2c14e"], ["#8a3fd1", "#ffffff"]];

function caixa(c, x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
  c.fill();
}

function coracao(c, s, cor) {
  c.fillStyle = cor;
  c.beginPath();
  c.moveTo(0, s * 0.32);
  c.bezierCurveTo(-s * 0.62, -s * 0.05, -s * 0.36, -s * 0.5, 0, -s * 0.16);
  c.bezierCurveTo(s * 0.36, -s * 0.5, s * 0.62, -s * 0.05, 0, s * 0.32);
  c.fill();
}

// desenha centrado em (0,0), ocupando mais ou menos "s" pixels
function icone(c, id, s, v) {
  c.save();
  if (id === "presente") {
    const cores = PRESENTES[(v || 0) % PRESENTES.length];
    c.fillStyle = cores[0]; caixa(c, -0.4 * s, -0.18 * s, 0.8 * s, 0.6 * s, s * 0.06);
    c.fillStyle = "rgba(255,255,255,0.22)"; caixa(c, -0.46 * s, -0.32 * s, 0.92 * s, 0.2 * s, s * 0.05);
    c.fillStyle = cores[1];
    c.fillRect(-0.07 * s, -0.32 * s, 0.14 * s, 0.74 * s);
    for (const lado of [-1, 1]) {
      c.save(); c.translate(lado * 0.13 * s, -0.42 * s); c.rotate(lado * 0.5);
      c.beginPath(); c.ellipse(0, 0, 0.14 * s, 0.09 * s, 0, 0, Math.PI * 2); c.fill(); c.restore();
    }
  } else if (id === "estrela") {
    c.shadowColor = "#ffd84d"; c.shadowBlur = s * 0.3;
    c.fillStyle = "#ffd84d"; c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2, r = (i % 2 ? 0.22 : 0.5) * s;
      i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath(); c.fill(); c.shadowBlur = 0;
    c.fillStyle = "rgba(255,255,255,0.45)"; c.beginPath(); c.arc(-0.05 * s, -0.08 * s, 0.09 * s, 0, Math.PI * 2); c.fill();
  } else if (id === "carvao") {
    const raios = [1, 0.8, 1, 0.74, 0.96, 0.8, 1, 0.84];
    const forma = (k, dx) => {
      c.beginPath();
      raios.forEach((rr, i) => {
        const a = (i / raios.length) * Math.PI * 2, r = 0.42 * s * rr * k;
        const x = Math.cos(a) * r + dx, y = Math.sin(a) * r + dx;
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      });
      c.closePath(); c.fill();
    };
    c.fillStyle = "#2f2f38"; forma(1, 0);
    c.fillStyle = "#4b4b57"; forma(0.55, -0.06 * s);
  } else if (id === "brocolis") {
    c.fillStyle = "#a7d676"; caixa(c, -0.11 * s, 0.02 * s, 0.22 * s, 0.4 * s, s * 0.08);
    c.fillStyle = "#2f9e4f";
    for (const [x, y, r] of [[-0.22, 0, 0.2], [0.22, 0, 0.2], [0, -0.2, 0.25], [0, 0.02, 0.2]]) {
      c.beginPath(); c.arc(x * s, y * s, r * s, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = "#237a3c";
    for (const [x, y] of [[-0.2, 0.02], [0.2, 0.02], [0, -0.22], [0.08, -0.05]]) {
      c.beginPath(); c.arc(x * s, y * s, 0.05 * s, 0, Math.PI * 2); c.fill();
    }
  }
  c.restore();
}

/* Desenha as ilustrações dos cartões da tela inicial */
document.querySelectorAll("canvas[data-i]").forEach((cv) => {
  const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
  const cs = getComputedStyle(cv);
  const w = r.width || parseFloat(cs.width) || 64, h = r.height || parseFloat(cs.height) || 64;
  cv.width = w * d; cv.height = h * d;
  const c = cv.getContext("2d"); c.scale(d, d);
  if (cv.dataset.i === "saco") sacoForma(c, w / 2, 4, w * 0.9, h * 0.9);
  else { c.translate(w / 2, h / 2); icone(c, cv.dataset.i, Math.min(w, h) * 0.92, 0); }
});

function desenhar() {
  const g = ctx.createLinearGradient(0, 0, 0, A);
  g.addColorStop(0, "#0b1a3a"); g.addColorStop(1, "#2a4a80");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, L, A);

  ctx.fillStyle = "rgba(255,255,255,0.7)";
  for (const f of neve) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); }

  ctx.fillStyle = "#f4f8ff";                        // chão
  ctx.fillRect(0, A - 22, L, 22);

  for (const it of itens) {
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate(Math.sin(it.giro) * 0.3);
    icone(ctx, it.tipo.id, tam * 1.1, it.variante);
    ctx.restore();
  }

  desenharSaco();

  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "30px 'Bagel Fat One', 'Trebuchet MS', sans-serif";
  for (const t of textos) {
    ctx.globalAlpha = Math.max(0, t.vida);
    ctx.fillStyle = t.cor;
    ctx.fillText(t.msg, t.x, t.y);
  }
  ctx.globalAlpha = 1;

  // placar e vidas
  ctx.save(); ctx.translate(34, 34); icone(ctx, "presente", 40, 0); ctx.restore();
  ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff6e5";
  ctx.font = "34px 'Bagel Fat One', 'Trebuchet MS', sans-serif";
  ctx.fillText(pontos, 62, 36);
  for (let i = 0; i < VIDAS_INICIAIS; i++) {
    ctx.save(); ctx.translate(L - 34 - i * 40, 34);
    coracao(ctx, 34, i < VIDAS_INICIAIS - vidas ? "rgba(255,255,255,0.22)" : "#ff4d5a");
    ctx.restore();
  }
}

/* ---------- Loop principal ---------- */
let ultimo = performance.now();
function loop(agora) {
  const dt = Math.min((agora - ultimo) / 1000, 0.05);
  ultimo = agora;
  atualizar(dt);
  desenhar();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

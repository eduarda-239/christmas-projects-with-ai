const canvas = document.getElementById("neve");
const ctx = canvas.getContext("2d");

let largura, altura;
let flocos = [];
let vento = 0;          // vento atual
let ventoAlvo = 0;      // vento pra onde estamos indo
let rajada = 0;         // empurrão extra quando toca na tela

function ajustarTela() {
  largura = canvas.width = window.innerWidth;
  altura = canvas.height = window.innerHeight;
}
ajustarTela();
window.addEventListener("resize", ajustarTela);

function criarFloco(x, y) {
  return {
    x: x ?? Math.random() * largura,
    y: y ?? Math.random() * altura,
    raio: Math.random() * 3 + 1,
    velocidade: Math.random() * 4 + 0.5,
    balanco: Math.random() * Math.PI * 2,
  };
}

// Quantidade de flocos depende do tamanho da tela
const total = Math.min(600, Math.floor((window.innerWidth * window.innerHeight) / 8000));
for (let i = 0; i < total; i++) flocos.push(criarFloco());

// O vento muda de direção sozinho a cada 4 segundos
setInterval(() => {
  ventoAlvo = (Math.random() - 0.5) * 10;
}, 4000);

// Toque ou clique: mais neve e uma rajada de vento
function soprar(evento) {
  const ponto = evento.touches ? evento.touches[0] : evento;
  for (let i = 0; i < 60; i++) {
    flocos.push(criarFloco(ponto.clientX + (Math.random() - 0.5) * 80, ponto.clientY - 40));
  }
  rajada = ponto.clientX < largura / 2 ? 6 : -6;
}
window.addEventListener("pointerdown", soprar);

function animar() {
  ctx.clearRect(0, 0, largura, altura);

  vento += (ventoAlvo - vento) * 0.01;  // muda devagar
  rajada *= 0.96;                       // a rajada vai sumindo

  ctx.fillStyle = "gold";
  for (const f of flocos) {
    f.balanco += 0.02;
    f.y += f.velocidade + f.raio * 0.2;
    f.x += Math.sin(f.balanco) * 0.5 + vento + rajada * (f.raio / 4);

    // Saiu da tela? Volta pro topo
    if (f.y > altura) { f.y = -5; f.x = Math.random() * largura; }
    if (f.x > largura + 10) f.x = -10;
    if (f.x < -10) f.x = largura + 10;

    ctx.globalAlpha = 0.5 + f.raio / 8;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.raio, 0, Math.PI * 2);
    ctx.fill();
  }

  // Limite pra não travar depois de muitos toques
  if (flocos.length > 600) flocos.splice(0, flocos.length - 600);

  requestAnimationFrame(animar);
}
animar();

import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import "./style.css";

/* ---------- Cena, câmera e renderizador ---------- */
const app = document.getElementById("app");
const cena = new THREE.Scene();
cena.background = new THREE.Color("#0a1428");
cena.fog = new THREE.FogExp2("#0a1428", 0.022);

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
const distancia = innerWidth < innerHeight ? 21 : 14;   // celular em pé fica mais longe
camera.position.set(0, 5.5, distancia);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
app.appendChild(renderer.domElement);

/* Brilho (bloom): faz as luzes "brilharem" de verdade */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(cena, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.9, 0.6, 0.25);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* Controle com mouse/dedo */
const controles = new OrbitControls(camera, renderer.domElement);
controles.target.set(0, 3.4, 0);
controles.enableDamping = true;
controles.enablePan = false;
controles.autoRotate = true;
controles.autoRotateSpeed = 1.2;
controles.minDistance = 8;
controles.maxDistance = 30;
controles.maxPolarAngle = Math.PI / 2.05;

/* ---------- Iluminação da cena ---------- */
cena.add(new THREE.AmbientLight("#6f86c9", 0.9));
const lua = new THREE.DirectionalLight("#a9c2ff", 1.6);
lua.position.set(5, 10, 6);
cena.add(lua);
const calor = new THREE.PointLight("#ffb35a", 30, 16, 2);
calor.position.set(0, 4, 4.5);
cena.add(calor);

/* ---------- Chão de neve ---------- */
const chao = new THREE.Mesh(
  new THREE.CircleGeometry(16, 64),
  new THREE.MeshStandardMaterial({ color: "#dfeaff", roughness: 1 })
);
chao.rotation.x = -Math.PI / 2;
cena.add(chao);

/* ---------- Árvore: 4 cones empilhados + tronco ---------- */
const camadas = [
  { raio: 2.8, altura: 2.4, base: 0.8 },
  { raio: 2.3, altura: 2.3, base: 2.1 },
  { raio: 1.8, altura: 2.2, base: 3.4 },
  { raio: 1.3, altura: 2.1, base: 4.6 },
];
const verdes = ["#0f6b3a", "#128044", "#0f6b3a", "#128044"];

camadas.forEach((c, i) => {
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(c.raio, c.altura, 10),
    new THREE.MeshStandardMaterial({ color: verdes[i], flatShading: true, roughness: 0.9 })
  );
  cone.position.y = c.base + c.altura / 2;
  cena.add(cone);
});

const tronco = new THREE.Mesh(
  new THREE.CylinderGeometry(0.4, 0.5, 1.2, 12),
  new THREE.MeshStandardMaterial({ color: "#5a3a22", roughness: 1 })
);
tronco.position.y = 0.6;
cena.add(tronco);

/* Ponto na superfície de uma camada (t = 0 na base, 1 na ponta) */
function pontoNaCamada(c, t, angulo, folga = 0.06) {
  const r = c.raio * (1 - t) + folga;
  return new THREE.Vector3(Math.cos(angulo) * r, c.base + t * c.altura, Math.sin(angulo) * r);
}

/* ---------- Estrela no topo ---------- */
const forma = new THREE.Shape();
for (let i = 0; i < 10; i++) {
  const ang = (i * Math.PI) / 5 + Math.PI / 2;
  const r = i % 2 === 0 ? 0.55 : 0.24;
  const x = Math.cos(ang) * r, y = Math.sin(ang) * r;
  i === 0 ? forma.moveTo(x, y) : forma.lineTo(x, y);
}
forma.closePath();
const geoEstrela = new THREE.ExtrudeGeometry(forma, {
  depth: 0.15, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2,
});
geoEstrela.translate(0, 0, -0.075);
const estrela = new THREE.Mesh(
  geoEstrela,
  new THREE.MeshStandardMaterial({ color: "#ffd84d", emissive: "#ffb800", emissiveIntensity: 2.2 })
);
estrela.position.y = 6.95;
cena.add(estrela);

/* ---------- Bolas de enfeite ---------- */
const coresBolas = ["#c4232f", "#f2c14e", "#2f6bd6", "#d9d9e8"];
for (let k = 0; k < 3; k++) {
  const qtd = 7;
  for (let i = 0; i < qtd; i++) {
    const bola = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 20, 20),
      new THREE.MeshStandardMaterial({
        color: coresBolas[(i + k) % coresBolas.length], metalness: 0.8, roughness: 0.2,
      })
    );
    const ang = (i / qtd) * Math.PI * 2 + k;
    bola.position.copy(pontoNaCamada(camadas[k], 0.12 + Math.random() * 0.2, ang, 0.12));
    cena.add(bola);
  }
}

/* ---------- Presentes ---------- */
function presente(x, z, tam, cor, fita) {
  const g = new THREE.Group();
  const caixa = new THREE.Mesh(
    new THREE.BoxGeometry(tam, tam, tam),
    new THREE.MeshStandardMaterial({ color: cor, roughness: 0.6 })
  );
  const matFita = new THREE.MeshStandardMaterial({ color: fita, roughness: 0.4 });
  const f1 = new THREE.Mesh(new THREE.BoxGeometry(tam * 1.02, tam * 1.02, tam * 0.18), matFita);
  const f2 = new THREE.Mesh(new THREE.BoxGeometry(tam * 0.18, tam * 1.02, tam * 1.02), matFita);
  g.add(caixa, f1, f2);
  g.position.set(x, tam / 2, z);
  g.rotation.y = Math.random() * Math.PI;
  cena.add(g);
}
presente(-3.6, 1.8, 1.0, "#c4232f", "#f2c14e");
presente(3.4, 2.4, 0.8, "#2f6bd6", "#ffffff");
presente(1.4, 3.8, 0.7, "#f2c14e", "#c4232f");
presente(-2.0, 4.0, 0.6, "#1f8a4c", "#ffffff");
presente(4.2, -0.8, 0.9, "#8a3fd1", "#f2c14e");

/* ---------- Luzes piscando (InstancedMesh = muitas esferas de uma vez) ---------- */
const porCamada = 32;
const total = camadas.length * porCamada;
const luzes = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.07, 12, 12),
  new THREE.MeshBasicMaterial({ toneMapped: false }),
  total
);
const paleta = ["#ff3b3b", "#ffd84d", "#4da3ff", "#ff7bd5", "#7dff7a", "#ffffff"];
const coresBase = [], fases = [], alturas = [];
const matriz = new THREE.Matrix4();
let n = 0;
camadas.forEach((c) => {
  for (let i = 0; i < porCamada; i++) {
    const pos = pontoNaCamada(c, 0.1 + Math.random() * 0.85, Math.random() * Math.PI * 2);
    matriz.setPosition(pos);
    luzes.setMatrixAt(n, matriz);
    coresBase.push(new THREE.Color(paleta[Math.floor(Math.random() * paleta.length)]));
    fases.push(Math.random() * Math.PI * 2);
    alturas.push(pos.y);
    luzes.setColorAt(n, coresBase[n]);
    n++;
  }
});
cena.add(luzes);

/* Modos de piscar */
const modos = ["aleatório", "onda", "juntas", "arco-íris"];
let modo = 0;
const cor = new THREE.Color();

function atualizarLuzes(t) {
  for (let i = 0; i < total; i++) {
    let brilho;
    if (modo === 0) brilho = 0.35 + 0.9 * (0.5 + 0.5 * Math.sin(t * 2.2 + fases[i]));
    else if (modo === 1) brilho = 0.3 + 1.0 * Math.max(0, Math.sin(t * 3 - alturas[i] * 1.6));
    else if (modo === 2) brilho = 0.3 + 0.9 * (0.5 + 0.5 * Math.sin(t * 3));
    else brilho = 1.1;

    if (modo === 3) cor.setHSL((t * 0.15 + alturas[i] * 0.08) % 1, 1, 0.55);
    else cor.copy(coresBase[i]);
    cor.multiplyScalar(brilho);
    luzes.setColorAt(i, cor);
  }
  luzes.instanceColor.needsUpdate = true;
}

/* ---------- Estrelas no céu ---------- */
const posEstrelas = [];
for (let i = 0; i < 500; i++) {
  const v = new THREE.Vector3().randomDirection().multiplyScalar(60);
  if (v.y < 2) v.y = Math.abs(v.y) + 2;
  posEstrelas.push(v.x, v.y, v.z);
}
const geoCeu = new THREE.BufferGeometry();
geoCeu.setAttribute("position", new THREE.Float32BufferAttribute(posEstrelas, 3));
cena.add(new THREE.Points(geoCeu, new THREE.PointsMaterial({ color: "#ffffff", size: 0.3, fog: false })));

/* ---------- Neve ---------- */
function texturaFloco() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

const qtdNeve = 1500;
const posNeve = new Float32Array(qtdNeve * 3);
const velNeve = new Float32Array(qtdNeve);
for (let i = 0; i < qtdNeve; i++) {
  posNeve[i * 3] = (Math.random() - 0.5) * 28;
  posNeve[i * 3 + 1] = Math.random() * 14;
  posNeve[i * 3 + 2] = (Math.random() - 0.5) * 28;
  velNeve[i] = 0.5 + Math.random() * 1.0;
}
const geoNeve = new THREE.BufferGeometry();
geoNeve.setAttribute("position", new THREE.BufferAttribute(posNeve, 3));
const neve = new THREE.Points(
  geoNeve,
  new THREE.PointsMaterial({
    map: texturaFloco(), size: 0.28, transparent: true, depthWrite: false, opacity: 0.9,
  })
);
cena.add(neve);

function atualizarNeve(dt, t) {
  const vento = Math.sin(t * 0.2) * 0.6;
  for (let i = 0; i < qtdNeve; i++) {
    posNeve[i * 3 + 1] -= velNeve[i] * dt;
    posNeve[i * 3] += (Math.sin(t + i) * 0.15 + vento) * dt;
    if (posNeve[i * 3 + 1] < 0) {
      posNeve[i * 3 + 1] = 14;
      posNeve[i * 3] = (Math.random() - 0.5) * 28;
    }
  }
  geoNeve.attributes.position.needsUpdate = true;
}

/* ---------- Botões ---------- */
const btnModo = document.getElementById("modo");
const btnNeve = document.getElementById("neve");
const btnGirar = document.getElementById("girar");

btnModo.onclick = () => {
  modo = (modo + 1) % modos.length;
  btnModo.textContent = "Luzes: " + modos[modo];
};
btnNeve.onclick = () => {
  neve.visible = !neve.visible;
  btnNeve.textContent = "Neve: " + (neve.visible ? "ligada" : "desligada");
};
btnGirar.onclick = () => {
  controles.autoRotate = !controles.autoRotate;
  btnGirar.textContent = "Girar: " + (controles.autoRotate ? "ligado" : "desligado");
};

/* ---------- Tela e loop de animação ---------- */
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

const relogio = new THREE.Clock();
function animar() {
  const dt = Math.min(relogio.getDelta(), 0.05);
  const t = relogio.elapsedTime;

  atualizarLuzes(t);
  if (neve.visible) atualizarNeve(dt, t);
  estrela.rotation.y += dt * 1.2;
  calor.intensity = 28 + Math.sin(t * 3) * 4;

  controles.update();
  composer.render();
  requestAnimationFrame(animar);
}
animar();

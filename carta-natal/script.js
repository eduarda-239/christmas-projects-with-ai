const $ = (id) => document.getElementById(id);
const telas = { form: $("form"), carta: $("carta"), enviada: $("enviada") };

function mostrar(nome) {
  for (const k in telas) telas[k].classList.toggle("escondida", k !== nome);
  window.scrollTo(0, 0);
}

const COMPORTAMENTO = {
  bem: "eu me comportei muito bem",
  quase: "eu me comportei quase sempre bem",
  escorreguei: "eu dei uma escorregada ou outra, mas aprendi com isso",
};

/* Monta o texto da carta com o que a pessoa preencheu */
function montarCarta() {
  const nome = $("nome").value.trim();
  const idade = $("idade").value.trim();
  const cidade = $("cidade").value.trim();
  const promessa = $("promessa").value.trim();
  const itens = [...document.querySelectorAll(".item")].map((i) => i.value.trim()).filter(Boolean);

  const texto = $("texto");
  texto.innerHTML = "";

  function paragrafo(msg, classe) {
    const p = document.createElement("p");
    p.textContent = msg;               // textContent: o que a pessoa digita nunca vira código
    if (classe) p.className = classe;
    texto.appendChild(p);
  }

  paragrafo("Querido Papai Noel,");

  let apresentacao = "Meu nome é " + nome;
  if (idade) apresentacao += ", tenho " + idade + (idade === "1" ? " ano" : " anos");
  if (cidade) apresentacao += " e moro em " + cidade;
  paragrafo(apresentacao + ".");

  paragrafo("Este ano " + COMPORTAMENTO[$("comportamento").value] + ".");
  paragrafo("Se não for pedir demais, eu adoraria ganhar:");

  if (itens.length) {
    const lista = document.createElement("ol");
    for (const item of itens) {
      const li = document.createElement("li");
      li.textContent = item;
      lista.appendChild(li);
    }
    texto.appendChild(lista);
  } else {
    paragrafo("uma surpresa bem legal!");
  }

  if (promessa) paragrafo("No ano que vem, prometo que vou " + promessa + ".");
  paragrafo("Um abraço bem apertado em você, na Mamãe Noel e nas renas!");
  paragrafo("Com carinho,");
  paragrafo(nome, "assinatura");
}

/* Botões */
$("form-carta").addEventListener("submit", (e) => {
  e.preventDefault();
  montarCarta();
  mostrar("carta");
});

$("enviar").addEventListener("click", () => {
  const papel = $("papel");
  const semAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  papel.classList.add("voando");
  setTimeout(() => {
    mostrar("enviada");
    papel.classList.remove("voando");
  }, semAnimacao ? 0 : 900);
});

$("imprimir").addEventListener("click", () => window.print());
$("editar").addEventListener("click", () => mostrar("form"));
$("outra").addEventListener("click", () => {
  $("form-carta").reset();
  mostrar("form");
});

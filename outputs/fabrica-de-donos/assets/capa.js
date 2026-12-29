/* Capa: a escolha do tipo muda a prévia, os botões e a mensagem do WhatsApp.
   Sem este arquivo, o formulário e o WhatsApp continuam funcionando. */
(function () {
  "use strict";
  var palco = document.querySelector(".sites-palco");
  if (!palco || !palco.querySelector(".pedido")) return;

  var tipos = {
    landing: { nome: "Exemplo: landing page", pedido: "uma landing page", formulario: true },
    completo: { nome: "Exemplo: site completo", pedido: "um site completo", formulario: true },
    cinema: { nome: "Exemplo: site cinematográfico", pedido: "um site cinematográfico", formulario: false },
    sistema: { nome: "Exemplo: sistema web", pedido: "um sistema web", formulario: false }
  };
  var nome = palco.querySelector("[data-previa-nome]");
  var aviso = palco.querySelector(".pedido-aviso");
  var formulario = palco.querySelector(".pedido-formulario");
  var whats = palco.querySelector(".pedido-whats");

  function escolher(chave) {
    var tipo = tipos[chave];
    if (!tipo) return;
    palco.querySelectorAll(".previa").forEach(function (previa) {
      previa.classList.toggle("ativa", previa.dataset.previa === chave);
    });
    nome.textContent = tipo.nome;
    formulario.hidden = !tipo.formulario;
    formulario.href = "/formulario?servico=" + chave;
    whats.classList.toggle("principal", !tipo.formulario);
    whats.textContent = tipo.formulario ? "Ainda não tenho proposta" : "Pedir proposta no WhatsApp";
    whats.href = "https://wa.me/5585981072080?text=" +
      encodeURIComponent("Olá! Quero " + tipo.pedido + " para minha empresa. Pode me passar uma proposta?");
    aviso.textContent = tipo.formulario
      ? "Já aprovou a proposta? Siga por aqui."
      : "Este projeto começa pela proposta.";
  }

  palco.addEventListener("change", function (e) {
    if (e.target.name === "pedido-tipo") escolher(e.target.value);
  });
  var marcado = palco.querySelector("input[name=pedido-tipo]:checked");
  escolher(marcado ? marcado.value : "landing");

  /* A imagem da prévia acompanha o mouse de leve */
  var comMouse = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  var previas = palco.querySelector(".previas");
  palco.addEventListener("pointermove", function (e) {
    if (!comMouse.matches || palco.classList.contains("sites-parado")) return;
    var caixa = palco.getBoundingClientRect();
    previas.style.setProperty("--mx", (((e.clientX - caixa.left) / caixa.width - .5) * -8).toFixed(1) + "px");
    previas.style.setProperty("--my", (((e.clientY - caixa.top) / caixa.height - .5) * -6).toFixed(1) + "px");
  });
  palco.addEventListener("pointerleave", function () {
    previas.style.setProperty("--mx", "0px");
    previas.style.setProperty("--my", "0px");
  });
})();

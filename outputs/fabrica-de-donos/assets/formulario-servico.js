/* Formulário de contratação: marca o serviço escolhido na página de sites */
(function () {
  "use strict";
  var inicio = { landing: "Landing Page", completo: "Site Completo" }[new URLSearchParams(window.location.search).get("servico")];
  if (!inicio || document.querySelector("input[name=servico]:checked")) return;
  document.querySelectorAll("input[name=servico]").forEach(function (opcao) {
    if (opcao.value.indexOf(inicio) === 0) {
      opcao.checked = true;
      opcao.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
})();

// ARQUIVO: ListDemandaVal.js
// AUTOR: RAMIRO ALEXANDER SEMPERTEGUI RODAS
// DESCRIÇÃO: IMPLEMENTAÇÃO DA VALIDAÇÃO DA PÁGINA ListDemandaVal.html
// ESFORÇO: 2 HORAS

// ------- ESCOPO ISOLADO E ESPERA DO CARREGAMENTO DO DOM -------
(function () {
  document.addEventListener("DOMContentLoaded", inicializar);

  // ------- INICIALIZACAO E REFERENCIA DO FORMULARIO -------
  function inicializar() {
    var formulario = document.getElementById("form-filtros");
    if (!formulario) return;

    // ------- CAMPOS E LISTAS DE VALORES PERMITIDOS -------
    var campoBusca = document.getElementById("input-busca");
    var campoStatus = document.getElementById("status");
    var campoPrioridade = document.getElementById("prioridade");
    var campoClassificacao = document.getElementById("classificacao");

    var STATUS_PERMITIDOS = ["Todos", "Aberta", "Em andamento", "Em revisão", "Concluída", "Cancelada"];
    var PRIORIDADES_PERMITIDAS = ["Todas", "Crítica", "Alta", "Média", "Baixa"];
    var CLASSIFICACOES_PERMITIDAS = ["Todas", "Tarefa", "Defeito", "Melhoria", "Documentação"];

    // ------- LIMITES DE CARACTERES DA BUSCA -------
    var TAMANHO_MINIMO_BUSCA = 2;
    var TAMANHO_MAXIMO_BUSCA = 60;

    // ------- VALIDACAO DO CAMPO DE BUSCA -------
    function validarBusca() {
      if (!campoBusca) return;
      var valor = campoBusca.value.trim();

      if (valor.length === 0) {
        campoBusca.setCustomValidity("");
        return;
      }
      if (campoClassificacao) campoClassificacao.addEventListener("change", function () {
        validarSelecao(campoClassificacao, CLASSIFICACOES_PERMITIDAS, "uma classificação");
      });
      if (valor.length < TAMANHO_MINIMO_BUSCA) {
        campoBusca.setCustomValidity("Digite pelo menos " + TAMANHO_MINIMO_BUSCA + " caracteres para buscar.");
        return;
      }
      if (valor.length > TAMANHO_MAXIMO_BUSCA) {
        campoBusca.setCustomValidity("A busca deve ter no máximo " + TAMANHO_MAXIMO_BUSCA + " caracteres.");
        return;
      }
      campoBusca.setCustomValidity("");
    }

    // ------- VALIDACAO GENERICA DE CAMPOS DE SELECAO -------
    function validarSelecao(campo, valoresPermitidos, descricaoCampo) {
      if (!campo) return;
      if (valoresPermitidos.indexOf(campo.value) === -1) {
        campo.setCustomValidity("Selecione " + descricaoCampo + " válido(a).");
      } else {
        campo.setCustomValidity("");
      }
    }

    // ------- REGISTRO DE EVENTOS NOS CAMPOS DE FILTRO -------
    if (campoBusca) campoBusca.addEventListener("input", validarBusca);
    if (campoStatus) campoStatus.addEventListener("change", function () {
      validarSelecao(campoStatus, STATUS_PERMITIDOS, "um status");
    });
    if (campoPrioridade) campoPrioridade.addEventListener("change", function () {
      validarSelecao(campoPrioridade, PRIORIDADES_PERMITIDAS, "uma prioridade");
    });
  }
})();
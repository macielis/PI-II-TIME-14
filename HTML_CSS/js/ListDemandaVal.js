// ARQUIVO: ListDemandaVal.js
// AUTOR: RAMIRO ALEXANDER SEMPERTEGUI RODAS
// DESCRIÇÃO: IMPLEMENTAÇÃO DA VALIDAÇÃO DA PÁGINA ListDemanda.html
// ESFORÇO: 2 HORAS

// ISOLA O ESCOPO DO SCRIPT E AGUARDA O DOM ESTAR PRONTO PARA INICIALIZAR
(function () {
  document.addEventListener("DOMContentLoaded", inicializar);

  // OBTEM REFERENCIAS DO FORMULARIO DE FILTROS E CONFIGURA AS REGRAS DE VALIDACAO
  function inicializar() {
    const formulario = document.getElementById("form-filtros");
    if (!formulario) return;

    // CAMPOS DO FORMULARIO DE FILTROS
    const campoBusca = document.getElementById("input-busca");
    const campoStatus = document.getElementById("status");
    const campoPrioridade = document.getElementById("prioridade");
    const campoClassificacao = document.getElementById("classificacao");

    // LISTAS DE VALORES VALIDOS PARA CADA CAMPO DE SELECAO
    const STATUS_PERMITIDOS = ["Todos", "Aberta", "Em andamento", "Em revisão", "Concluída", "Cancelada"];
    const PRIORIDADES_PERMITIDAS = ["Todas", "Crítica", "Alta", "Média", "Baixa"];
    const CLASSIFICACOES_PERMITIDAS = ["Todas", "Tarefa", "Defeito", "Melhoria", "Documentação"];

    // LIMITES MINIMO E MAXIMO DE CARACTERES PARA O CAMPO DE BUSCA
    const TAMANHO_MINIMO_BUSCA = 2;
    const TAMANHO_MAXIMO_BUSCA = 60;

    // VALIDA O TAMANHO DO TEXTO DIGITADO NA BUSCA E DEFINE A MENSAGEM NATIVA DO CAMPO
    function validarBusca() {
      if (!campoBusca) return;
      const valor = campoBusca.value.trim();

      if (valor.length === 0) {
        campoBusca.setCustomValidity("");
        return;
      }
      if (valor.length < TAMANHO_MINIMO_BUSCA) {
        campoBusca.setCustomValidity(`Digite pelo menos ${TAMANHO_MINIMO_BUSCA} caracteres para buscar.`);
        return;
      }
      if (valor.length > TAMANHO_MAXIMO_BUSCA) {
        campoBusca.setCustomValidity(`A busca deve ter no máximo ${TAMANHO_MAXIMO_BUSCA} caracteres.`);
        return;
      }
      campoBusca.setCustomValidity("");
    }

    // VALIDA SE O VALOR SELECIONADO ESTA DENTRO DA LISTA PERMITIDA PARA O CAMPO
    function validarSelecao(campo, valoresPermitidos, descricaoCampo) {
      if (!campo) return;
      campo.setCustomValidity(
        valoresPermitidos.includes(campo.value)
          ? ""
          : `Selecione ${descricaoCampo} válido(a).`
      );
    }

    // ASSOCIA OS EVENTOS DE VALIDACAO AOS CAMPOS E EXECUTA A VALIDACAO INICIAL DA BUSCA
    if (campoBusca) {
      campoBusca.addEventListener("input", validarBusca);
      validarBusca();
    }
    if (campoStatus) {
      campoStatus.addEventListener("change", () => validarSelecao(campoStatus, STATUS_PERMITIDOS, "um status"));
    }
    if (campoPrioridade) {
      campoPrioridade.addEventListener("change", () => validarSelecao(campoPrioridade, PRIORIDADES_PERMITIDAS, "uma prioridade"));
    }
    if (campoClassificacao) {
      campoClassificacao.addEventListener("change", () => validarSelecao(campoClassificacao, CLASSIFICACOES_PERMITIDAS, "uma classificação"));
    }
  }
})();
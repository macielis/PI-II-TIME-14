// ARQUIVO: ListDemandaVal.js
// AUTOR: RAMIRO ALEXANDER SEMPERTEGUI RODAS
// DESCRIÇÃO: IMPLEMENTAÇÃO DA VALIDAÇÃO DA PÁGINA ListDemandaVal.html
// ESFORÇO: 2 HORAS

// ------- ESCOPO ISOLADO E ESPERA DO CARREGAMENTO DO DOM -------
(function () {
  document.addEventListener('DOMContentLoaded', inicializar);

  // ------- INICIALIZACAO E REFERENCIA DO FORMULARIO -------
  function inicializar() {
    var formulario = document.getElementById('form-filtros');
    if (!formulario) {
      return;
    }

    // ------- CAMPOS E LISTAS DE VALORES PERMITIDOS -------
    var campoBusca = document.getElementById('busca');
    var campoStatus = document.getElementById('status');
    var campoPrioridade = document.getElementById('prioridade');

    var STATUS_PERMITIDOS = ['Todos', 'Pendente', 'Em andamento', 'Concluída', 'Atrasada'];
    var PRIORIDADES_PERMITIDAS = ['Todas', 'Crítica', 'Alta', 'Média', 'Baixa'];

    // ------- LIMITES DE CARACTERES DA BUSCA -------
    var TAMANHO_MINIMO_BUSCA = 2;
    var TAMANHO_MAXIMO_BUSCA = 60;

    // ------- VALIDACAO DO CAMPO DE BUSCA -------
    function validarBusca() {
      var valor = campoBusca.value.trim();

      if (valor.length === 0) {
        campoBusca.setCustomValidity('');
        return;
      }

      if (valor.length < TAMANHO_MINIMO_BUSCA) {
        campoBusca.setCustomValidity(
          'Digite pelo menos ' + TAMANHO_MINIMO_BUSCA + ' caracteres para buscar, ou deixe o campo em branco.'
        );
        return;
      }

      if (valor.length > TAMANHO_MAXIMO_BUSCA) {
        campoBusca.setCustomValidity(
          'A busca deve ter no máximo ' + TAMANHO_MAXIMO_BUSCA + ' caracteres.'
        );
        return;
      }

      campoBusca.setCustomValidity('');
    }

    // ------- VALIDACAO GENERICA DE CAMPOS DE SELECAO -------
    function validarSelecao(campo, valoresPermitidos, descricaoCampo) {
      if (valoresPermitidos.indexOf(campo.value) === -1) {
        campo.setCustomValidity('Selecione ' + descricaoCampo + ' válido(a) dentre as opções disponíveis.');
      } else {
        campo.setCustomValidity('');
      }
    }

    // ------- VALIDACAO ESPECIFICA DE STATUS E PRIORIDADE -------
    function validarStatus() {
      validarSelecao(campoStatus, STATUS_PERMITIDOS, 'um status');
    }

    function validarPrioridade() {
      validarSelecao(campoPrioridade, PRIORIDADES_PERMITIDAS, 'uma prioridade');
    }

    // ------- EVENTOS DE ALTERACAO NOS CAMPOS -------
    campoBusca.addEventListener('input', validarBusca);
    campoStatus.addEventListener('change', validarStatus);
    campoPrioridade.addEventListener('change', validarPrioridade);

    // ------- VALIDACAO FINAL NO ENVIO DO FORMULARIO -------
    formulario.addEventListener('submit', function (evento) {
      validarBusca();
      validarStatus();
      validarPrioridade();

      if (!formulario.checkValidity()) {
        evento.preventDefault();
        formulario.reportValidity();
      }
    });
  }
})();
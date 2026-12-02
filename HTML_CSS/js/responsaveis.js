/*
  Arquivo: responsaveis.js
  Autor: Ramiro Alexander Sempertegui Rodas
  Descrição: Lista de usuários agrupados por perfil
  Esforço: 3 HORAS
*/

// ------- ESCOPO ISOLADO E MODO ESTRITO -------
(function () {
  "use strict";

  // ------- CONFIGURACAO DOS GRUPOS E NOMES DE PERFIL -------
  const GRUPOS = [
    { perfil: "Administrador",    titulo: "Administradores",     classe: "prioridade-media" },
    { perfil: "Lider de Projeto", titulo: "Líderes de Projeto",  classe: "prioridade-media" },
    { perfil: "Membro da Equipe", titulo: "Membros da Equipe",   classe: "prioridade-baixa" }
  ];

  const NOME_DO_PERFIL = {
    "Administrador": "Administrador",
    "Lider de Projeto": "Líder de Projeto",
    "Membro da Equipe": "Membro da Equipe"
  };

  // ------- SANITIZACAO DE HTML CONTRA XSS -------
  function escaparHtml(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caractere => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[caractere]));
  }

  // ------- GERACAO DE INICIAIS PARA AVATAR -------
  function gerarIniciais(nome) {
    const partes = String(nome ?? "").trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return "--";
    if (partes.length === 1) return partes[0].substring(0, 2).toUpperCase();
    return (partes[0].charAt(0) + partes[partes.length - 1].charAt(0)).toUpperCase();
  }

  // ------- FORMATACAO DO CONTADOR DE DEMANDAS ATIVAS -------
  function textoDemandas(quantidade) {
    const n = Number(quantidade) || 0;
    if (n === 0) return "Nenhuma";
    return n === 1 ? "1 demanda" : `${n} demandas`;
  }

  // ------- MONTAGEM DO BLOCO E TABELA DE UM GRUPO -------
  function montarGrupo(grupo, usuarios) {
    const linhas = usuarios.map(u => `
              <tr>
                <td class="id-demanda">#${String(u.id).padStart(4, "0")}</td>
                <td>
                  <div class="responsavel">
                    <div class="avatar">${escaparHtml(gerarIniciais(u.nome))}</div>
                    <div class="titulo-demanda">
                      ${escaparHtml(u.nome)}
                      <span>${escaparHtml(u.email)}</span>
                    </div>
                  </div>
                </td>
                <td><span class="prioridade ${grupo.classe}">${escaparHtml(NOME_DO_PERFIL[u.perfil] ?? u.perfil)}</span></td>
                <td>${textoDemandas(u.demandasAtivas)}</td>
              </tr>`).join("");

    return `
      <section class="bloco-tabela" style="margin-bottom: 24px;">
        <div class="cabecalho-bloco">
          <h2>${grupo.titulo} (${usuarios.length})</h2>
        </div>

        <div class="tabela-scroll">
          <table style="table-layout: fixed;">
            <thead>
              <tr>
                <th style="width: 110px;">ID</th>
                <th>Usuário</th>
                <th style="width: 200px;">Cargo / Função</th>
                <th style="width: 180px;">Demandas Ativas</th>
              </tr>
            </thead>
            <tbody>${linhas}
            </tbody>
          </table>
        </div>
      </section>`;
  }

  // ------- EXIBICAO DE MENSAGEM DE STATUS OU ERRO -------
  function mostrarMensagem(texto) {
    const container = document.getElementById("grupos-responsaveis");
    container.innerHTML = `<p id="mensagem-responsaveis" role="status"></p>`;
    document.getElementById("mensagem-responsaveis").textContent = texto;
  }

  // ------- AGRUPAMENTO E RENDERIZACAO DOS USUARIOS -------
  function renderizar(usuarios) {
    const container = document.getElementById("grupos-responsaveis");
    const html = GRUPOS
      .map(grupo => ({ grupo, lista: usuarios.filter(u => u.perfil === grupo.perfil) }))
      .filter(({ lista }) => lista.length > 0)
      .map(({ grupo, lista }) => montarGrupo(grupo, lista))
      .join("");

    if (!html) {
      mostrarMensagem("Nenhum usuário encontrado.");
      return;
    }
    container.innerHTML = html;
  }

  // ------- VALIDACAO DE SESSAO, PERMISSAO E BUSCA VIA API -------
  async function carregar() {
    // ------- VERIFICACAO DE SESSAO E PERFIL -------
    const usuario = await window.sessaoPronta;
    if (!usuario) {
      mostrarMensagem("Não foi possível confirmar sua sessão.");
      return;
    }
    if (usuario.perfil === "Membro da Equipe") {
      window.location.replace("/ListDemanda.html");
      return;
    }

    // ------- AJUSTE DE TEXTO PARA LIDER DE PROJETO -------
    const descricao = document.getElementById("descricao-pagina");
    if (usuario.perfil === "Lider de Projeto") {
      descricao.textContent = "Usuários dos projetos aos quais você está vinculado.";
    }

    // ------- REQUISICAO GET EM RESPONSAVEIS E TRATAMENTO DE ERROS -------
    try {
      const resposta = await fetch("/responsaveis");
      if (resposta.status === 401) {
        window.location.replace("/login.html");
        return;
      }
      if (resposta.status === 403) {
        window.location.replace("/ListDemanda.html");
        return;
      }
      if (!resposta.ok) throw new Error(`Servidor respondeu ${resposta.status}`);

      const dados = await resposta.json();
      renderizar(Array.isArray(dados) ? dados : []);
    } catch (erro) {
      console.error("Erro ao buscar responsáveis:", erro);
      mostrarMensagem("Erro ao carregar responsáveis do servidor.");
    }
  }

  // ------- EXECUCAO INICIAL DO SCRIPT -------
  carregar();
})();
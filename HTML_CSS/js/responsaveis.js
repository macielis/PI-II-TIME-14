/*
  Arquivo: responsaveis.js
  Autor: Ramiro Alexander Sempertegui Rodas
  Descrição: Lista de usuários agrupados por perfil
  Esforço: 3 HORAS
*/

// Isola o escopo do script e ativa o modo estrito para evitar variáveis globais acidentais
(function () {
  "use strict";

  // Grupos exibidos na tela na ordem de prioridade hierárquica
  const GRUPOS = [
    { perfil: "Administrador",    titulo: "Administradores" },
    { perfil: "Lider de Projeto", titulo: "Líderes de Projeto" },
    { perfil: "Membro da Equipe", titulo: "Membros da Equipe" }
  ];

  // Escapa caracteres especiais para evitar injeção de HTML (XSS)
  function escaparHtml(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
  }

  // Gera até duas letras iniciais a partir do primeiro e último nome
  function gerarIniciais(nome) {
    const partes = String(nome ?? "").trim().split(/\s+/).filter(Boolean);
    if (!partes.length) return "--";
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  }

  // Formata a contagem de demandas ativas no singular ou plural
  function textoDemandas(quantidade) {
    const n = Number(quantidade) || 0;
    if (n === 0) return "Nenhuma";
    return n === 1 ? "1 demanda" : `${n} demandas`;
  }

  // Normaliza o rótulo exibido para o perfil de líder
  function formatarPerfil(perfil) {
    return perfil === "Lider de Projeto" ? "Líder de Projeto" : perfil;
  }

  // Define a classe visual do cargo conforme o perfil
  function classePerfil(perfil) {
    return perfil === "Membro da Equipe" ? "prioridade-baixa" : "prioridade-media";
  }

  // Monta o HTML de um bloco de grupo com a tabela de usuários pertencentes a ele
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
        <td><span class="prioridade ${classePerfil(u.perfil)}">${escaparHtml(formatarPerfil(u.perfil))}</span></td>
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
            <tbody>${linhas}</tbody>
          </table>
        </div>
      </section>`;
  }

  // Exibe uma mensagem de aviso, vazio ou erro na área dos grupos
  function mostrarMensagem(texto) {
    const container = document.getElementById("grupos-responsaveis");
    container.innerHTML = `<p id="mensagem-responsaveis" role="status"></p>`;
    document.getElementById("mensagem-responsaveis").textContent = texto;
  }

  // Filtra os usuários por perfil, ignora grupos vazios e renderiza o resultado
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

  // Valida sessão e permissão, busca os dados na API e dispara a renderização
  async function carregar() {
    const usuario = await window.sessaoPronta;
    if (!usuario) {
      mostrarMensagem("Não foi possível confirmar sua sessão.");
      return;
    }

    // Membro da Equipe não tem acesso à listagem de responsáveis
    if (usuario.perfil === "Membro da Equipe") {
      window.location.replace("/ListDemanda.html");
      return;
    }

    // Adapta o subtítulo para refletir o escopo filtrado do líder
    if (usuario.perfil === "Lider de Projeto") {
      document.getElementById("descricao-pagina").textContent =
        "Usuários dos projetos aos quais você está vinculado.";
    }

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

  // Inicia o carregamento assim que o script é executado
  carregar();
})();
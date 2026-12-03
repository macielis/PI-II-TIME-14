// ARQUIVO: ListDemanda.js
// AUTOR: RAMIRO ALEXANDER SEMPERTEGUI RODAS
// DESCRIÇÃO: IMPLEMENTAÇÃO DAS ROTAS PARA A PÁGINA ListDemanda.html
// ESFORÇO: 14 HORAS

// LISTA COMPLETA VINDA DA API E LISTA RESULTANTE APOS APLICAR OS FILTROS
let todasDemandas = [];
let demandasFiltradas = [];

// CONTROLE DE PAGINACAO DA TABELA
let paginaAtual = 1;
const ITENS_POR_PAGINA = 10;

// DADOS DO USUARIO AUTENTICADO E PERFIS COM EDICAO IRRESTRITA
let usuarioLogado = null;
const PERFIS_QUE_EDITAM = ["Administrador", "Lider de Projeto"];

// ESCAPA CARACTERES ESPECIAIS PARA EVITAR INJECAO DE HTML (XSS)
function escaparHtml(texto) {
    if (!texto) return "";
    return String(texto)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

// CONVERTE PARA MINUSCULAS E REMOVE ACENTOS PARA BUSCAS E COMPARACOES
function normalizar(texto) {
    if (!texto) return "";
    return String(texto)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

// GERA ATE DUAS INICIAIS A PARTIR DO PRIMEIRO E ULTIMO NOME
function gerarIniciais(nome) {
    if (!nome) return "--";
    const partes = nome.trim().split(/\s+/);
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

// FORMATA O ROTULO DE CLASSIFICACAO (TIPO) DA DEMANDA
function formatarClassificacao(tipo) {
    const mapa = {
        "tarefa": "Tarefa",
        "defeito": "Defeito",
        "melhoria": "Melhoria",
        "documentacao": "Documentação"
    };
    return mapa[normalizar(tipo)] || tipo || "Não informada";
}

// FORMATA O ROTULO DE PRIORIDADE DA DEMANDA
function formatarPrioridade(prioridade) {
    const mapa = {
        "critica": "Crítica",
        "alta": "Alta",
        "media": "Média",
        "baixa": "Baixa"
    };
    return mapa[normalizar(prioridade)] || prioridade || "";
}

// FORMATA O ROTULO DE STATUS DA DEMANDA
function formatarStatus(status) {
    const mapa = {
        "aberta": "Aberta",
        "em andamento": "Em andamento",
        "em revisao": "Em revisão",
        "concluida": "Concluída",
        "cancelada": "Cancelada"
    };
    return mapa[normalizar(status)] || status || "";
}

// VERIFICA SE O USUARIO LOGADO E O RESPONSAVEL PELA DEMANDA
function ehResponsavel(demanda) {
    if (!usuarioLogado) return false;
    if (demanda.responsavelId) return Number(demanda.responsavelId) === usuarioLogado.id;
    return normalizar(demanda.responsavel) === normalizar(usuarioLogado.nome);
}

// DEFINE SE O BOTAO EDITAR APARECE DE ACORDO COM PERFIL, RESPONSABILIDADE E STATUS
function podeEditarDemanda(demanda) {
    if (!usuarioLogado) return false;
    if (PERFIS_QUE_EDITAM.includes(usuarioLogado.perfil)) return true;
    if (usuarioLogado.perfil !== "Membro da Equipe") return false;

    const status = normalizar(demanda.status);
    const podeAvancar = status.includes("aberta") || status.includes("andamento");
    return ehResponsavel(demanda) && podeAvancar;
}

// RETORNA A CLASSE CSS DA PRIORIDADE
function obterClassePrioridade(prioridade) {
    const p = normalizar(prioridade);
    if (p.includes("critica")) return "prioridade-critica";
    if (p.includes("alta")) return "prioridade-alta";
    if (p.includes("media")) return "prioridade-media";
    return "prioridade-baixa";
}

// RETORNA A CLASSE CSS DA CLASSIFICACAO (TIPO)
function obterClasseClassificacao(tipo) {
    const t = normalizar(tipo);
    if (t.includes("defeito")) return "classificacao-defeito";
    if (t.includes("melhoria")) return "classificacao-melhoria";
    if (t.includes("documentacao")) return "classificacao-documentacao";
    if (t.includes("tarefa")) return "classificacao-tarefa";
    return "classificacao-padrao";
}

// RETORNA A CLASSE CSS DO BADGE DE STATUS
function obterClasseStatus(status) {
    const s = normalizar(status);
    if (s.includes("andamento") || s.includes("revisao")) return "badge-andamento";
    if (s.includes("concluida")) return "badge-concluida";
    if (s.includes("cancelada")) return "badge-atrasada";
    return "badge-pendente";
}

// VERIFICA SE O PRAZO JA VENCEU PARA DEMANDAS AINDA ATIVAS
function verificarSeEstaAtrasada(demanda) {
    if (!demanda.prazoFinalizar) return false;

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const prazo = new Date(demanda.prazoFinalizar);
    const statusNorm = normalizar(demanda.status);
    const naoFinalizada = !statusNorm.includes("concluida") && !statusNorm.includes("cancelada");

    return prazo < hoje && naoFinalizada;
}

// ATUALIZA OS CONTADORES DOS CARDS DO TOPO DA PAGINA
function atualizarCards(demandas) {
    document.getElementById("card-total").textContent = demandas.length;
    document.getElementById("card-andamento").textContent =
        demandas.filter(d => normalizar(d.status).includes("andamento")).length;
    document.getElementById("card-concluidas").textContent =
        demandas.filter(d => normalizar(d.status).includes("concluida")).length;
    document.getElementById("card-atrasadas").textContent =
        demandas.filter(d => verificarSeEstaAtrasada(d)).length;
}

// PREENCHE O DATALIST COM NOMES UNICOS DE RESPONSAVEIS
function configurarAutocompleteResponsavel(demandas) {
    const inputResponsavel = document.getElementById("input-responsavel");
    const datalist = document.getElementById("lista-responsaveis");
    if (!inputResponsavel || !datalist) return;

    const nomes = [...new Set(demandas.map(d => d.responsavel).filter(Boolean))];
    datalist.innerHTML = nomes.map(nome => `<option value="${escaparHtml(nome)}">`).join("");
}

// MUDA A PAGINA ATUAL DENTRO DOS LIMITES VALIDOS E ATUALIZA A TABELA
function irParaPagina(novaPagina) {
    const totalPaginas = Math.max(1, Math.ceil(demandasFiltradas.length / ITENS_POR_PAGINA));
    if (novaPagina < 1 || novaPagina > totalPaginas) return;
    paginaAtual = novaPagina;
    renderizarTabela();
}

// MONTA OS BOTOES NUMERICOS E O AVANCO DE PAGINACAO
function renderizarBotoesPaginacao() {
    const container = document.getElementById("paginacao-botoes");
    if (!container) return;

    container.innerHTML = "";
    const total = demandasFiltradas.length;
    if (total === 0) return;

    const totalPaginas = Math.max(1, Math.ceil(total / ITENS_POR_PAGINA));
    let inicio = Math.max(1, paginaAtual - 1);
    const fim = Math.min(totalPaginas, inicio + 2);
    if (fim - inicio < 2) {
        inicio = Math.max(1, fim - 2);
    }

    for (let i = inicio; i <= fim; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = i;
        if (i === paginaAtual) btn.classList.add("ativo", "active");
        btn.addEventListener("click", () => irParaPagina(i));
        container.appendChild(btn);
    }

    const btnProximo = document.createElement("button");
    btnProximo.type = "button";
    btnProximo.innerHTML = "&rsaquo;";
    btnProximo.disabled = paginaAtual >= totalPaginas;
    btnProximo.addEventListener("click", () => irParaPagina(paginaAtual + 1));
    container.appendChild(btnProximo);
}

// RENDERIZA AS LINHAS DA PAGINA ATUAL, CONTADOR E PAGINACAO
function renderizarTabela() {
    const tbody = document.getElementById("tabela-demandas");
    const textoPaginacao = document.getElementById("texto-paginacao");
    if (!tbody) return;

    const total = demandasFiltradas.length;
    if (total === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;">Nenhuma demanda encontrada.</td></tr>`;
        if (textoPaginacao) textoPaginacao.textContent = `Exibindo 0 de ${todasDemandas.length} demandas`;
        renderizarBotoesPaginacao();
        return;
    }

    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
    const itensPagina = demandasFiltradas.slice(inicio, inicio + ITENS_POR_PAGINA);

    if (textoPaginacao) {
        textoPaginacao.textContent = `Exibindo ${itensPagina.length} de ${total} demandas`;
    }

    tbody.innerHTML = itensPagina.map(d => {
        const idFormatado = "#" + String(d.id).padStart(4, "0");
        const tipoBruto = d.tipo ?? d.classificacao;
        const classificacaoTexto = formatarClassificacao(tipoBruto);
        const responsavelNome = d.responsavel || "Não atribuído";
        const prazo = d.prazoFinalizar
            ? new Date(d.prazoFinalizar).toLocaleDateString("pt-BR")
            : "Sem prazo";
        const linkEditar = podeEditarDemanda(d)
            ? `<a href="cadastro-edicao-demanda.html?id=${encodeURIComponent(d.id)}" class="btn btn-primario btn-pequeno">Editar</a>`
            : "";

        return `
            <tr>
                <td>${idFormatado}</td>
                <td>
                    <strong>${escaparHtml(d.titulo)}</strong><br>
                    <small>${escaparHtml(d.projeto)}</small>
                </td>
                <td><span class="classificacao ${obterClasseClassificacao(tipoBruto)}">${escaparHtml(classificacaoTexto)}</span></td>
                <td>
                    <div class="responsavel">
                        <div class="avatar">${escaparHtml(gerarIniciais(d.responsavel))}</div>
                        ${escaparHtml(responsavelNome)}
                    </div>
                </td>
                <td><span class="prioridade ${obterClassePrioridade(d.prioridade)}">${escaparHtml(formatarPrioridade(d.prioridade))}</span></td>
                <td><span class="badge ${obterClasseStatus(d.status)}">${escaparHtml(formatarStatus(d.status))}</span></td>
                <td>${prazo}</td>
                <td>
                    <div class="acoes-tabela">
                        <a href="detalhes_demanda.html?id=${encodeURIComponent(d.id)}" class="btn btn-secundario btn-pequeno">Ver</a>
                        ${linkEditar}
                    </div>
                </td>
            </tr>
        `;
    }).join("");

    renderizarBotoesPaginacao();
}

// FILTRA AS DEMANDAS PELOS CAMPOS DO FORMULARIO E VOLTA PARA A PAGINA 1
function aplicarFiltros(event) {
    if (event) event.preventDefault();

    const busca = normalizar(document.getElementById("input-busca")?.value.trim());
    const classificacaoFiltro = normalizar(document.getElementById("classificacao")?.value);
    const responsavel = normalizar(document.getElementById("input-responsavel")?.value.trim());
    const statusFiltro = normalizar(document.getElementById("status")?.value);
    const prioridadeFiltro = normalizar(document.getElementById("prioridade")?.value);

    demandasFiltradas = todasDemandas.filter(d => {
        const idFormatado = normalizar("#" + String(d.id).padStart(4, "0"));
        const titulo = normalizar(d.titulo);
        const projeto = normalizar(d.projeto);
        const tipoItem = normalizar(d.tipo ?? d.classificacao);
        const resp = normalizar(d.responsavel);
        const statusItem = normalizar(d.status);
        const prioItem = normalizar(d.prioridade);

        const bateBusca = !busca || titulo.includes(busca) || projeto.includes(busca) || idFormatado.includes(busca);
        const bateClassificacao = !classificacaoFiltro || classificacaoFiltro.includes("todas") || tipoItem.includes(classificacaoFiltro);
        const bateResponsavel = !responsavel || resp.includes(responsavel);
        const bateStatus = !statusFiltro || statusFiltro.includes("todos") || statusItem.includes(statusFiltro);
        const batePrioridade = !prioridadeFiltro || prioridadeFiltro.includes("todas") || prioItem.includes(prioridadeFiltro);

        return bateBusca && bateClassificacao && bateResponsavel && bateStatus && batePrioridade;
    });

    paginaAtual = 1;
    renderizarTabela();
}

// VALIDA A SESSAO, BUSCA AS DEMANDAS NA API E INICIALIZA A TELA
async function carregarDemandas() {
    const tbody = document.getElementById("tabela-demandas");

    try {
        usuarioLogado = await window.sessaoPronta;
        if (!usuarioLogado) {
            if (tbody) tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;">Não foi possível confirmar sua sessão.</td></tr>`;
            return;
        }

        const resposta = await fetch("/demandas");
        if (resposta.status === 401) {
            window.location.replace("/login.html");
            return;
        }
        if (!resposta.ok) throw new Error(`Erro HTTP ${resposta.status}`);

        const dados = await resposta.json();
        todasDemandas = Array.isArray(dados) ? dados : [];
        demandasFiltradas = [...todasDemandas];

        atualizarCards(todasDemandas);
        configurarAutocompleteResponsavel(todasDemandas);
        renderizarTabela();
    } catch (erro) {
        console.error(erro);
        if (tbody) tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:red;">Erro ao carregar demandas.</td></tr>`;
    }
}

// INICIALIZA O CARREGAMENTO E OS EVENTOS DE FILTRO QUANDO O DOM ESTIVER PRONTO
document.addEventListener("DOMContentLoaded", () => {
    carregarDemandas();

    document.getElementById("form-filtros")?.addEventListener("submit", aplicarFiltros);
    document.getElementById("input-busca")?.addEventListener("input", () => aplicarFiltros());
    document.getElementById("classificacao")?.addEventListener("change", () => aplicarFiltros());
    document.getElementById("input-responsavel")?.addEventListener("input", () => aplicarFiltros());
    document.getElementById("input-responsavel")?.addEventListener("change", () => aplicarFiltros());
    document.getElementById("status")?.addEventListener("change", () => aplicarFiltros());
    document.getElementById("prioridade")?.addEventListener("change", () => aplicarFiltros());
});
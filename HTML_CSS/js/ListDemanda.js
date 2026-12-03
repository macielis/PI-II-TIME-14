// ARQUIVO: ListDemanda.js
// AUTOR: RAMIRO ALEXANDER SEMPERTEGUI RODAS
// DESCRIÇÃO: IMPLEMENTAÇÃO DAS ROTAS PARA A PÁGINA ListDemanda.html
// ESFORÇO: 14 HORAS

// ------- ESTADO GLOBAL E PAGINACAO -------
let todasDemandas = [];
let demandasFiltradas = [];
let paginaAtual = 1;
const ITENS_POR_PAGINA = 10;

// ------- PERFIS E PERMISSOES -------
let usuarioLogado = null;
const PERFIS_QUE_EDITAM = ["Administrador", "Lider de Projeto"];

// ------- FUNCOES AUXILIARES -------
// Escapa caracteres especiais para evitar injecao de HTML
function escaparHtml(texto) {
    if (!texto) return "";
    return String(texto)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

// Converte para minusculas e remove acentos para facilitar buscas e comparacoes.
function normalizar(texto) {
    if (!texto) return "";
    return String(texto)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

// Gera ate duas iniciais a partir do primeiro e ultimo nome.
function gerarIniciais(nome) {
    if (!nome) return "--";
    const partes = nome.trim().split(" ");
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

// Padroniza a exibicao textual da classificacao (tipo) na tabela.
function formatarClassificacao(tipo) {
    const mapa = {
        "tarefa": "Tarefa",
        "defeito": "Defeito",
        "melhoria": "Melhoria",
        "documentacao": "Documentação"
    };
    return mapa[normalizar(tipo)] || tipo || "Não informada";
}

// Padroniza a exibicao textual da prioridade na tabela.
function formatarPrioridade(prioridade) {
    const mapa = {
        "critica": "Crítica",
        "alta": "Alta",
        "media": "Média",
        "baixa": "Baixa"
    };
    return mapa[normalizar(prioridade)] || prioridade || "";
}

// Padroniza a exibicao textual do status na tabela.
function formatarStatus(status) {
    const mapa = {
        "pendente": "Pendente",
        "aberta": "Aberta",
        "em andamento": "Em andamento",
        "em revisao": "Em revisão",
        "concluida": "Concluída",
        "atrasada": "Atrasada",
        "cancelada": "Cancelada"
    };
    return mapa[normalizar(status)] || status || "";
}

// ------- REGRAS DE PERMISSAO E STATUS -------
// Verifica se o usuario logado e o responsavel pela demanda.
function ehResponsavel(demanda) {
    if (!usuarioLogado) return false;
    if (demanda.responsavelId) return Number(demanda.responsavelId) === usuarioLogado.id;
    return normalizar(demanda.responsavel) === normalizar(usuarioLogado.nome);
}

// Define se o botao Editar aparece conforme perfil, responsabilidade e status.
function podeEditarDemanda(demanda) {
    if (!usuarioLogado) return false;
    if (PERFIS_QUE_EDITAM.includes(usuarioLogado.perfil)) return true;
    if (usuarioLogado.perfil !== "Membro da Equipe") return false;

    const status = normalizar(demanda.status);
    const podeAvancar = status.includes("aberta") || status.includes("andamento");
    return ehResponsavel(demanda) && podeAvancar;
}

// Retorna a classe CSS correspondente a prioridade.
function obterClassePrioridade(prioridade) {
    const p = normalizar(prioridade);
    if (p.includes("critica") || p.includes("crítica")) return "prioridade-critica";
    if (p.includes("alta")) return "prioridade-alta";
    if (p.includes("media") || p.includes("média")) return "prioridade-media";
    return "prioridade-baixa";
}

// Retorna a classe CSS correspondente a classificacao (tipo).
function obterClasseClassificacao(tipo) {
    const t = normalizar(tipo);
    if (t.includes("defeito")) return "classificacao-defeito";
    if (t.includes("melhoria")) return "classificacao-melhoria";
    if (t.includes("documentacao")) return "classificacao-documentacao";
    if (t.includes("tarefa")) return "classificacao-tarefa";
    return "classificacao-padrao";
}

// Retorna a classe CSS de badge correspondente ao status.
function obterClasseStatus(status) {
    const s = normalizar(status);
    if (s.includes("andamento")) return "badge-andamento";
    if (s.includes("revisao")) return "badge-andamento";
    if (s.includes("concluida")) return "badge-concluida";
    if (s.includes("cancelada")) return "badge-atrasada";
    return "badge-pendente";
}

// Verifica se o prazo ja passou para demandas ainda nao concluidas ou canceladas.
function verificarSeEstaAtrasada(demanda) {
    if (!demanda.prazoFinalizar) return false;

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const prazo = new Date(demanda.prazoFinalizar);
    const statusNorm = normalizar(demanda.status);
    const naoFinalizada = !statusNorm.includes("concluida") && !statusNorm.includes("cancelada");

    return prazo < hoje && naoFinalizada;
}

// ------- RESUMO E AUTOCOMPLETE -------
// Atualiza os contadores exibidos nos cards do topo.
function atualizarCards(demandas) {
    document.getElementById("card-total").textContent = demandas.length;
    document.getElementById("card-andamento").textContent =
        demandas.filter(d => normalizar(d.status).includes("andamento")).length;
    document.getElementById("card-concluidas").textContent =
        demandas.filter(d => {
            const s = normalizar(d.status);
            return s.includes("concluida") || s.includes("concluída");
        }).length;
    document.getElementById("card-atrasadas").textContent =
        demandas.filter(d => verificarSeEstaAtrasada(d)).length;
}

// Preenche o datalist com nomes unicos de responsaveis para autocompletar.
function configurarAutocompleteResponsavel(demandas) {
    const inputResponsavel = document.getElementById("input-responsavel");
    const datalist = document.getElementById("lista-responsaveis");
    if (!inputResponsavel || !datalist) return;

    const nomes = [];
    for (const d of demandas) {
        if (d.responsavel && !nomes.includes(d.responsavel)) {
            nomes.push(d.responsavel);
        }
    }

    datalist.innerHTML = nomes.map(nome => `<option value="${escaparHtml(nome)}">`).join("");
}

// ------- PAGINACAO -------
// Altera a pagina atual dentro dos limites validos e re renderiza a tabela.
function irParaPagina(novaPagina) {
    const totalPaginas = Math.max(1, Math.ceil(demandasFiltradas.length / ITENS_POR_PAGINA));
    if (novaPagina < 1 || novaPagina > totalPaginas) return;
    paginaAtual = novaPagina;
    renderizarTabela();
}

// Gera os botoes numericos da janela de paginacao e o botao de proxima pagina.
function renderizarBotoesPaginacao() {
    const container = document.getElementById("paginacao-botoes");
    if (!container) return;

    container.innerHTML = "";
    const total = demandasFiltradas.length;
    if (total === 0) return;

    const totalPaginas = Math.max(1, Math.ceil(total / ITENS_POR_PAGINA));
    let inicio = Math.max(1, paginaAtual - 1);
    let fim = Math.min(totalPaginas, inicio + 2);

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

// ------- TABELA -------
// Renderiza as linhas da pagina atual, o contador de itens e a paginacao.
function renderizarTabela() {
    const tbody = document.getElementById("tabela-demandas");
    const textoPaginacao = document.getElementById("texto-paginacao");
    if (!tbody) return;

    tbody.innerHTML = "";
    const total = demandasFiltradas.length;

    if (total === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;">Nenhuma demanda encontrada.</td></tr>`;
        if (textoPaginacao) textoPaginacao.textContent = `Exibindo 0 de ${todasDemandas.length} demandas`;
        renderizarBotoesPaginacao();
        return;
    }

    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
    const fim = inicio + ITENS_POR_PAGINA;
    const itensPagina = demandasFiltradas.slice(inicio, fim);

    if (textoPaginacao) {
        textoPaginacao.textContent = `Exibindo ${itensPagina.length} de ${total} demandas`;
    }

    for (const d of itensPagina) {
        const idFormatado = "#" + String(d.id).padStart(4, "0");
        const classificacaoTexto = formatarClassificacao(d.tipo ?? d.classificacao);
        const responsavelNome = d.responsavel || "Não atribuído";
        const prazo = d.prazoFinalizar
            ? new Date(d.prazoFinalizar).toLocaleDateString("pt-BR")
            : "Sem prazo";
        const linkEditar = podeEditarDemanda(d)
            ? `<a href="cadastro-edicao-demanda.html?id=${encodeURIComponent(d.id)}" class="btn btn-primario btn-pequeno">Editar</a>`
            : "";

        tbody.innerHTML += `
            <tr>
                <td>${idFormatado}</td>
                <td>
                    <strong>${escaparHtml(d.titulo)}</strong><br>
                    <small>${escaparHtml(d.projeto)}</small>
                </td>
                <td><span class="classificacao ${obterClasseClassificacao(d.tipo ?? d.classificacao)}">${escaparHtml(classificacaoTexto)}</span></td>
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
    }

    renderizarBotoesPaginacao();
}

// ------- FILTROS -------
// Filtra todasDemandas com base nos campos de busca, classificacao, responsavel, status e prioridade.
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

        let bateStatus = true;
        if (statusFiltro && !statusFiltro.includes("todos")) {
            bateStatus = statusItem.includes(statusFiltro);
        }

        const batePrioridade = !prioridadeFiltro || prioridadeFiltro.includes("todas") || prioItem.includes(prioridadeFiltro);

        return bateBusca && bateClassificacao && bateResponsavel && bateStatus && batePrioridade;
    });

    paginaAtual = 1;
    renderizarTabela();
}


// ------- CARREGAMENTO E EVENTOS -------
// Confirma a sessao do usuario, busca /demandas na API e inicializa a tela.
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

// Registra os listeners de filtragem automatica e limpeza apos o DOM carregar.
document.addEventListener("DOMContentLoaded", () => {
    carregarDemandas();

    const form = document.getElementById("form-filtros");
    const inputBusca = document.getElementById("input-busca");
    const selectClassificacao = document.getElementById("classificacao");
    const inputResponsavel = document.getElementById("input-responsavel");
    const selectStatus = document.getElementById("status");
    const selectPrioridade = document.getElementById("prioridade");

    if (form) {
        form.addEventListener("submit", event => {
            event.preventDefault();
            aplicarFiltros(event);
        });
    }
    if (inputBusca) {
        inputBusca.addEventListener("input", () => aplicarFiltros());
    }
    if (selectClassificacao) {
        selectClassificacao.addEventListener("change", () => aplicarFiltros());
    }
    if (inputResponsavel) {
        inputResponsavel.addEventListener("input", () => aplicarFiltros());
        inputResponsavel.addEventListener("change", () => aplicarFiltros());
    }
    if (selectStatus) {
        selectStatus.addEventListener("change", () => aplicarFiltros());
    }
    if (selectPrioridade) {
        selectPrioridade.addEventListener("change", () => aplicarFiltros());
    }
});
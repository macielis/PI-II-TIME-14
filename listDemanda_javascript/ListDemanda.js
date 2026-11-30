// ARQUIVO: ListDemandaVal.js
// AUTOR: RAMIRO ALEXANDER SEMPERTEGUI RODAS
// DESCRIÇÃO: IMPLEMENTAÇÃO DAS ROTAS PARA A PÁGINA ListDemanda.html
// ESFORÇO: 8 HORAS

let todasDemandas = [];
let demandasFiltradas = [];
let paginaAtual = 1;
const ITENS_POR_PAGINA = 10;

function removerAcentos(texto) {
    if (!texto) return "";
    return String(texto).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function gerarIniciais(nome) {
    if (!nome) return "--";
    const partes = nome.trim().split(" ").filter(Boolean);
    if (partes.length === 1) return partes.at(0).substring(0, 2).toUpperCase();
    return (partes.at(0).charAt(0) + partes.at(-1).charAt(0)).toUpperCase();
}

function obterClassePrioridade(prioridade) {
    const p = removerAcentos(prioridade);
    if (p.includes("critica")) return "prioridade-critica";
    if (p.includes("alta")) return "prioridade-alta";
    if (p.includes("media")) return "prioridade-media";
    return "prioridade-baixa";
}

function obterClasseStatus(status) {
    const s = removerAcentos(status);
    if (s.includes("andamento")) return "badge-andamento";
    if (s.includes("concluida")) return "badge-concluida";
    if (s.includes("atrasada")) return "badge-atrasada";
    return "badge-pendente";
}

function verificarSeEstaAtrasada(demanda) {
    if (removerAcentos(demanda.status).includes("atrasada")) return true;
    if (!demanda.prazoFinalizar) return false;

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const prazo = new Date(demanda.prazoFinalizar);
    const statusNorm = removerAcentos(demanda.status);
    const naoFinalizada = !statusNorm.includes("concluida") && !statusNorm.includes("cancelada");
    return prazo < hoje && naoFinalizada;
}

function obterCamposDeFiltro() {
    const inputs = Array.from(document.querySelectorAll("input[type='text'], input:not([type])"));
    const selects = Array.from(document.querySelectorAll("select"));

    return {
        inputBusca: document.getElementById("input-busca") || inputs.at(0),
        inputResponsavel: document.getElementById("input-responsavel") || inputs.at(1),
        selectStatus: document.getElementById("select-status") || selects.at(0),
        selectPrioridade: document.getElementById("select-prioridade") || selects.at(1)
    };
}

function configurarAutocompleteResponsavel(demandas) {
    const { inputResponsavel } = obterCamposDeFiltro();
    if (!inputResponsavel) return;

    let datalist = document.getElementById("lista-responsaveis");
    if (!datalist) {
        datalist = document.createElement("datalist");
        datalist.id = "lista-responsaveis";
        document.body.appendChild(datalist);
    }
    inputResponsavel.setAttribute("list", "lista-responsaveis");

    const nomesUnicos = [...new Set(demandas.map(d => d.responsavel).filter(Boolean))];
    datalist.innerHTML = nomesUnicos.map(nome => `<option value="${nome}">`).join("");
}

function atualizarCards(demandas) {
    const total = demandas.length;
    const emAndamento = demandas.filter(d => removerAcentos(d.status).includes("andamento")).length;
    const concluidas = demandas.filter(d => removerAcentos(d.status).includes("concluida")).length;
    const atrasadas = demandas.filter(d => verificarSeEstaAtrasada(d)).length;

    const cardTotal = document.getElementById("card-total");
    const cardAndamento = document.getElementById("card-andamento");
    const cardConcluidas = document.getElementById("card-concluidas");
    const cardAtrasadas = document.getElementById("card-atrasadas");

    if (cardTotal) cardTotal.textContent = total;
    if (cardAndamento) cardAndamento.textContent = emAndamento;
    if (cardConcluidas) cardConcluidas.textContent = concluidas;
    if (cardAtrasadas) cardAtrasadas.textContent = atrasadas;
}

function irParaPagina(novaPagina) {
    const totalPaginas = Math.max(1, Math.ceil(demandasFiltradas.length / ITENS_POR_PAGINA));
    if (novaPagina < 1 || novaPagina > totalPaginas) return;

    paginaAtual = novaPagina;
    renderizarTabela();
}

function renderizarBotoesPaginacao() {
    const containerBotoes = document.getElementById("paginacao-botoes");
    if (!containerBotoes) return;

    const totalFiltrado = demandasFiltradas.length;
    const totalPaginas = Math.max(1, Math.ceil(totalFiltrado / ITENS_POR_PAGINA));

    containerBotoes.innerHTML = "";

    if (totalFiltrado === 0) return;

    // Calcula a janela deslizante de 3 páginas:
    // Pág 1 -> [1, 2, 3] | Pág 2 -> [1, 2, 3] | Pág 3 -> [2, 3, 4] | Pág 4 -> [3, 4, 5]
    let inicioJanela = Math.max(1, paginaAtual - 1);
    let fimJanela = Math.min(totalPaginas, inicioJanela + 2);

    // Garante que mostre até 3 botões quando chegar nas últimas páginas
    if (fimJanela - inicioJanela < 2) {
        inicioJanela = Math.max(1, fimJanela - 2);
    }

    // Cria os botões numéricos (ex: 1, 2, 3 ou 2, 3, 4)
    for (let i = inicioJanela; i <= fimJanela; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = i;

        if (i === paginaAtual) {
            btn.classList.add("ativo", "active");
        }

        btn.addEventListener("click", () => irParaPagina(i));
        containerBotoes.appendChild(btn);
    }

    // Cria o botão de avançar "›"
    const btnProximo = document.createElement("button");
    btnProximo.type = "button";
    btnProximo.innerHTML = "&rsaquo;";
    btnProximo.title = "Próxima página";

    if (paginaAtual >= totalPaginas) {
        btnProximo.disabled = true;
        btnProximo.style.opacity = "0.5";
        btnProximo.style.cursor = "not-allowed";
    } else {
        btnProximo.addEventListener("click", () => irParaPagina(paginaAtual + 1));
    }

    containerBotoes.appendChild(btnProximo);
}

function renderizarTabela() {
    const tbody = document.getElementById("tabela-demandas") || document.querySelector("table tbody");
    const textoPaginacao = document.getElementById("texto-paginacao");
    const totalFiltrado = demandasFiltradas.length;

    if (!tbody) return;
    tbody.innerHTML = "";

    if (totalFiltrado === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;">Nenhuma demanda encontrada.</td></tr>`;
        if (textoPaginacao) {
            textoPaginacao.textContent = `Exibindo 0 de ${todasDemandas.length} demandas`;
        }
        renderizarBotoesPaginacao();
        return;
    }

    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
    const fim = inicio + ITENS_POR_PAGINA;
    const demandasDaAba = demandasFiltradas.slice(inicio, fim);

    if (textoPaginacao) {
        const qtdNaAba = demandasDaAba.length;
        const palavra = totalFiltrado === 1 ? "demanda" : "demandas";
        textoPaginacao.textContent = `Exibindo ${qtdNaAba} de ${totalFiltrado} ${palavra}`;
    }

    demandasDaAba.forEach(d => {
        const idFormatado = "#" + String(d.id).padStart(4, "0");
        const iniciais = gerarIniciais(d.responsavel);
        const responsavelNome = d.responsavel ?? "Não atribuído";
        const classePrioridade = obterClassePrioridade(d.prioridade);
        const classeStatus = obterClasseStatus(d.status);
        const prazo = d.prazoFinalizar 
            ? new Date(d.prazoFinalizar).toLocaleDateString("pt-BR") 
            : "Sem prazo";

        const linha = `
            <tr>
                <td>${idFormatado}</td>
                <td>
                    <strong>${d.titulo}</strong><br>
                    <small>${d.projeto}</small>
                </td>
                <td>
                    <div class="responsavel">
                        <div class="avatar">${iniciais}</div>
                        ${responsavelNome}
                    </div>
                </td>
                <td><span class="prioridade ${classePrioridade}">${d.prioridade}</span></td>
                <td><span class="badge ${classeStatus}">${d.status}</span></td>
                <td>${prazo}</td>
                <td>
                    <div class="acoes-tabela">
                        <a href="detalhes_demanda.html?id=${d.id}" class="btn btn-secundario btn-pequeno">Ver</a>
                        <a href="cadastro-edicao-demanda.html?id=${d.id}" class="btn btn-primario btn-pequeno">Editar</a>
                    </div>
                </td>
            </tr>
        `;
        tbody.innerHTML += linha;
    });

    renderizarBotoesPaginacao();
}

function aplicarFiltros(event) {
    if (event) event.preventDefault();

    const { inputBusca, inputResponsavel, selectStatus, selectPrioridade } = obterCamposDeFiltro();

    const termoBusca = removerAcentos(inputBusca ? inputBusca.value.trim() : "");
    const termoResponsavel = removerAcentos(inputResponsavel ? inputResponsavel.value.trim() : "");
    const filtroStatus = removerAcentos(selectStatus ? selectStatus.value : "");
    const filtroPrioridade = removerAcentos(selectPrioridade ? selectPrioridade.value : "");

    demandasFiltradas = todasDemandas.filter(d => {
        const idFormatado = "#" + String(d.id).padStart(4, "0");

        const bateBusca = !termoBusca || (
            removerAcentos(d.titulo).includes(termoBusca) ||
            removerAcentos(d.projeto).includes(termoBusca) ||
            removerAcentos(idFormatado).includes(termoBusca)
        );

        const bateResponsavel = !termoResponsavel || 
            removerAcentos(d.responsavel).includes(termoResponsavel);

        let bateStatus = true;
        if (filtroStatus && !filtroStatus.includes("todos")) {
            if (filtroStatus.includes("atrasada")) {
                bateStatus = verificarSeEstaAtrasada(d);
            } else if (filtroStatus.includes("pendente")) {
                const s = removerAcentos(d.status);
                bateStatus = s.includes("pendente") || s.includes("aberta");
            } else {
                bateStatus = removerAcentos(d.status).includes(filtroStatus);
            }
        }

        const batePrioridade = !filtroPrioridade || filtroPrioridade.includes("todas") || 
            removerAcentos(d.prioridade).includes(filtroPrioridade);

        return bateBusca && bateResponsavel && bateStatus && batePrioridade;
    });

    paginaAtual = 1;
    renderizarTabela();
}

function limparFiltros(event) {
    if (event) event.preventDefault();

    const { inputBusca, inputResponsavel, selectStatus, selectPrioridade } = obterCamposDeFiltro();

    if (inputBusca) inputBusca.value = "";
    if (inputResponsavel) inputResponsavel.value = "";
    if (selectStatus) selectStatus.selectedIndex = 0;
    if (selectPrioridade) selectPrioridade.selectedIndex = 0;

    demandasFiltradas = [...todasDemandas];
    paginaAtual = 1;
    renderizarTabela();
}

async function carregarDemandas() {
    const tbody = document.getElementById("tabela-demandas") || document.querySelector("table tbody");
    try {
        const resposta = await fetch("/demandas");
        const dados = await resposta.json();
        todasDemandas = Array.isArray(dados) ? dados : [];
        demandasFiltradas = [...todasDemandas];

        atualizarCards(todasDemandas);
        configurarAutocompleteResponsavel(todasDemandas);
        renderizarTabela();
    } catch (erro) {
        console.error("Erro ao buscar demandas:", erro);
        if (tbody) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:red;">Erro ao carregar demandas do servidor.</td></tr>`;
        }
    }
}

document.addEventListener("DOMContentLoaded", () => {
    carregarDemandas();

    const btnAplicar = document.getElementById("btn-aplicar-filtros");
    const btnLimpar = document.getElementById("btn-limpar-filtros");

    if (btnAplicar) {
        btnAplicar.addEventListener("click", aplicarFiltros);
    } else {
        document.querySelectorAll("button").forEach(btn => {
            if (removerAcentos(btn.textContent).includes("aplicar")) {
                btn.addEventListener("click", aplicarFiltros);
            }
        });
    }

    if (btnLimpar) {
        btnLimpar.addEventListener("click", limparFiltros);
    }
});

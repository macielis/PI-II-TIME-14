// Autor: Felipe Ferles Moratori — Dashboard, Reunião 3.
const mensagem = document.querySelector("#mensagemdashboard");
const linhasDemandas = document.querySelector("#linhas-demandas");

function normalizarStatus(status) {
    return (status ?? "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function mostrarEstadoTabela(texto) {
    const linha = linhasDemandas.insertRow();
    const celula = linha.insertCell();
    celula.colSpan = 5;
    celula.textContent = texto;
}

function atualizarTotais(demandas) {
    const agora = new Date();
    const mesAtual = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`;
    const demandasDoMes = demandas.filter(demanda => demanda.dataCriacao?.startsWith(mesAtual + "-"));
    const contarStatus = (lista, status) => lista.filter(demanda => normalizarStatus(demanda.status) === status).length;

    const totais = {
        total: demandas.length,
        responsaveis: new Set(demandas.map(demanda => demanda.responsavelId).filter(id => id != null)).size,
        andamento: contarStatus(demandas, "em andamento"),
        concluidas: contarStatus(demandas, "concluida"),
        mes: demandasDoMes.length,
        mesConcluidas: contarStatus(demandasDoMes, "concluida"),
        mesAbertas: contarStatus(demandasDoMes, "aberta")
    };

    document.querySelectorAll("[data-total]").forEach(campo => {
        campo.textContent = totais[campo.dataset.total];
    });
}

function mostrarDemandasRecentes(demandas) {
    linhasDemandas.replaceChildren();
    if (demandas.length === 0) {
        mostrarEstadoTabela("Nenhuma demanda cadastrada.");
        return;
    }

    const classesStatus = new Map([
        ["aberta", "pendente"],
        ["em andamento", "andamento"],
        ["concluida", "concluido"]
    ]);
    const recentes = [...demandas].sort((a, b) =>
        (b.dataCriacao ?? "").localeCompare(a.dataCriacao ?? "") || b.id - a.id
    ).slice(0, 5);

    for (const demanda of recentes) {
        const linha = linhasDemandas.insertRow();
        const link = document.createElement("a");
        link.href = "detalhes_demanda.html?id=" + encodeURIComponent(demanda.id);
        link.textContent = demanda.titulo || "#" + demanda.id;
        linha.insertCell().append(link);
        linha.insertCell().textContent = demanda.responsavel || "Sem responsável";
        linha.insertCell().textContent = demanda.dataCriacao?.split("-").reverse().join("/") || "—";
        linha.insertCell().textContent = demanda.projeto || "—";

        const status = document.createElement("span");
        status.classList.add("status");
        const classe = classesStatus.get(normalizarStatus(demanda.status));
        if (classe) status.classList.add(classe);
        status.textContent = demanda.status || "—";
        linha.insertCell().append(status);
    }
}

async function carregarDashboard() {
    try {
        const resposta = await fetch("/demandas", { signal: AbortSignal.timeout(15000) });
        if (resposta.status === 401) {
            window.location.replace("/login.html");
            return;
        }

        const dados = await resposta.json();
        if (!resposta.ok || !Array.isArray(dados)) {
            throw new Error(dados?.mensagem || "Não foi possível carregar as demandas.");
        }
        mostrarDemandasRecentes(dados);
        atualizarTotais(dados);
    } catch (erro) {
        linhasDemandas.replaceChildren();
        mostrarEstadoTabela(erro instanceof TypeError || erro.name === "TimeoutError"
            ? "Não foi possível conectar ao servidor para carregar as demandas."
            : erro.message);
    }
}

document.querySelectorAll('[data-acao="indisponivel"]').forEach(link => {
    link.addEventListener("click", evento => {
        evento.preventDefault();
        const nome = link.querySelector("strong") || link;
        mensagem.textContent = nome.textContent.trim() + ": esta tela ainda não está disponível nesta versão.";
        mensagem.hidden = false;
        mensagem.focus();
    });
});

void carregarDashboard();

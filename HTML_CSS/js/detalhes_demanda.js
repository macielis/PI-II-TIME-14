/*
  Arquivo: detalhes_demanda.js
  Autor: Gabriel Hernandes batista
  Descrição: validações e geração de objeto JSON para o backend
  Esforço: 6h
 */

const formulario = document.querySelector("#form_comentario");
const campoComentario = document.querySelector("#comentario_id");
const erroComentario = document.querySelector("#erro_comentario");
const parametros = new URLSearchParams(window.location.search);
const demandaId = parametros.get("id");

function mostrarErro(campo, elementoErro, mensagem) {
    campo.classList.add("is-invalid");
    elementoErro.innerText = mensagem;
}

function limparErro() {
    campoComentario.classList.remove("is-invalid");
    erroComentario.innerText = "";
}

async function carregarComentarios() {
    const lista = document.getElementById("listaComentarios");

    try {
        const comentarios = await listarComentariosApi(demandaId);
        lista.innerHTML = "";

        comentarios.forEach((c) => {
            lista.innerHTML +=
                '<div class="comentario">' +
                    "<p><strong>" + c.autor + "</strong></p>" +
                    "<p>" + c.texto + "</p>" +
                    "<p>" + new Date(c.dataCriacao).toLocaleString("pt-BR") + "</p>" +
                "</div>";
        });
    } catch (erro) {
        lista.innerHTML = "<p>" + erro.message + "</p>";
    }
}

async function carregarHistorico() {
    const lista = document.getElementById("listaHistorico");

    try {
        const historico = await listarHistoricoApi(demandaId);
        lista.innerHTML = "";

        historico.forEach((h) => {
            const data = new Date(h.dataHistorico);

            lista.innerHTML +=
                '<li class="historico_item">' +
                    '<div class="historico_data">' +
                        '<time>' + data.toLocaleDateString("pt-BR") + '</time>' +
                        '<time>às ' + data.toLocaleTimeString("pt-BR", {
                            hour: "2-digit",
                            minute: "2-digit"
                        }) + '</time>' +
                    '</div>' +
                    '<p class="historico_texto">' +
                        '<strong>' + h.usuario + '</strong> ' +
                        h.descricao +
                    '</p>' +
                '</li>';
        });

    } catch (erro) {
        lista.innerHTML = "<li>" + erro.message + "</li>";
    }
}

function preencherCampo(id, valor) {
    const elemento = document.getElementById(id);

    if (elemento) {
        elemento.textContent = valor ?? "Não informado";
    }
}

async function carregarDemanda() {
    try {
        const demanda = await buscarDemandaApi(demandaId);

        preencherCampo("idDemanda", "#" + demanda.id);
        preencherCampo("statusDemanda", demanda.status);
        preencherCampo("statusDetalheDemanda", demanda.status);
        preencherCampo("prioridadeDemanda", demanda.prioridade);
        preencherCampo("tipoDemanda", demanda.tipo);
        preencherCampo("tipoDemandaInfo", demanda.tipo);
        preencherCampo("descricaoDemanda", demanda.descricao);
        preencherCampo("projetoDemanda", demanda.projeto);
        preencherCampo("responsavelDemanda", demanda.responsavel || "Não atribuído");
        preencherCampo("prazoDemanda", demanda.prazoFinalizar);
        preencherCampo("dataCriacaoDemanda", demanda.dataCriacao);
        preencherCampo("dataAtualizacaoDemanda", demanda.dataUltimaAtualizacao);

        const botaoEditar = document.getElementById("btnEditarDemanda");
        if (botaoEditar) {
            botaoEditar.style.display = demanda.podeEditar ? "" : "none";
            botaoEditar.onclick = () => {
                window.location.href = `cadastro-edicao-demanda.html?id=${demandaId}`;
            };
        }

    } catch (erro) {
        console.error("Erro ao carregar demanda:", erro);
        alert("Não foi possível carregar os dados da demanda: " + erro.message);
    }
}


//===============================================

//Validação em JS para o comentário.
formulario.addEventListener("submit", async function (event) {
    event.preventDefault();
    limparErro();

    const comentario = campoComentario.value.trim();

    if (comentario === "") {
        mostrarErro(campoComentario, erroComentario, "O comentário é obrigatório!");
    } else if (comentario.length < 3) {
        mostrarErro(campoComentario, erroComentario, "O comentário deve ter pelo menos 3 caracteres");
    } else if (comentario.length > 500) {
        mostrarErro(campoComentario, erroComentario, "O comentário pode ter no máximo 500 caracteres");
    } else {
        const dadosComentario = {
//Inativado para funcionar com a sessão criada
            /* usuarioId: 1, */
//Nome da chave e comentario digitado.
            texto: comentario
        };

        try {
            await cadastrarComentarioApi(demandaId, dadosComentario);
            campoComentario.value = "";
            await carregarComentarios();
        } catch (erro) {
            mostrarErro(campoComentario, erroComentario, erro.message);
        }
    }
});

campoComentario.addEventListener("input", limparErro);
carregarComentarios();
carregarDemanda();
carregarHistorico();
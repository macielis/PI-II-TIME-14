/*
  Arquivo: detalhes_api.js
  Autor: Gabriel Hernandes Batista
  Descrição: integração com as rotas para a tela de detalhes
  Esforço: 4H
 */

const API_BASE_URL = "";



//GET demandas pelo ID
async function buscarDemandaApi(demandaId) {
    const resposta = await fetch(API_BASE_URL + "/demandas/" + demandaId);
    const dados = await resposta.json();

//Caso propriedade mensagem ou texto padrão
    if (!resposta.ok) {
        throw new Error(dados.mensagem || "Erro na requisição");
    }

    return dados;
}



//GET comentários de uma demanda através do seu ID
async function listarComentariosApi(demandaId) {
    const resposta = await fetch(API_BASE_URL + "/demandas/" + demandaId + "/comentarios");
    const dados = await resposta.json();

    if (!resposta.ok) {
        throw new Error(dados.mensagem || "Erro na requisição");
    }

    return dados;
}



//POST de um novo comentário associado a uma demanda específica
async function cadastrarComentarioApi(demandaId, comentario) {
    const resposta = await fetch(API_BASE_URL + "/demandas/" + demandaId + "/comentarios", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(comentario)
    });
    const dados = await resposta.json();

    if (!resposta.ok) {
        throw new Error(dados.mensagem || "Erro na requisição");
    }

    return dados;
}



//GET históricos pelo ID
async function listarHistoricoApi(demandaId) {
    const resposta = await fetch(
        API_BASE_URL + "/demandas/" + demandaId + "/historico"
    );

    const dados = await resposta.json();

    if (!resposta.ok) {
        throw new Error(dados.mensagem || "Erro na requisição");
    }

    return dados;
}
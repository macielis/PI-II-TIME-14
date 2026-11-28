"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
//O Router permite dividir as rotas em arquivos diferentes.
const database_1 = require("../database");
const express_1 = require("express");
/* import { demandas, comentarios, usuarios } from "../data/dados"; */
const rota = (0, express_1.Router)();
//A ROTA 1 ESTÁ PRONTA NO BACKEND, MAS NÃO ESTÁ LIGADA NA TELA!!! (falta ids no HTML, a função para carregardemanda e chamar a mesma)
//Rota 1 mostra todos os campos de uma demanda específica determinada pelo id.
rota.get("/:id", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const id = Number(req.params.id);
    let conn;
    try {
        conn = yield (0, database_1.getConn)();
        const result = yield conn.execute(`SELECT id_demanda AS "id",
                    id_projeto AS "projetoId",
                    titulo AS "titulo",
                    descricao AS "descricao",
                    status AS "status",
                    prioridade AS "prioridade",
                    tipo AS "tipo",
                    prazo_finalizar AS "prazoFinalizar",
                    data_criacao AS "dataCriacao",
                    data_ultima_atualizacao AS "dataUltimaAtualizacao"
             FROM demandas
             WHERE id_demanda = :id`, { id });
        const demanda = (_a = result.rows) === null || _a === void 0 ? void 0 : _a[0];
        if (!demanda) {
            return res.status(404).json({ mensagem: "Demanda não encontrada!" });
        }
        return res.status(200).json(demanda);
    }
    catch (erro) {
        console.error(erro);
        return res.status(500).json({ mensagem: "Erro ao buscar demanda!" });
    }
    finally {
        if (conn)
            yield conn.close();
    }
}));
//Rota 2 vai listar os comentários de uma demanda.
rota.get("/:id/comentarios", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const id = Number(req.params.id);
    let conn;
    try {
        conn = yield (0, database_1.getConn)();
        const demanda = yield conn.execute(`SELECT id_demanda FROM demandas WHERE id_demanda = :id`, { id });
        if (!demanda.rows || demanda.rows.length === 0) {
            return res.status(404).json({ mensagem: "Demanda não encontrada!" });
        }
        const result = yield conn.execute(`SELECT c.id_comentario AS "id",
                    c.id_demanda AS "demandaId",
                    c.id_usuario AS "usuarioId",
                    u.nome AS "autor",
                    c.texto AS "texto",
                    c.data_criacao AS "dataCriacao"
             FROM comentarios c
             JOIN usuarios u ON u.id_usuario = c.id_usuario
             WHERE c.id_demanda = :id
             ORDER BY c.data_criacao, c.id_comentario`, { id });
        return res.status(200).json((_a = result.rows) !== null && _a !== void 0 ? _a : []);
    }
    catch (erro) {
        console.error(erro);
        return res.status(500).json({ mensagem: "Erro ao buscar comentários!" });
    }
    finally {
        if (conn)
            yield conn.close();
    }
}));
//Rota 3 vai criar um novo comentário.
rota.post("/:id/comentarios", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const demandaId = Number(req.params.id);
    const { usuarioId, texto } = req.body;
    if (typeof texto !== "string" || texto.trim() === "") {
        return res.status(400).json({ mensagem: "O comentário não deve ser vazio!" });
    }
    let conn;
    try {
        conn = yield (0, database_1.getConn)();
        const demanda = yield conn.execute(`SELECT id_demanda FROM demandas WHERE id_demanda = :demandaId`, { demandaId });
        if (!demanda.rows || demanda.rows.length === 0) {
            return res.status(404).json({ mensagem: "Demanda não encontrada!" });
        }
        const usuario = yield conn.execute(`SELECT id_usuario FROM usuarios WHERE id_usuario = :usuarioId`, { usuarioId });
        if (!usuario.rows || usuario.rows.length === 0) {
            return res.status(404).json({ mensagem: "Usuário não encontrado!" });
        }
        //O ID e a data estão sendo gerados pelo próprio banco
        yield conn.execute(`INSERT INTO comentarios (id_demanda, id_usuario, texto)
             VALUES (:demandaId, :usuarioId, :texto)`, { demandaId, usuarioId, texto: texto.trim() }, { autoCommit: true });
        return res.status(201).json({ mensagem: "Comentário enviado com sucesso!" });
    }
    catch (erro) {
        console.error(erro);
        return res.status(500).json({ mensagem: "Erro ao enviar comentário!" });
    }
    finally {
        if (conn)
            yield conn.close();
    }
}));
exports.default = rota;
//# sourceMappingURL=detalhe_rotas.js.map
/* 
  Arquivo: detalhe_rotas.ts
  Autor: Gabriel Hernandes Batista
  Descrição: Rotas de busca de demandas e inserção de comentários
  Esforço: 9H
 */

//O Router permite dividir as rotas em arquivos diferentes.
import { getConn } from "../database";
import {Request, Response, Router } from "express";
/* import { demandas, comentarios, usuarios } from "../data/dados"; */

const rota = Router();

// Rota 0: Lista todas as demandas cadastradas. Atribuição: Ramiro Alexander Sempertegui Rodas
rota.get("/", async (req, res) => {
    let conn;
    try {
        conn = await getConn();
        const result = await conn.execute(
            `SELECT d.id_demanda AS "id",
                    d.titulo AS "titulo",
                    p.nome_projeto AS "projeto",
                    r.nome AS "responsavel",
                    r.id_usuario AS "responsavelId",
                    d.prioridade AS "prioridade",
                    d.tipo AS "tipo",
                    d.status AS "status",
                    TO_CHAR(d.data_criacao, 'YYYY-MM-DD') AS "dataCriacao",
                    d.prazo_finalizar AS "prazoFinalizar"
             FROM demandas d
             JOIN projetos p ON p.id_projeto = d.id_projeto
             LEFT JOIN usuarios r ON r.id_usuario = d.id_responsavel
             ORDER BY d.id_demanda DESC`
        );
        return res.status(200).json(result.rows ?? []);
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ mensagem: "Erro ao listar demandas!" });
    } finally {
        if (conn) await conn.close();
    }
});



//Rota 1 mostra todos os campos de uma demanda específica determinada pelo id.
rota.get("/:id", async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    let conn;
    try {
        conn = await getConn();
        const result = await conn.execute(
            `SELECT d.id_demanda AS "id",
                d.id_projeto AS "projetoId",
                p.nome_projeto AS "projeto",
                d.id_usuario AS "criadorId",
                d.id_responsavel AS "responsavelId",
                r.nome AS "responsavel",
                d.titulo AS "titulo",
                d.descricao AS "descricao",
                d.status AS "status",
                d.prioridade AS "prioridade",
                d.tipo AS "tipo",
                d.prazo_finalizar AS "prazoFinalizar",
                d.data_criacao AS "dataCriacao",
                d.data_ultima_atualizacao AS "dataUltimaAtualizacao"
            FROM demandas d
            JOIN projetos p ON p.id_projeto = d.id_projeto
            LEFT JOIN usuarios r ON r.id_usuario = d.id_responsavel
             WHERE d.id_demanda = :id`,
//Do JOIN até o WHERE está retornando a demanda com o ":id", projeto e usuário vinculado.
            { id }
        );

        const demanda = result.rows?.[0] as {
            id: number;
            projetoId: number;
            responsavelId: number | null;
            [key: string]: unknown;
        } | undefined;

        if (!demanda) {
            return res.status(404).json({ mensagem: "Demanda não encontrada!" });
        }

        const usuario = req.session.usuario;
        let podeEditar = false;

        if (usuario) {
            if (usuario.perfil === "Administrador") {
                podeEditar = true;
            } else if (usuario.perfil === "Lider de Projeto") {
//Consulta a tabela vinculado para ver se o lider esta vinculado ao projeto da demanda.
                const vinculo = await conn.execute(
                    `SELECT 1
                       FROM vinculado
                      WHERE id_usuario = :usuarioId
                        AND id_projeto = :projetoId
                      FETCH FIRST 1 ROWS ONLY`,
                    { usuarioId: usuario.id, projetoId: demanda.projetoId }
                );
                podeEditar = (vinculo.rows?.length ?? 0) > 0;
            } else if (usuario.perfil === "Membro da Equipe") {
                podeEditar = demanda.responsavelId === usuario.id;
            }
        }

        return res.status(200).json({ ...demanda, podeEditar });
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ mensagem: "Erro ao buscar demanda!" });
    } finally {
        if (conn) await conn.close();
    }
});




//Rota 2 vai listar os comentários de uma demanda.
rota.get("/:id/comentarios", async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    let conn;
    try {
        conn = await getConn();

        const demanda = await conn.execute(
            `SELECT id_demanda FROM demandas WHERE id_demanda = :id`,
            { id }
        );

        if (!demanda.rows || demanda.rows.length === 0) {
            return res.status(404).json({ mensagem: "Demanda não encontrada!" });
        }

        const result = await conn.execute(
            `SELECT c.id_comentario AS "id",
                    c.id_demanda AS "demandaId",
                    c.id_usuario AS "usuarioId",
                    u.nome AS "autor",
                    c.texto AS "texto",
                    c.data_criacao AS "dataCriacao"
             FROM comentarios c
             JOIN usuarios u ON u.id_usuario = c.id_usuario
             WHERE c.id_demanda = :id
             ORDER BY c.data_criacao, c.id_comentario`,
//Do JOIN até ORDER é buscado os comentários da demanda juntamente com o seu autor.
            { id }
        );

        return res.status(200).json(result.rows ?? []);
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ mensagem: "Erro ao buscar comentários!" });
    } finally {
        if (conn) await conn.close();
    }
});




//Rota 3 vai criar um novo comentário.
rota.post("/:id/comentarios", async (req: Request, res: Response) => {
    const demandaId = Number(req.params.id);
    const { texto } = req.body;

    const usuarioId = req.session.usuario?.id;

    if (!usuarioId) {
        return res.status(401).json({ mensagem: "Faça login para continuar." });
    }  

    if (typeof texto !== "string" || texto.trim() === "") {
        return res.status(400).json({ mensagem: "O comentário não deve ser vazio!" });
    }

    if (texto.trim().length > 500) {
        return res.status(400).json({ mensagem: "O comentário deve ter no máximo 500 caracteres!" });
    }

    let conn;
    try {
        conn = await getConn();

        const demanda = await conn.execute(
            `SELECT id_demanda FROM demandas WHERE id_demanda = :demandaId`,
            { demandaId }
        );

        if (!demanda.rows || demanda.rows.length === 0) {
            return res.status(404).json({ mensagem: "Demanda não encontrada!" });
        }

        await conn.execute(
            `INSERT INTO comentarios (id_demanda, id_usuario, texto)
             VALUES (:demandaId, :usuarioId, :texto)`,
            { demandaId, usuarioId, texto: texto.trim() },
            { autoCommit: true }
        );
        

        return res.status(201).json({ mensagem: "Comentário enviado com sucesso!" });
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ mensagem: "Erro ao enviar comentário!" });
    } finally {
        if (conn) await conn.close();
    }
});




rota.get("/:id/historico", async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    let conn;

    try {
        conn = await getConn();

        const result = await conn.execute(
            `SELECT
                h.id_historico AS "id",
                h.id_demanda AS "demandaId",
                u.nome AS "usuario",
                h.data_historico AS "dataHistorico",
                h.descricao_alteracao AS "descricao"
             FROM historico_alteracoes h
             JOIN usuarios u ON u.id_usuario = h.id_usuario
             WHERE h.id_demanda = :id
             ORDER BY h.data_historico DESC, h.id_historico DESC`,
//Do JOIN até ORDER é buscado os históricos da demanda, além do nome de quem fez a alteração.
            { id }
        );

        return res.status(200).json(result.rows ?? []);

    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ mensagem: "Erro ao buscar histórico!" });
    } finally {
        if (conn) await conn.close();
    }
});

export default rota;

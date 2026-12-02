/*
  Arquivo: responsaveis_rotas.ts
  Autor: Ramiro Alexander Sempertegui Rodas
  Descrição: Rotas da página de responsáveis, e atribuição de permissões respectivas
  Esforço: 6H
*/

// ------- IMPORTACOES DE ROTAS, BANCO E MIDDLEWARE DE PERFIL -------
import { Router } from "express";
import { getConn } from "../database";
import { exigirPerfil } from "../autenticacao";

// ------- INTERFACES DE TIPAGEM DAS CONSULTAS SQL -------
interface LinhaResponsavel {
    id: number;
    nome: string;
    email: string;
    perfil: string;
    demandasAtivas: number;
}

interface LinhaDemanda {
    id: number;
    projetoId: number;
    responsavelId: number | null;
    responsavel: string | null;
}

interface LinhaUsuario {
    id: number;
    nome: string;
}

// ------- ROTA GET PARA LISTAR RESPONSAVEIS POR PERFIL -------
export const rotaResponsaveis = Router();

rotaResponsaveis.get("/", exigirPerfil("Administrador", "Lider de Projeto"), async (req, res) => {
    const usuario = req.session.usuario!;
    let conn;
    try {
        conn = await getConn();

        // ------- CONSULTAS SQL POR PERFIL DE USUARIO -------
        const sqlAdministrador =
            `SELECT u.id_usuario AS "id", u.nome AS "nome", u.email AS "email", u.perfil AS "perfil",
                    (SELECT COUNT(*) FROM demandas d
                      WHERE d.id_responsavel = u.id_usuario
                        AND d.status NOT IN ('Concluida', 'Cancelada')) AS "demandasAtivas"
               FROM usuarios u
              ORDER BY u.nome`;

        const sqlLider =
            `SELECT u.id_usuario AS "id", u.nome AS "nome", u.email AS "email", u.perfil AS "perfil",
                    (SELECT COUNT(*) FROM demandas d
                      WHERE d.id_responsavel = u.id_usuario
                        AND d.status NOT IN ('Concluida', 'Cancelada')
                        AND EXISTS (SELECT 1 FROM vinculado vd
                                     WHERE vd.id_projeto = d.id_projeto
                                       AND vd.id_usuario = :liderDemandas)) AS "demandasAtivas"
               FROM usuarios u
              WHERE u.id_usuario = :liderProprio
                 OR EXISTS (SELECT 1 FROM vinculado vu
                              JOIN vinculado vl ON vl.id_projeto = vu.id_projeto
                             WHERE vu.id_usuario = u.id_usuario
                               AND vl.id_usuario = :liderVinculo)
              ORDER BY u.nome`;

        // ------- EXECUCAO DA CONSULTA E RETORNO JSON -------
        const resultado = usuario.perfil === "Administrador"
            ? await conn.execute<LinhaResponsavel>(sqlAdministrador)
            : await conn.execute<LinhaResponsavel>(sqlLider, {
                liderDemandas: usuario.id,
                liderProprio: usuario.id,
                liderVinculo: usuario.id
            });

        return res.status(200).json(resultado.rows ?? []);
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ mensagem: "Erro ao listar responsáveis!" });
    } finally {
        if (conn) await conn.close();
    }
});

// ------- ROTA PATCH PARA ATRIBUIR RESPONSAVEL A DEMANDA -------
export const rotaAtribuicao = Router();

rotaAtribuicao.patch("/:id/responsavel", exigirPerfil("Administrador", "Lider de Projeto"), async (req, res) => {
    // ------- VALIDACAO DE PARAMETROS E CORPO DA REQUISICAO -------
    const usuario = req.session.usuario!;
    const demandaId = Number(req.params.id);
    const novoResponsavelId = Number(req.body?.responsavelId);

    if (!Number.isInteger(demandaId) || demandaId <= 0
        || !Number.isInteger(novoResponsavelId) || novoResponsavelId <= 0) {
        return res.status(400).json({ mensagem: "Informe uma demanda e um responsável válidos." });
    }

    let conn;
    try {
        conn = await getConn();

        // ------- BUSCA DA DEMANDA E VERIFICACAO DE ACESSO DO LIDER -------
        const demandas = await conn.execute<LinhaDemanda>(
            `SELECT d.id_demanda AS "id", d.id_projeto AS "projetoId",
                    d.id_responsavel AS "responsavelId", r.nome AS "responsavel"
               FROM demandas d
               LEFT JOIN usuarios r ON r.id_usuario = d.id_responsavel
              WHERE d.id_demanda = :demandaId`,
            { demandaId }
        );
        const demanda = demandas.rows?.[0];

        let podeVer = !!demanda;
        if (demanda && usuario.perfil !== "Administrador") {
            const vinculo = await conn.execute(
                `SELECT 1 AS "ok" FROM vinculado
                  WHERE id_usuario = :usuarioId AND id_projeto = :projetoId`,
                { usuarioId: usuario.id, projetoId: demanda.projetoId }
            );
            podeVer = (vinculo.rows?.length ?? 0) > 0;
        }
        if (!demanda || !podeVer) {
            return res.status(404).json({ mensagem: "Demanda não encontrada!" });
        }

        // ------- VALIDACAO DO NOVO RESPONSAVEL NO PROJETO -------
        const candidatos = await conn.execute<LinhaUsuario>(
            `SELECT u.id_usuario AS "id", u.nome AS "nome"
               FROM usuarios u
              WHERE u.id_usuario = :novoId
                AND (u.perfil = 'Administrador'
                     OR EXISTS (SELECT 1 FROM vinculado v
                                 WHERE v.id_usuario = u.id_usuario
                                   AND v.id_projeto = :projetoId))`,
            { novoId: novoResponsavelId, projetoId: demanda.projetoId }
        );
        const novoResponsavel = candidatos.rows?.[0];
        if (!novoResponsavel) {
            return res.status(400).json({ mensagem: "Responsável inválido ou não vinculado ao projeto da demanda." });
        }

        // ------- RETORNO ANTECIPADO SE RESPONSAVEL JA ESTIVER ATRIBUIDO -------
        if (demanda.responsavelId === novoResponsavel.id) {
            return res.status(200).json({
                mensagem: "A demanda já está com esse responsável.",
                responsavelId: novoResponsavel.id,
                responsavel: novoResponsavel.nome
            });
        }

        // ------- ATUALIZACAO DA DEMANDA, HISTORICO E COMMIT -------
        const descricao = demanda.responsavel
            ? `Responsável alterado de "${demanda.responsavel}" para "${novoResponsavel.nome}".`
            : `Responsável definido como "${novoResponsavel.nome}".`;

        await conn.execute(
            `UPDATE demandas
                SET id_responsavel = :novoId, data_ultima_atualizacao = SYSDATE
              WHERE id_demanda = :demandaId`,
            { novoId: novoResponsavel.id, demandaId }
        );
        await conn.execute(
            `INSERT INTO historico_alteracoes (id_demanda, id_usuario, descricao_alteracao)
             VALUES (:demandaId, :usuarioId, :descricao)`,
            { demandaId, usuarioId: usuario.id, descricao }
        );
        await conn.commit();

        return res.status(200).json({
            mensagem: "Responsável atualizado com sucesso!",
            responsavelId: novoResponsavel.id,
            responsavel: novoResponsavel.nome
        });
    } catch (erro) {
        // ------- ROLLBACK EM CASO DE ERRO E FECHAMENTO DA CONEXAO -------
        console.error(erro);
        if (conn) {
            try { await conn.rollback(); } catch { /* sem transação aberta */ }
        }
        return res.status(500).json({ mensagem: "Erro ao atribuir responsável!" });
    } finally {
        if (conn) await conn.close();
    }
});
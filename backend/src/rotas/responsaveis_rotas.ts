/*
  Arquivo: responsaveis_rotas.ts
  Autor: Ramiro Alexander Sempertegui Rodas
  Descrição: Rotas da página de responsáveis e permissões por perfil
  Esforço: 6H
*/

import { Router } from "express";
import { getConn } from "../database";
import { exigirPerfil } from "../autenticacao";

// Formato esperado de cada linha retornada na listagem de responsáveis
interface LinhaResponsavel {
    id: number;
    nome: string;
    email: string;
    perfil: string;
    demandasAtivas: number;
}

export const rotaResponsaveis = Router();

// Lista responsáveis de acordo com o perfil autenticado (Administrador vê tudo; Líder vê seu escopo)
rotaResponsaveis.get("/", exigirPerfil("Administrador", "Lider de Projeto"), async (req, res) => {
    const usuario = req.session.usuario!;
    const ehAdmin = usuario.perfil === "Administrador";
    let conn;

    try {
        // Abre conexão com o banco Oracle
        conn = await getConn();

        // Líder só contabiliza demandas ativas em projetos aos quais está vinculado
        const filtroDemandas = ehAdmin
            ? ""
            : ` AND EXISTS (SELECT 1 FROM vinculado vd WHERE vd.id_projeto = d.id_projeto AND vd.id_usuario = :usuarioId)`;

        // Líder vê a si mesmo e usuários que dividem ao menos um projeto com ele
        const filtroUsuarios = ehAdmin
            ? ""
            : ` WHERE u.id_usuario = :usuarioId
                   OR EXISTS (
                        SELECT 1 FROM vinculado vu
                        JOIN vinculado vl ON vl.id_projeto = vu.id_projeto
                        WHERE vu.id_usuario = u.id_usuario AND vl.id_usuario = :usuarioId
                   )`;

        // Consulta os dados do usuário e a contagem de demandas não finalizadas/canceladas
        const sql = `
            SELECT u.id_usuario AS "id",
                   u.nome AS "nome",
                   u.email AS "email",
                   u.perfil AS "perfil",
                   (SELECT COUNT(*)
                      FROM demandas d
                     WHERE d.id_responsavel = u.id_usuario
                       AND d.status NOT IN ('Concluida', 'Cancelada')
                       ${filtroDemandas}) AS "demandasAtivas"
              FROM usuarios u
              ${filtroUsuarios}
             ORDER BY u.nome
        `;

        // Passa o bind :usuarioId apenas quando o filtro de líder é aplicado
        const binds = ehAdmin ? {} : { usuarioId: usuario.id };
        const resultado = await conn.execute<LinhaResponsavel>(sql, binds);

        return res.status(200).json(resultado.rows ?? []);
    } catch (erro) {
        console.error(erro);
        return res.status(500).json({ mensagem: "Erro ao listar responsáveis!" });
    } finally {
        // Garante o fechamento da conexão mesmo em caso de erro
        if (conn) await conn.close();
    }
});
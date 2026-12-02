/*
  Autor: Gabriel Lara Jurgensen
  Descricao: Confere credenciais e gerencia a sessão do portal.
  Esforço: 6h
*/
import bcrypt from "bcryptjs";
import type { Express, RequestHandler } from "express";
import { getConn } from "./database";

export type Perfil = "Administrador" | "Lider de Projeto" | "Membro da Equipe";

interface UsuarioSessao {
    id: number;
    nome: string;
    email: string;
    perfil: Perfil;
}

interface UsuarioComSenha extends UsuarioSessao {
    senhaHash: string;
}

declare module "express-session" {
    interface SessionData {
        usuario?: UsuarioSessao;
    }
}

async function buscarUsuarioOracle(email: string): Promise<UsuarioComSenha | undefined> {
    const conn = await getConn();
    try {
        const resultado = await conn.execute<UsuarioComSenha>(
            `SELECT id_usuario AS "id", nome AS "nome", email AS "email",
                    senha AS "senhaHash", perfil AS "perfil"
               FROM usuarios
              WHERE LOWER(email) = :email
              FETCH FIRST 2 ROWS ONLY`,
            { email }
        );
        // O UNIQUE do schema distingue maiúsculas e minúsculas.
        if (resultado.rows?.length === 1) return resultado.rows[0];
        return undefined;
    } finally {
        await conn.close();
    }
}

type BuscarUsuario = (email: string) => Promise<UsuarioComSenha | undefined>;

const criarAutenticacao = (buscarUsuario: BuscarUsuario): RequestHandler => async (req, res) => {
    const { email, senha } = req.body ?? {};
    const emailNormalizado = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (emailNormalizado.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailNormalizado)
        || typeof senha !== "string" || !senha || Buffer.byteLength(senha, "utf8") > 72) {
        res.status(400).json({ mensagem: "Informe e-mail e senha válidos." });
        return;
    }

    const usuario = await buscarUsuario(emailNormalizado);
    if (!usuario || !await bcrypt.compare(senha, usuario.senhaHash)) {
        res.status(401).json({ mensagem: "E-mail ou senha inválidos." });
        return;
    }

    // O login cria um novo identificador de sessão.
    await new Promise<void>((resolve, reject) => {
        req.session.regenerate(erro => erro ? reject(erro) : resolve());
    });
    const { id, nome, perfil } = usuario;
    req.session.usuario = { id, nome, email: usuario.email, perfil };
    await new Promise<void>((resolve, reject) => {
        req.session.save(erro => erro ? reject(erro) : resolve());
    });
    res.json(req.session.usuario);
};

export const exigirLogin: RequestHandler = (req, res, next) => {
    if (!req.session.usuario) {
        res.status(401).json({ mensagem: "Faça login para continuar." });
        return;
    }
    next();
};

// Libera a rota só para os perfis informados.
// 401 = sem sessão; 403 = sessão válida, mas o perfil não tem permissão.
// Exemplo: app.post("/demandas", exigirPerfil("Administrador", "Lider de Projeto"), ...)
export const exigirPerfil = (...perfis: Perfil[]): RequestHandler => (req, res, next) => {
    const usuario = req.session.usuario;
    if (!usuario) {
        res.status(401).json({ mensagem: "Faça login para continuar." });
        return;
    }
    if (!perfis.includes(usuario.perfil)) {
        res.status(403).json({ mensagem: "Seu perfil não tem permissão para esta ação." });
        return;
    }
    next();
};

// Contas fictícias usadas apenas quando o servidor inicia com demo.
function criarBuscaDemonstracao(): BuscarUsuario {
    const senhaHash = bcrypt.hashSync("DemoPI2026!", 10);
    const usuarios: UsuarioComSenha[] = [
        { id: 1, nome: "Rafael Menezes", email: "admin@demo.test", perfil: "Administrador", senhaHash },
        { id: 2, nome: "Rafaela Menezes", email: "lider@demo.test", perfil: "Lider de Projeto", senhaHash },
        { id: 3, nome: "Aurelius Menezes", email: "membro@demo.test", perfil: "Membro da Equipe", senhaHash }
    ];
    return async email => usuarios.find(usuario => usuario.email === email);
}

export function montarAutenticacao(app: Express, demonstracao: boolean) {
    const buscarUsuario = demonstracao ? criarBuscaDemonstracao() : buscarUsuarioOracle;
    const impedirCache: RequestHandler = (_req, res, next) => {
        res.setHeader("Cache-Control", "no-store");
        next();
    };

    app.post("/login", impedirCache, criarAutenticacao(buscarUsuario));
    app.get("/sessao", impedirCache, exigirLogin, (req, res) => {
        res.json(req.session.usuario);
    });
    app.post("/logout", impedirCache, (req, res, next) => {
        req.session.destroy(erro => {
            if (erro) {
                next(erro);
                return;
            }
            res.clearCookie("portal.sid", { httpOnly: true, sameSite: "lax" });
            res.redirect(303, "/login.html");
        });
    });
}

/* 
  Arquivo: index.ts
  Autor: Gabriel Hernandes Batista
  Descrição: inicialização do servidor
  Esforço: 2H
 */

import "dotenv/config";
import { initPool, closePool } from "./database";
import express from "express";
import { randomBytes } from "node:crypto";
import path from "node:path";
import session from "express-session";
import { montarAutenticacao, exigirLogin } from "./autenticacao";
import rotasDetalhes from "./rotas/detalhe_rotas";
import { rotaResponsaveis, rotaAtribuicao } from "./rotas/responsaveis_rotas"; 


//Identifica se quer iniciar como demostração ou não
const demonstracao = process.argv.includes("--demo");
const segredo = demonstracao ? randomBytes(32).toString("hex") : process.env.SESSION_SECRET;
if (!segredo || segredo.length < 32) {
    throw new Error("Defina SESSION_SECRET no .env com pelo menos 32 caracteres aleatórios.");
}

const app = express();

// Converte o JSON enviado pelo formulário em req.body.
app.use(express.json({ limit: "16kb" }));



// Disponibiliza req.session antes de atender as rotas.
app.use(session({
    name: "portal.sid",
    secret: segredo,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        maxAge: 30 * 60 * 1000
    }
}));



// Chama autenticacao.ts para registrar login, consulta de sessão e logout.
montarAutenticacao(app, demonstracao);
if (demonstracao) {
    app.use(["/demandas", "/responsaveis"], exigirLogin, (_req, res) => {
        res.status(503).json({ mensagem: "As demandas precisam do Oracle. O servidor está em modo de demonstração." });
    });
} else {
    app.use("/demandas", exigirLogin, rotaAtribuicao);
    app.use("/demandas", exigirLogin, rotasDetalhes);
    app.use("/responsaveis", exigirLogin, rotaResponsaveis);
}

const frontend = path.resolve(__dirname, "../../HTML_CSS");

//Dentro de "HTML_CSS", transporta o usuário para sua respectiva tela com base no seu login.
app.get("/", (req, res) => {
    res.redirect(req.session.usuario ? "/dashboard.html" : "/login.html");
});

//Não permite o salvamento da tela de login em cache.
app.get("/login.html", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.sendFile("login.html", { root: frontend });
});
//envia arquivos para o funcionamento correto da tela de login.
app.get(["/estilo.css", "/js/api.js", "/js/login.js", "/js/validacoes.js"], (req, res) => {
    res.sendFile(req.path, { root: frontend });
});
app.get("/cadastro.html", (_req, res) => res.redirect("/login.html"));
// Impede o cache das páginas protegidas.
// Exige sessão para os arquivos servidos depois deste ponto.
app.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    if (!req.session.usuario) {
        res.redirect("/login.html");
        return;
    }
    next();
});

// Membro da Equipe não acessa a página de responsáveis.
app.get("/responsaveis.html", (req, res, next) => {
    if (req.session.usuario?.perfil === "Membro da Equipe") {
        res.redirect("/ListDemanda.html");
        return;
    }
    next();
});

app.use("/detalhes_javascript", express.static(path.resolve(__dirname, "../../detalhes_javascript")));
app.use("/listDemanda_javascript", express.static(path.resolve(__dirname, "../../listDemanda_javascript")));

app.use(express.static(frontend));

//Tratamento de erros globais do express.
app.use(((erro, _req, res, _next) => {
    if (erro.type === "entity.parse.failed") {
        res.status(400).json({ mensagem: "JSON inválido." });
        return;
    }
    if (erro.type === "entity.too.large") {
        res.status(413).json({ mensagem: "Requisição muito grande." });
        return;
    }
    console.error("Falha interna do servidor.");
    res.status(500).json({ mensagem: "Não foi possível concluir a operação." });
}) satisfies express.ErrorRequestHandler);

//Define qual porta o servidor vai escutar.
const PORT = Number(process.env.PORT?.trim() || 3000);

async function iniciarServidor() {
    try {
        if (demonstracao) {
            app.listen(PORT, "127.0.0.1", () => {
                console.log(`Demonstração sem Oracle em http://127.0.0.1:${PORT}/`);
            });
            return;
        }
        await initPool();
        app.listen(PORT, () => {
            console.log(`Servidor ativo na porta ${PORT}`);
        });
//Encerrar o servidor com segurança.
        process.on("SIGINT", encerrarServidor);
        process.on("SIGTERM", encerrarServidor);
    } catch (erro) {
        console.error("Falha ao iniciar o servidor:", erro);
        process.exit(1);
    }
}

async function encerrarServidor() {
    try {
        await closePool();
        console.log("Pool de conexões encerrado.");
        process.exit(0);
    } catch (erro) {
        console.error("Falha ao encerrar o pool:", erro);
        process.exit(1);
    }
}

iniciarServidor();
/* 
  Arquivo: index.ts
  Autor: Gabriel Hernandes Batista
  Descrição: inicialização do servidor
  Esforço: 2H
 */

import "dotenv/config";
import { initPool, closePool } from "./database";
import express from "express";
import cors from "cors";
import session from "express-session";
import path from "path";
/* import {exigirLogin } from "./autenticacao"; */ //VOU PRECISAR DO ARQUIVO DE AUTENTICACAO.TS
import rotasDetalhes from "./rotas/detalhe_rotas"; 

const segredo = process.env.SESSION_SECRET;
if (!segredo || segredo.length < 32) {
    throw new Error("Defina SESSION_SECRET no .env com pelo menos 32 caracteres aleatórios.");
}

const app = express();

app.use(cors());
app.use(express.json());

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

/* app.use("/demandas", exigirLogin, rotasDetalhes); */ //VOU PRECISAR DO ARQUIVO DE AUTENTICACAO.TS
app.use("/demandas", rotasDetalhes);

// Serve os arquivos da pasta HTML_CSS e detalhes_javascript
app.use(express.static(path.join(__dirname, "../../HTML_CSS")));
app.use("/detalhes_javascript", express.static(path.join(__dirname, "../../detalhes_javascript")));

// Serve os arquivos da pasta HTML_CSS, detalhes_javascript e listDemanda_javascript
app.use(express.static(path.join(__dirname, "../../HTML_CSS")));
app.use("/detalhes_javascript", express.static(path.join(__dirname, "../../detalhes_javascript")));
app.use("/listDemanda_javascript", express.static(path.join(__dirname, "../../listDemanda_javascript")));



// Abre o dashboard.html. COLOCAR A PÁGINA DE LOGIN - SÓ COLOQUEI ESSA POR ENQUANTO PRA CONSEGUIR ACESSAR
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "../../HTML_CSS/dashboard.html"));
});

const PORT = Number(process.env.PORT ?? 3000);

async function iniciarServidor() {
    try {
        await initPool();
        app.listen(PORT, () => {
            console.log(`Servidor ativo na porta ${PORT}`);
        });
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

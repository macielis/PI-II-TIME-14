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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const database_1 = require("./database");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const detalhe_rotas_1 = __importDefault(require("./rotas/detalhe_rotas"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.use("/demandas", detalhe_rotas_1.default);
app.get("/", (req, res) => {
    res.send("Hello World!");
});
const PORT = Number((_a = process.env.PORT) !== null && _a !== void 0 ? _a : 3000);
function iniciarServidor() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            yield (0, database_1.initPool)();
            app.listen(PORT, () => {
                console.log(`Servidor ativo na porta ${PORT}`);
            });
            process.on("SIGINT", encerrarServidor);
            process.on("SIGTERM", encerrarServidor);
        }
        catch (erro) {
            console.error("Falha ao iniciar o servidor:", erro);
            process.exit(1);
        }
    });
}
function encerrarServidor() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            yield (0, database_1.closePool)();
            console.log("Pool de conexões encerrado.");
            process.exit(0);
        }
        catch (erro) {
            console.error("Falha ao encerrar o pool:", erro);
            process.exit(1);
        }
    });
}
iniciarServidor();
//# sourceMappingURL=index.js.map
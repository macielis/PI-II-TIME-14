# PI-II-TIME-14
Este projeto consiste no desenvolvimento de um sistema fictício de acompanhamento de demandas de desenvolvimento de software.
Seu principal objetivo é integrar, na prática, conhecimentos de desenvolvimento web, programação no servidor e manipulação de bancos de dados com SQL.

# Grupo 14 2026
Felipe Ferles Moratori

Gabriel Hernandes Batista

Gabriel Lara Jurgensen

Matthius Schultheis Matulis

Ramiro Alexander Sempertegui Rodas

# Curso

Engenharia de Software 2° Semestre 2026

# Componente Curricular

Projeto Integrador II

# Professora Orientadora

Renata Arantes

# Tecnologias Utilizadas

- **Frontend** — HTML5, CSS3, JavaScript e Bootstrap.
- **Backend** — Node.js, TypeScript e Express, com sessões via express-session e verificação de senhas via bcrypt.
- **Banco de dados** — Oracle Database, acessado pelo driver node-oracledb.

# Instruções

É necessário ter Node.js LTS com npm. No PowerShell, a partir da raiz do repositório, instale as dependências:

```powershell
cd backend
npm.cmd ci
```

## Executar em modo demo

Na pasta `backend`, rode:

```powershell
npm.cmd run demo
```

Abra [http://127.0.0.1:3000/](http://127.0.0.1:3000/). Use `admin@demo.test`, `lider@demo.test` ou `membro@demo.test` com a senha `DemoPI2026!`. O modo demo funciona sem Oracle e permite testar login, sessão, navegação e logout. A API de demandas requer o banco.

## Executar com Oracle

1. Em um schema Oracle vazio, execute o [PI2-BD-TEST.sql](PI2-BD-TEST.sql) pelo SQL*Plus ou pelo modo **Executar Script** do SQL Developer. O usuário do schema precisa de `CREATE SESSION`, `CREATE TABLE`, `CREATE SEQUENCE` e quota no tablespace. O script cria as tabelas e as três contas de teste.
2. Na pasta `backend`, copie o modelo com `Copy-Item .env.example .env` e preencha `ORACLE_HOST`, `ORACLE_PORT`, `ORACLE_SERVICE`, `ORACLE_USER` e `ORACLE_PASSWORD` com os dados do banco. Se o Oracle estiver no mesmo PC, use `localhost` no host. No Oracle Database Free, o serviço padrão do banco do projeto é `FREEPDB1` e a porta do listener normalmente é `1521`. A porta do Express é `3000` por padrão.
3. Gere o segredo de sessão com o comando abaixo e cole o resultado em `SESSION_SECRET` no `.env`.

   ```powershell
   node -p "require('node:crypto').randomBytes(32).toString('hex')"
   ```

4. Na pasta `backend`, rode `npm.cmd start` e abra [http://localhost:3000/](http://localhost:3000/).

As três contas do script usam a senha de teste `TestePI2026!`.

| E-mail | Perfil |
| --- | --- |
| `admin@exemplo.com` | Administrador |
| `lider@exemplo.com` | Líder de Projeto |
| `membro@exemplo.com` | Membro da Equipe |

O script inicia o banco com as contas de teste. A listagem e os totais do dashboard serão preenchidos quando houver projetos e demandas cadastrados no Oracle.

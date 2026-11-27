// const mysql = require("mysql2/promise");
// const fs = require("fs");
// const path = require("path");
// require("dotenv").config();

// const nomeBanco = process.env.DB_NAME || "plataforma_tea";
// const hostBanco = process.env.DB_HOST || "localhost";
// const portaBanco = Number(process.env.DB_PORT) || 3306;
// const usuarioBanco = process.env.DB_USER || "root";

// const senhasParaTentar = [
//   process.env.DB_PASSWORD !== undefined ? String(process.env.DB_PASSWORD) : "Ml102030",
//   "Ml102030",
//   "root",
//   "",
//   "admin",
//   "123456",
//   "1234"
// ];

// // Remove duplicatas mantendo a ordem de prioridade
// const senhasUnicas = [...new Set(senhasParaTentar)];

// let poolAtivo = null;
// let conexaoProntaPromise = null;

// function criarPool(senha, porta = portaBanco) {
//   return mysql.createPool({
//     host: hostBanco,
//     port: porta,
//     user: usuarioBanco,
//     password: senha,
//     database: nomeBanco,
//     waitForConnections: true,
//     connectionLimit: 10,
//     queueLimit: 0
//   });
// }

// async function inicializarBancoSeNecessario(senha, porta) {
//   try {
//     const connSemDb = await mysql.createConnection({
//       host: hostBanco,
//       port: porta,
//       user: usuarioBanco,
//       password: senha,
//       multipleStatements: true
//     });

//     console.log(`[MySQL Workbench] Criando banco de dados '${nomeBanco}' se não existir...`);
//     await connSemDb.query(
//       `CREATE DATABASE IF NOT EXISTS \`${nomeBanco}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
//     );

//     // Conecta no banco recém-garantido para verificar se já há tabelas
//     await connSemDb.query(`USE \`${nomeBanco}\``);
//     const [tabelas] = await connSemDb.query("SHOW TABLES LIKE 'usuario'");

//     if (tabelas.length === 0) {
//       const arquivoSql = path.join(__dirname, "banco_plataforma_tea.sql");
//       if (fs.existsSync(arquivoSql)) {
//         console.log("[MySQL Workbench] Importando estrutura inicial a partir de banco_plataforma_tea.sql...");
//         const script = fs.readFileSync(arquivoSql, "utf8");
//         await connSemDb.query(script);
//         console.log(`[MySQL Workbench] Banco '${nomeBanco}' inicializado com sucesso!`);
//       }
//     } else {
//       console.log(`[MySQL Workbench] O banco '${nomeBanco}' já contém tabelas existentes. Dados preservados.`);
//     }

//     await connSemDb.end();
//     return true;
//   } catch (erro) {
//     console.error("[MySQL Workbench] Falha ao inicializar o banco automaticamente:", erro.message);
//     return false;
//   }
// }

// async function conectarAoBanco() {
//   const portas = [portaBanco, 3306, 3307];
//   const portasUnicas = [...new Set(portas)];

//   for (const porta of portasUnicas) {
//     for (const senha of senhasUnicas) {
//       try {
//         const poolTentativa = criarPool(senha, porta);
//         const conn = await poolTentativa.getConnection();
//         conn.release();

//         poolAtivo = poolTentativa;
//         console.log(`================================================================`);
//         console.log(`[MySQL Workbench] CONECTADO COM SUCESSO!`);
//         console.log(`  Host: ${hostBanco}:${porta}`);
//         console.log(`  Usuário: ${usuarioBanco}`);
//         console.log(`  Banco: ${nomeBanco}`);
//         console.log(`  Senha: ${senha ? "Configurada (OK)" : "Sem senha"}`);
//         console.log(`================================================================`);
//         return poolAtivo;
//       } catch (erro) {
//         // Se o banco de dados não existe, tenta criá-lo com esta senha
//         if (erro.code === "ER_BAD_DB_ERROR") {
//           console.warn(`[MySQL Workbench] Banco '${nomeBanco}' não encontrado. Tentando criar...`);
//           const criou = await inicializarBancoSeNecessario(senha, porta);
//           if (criou) {
//             poolAtivo = criarPool(senha, porta);
//             console.log(`[MySQL Workbench] Conectado ao banco '${nomeBanco}' após criação!`);
//             return poolAtivo;
//           }
//         }
//         // Se a senha estiver incorreta (ER_ACCESS_DENIED_ERROR) ou porta recusada (ECONNREFUSED), continua tentando as outras
//       }
//     }
//   }

//   console.error(`\n!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!`);
//   console.error(`[MySQL Workbench] ERRO DE CONEXÃO:`);
//   console.error(`Não foi possível conectar ao MySQL Workbench.`);
//   console.error(`Verifique se o serviço do MySQL está rodando e confira a senha em 'backend/.env'.`);
//   console.error(`Exemplo no backend/.env:`);
//   console.error(`  DB_PASSWORD=sua_senha_do_workbench`);
//   console.error(`!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!\n`);

//   // Se nada funcionou, cria o pool padrão com a senha configurada para responder às queries
//   poolAtivo = criarPool(senhasUnicas[0], portaBanco);
//   return poolAtivo;
// }

// function obterPoolGarantido() {
//   if (!conexaoProntaPromise) {
//     conexaoProntaPromise = conectarAoBanco();
//   }
//   return conexaoProntaPromise;
// }

// // Inicializa a conexão imediatamente na importação
// obterPoolGarantido();

// // Proxy transparente: aguarda a conexão estar pronta antes de despachar qualquer query
// const poolProxy = new Proxy({}, {
//   get(target, prop) {
//     return async function (...args) {
//       await obterPoolGarantido();
//       if (!poolAtivo || typeof poolAtivo[prop] !== "function") {
//         throw new Error(`MySQL Pool não inicializado para método ${String(prop)}`);
//       }
//       return poolAtivo[prop](...args);
//     };
//   }
// });

// module.exports = poolProxy;


const mysql = require("mysql2/promise");
const path = require("path");

// Carrega as configurações do arquivo .env
require("dotenv").config({
  path: path.join(__dirname, ".env")
});

// Configurações da conexão
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "plataforma_tea",

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,

  charset: "utf8mb4"
});

// Testa a conexão com o MySQL
async function testarConexao() {
  let conexao;

  try {
    conexao = await pool.getConnection();

    console.log("========================================");
    console.log("SITEA - CONEXÃO COM MYSQL ESTABELECIDA!");
    console.log("Host:", process.env.DB_HOST || "localhost");
    console.log("Porta:", process.env.DB_PORT || 3306);
    console.log("Banco:", process.env.DB_NAME || "plataforma_tea");
    console.log("Usuário:", process.env.DB_USER || "root");
    console.log("========================================");

  } catch (erro) {
    console.error("========================================");
    console.error("ERRO AO CONECTAR AO MYSQL!");
    console.error("Código:", erro.code);
    console.error("Mensagem:", erro.message);
    console.error("Verifique o arquivo backend/.env");
    console.error("========================================");

  } finally {
    if (conexao) {
      conexao.release();
    }
  }
}

// Executa o teste de conexão
testarConexao();

// Exporta o pool para utilização nas rotas
module.exports = pool;

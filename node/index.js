const express = require("express");
const mysql = require("mysql2/promise");

const app = express();
const port = 3000;

const config = {
  host: "mysql",
  user: "root",
  password: "root",
  database: "fullcycle"
};

let connection;

// Função para conectar ao MySQL com retry
async function connectWithRetry(maxRetries = 10, delay = 3000) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      console.log(`Tentando conectar ao MySQL (tentativa ${i + 1}/${maxRetries})...`);
      connection = await mysql.createConnection(config);
      console.log("Conectado ao MySQL com sucesso!");
      return connection;
    } catch (error) {
      console.log(`Erro ao conectar: ${error.message}`);
      if (i < maxRetries - 1) {
        console.log(`Aguardando ${delay}ms antes de tentar novamente...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  throw new Error("Não foi possível conectar ao MySQL após várias tentativas");
}

// Função para inicializar o banco de dados
async function initDatabase() {
  await connectWithRetry();
  
  // Cria tabela se não existir
  await connection.query(`
    CREATE TABLE IF NOT EXISTS people (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255)
    )
  `);
  
  console.log("Tabela 'people' verificada/criada com sucesso!");
}

app.get("/", async (req, res) => {
  try {
    const name = "Full Cycle User " + Math.floor(Math.random() * 1000);

    // Insere um novo nome
    await connection.query(
      "INSERT INTO people(name) VALUES(?)",
      [name]
    );

    // Busca todos os nomes
    const [results] = await connection.query("SELECT name FROM people");
    const names = results.map(p => `<li>${p.name}</li>`).join("");

    res.send(`
      <h1>Full Cycle Rocks!</h1>
      <ul>${names}</ul>
    `);
  } catch (error) {
    console.error("Erro ao processar requisição:", error);
    res.status(500).send("Erro ao processar requisição");
  }
});

// Inicializa o banco e depois inicia o servidor
initDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log("Node rodando na porta " + port);
    });
  })
  .catch(error => {
    console.error("Erro ao inicializar:", error);
    process.exit(1);
  });
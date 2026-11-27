const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const pool = require("./db");
const mammoth = require("mammoth");

const app = express();
const PORT = Number(process.env.PORT) || 3001;

// ========================================
// REGISTRAR ATIVIDADE NO HISTÓRICO
// ========================================

async function registrarHistorico(professorId, descricao) {
  try {
    const idProfessor = Number(professorId);
    const descricaoLimpa = String(descricao ?? "").trim().slice(0, 255);

    if (!Number.isInteger(idProfessor) || idProfessor <= 0 || !descricaoLimpa) {
      console.warn(
        "Histórico não registrado: professor ou descrição inválidos."
      );
      return false;
    }

    await pool.query(
      `INSERT INTO historico_atividade (professor_id, descricao)
       VALUES (?, ?)`,
      [idProfessor, descricaoLimpa]
    );
    return true;
  } catch (erro) {
    console.error("Erro ao registrar atividade no histórico:", erro);
    return false;
  }
}

/* CONFIGURAÇÕES */
app.use(cors());
app.use(express.json());

/* UPLOADS */
const pastaUploads = path.join(__dirname, "uploads");
const pastaLaudos = path.join(pastaUploads, "laudos");

if (!fs.existsSync(pastaUploads)) {
  fs.mkdirSync(pastaUploads, { recursive: true });
}

if (!fs.existsSync(pastaLaudos)) {
  fs.mkdirSync(pastaLaudos, { recursive: true });
}

app.use("/uploads", express.static(pastaUploads));

/* MULTER - LAUDOS */
const armazenamentoLaudo = multer.diskStorage({
  destination: function (req, arquivo, callback) {
    callback(null, pastaLaudos);
  },

  filename: function (req, arquivo, callback) {
    const extensao = path.extname(arquivo.originalname);
    const nomeArquivo =
      `laudo-${Date.now()}-${Math.round(Math.random() * 1E9)}${extensao}`;

    callback(null, nomeArquivo);
  }
});

const uploadLaudo = multer({
  storage: armazenamentoLaudo,
  limits: {
    fileSize: 10 * 1024 * 1024
  },

  fileFilter: function (req, arquivo, callback) {
    const extensao = path.extname(arquivo.originalname).toLowerCase();

    if (extensao !== ".pdf") {
      return callback(new Error("Apenas arquivos PDF são permitidos."));
    }

    callback(null, true);
  }
});


/* =========================================
   MULTER — FOTOS DE PERFIL
========================================= */

const pastaFotosPerfil = path.join(
  pastaUploads,
  "perfis"
);

if (!fs.existsSync(pastaFotosPerfil)) {
  fs.mkdirSync(pastaFotosPerfil, {
    recursive: true,
  });
}

const armazenamentoFotoPerfil = multer.diskStorage({
  destination: (req, arquivo, callback) => {
    callback(null, pastaFotosPerfil);
  },

  filename: (req, arquivo, callback) => {
    const extensao = path.extname(
      arquivo.originalname
    ).toLowerCase();

    const nomeArquivo =
      `perfil-${Date.now()}-${Math.round(
        Math.random() * 1e9
      )}${extensao}`;

    callback(null, nomeArquivo);
  },
});

const uploadFotoPerfil = multer({
  storage: armazenamentoFotoPerfil,

  limits: {
    fileSize: 5 * 1024 * 1024,
  },

  fileFilter: (req, arquivo, callback) => {
    const extensao = path
      .extname(arquivo.originalname)
      .toLowerCase();

    const tiposPermitidos = {
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
      ".webp": "image/webp",
    };

    const tipoEsperado = tiposPermitidos[extensao];

    if (
      !tipoEsperado ||
      arquivo.mimetype !== tipoEsperado
    ) {
      return callback(
        new Error(
          "Envie uma imagem JPG, PNG ou WEBP válida."
        )
      );
    }

    callback(null, true);
  },
});


/* ROTA PRINCIPAL */
app.get("/", (req, res) => {
  res.json({
    mensagem: "Backend do SITEA funcionando!"
  });
});

/* TESTE DO BANCO */
app.get("/api/teste-banco", async (req, res) => {
  try {
    const [resultado] = await pool.query("SELECT 1 AS teste");
    res.json(resultado);
  } catch (erro) {
    console.error("ERRO AO TESTAR BANCO:", erro);

    res.status(500).json({
      mensagem: "Erro ao conectar com o banco de dados."
    });
  }
});

/* CADASTRO */
app.post("/api/cadastro", async (req, res) => {
  try {
    const { nome, email, senha } = req.body;

    if (!nome || !email || !senha) {
      return res.status(400).json({
        mensagem: "Preencha todos os campos obrigatórios."
      });
    }

    const [usuariosExistentes] = await pool.query(
      "SELECT id_usuario FROM usuario WHERE email = ?",
      [email.trim()]
    );

    if (usuariosExistentes.length > 0) {
      return res.status(409).json({
        mensagem: "Já existe um usuário cadastrado com este e-mail."
      });
    }

    const senhaHash = await bcrypt.hash(senha, 10);

    const [resultado] = await pool.query(
      `INSERT INTO usuario (perfil_id, nome, email, senha)
       VALUES (?, ?, ?, ?)`,
      [1, nome.trim(), email.trim(), senhaHash]
    );

    res.status(201).json({
      mensagem: "Cadastro realizado com sucesso!",
      id_usuario: resultado.insertId,
      usuario: {
        id_usuario: resultado.insertId,
        nome: nome.trim(),
        email: email.trim(),
        perfil: "Professor",
        id_perfil: 1,
        foto_perfil: null
      }
    });
  } catch (erro) {
    console.error("ERRO AO CADASTRAR USUÁRIO:", erro);

    res.status(500).json({
      mensagem: "Erro interno ao realizar o cadastro."
    });
  }
});

/* IDENTIFICAR USUÁRIO POR EMAIL */
app.get("/api/usuario/por-email", async (req, res) => {
  try {
    const email = String(req.query.email || "").trim();

    if (!email) {
      return res.status(400).json({
        mensagem: "E-mail não fornecido."
      });
    }

    const [usuarios] = await pool.query(
      `SELECT
         u.id_usuario,
         u.nome,
         u.email,
         u.foto_perfil,
         u.perfil_id,
         COALESCE(p.nome, 'Professor') AS perfil
       FROM usuario u
       LEFT JOIN perfil p ON u.perfil_id = p.id_perfil
       WHERE LOWER(u.email) = LOWER(?)
       LIMIT 1`,
      [email]
    );

    if (usuarios.length === 0) {
      return res.status(404).json({
        mensagem: "Usuário não encontrado."
      });
    }

    res.json({
      id_usuario: usuarios[0].id_usuario,
      usuario: {
        id_usuario: usuarios[0].id_usuario,
        nome: usuarios[0].nome,
        email: usuarios[0].email,
        perfil: usuarios[0].perfil,
        id_perfil: usuarios[0].perfil_id,
        foto_perfil: usuarios[0].foto_perfil || null
      }
    });
  } catch (erro) {
    console.error("ERRO AO BUSCAR USUÁRIO POR EMAIL:", erro);
    res.status(500).json({
      mensagem: "Erro interno ao buscar usuário."
    });
  }
});

/* LOGIN */
app.post("/api/login", async (req, res) => {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({
        mensagem: "Informe o e-mail e a senha."
      });
    }

    const [usuarios] = await pool.query(
      `SELECT
         u.id_usuario,
         u.nome,
         u.email,
         u.senha,
         u.foto_perfil,
         u.perfil_id,
         p.nome AS perfil
       FROM usuario u
       INNER JOIN perfil p ON u.perfil_id = p.id_perfil
       WHERE u.email = ?
       LIMIT 1`,
      [email.trim()]
    );

    if (usuarios.length === 0) {
      return res.status(401).json({
        mensagem: "E-mail ou senha incorretos."
      });
    }

    const usuario = usuarios[0];
    const senhaValida = await bcrypt.compare(senha, usuario.senha);

    if (!senhaValida) {
      return res.status(401).json({
        mensagem: "E-mail ou senha incorretos."
      });
    }

    res.json({
      mensagem: "Login realizado com sucesso!",
      id_usuario: usuario.id_usuario,
      usuario: {
        id_usuario: usuario.id_usuario,
        nome: usuario.nome,
        email: usuario.email,
        perfil: usuario.perfil,
        id_perfil: usuario.perfil_id,
        foto_perfil: usuario.foto_perfil || null
      }
    });
  } catch (erro) {
    console.error("ERRO AO REALIZAR LOGIN:", erro);

    res.status(500).json({
      mensagem: "Erro interno ao realizar o login."
    });
  }
});

/* =========================================
   LISTAR PROFESSORES (ADMINISTRADOR)
========================================= */

app.get("/api/professores", async (req, res) => {
  try {
    const adminId = Number(req.query.admin_id || req.query.administrador_id || 0);

    const [professores] = await pool.query(
      `SELECT
         u.id_usuario,
         u.nome,
         u.email,
         u.perfil_id,
         u.foto_perfil,
         COALESCE(p.nome, 'Professor') AS perfil
       FROM usuario u
       LEFT JOIN perfil p ON u.perfil_id = p.id_perfil
       WHERE (u.perfil_id = 1 OR LOWER(COALESCE(p.nome, '')) LIKE '%professor%')
         AND u.perfil_id != 2
         AND LOWER(COALESCE(p.nome, '')) NOT LIKE '%admin%'
         ${adminId > 0 ? "AND u.id_usuario != ?" : ""}
       ORDER BY u.nome ASC`,
      adminId > 0 ? [adminId] : []
    );

    res.json({
      mensagem: "Professores carregados com sucesso!",
      professores
    });
  } catch (erro) {
    console.error("ERRO AO BUSCAR PROFESSORES:", erro);
    res.status(500).json({
      mensagem: "Erro ao buscar os professores."
    });
  }
});

/* =========================================
   PROMOVER PROFESSOR A ADMINISTRADOR
========================================= */

app.put("/api/professores/:id/promover", async (req, res) => {
  try {
    const idProfessor = Number(req.params.id);

    if (!Number.isInteger(idProfessor) || idProfessor <= 0) {
      return res.status(400).json({
        mensagem: "Professor inválido."
      });
    }

    const [resultado] = await pool.query(
      `UPDATE usuario
       SET perfil_id = 2
       WHERE id_usuario = ?`,
      [idProfessor]
    );

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        mensagem: "Professor não encontrado."
      });
    }

    res.json({
      mensagem: "Professor promovido a administrador com sucesso!"
    });
  } catch (erro) {
    console.error("ERRO AO PROMOVER PROFESSOR:", erro);
    res.status(500).json({
      mensagem: "Erro ao promover o professor a administrador."
    });
  }
});


/* =========================================
   PERFIL DO PROFESSOR — CONSULTAR
========================================= */

app.get("/api/professores/:id/perfil", async (req, res) => {
  try {
    const professorId = Number(req.params.id);

    if (!Number.isInteger(professorId) || professorId <= 0) {
      return res.status(400).json({
        mensagem: "Professor inválido.",
      });
    }

    const [usuarios] = await pool.query(
      `SELECT
         id_usuario,
         nome,
         email,
         foto_perfil,
         atualizado_em
       FROM usuario
       WHERE id_usuario = ?
         AND perfil_id != 2
       LIMIT 1`,
      [professorId]
    );

    if (usuarios.length === 0) {
      return res.status(404).json({
        mensagem: "Professor não encontrado.",
      });
    }

    res.json({
      usuario: usuarios[0],
    });
  } catch (erro) {
    console.error("ERRO AO CONSULTAR PERFIL:", erro);

    res.status(500).json({
      mensagem: "Erro ao carregar o perfil.",
    });
  }
});


/* =========================================
   PERFIL DO PROFESSOR — ATUALIZAR
========================================= */

app.put(
  "/api/professores/:id/perfil",
  uploadFotoPerfil.single("foto_perfil"),
  async (req, res) => {
    try {
      const professorId = Number(req.params.id);

      const nome = String(req.body.nome || "").trim();
      const email = String(req.body.email || "")
        .trim()
        .toLowerCase();

      const senhaAtual = String(
        req.body.senhaAtual || ""
      );

      const novaSenha = String(
        req.body.novaSenha || ""
      );

      if (
        !Number.isInteger(professorId) ||
        professorId <= 0
      ) {
        if (req.file) fs.unlink(req.file.path, () => {});

        return res.status(400).json({
          mensagem: "Professor inválido.",
        });
      }

      if (!nome || !email) {
        if (req.file) fs.unlink(req.file.path, () => {});

        return res.status(400).json({
          mensagem: "Nome e e-mail são obrigatórios.",
        });
      }

      if (nome.length > 100 || email.length > 100) {
        if (req.file) fs.unlink(req.file.path, () => {});

        return res.status(400).json({
          mensagem: "Nome ou e-mail ultrapassa o limite permitido.",
        });
      }

      const formatoEmail =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!formatoEmail.test(email)) {
        if (req.file) fs.unlink(req.file.path, () => {});

        return res.status(400).json({
          mensagem: "Informe um e-mail válido.",
        });
      }

      if (novaSenha && !senhaAtual) {
        if (req.file) fs.unlink(req.file.path, () => {});

        return res.status(400).json({
          mensagem: "Informe a senha atual para cadastrar uma nova.",
        });
      }

      if (novaSenha && novaSenha.length < 8) {
        if (req.file) fs.unlink(req.file.path, () => {});

        return res.status(400).json({
          mensagem: "A nova senha deve ter pelo menos 8 caracteres.",
        });
      }

      const [usuarios] = await pool.query(
        `SELECT id_usuario, nome, email, senha, foto_perfil
         FROM usuario
         WHERE id_usuario = ?
           AND perfil_id != 2
         LIMIT 1`,
        [professorId]
      );

      if (usuarios.length === 0) {
        if (req.file) fs.unlink(req.file.path, () => {});

        return res.status(404).json({
          mensagem: "Professor não encontrado.",
        });
      }

      const usuarioAtual = usuarios[0];

      const [emailsExistentes] = await pool.query(
        `SELECT id_usuario
         FROM usuario
         WHERE email = ?
           AND id_usuario <> ?
         LIMIT 1`,
        [email, professorId]
      );

      if (emailsExistentes.length > 0) {
        if (req.file) fs.unlink(req.file.path, () => {});

        return res.status(409).json({
          mensagem: "Este e-mail já está sendo utilizado.",
        });
      }

      let senhaHash = usuarioAtual.senha;

      if (novaSenha) {
        const senhaValida = await bcrypt.compare(
          senhaAtual,
          usuarioAtual.senha
        );

        if (!senhaValida) {
          if (req.file) fs.unlink(req.file.path, () => {});

          return res.status(400).json({
            mensagem: "A senha atual está incorreta.",
          });
        }

        senhaHash = await bcrypt.hash(novaSenha, 10);
      }

      let fotoPerfil = usuarioAtual.foto_perfil;

      if (req.file) {
        fotoPerfil = `/uploads/perfis/${req.file.filename}`;
      }

      await pool.query(
        `UPDATE usuario
         SET nome = ?,
             email = ?,
             senha = ?,
             foto_perfil = ?
         WHERE id_usuario = ?
           AND perfil_id != 2`,
        [
          nome,
          email,
          senhaHash,
          fotoPerfil,
          professorId,
        ]
      );

      // Remove a foto antiga somente depois de salvar
      // o novo caminho no banco de dados.
      if (
        req.file &&
        usuarioAtual.foto_perfil &&
        usuarioAtual.foto_perfil.startsWith(
          "/uploads/perfis/"
        )
      ) {
        const nomeFotoAntiga = path.basename(
          usuarioAtual.foto_perfil
        );

        const caminhoFotoAntiga = path.join(
          pastaFotosPerfil,
          nomeFotoAntiga
        );

        if (
          fs.existsSync(caminhoFotoAntiga) &&
          caminhoFotoAntiga !== req.file.path
        ) {
          fs.unlink(caminhoFotoAntiga, () => {});
        }
      }

      res.json({
        mensagem: "Perfil atualizado com sucesso!",

        usuario: {
          id_usuario: professorId,
          nome,
          email,
          perfil: "Professor",
          id_perfil: 1,
          foto_perfil: fotoPerfil,
        },
      });
    } catch (erro) {
      if (req.file) {
        fs.unlink(req.file.path, () => {});
      }

      console.error("ERRO AO ATUALIZAR PERFIL:", erro);

      if (erro.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          mensagem: "Este e-mail já está sendo utilizado.",
        });
      }

      res.status(500).json({
        mensagem: "Erro ao atualizar o perfil.",
      });
    }
  }
);


/* ALUNOS — LISTAR */
app.get("/api/alunos", async (req, res) => {
  try {
    const { professor_id } = req.query;

    if (!professor_id) {
      return res.status(400).json({
        mensagem: "O professor é obrigatório."
      });
    }

    const [alunos] = await pool.query(
      `SELECT
         id_aluno,
         professor_id,
         nome,
         serie,
         data_nascimento,
         laudo_texto,
         laudo_arquivo,
         observacoes,
         criado_em,
         atualizado_em
       FROM aluno
       WHERE professor_id = ?
       ORDER BY nome ASC`,
      [professor_id]
    );

    res.json({ alunos });
  } catch (erro) {
    console.error("ERRO AO LISTAR ALUNOS:", erro);

    res.status(500).json({
      mensagem: "Erro ao carregar os alunos."
    });
  }
});

/* ALUNOS — BUSCAR POR ID */
app.get("/api/alunos/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { professor_id } = req.query;

    if (!professor_id) {
      return res.status(400).json({
        mensagem: "O professor é obrigatório."
      });
    }

    const [alunos] = await pool.query(
      `SELECT
         id_aluno,
         professor_id,
         nome,
         serie,
         data_nascimento,
         laudo_texto,
         laudo_arquivo,
         observacoes,
         criado_em,
         atualizado_em
       FROM aluno
       WHERE id_aluno = ?
         AND professor_id = ?
       LIMIT 1`,
      [id, professor_id]
    );

    if (alunos.length === 0) {
      return res.status(404).json({
        mensagem: "Aluno não encontrado."
      });
    }

    res.json({ aluno: alunos[0] });
  } catch (erro) {
    console.error("ERRO AO BUSCAR ALUNO:", erro);

    res.status(500).json({
      mensagem: "Erro ao carregar o aluno."
    });
  }
});

/* ALUNOS — CADASTRAR */
app.post(
  "/api/alunos",
  uploadLaudo.single("laudo_arquivo"),
  async (req, res) => {
    try {
      const {
        professor_id,
        nome,
        serie,
        data_nascimento,
        laudo_texto,
        observacoes
      } = req.body;

      if (!professor_id || !nome || !serie || !data_nascimento) {
        if (req.file) {
          fs.unlink(req.file.path, () => {});
        }

        return res.status(400).json({
          mensagem: "Preencha todos os campos obrigatórios."
        });
      }

      const [professor] = await pool.query(
        `SELECT id_usuario
         FROM usuario
         WHERE id_usuario = ?
           AND perfil_id = 1
         LIMIT 1`,
        [professor_id]
      );

      if (professor.length === 0) {
        if (req.file) {
          fs.unlink(req.file.path, () => {});
        }

        return res.status(403).json({
          mensagem: "Professor não encontrado."
        });
      }

      const laudoArquivo = req.file
        ? `/uploads/laudos/${req.file.filename}`
        : null;

      const [resultado] = await pool.query(
        `INSERT INTO aluno (
           professor_id,
           nome,
           serie,
           data_nascimento,
           laudo_texto,
           laudo_arquivo,
           observacoes
         )
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          professor_id,
          nome.trim(),
          serie.trim(),
          data_nascimento,
          laudo_texto || null,
          laudoArquivo,
          observacoes || null
        ]
      );

      const [alunos] = await pool.query(
        `SELECT *
         FROM aluno
         WHERE id_aluno = ?
         LIMIT 1`,
        [resultado.insertId]
      );

      await registrarHistorico(
        professor_id,
        `Novo aluno ${nome.trim()} cadastrado`
      );

      res.status(201).json({
        mensagem: "Aluno cadastrado com sucesso!",
        aluno: alunos[0]
      });
    } catch (erro) {
      console.error("ERRO AO CADASTRAR ALUNO:", erro);

      if (req.file) {
        fs.unlink(req.file.path, () => {});
      }

      res.status(500).json({
        mensagem: "Erro ao cadastrar o aluno."
      });
    }
  }
);

/* =========================================
   EDITAR ALUNO
========================================= */

app.put(
  "/api/alunos/:id",
  uploadLaudo.single("laudo_arquivo"),
  async (req, res) => {
    try {
      const { id } = req.params;

      const {
        professor_id,
        nome,
        serie,
        data_nascimento,
        laudo_texto,
        observacoes
      } = req.body;

      if (!professor_id || !nome || !serie || !data_nascimento) {
        if (req.file) fs.unlink(req.file.path, () => {});

        return res.status(400).json({
          mensagem: "Preencha todos os campos obrigatórios."
        });
      }

      const [alunos] = await pool.query(
        `SELECT id_aluno, nome, laudo_arquivo
         FROM aluno
         WHERE id_aluno = ? AND professor_id = ?
         LIMIT 1`,
        [id, professor_id]
      );

      if (alunos.length === 0) {
        if (req.file) fs.unlink(req.file.path, () => {});

        return res.status(404).json({
          mensagem: "Aluno não encontrado."
        });
      }

      const alunoAtual = alunos[0];
      let laudoArquivo = alunoAtual.laudo_arquivo;

      if (req.file) {
        laudoArquivo = `/uploads/laudos/${req.file.filename}`;

        if (alunoAtual.laudo_arquivo) {
          const caminhoAntigo = path.join(
            __dirname,
            alunoAtual.laudo_arquivo.replace(/^\/uploads\//, "uploads/")
          );

          if (fs.existsSync(caminhoAntigo)) {
            fs.unlink(caminhoAntigo, () => {});
          }
        }
      }

      await pool.query(
        `UPDATE aluno
         SET nome = ?,
             serie = ?,
             data_nascimento = ?,
             laudo_texto = ?,
             laudo_arquivo = ?,
             observacoes = ?
         WHERE id_aluno = ? AND professor_id = ?`,
        [
          nome.trim(),
          serie.trim(),
          data_nascimento,
          laudo_texto || null,
          laudoArquivo,
          observacoes || null,
          id,
          professor_id
        ]
      );

      const [atualizados] = await pool.query(
        `SELECT *
         FROM aluno
         WHERE id_aluno = ? AND professor_id = ?
         LIMIT 1`,
        [id, professor_id]
      );

      await registrarHistorico(
        professor_id,
        `Dados do aluno ${nome.trim()} atualizados`
      );

      res.json({
        mensagem: "Aluno atualizado com sucesso!",
        aluno: atualizados[0]
      });
    } catch (erro) {
      if (req.file) fs.unlink(req.file.path, () => {});

      console.error("ERRO AO EDITAR ALUNO:", erro);

      res.status(500).json({
        mensagem: "Erro ao atualizar o aluno."
      });
    }
  }
);

/* =========================================
   EXCLUIR ALUNO
========================================= */

app.delete("/api/alunos/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { professor_id } = req.query;

    if (!professor_id) {
      return res.status(400).json({
        mensagem: "O professor é obrigatório."
      });
    }

    const [alunos] = await pool.query(
      `SELECT id_aluno, nome, laudo_arquivo
       FROM aluno
       WHERE id_aluno = ? AND professor_id = ?
       LIMIT 1`,
      [id, professor_id]
    );

    if (alunos.length === 0) {
      return res.status(404).json({
        mensagem: "Aluno não encontrado."
      });
    }

    const nomeExcluido = alunos[0].nome;

    await pool.query(
      `DELETE FROM aluno
       WHERE id_aluno = ? AND professor_id = ?`,
      [id, professor_id]
    );

    const arquivo = alunos[0].laudo_arquivo;

    if (arquivo) {
      const caminhoArquivo = path.join(
        __dirname,
        arquivo.replace(/^\/uploads\//, "uploads/")
      );

      if (fs.existsSync(caminhoArquivo)) {
        fs.unlink(caminhoArquivo, () => {});
      }
    }

    await registrarHistorico(
      professor_id,
      `Aluno ${nomeExcluido} excluído`
    );

    res.json({
      mensagem: "Aluno excluído com sucesso!"
    });
  } catch (erro) {
    console.error("ERRO AO EXCLUIR ALUNO:", erro);

    res.status(500).json({
      mensagem: "Erro ao excluir o aluno."
    });
  }
});

/* =========================================
   OPÇÕES DE REGISTRO — LISTAR
========================================= */

app.get("/api/opcoes-registro", async (req, res) => {
  try {
    const { tipo, todos } = req.query;

    let sql = `
      SELECT
        o.id_opcao,
        o.categoria_id,
        o.tipo,
        o.texto,
        o.ativo,
        o.criado_em,
        o.atualizado_em,
        c.nome AS categoria_nome
      FROM opcao_registro o
      INNER JOIN categoria c
        ON o.categoria_id = c.id_categoria
    `;

    const parametros = [];

    if (todos !== "true") {
      sql += " WHERE o.ativo = TRUE";
    } else {
      sql += " WHERE 1 = 1";
    }

    if (tipo === "dificuldade" || tipo === "melhoria") {
      sql += " AND o.tipo = ?";
      parametros.push(tipo);
    }

    sql += `
      ORDER BY c.nome ASC, o.tipo ASC, o.texto ASC
    `;

    const [opcoes] = await pool.query(sql, parametros);

    res.json({ opcoes });
  } catch (erro) {
    console.error("ERRO AO LISTAR OPÇÕES:", erro);

    res.status(500).json({
      mensagem: "Erro ao carregar as opções de registro."
    });
  }
});

/* =========================================
   OPÇÕES DE REGISTRO — CRIAR
========================================= */

app.post("/api/opcoes-registro", async (req, res) => {
  try {
    const { categoria_id, tipo, texto, ativo } = req.body;

    if (tipo !== "dificuldade" && tipo !== "melhoria") {
      return res.status(400).json({
        mensagem: "O tipo deve ser dificuldade ou melhoria."
      });
    }

    if (typeof texto !== "string" || !texto.trim()) {
      return res.status(400).json({
        mensagem: "Informe o texto da opção."
      });
    }

    const textoLimpo = texto.trim();

    if (textoLimpo.length > 255) {
      return res.status(400).json({
        mensagem: "O texto não pode ultrapassar 255 caracteres."
      });
    }

    const categoriaId = Number(categoria_id);

    if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
      return res.status(400).json({
        mensagem: "Selecione uma categoria válida."
      });
    }

    const [categorias] = await pool.query(
      `SELECT id_categoria
       FROM categoria
       WHERE id_categoria = ?
       LIMIT 1`,
      [categoriaId]
    );

    if (categorias.length === 0) {
      return res.status(404).json({
        mensagem: "Categoria não encontrada."
      });
    }

    const [duplicadas] = await pool.query(
      `SELECT id_opcao
       FROM opcao_registro
       WHERE categoria_id = ? AND tipo = ? AND texto = ?
       LIMIT 1`,
      [categoriaId, tipo, textoLimpo]
    );

    if (duplicadas.length > 0) {
      return res.status(409).json({
        mensagem: "Já existe uma opção com esse texto nesta categoria."
      });
    }

    const opcaoAtiva = !(
      ativo === false ||
      ativo === 0 ||
      ativo === "false"
    );

    const [resultado] = await pool.query(
      `INSERT INTO opcao_registro
         (categoria_id, tipo, texto, ativo)
       VALUES (?, ?, ?, ?)`,
      [categoriaId, tipo, textoLimpo, opcaoAtiva]
    );

    const [novasOpcoes] = await pool.query(
      `SELECT
         o.id_opcao,
         o.categoria_id,
         o.tipo,
         o.texto,
         o.ativo,
         o.criado_em,
         o.atualizado_em,
         c.nome AS categoria_nome
       FROM opcao_registro o
       INNER JOIN categoria c
         ON o.categoria_id = c.id_categoria
       WHERE o.id_opcao = ?
       LIMIT 1`,
      [resultado.insertId]
    );

    res.status(201).json({
      mensagem: "Opção de registro criada com sucesso!",
      opcao: novasOpcoes[0]
    });
  } catch (erro) {
    console.error("ERRO AO CRIAR OPÇÃO:", erro);

    if (erro.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        mensagem: "Já existe uma opção com esses dados."
      });
    }

    res.status(500).json({
      mensagem: "Erro ao criar a opção de registro."
    });
  }
});

/* =========================================
   OPÇÕES DE REGISTRO — EDITAR
========================================= */

app.put("/api/opcoes-registro/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { categoria_id, tipo, texto, ativo } = req.body;

    const [existentes] = await pool.query(
      `SELECT *
       FROM opcao_registro
       WHERE id_opcao = ?
       LIMIT 1`,
      [id]
    );

    if (existentes.length === 0) {
      return res.status(404).json({
        mensagem: "Opção de registro não encontrada."
      });
    }

    const atual = existentes[0];

    const novaCategoriaId =
      categoria_id !== undefined && categoria_id !== ""
        ? Number(categoria_id)
        : Number(atual.categoria_id);

    const novoTipo = tipo || atual.tipo;

    const novoTexto =
      texto !== undefined ? String(texto).trim() : atual.texto;

    let novoAtivo = atual.ativo;

    if (ativo !== undefined) {
      novoAtivo =
        ativo === true ||
        ativo === 1 ||
        ativo === "true";
    }

    if (!Number.isInteger(novaCategoriaId) || novaCategoriaId <= 0) {
      return res.status(400).json({
        mensagem: "Selecione uma categoria válida."
      });
    }

    if (novoTipo !== "dificuldade" && novoTipo !== "melhoria") {
      return res.status(400).json({
        mensagem: "O tipo deve ser dificuldade ou melhoria."
      });
    }

    if (!novoTexto || novoTexto.length > 255) {
      return res.status(400).json({
        mensagem: "Informe um texto válido de até 255 caracteres."
      });
    }

    const [categorias] = await pool.query(
      `SELECT id_categoria
       FROM categoria
       WHERE id_categoria = ?
       LIMIT 1`,
      [novaCategoriaId]
    );

    if (categorias.length === 0) {
      return res.status(404).json({
        mensagem: "Categoria não encontrada."
      });
    }

    const [duplicadas] = await pool.query(
      `SELECT id_opcao
       FROM opcao_registro
       WHERE categoria_id = ?
         AND tipo = ?
         AND texto = ?
         AND id_opcao <> ?
       LIMIT 1`,
      [novaCategoriaId, novoTipo, novoTexto, id]
    );

    if (duplicadas.length > 0) {
      return res.status(409).json({
        mensagem: "Já existe uma opção com esse texto nesta categoria."
      });
    }

    await pool.query(
      `UPDATE opcao_registro
       SET categoria_id = ?,
           tipo = ?,
           texto = ?,
           ativo = ?
       WHERE id_opcao = ?`,
      [novaCategoriaId, novoTipo, novoTexto, novoAtivo, id]
    );

    const [atualizadas] = await pool.query(
      `SELECT
         o.id_opcao,
         o.categoria_id,
         o.tipo,
         o.texto,
         o.ativo,
         o.criado_em,
         o.atualizado_em,
         c.nome AS categoria_nome
       FROM opcao_registro o
       INNER JOIN categoria c
         ON o.categoria_id = c.id_categoria
       WHERE o.id_opcao = ?
       LIMIT 1`,
      [id]
    );

    res.json({
      mensagem: "Opção de registro atualizada com sucesso!",
      opcao: atualizadas[0]
    });
  } catch (erro) {
    console.error("ERRO AO EDITAR OPÇÃO:", erro);

    res.status(500).json({
      mensagem: "Erro ao atualizar a opção de registro."
    });
  }
});

/* =========================================
   OPÇÕES DE REGISTRO — EXCLUIR
========================================= */

app.delete("/api/opcoes-registro/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [opcoes] = await pool.query(
      `SELECT id_opcao
       FROM opcao_registro
       WHERE id_opcao = ?
       LIMIT 1`,
      [id]
    );

    if (opcoes.length === 0) {
      return res.status(404).json({
        mensagem: "Opção de registro não encontrada."
      });
    }

    await pool.query(
      "DELETE FROM opcao_registro WHERE id_opcao = ?",
      [id]
    );

    res.json({
      mensagem: "Opção de registro excluída com sucesso!"
    });
  } catch (erro) {
    if (erro.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        mensagem:
          "Esta opção já foi utilizada em registros. Desative-a para preservar o histórico."
      });
    }

    console.error("ERRO AO EXCLUIR OPÇÃO:", erro);

    res.status(500).json({
      mensagem: "Erro ao excluir a opção de registro."
    });
  }
});

/* =========================================
   REGISTROS — LISTAR
========================================= */

app.get("/api/registros", async (req, res) => {
  try {
    const { professor_id, aluno_id } = req.query;

    if (!professor_id) {
      return res.status(400).json({
        mensagem: "O professor é obrigatório."
      });
    }

    let sql = `
      SELECT
        r.id_registro,
        r.professor_id,
        r.aluno_id,
        r.dificuldades,
        r.melhorias,
        r.observacoes,
        r.criado_em,
        r.atualizado_em,
        a.nome AS aluno_nome,
        a.serie AS aluno_serie
      FROM registro_diario r
      INNER JOIN aluno a ON a.id_aluno = r.aluno_id
      WHERE r.professor_id = ?
        AND a.professor_id = ?
    `;

    const parametros = [professor_id, professor_id];

    if (aluno_id) {
      sql += " AND r.aluno_id = ?";
      parametros.push(aluno_id);
    }

    sql += " ORDER BY r.criado_em DESC";

    const [registros] = await pool.query(sql, parametros);

    for (const registro of registros) {
      const [opcoes] = await pool.query(
        `SELECT
           o.id_opcao,
           o.categoria_id,
           o.tipo,
           o.texto,
           c.nome AS categoria_nome
         FROM registro_opcao ro
         INNER JOIN opcao_registro o
           ON o.id_opcao = ro.opcao_id
         INNER JOIN categoria c
           ON c.id_categoria = o.categoria_id
         WHERE ro.registro_id = ?
         ORDER BY o.texto ASC`,
        [registro.id_registro]
      );

      registro.opcoes = opcoes;
      registro.opcao_ids = opcoes.map(
        opcao => Number(opcao.id_opcao)
      );

      registro.dificuldades_opcoes = opcoes.filter(
        opcao => opcao.tipo === "dificuldade"
      );

      registro.melhorias_opcoes = opcoes.filter(
        opcao => opcao.tipo === "melhoria"
      );
    }

    res.json({ registros });
  } catch (erro) {
    console.error("ERRO AO LISTAR REGISTROS:", erro);

    res.status(500).json({
      mensagem: "Erro ao carregar os registros."
    });
  }
});

/* =========================================
   REGISTROS — BUSCAR POR ID
========================================= */

app.get("/api/registros/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { professor_id } = req.query;

    if (!professor_id) {
      return res.status(400).json({
        mensagem: "O professor é obrigatório."
      });
    }

    const [registros] = await pool.query(
      `SELECT
         r.id_registro,
         r.professor_id,
         r.aluno_id,
         r.dificuldades,
         r.melhorias,
         r.observacoes,
         r.criado_em,
         r.atualizado_em,
         a.nome AS aluno_nome,
         a.serie AS aluno_serie
       FROM registro_diario r
       INNER JOIN aluno a ON a.id_aluno = r.aluno_id
       WHERE r.id_registro = ?
         AND r.professor_id = ?
         AND a.professor_id = ?
       LIMIT 1`,
      [id, professor_id, professor_id]
    );

    if (registros.length === 0) {
      return res.status(404).json({
        mensagem: "Registro não encontrado."
      });
    }

    const registro = registros[0];

    const [opcoes] = await pool.query(
      `SELECT
         o.id_opcao,
         o.categoria_id,
         o.tipo,
         o.texto,
         c.nome AS categoria_nome
       FROM registro_opcao ro
       INNER JOIN opcao_registro o
         ON o.id_opcao = ro.opcao_id
       INNER JOIN categoria c
         ON c.id_categoria = o.categoria_id
       WHERE ro.registro_id = ?
       ORDER BY o.texto ASC`,
      [id]
    );

    registro.opcoes = opcoes;
    registro.opcao_ids = opcoes.map(
      opcao => Number(opcao.id_opcao)
    );

    registro.dificuldades_opcoes = opcoes.filter(
      opcao => opcao.tipo === "dificuldade"
    );

    registro.melhorias_opcoes = opcoes.filter(
      opcao => opcao.tipo === "melhoria"
    );

    res.json({ registro });
  } catch (erro) {
    console.error("ERRO AO BUSCAR REGISTRO:", erro);

    res.status(500).json({
      mensagem: "Erro ao carregar o registro."
    });
  }
});

/* =========================================
   REGISTROS — CRIAR
========================================= */

app.post("/api/registros", async (req, res) => {
  let conexao;
  let transacaoAtiva = false;

  try {
    const {
      professor_id,
      aluno_id,
      dificuldades,
      melhorias,
      observacoes
    } = req.body;

    // Aceita os dois nomes usados pelo frontend.
    const opcoesRecebidas = Array.isArray(req.body.opcao_ids)
      ? req.body.opcao_ids
      : Array.isArray(req.body.opcoes_ids)
        ? req.body.opcoes_ids
        : [];

    if (!professor_id || !aluno_id) {
      return res.status(400).json({
        mensagem: "Professor e aluno são obrigatórios."
      });
    }

    conexao = await pool.getConnection();

    const [professores] = await conexao.query(
      `SELECT id_usuario
       FROM usuario
       WHERE id_usuario = ? AND perfil_id = 1
       LIMIT 1`,
      [professor_id]
    );

    if (professores.length === 0) {
      return res.status(403).json({
        mensagem: "Professor não encontrado."
      });
    }

    const [alunos] = await conexao.query(
      `SELECT id_aluno, nome
       FROM aluno
       WHERE id_aluno = ? AND professor_id = ?
       LIMIT 1`,
      [aluno_id, professor_id]
    );

    if (alunos.length === 0) {
      return res.status(403).json({
        mensagem: "Este aluno não pertence ao professor informado."
      });
    }

    const nomeDoAluno = alunos[0].nome || `aluno #${aluno_id}`;

    const idsOpcoes = [
      ...new Set(
        opcoesRecebidas
          .map(Number)
          .filter(id => Number.isInteger(id) && id > 0)
      )
    ];

    await conexao.beginTransaction();
    transacaoAtiva = true;

    if (idsOpcoes.length > 0) {
      const placeholders = idsOpcoes.map(() => "?").join(",");

      const [opcoesValidas] = await conexao.query(
        `SELECT id_opcao
         FROM opcao_registro
         WHERE id_opcao IN (${placeholders})
           AND ativo = TRUE`,
        idsOpcoes
      );

      if (opcoesValidas.length !== idsOpcoes.length) {
        await conexao.rollback();
        transacaoAtiva = false;

        return res.status(400).json({
          mensagem: "Uma ou mais opções selecionadas são inválidas ou estão inativas."
        });
      }
    }

    const [resultado] = await conexao.query(
      `INSERT INTO registro_diario (
         professor_id,
         aluno_id,
         dificuldades,
         melhorias,
         observacoes
       )
       VALUES (?, ?, ?, ?, ?)`,
      [
        professor_id,
        aluno_id,
        typeof dificuldades === "string" && dificuldades.trim()
          ? dificuldades.trim()
          : null,
        typeof melhorias === "string" && melhorias.trim()
          ? melhorias.trim()
          : null,
        typeof observacoes === "string" && observacoes.trim()
          ? observacoes.trim()
          : null
      ]
    );

    const registroId = resultado.insertId;

    for (const opcaoId of idsOpcoes) {
      await conexao.query(
        `INSERT INTO registro_opcao (registro_id, opcao_id)
         VALUES (?, ?)`,
        [registroId, opcaoId]
      );
    }

    await conexao.commit();
    transacaoAtiva = false;

await registrarHistorico(
  professor_id,
  `Novo registro para ${nomeDoAluno}`
);

res.status(201).json({
  mensagem: "Registro criado com sucesso!",
  id_registro: registroId
});
  } catch (erro) {
    if (conexao && transacaoAtiva) {
      try { await conexao.rollback(); } catch (erroRollback) {
        console.error("Erro ao desfazer transação do registro:", erroRollback);
      }
    }

    console.error("ERRO AO CRIAR REGISTRO:", erro);

    res.status(500).json({
      mensagem: "Erro ao criar o registro."
    });
  } finally {
    if (conexao) conexao.release();
  }
});

/* =========================================
   REGISTROS — EDITAR
========================================= */

app.put("/api/registros/:id", async (req, res) => {
  let conexao;
  let transacaoAtiva = false;

  try {
    const { id } = req.params;

    const {
      professor_id,
      aluno_id,
      dificuldades,
      melhorias,
      observacoes
    } = req.body;

    // Compatibilidade com os dois nomes de campo.
    const opcoesRecebidas = Array.isArray(req.body.opcao_ids)
      ? req.body.opcao_ids
      : Array.isArray(req.body.opcoes_ids)
        ? req.body.opcoes_ids
        : [];

    if (!professor_id || !aluno_id) {
      return res.status(400).json({
        mensagem: "Professor e aluno são obrigatórios."
      });
    }

    conexao = await pool.getConnection();

    const [registros] = await conexao.query(
      `SELECT r.id_registro
       FROM registro_diario r
       INNER JOIN aluno a ON a.id_aluno = r.aluno_id
       WHERE r.id_registro = ?
         AND r.professor_id = ?
         AND a.professor_id = ?
       LIMIT 1`,
      [id, professor_id, professor_id]
    );

    if (registros.length === 0) {
      return res.status(404).json({
        mensagem: "Registro não encontrado."
      });
    }

    const [alunos] = await conexao.query(
      `SELECT id_aluno, nome
       FROM aluno
       WHERE id_aluno = ? AND professor_id = ?
       LIMIT 1`,
      [aluno_id, professor_id]
    );

    if (alunos.length === 0) {
      return res.status(403).json({
        mensagem: "Este aluno não pertence ao professor informado."
      });
    }

    const nomeDoAluno = alunos[0].nome || `aluno #${aluno_id}`;

    const idsOpcoes = [
      ...new Set(
        opcoesRecebidas
          .map(Number)
          .filter(opcaoId => Number.isInteger(opcaoId) && opcaoId > 0)
      )
    ];

    await conexao.beginTransaction();
    transacaoAtiva = true;

    if (idsOpcoes.length > 0) {
      const placeholders = idsOpcoes.map(() => "?").join(",");

      const [opcoesValidas] = await conexao.query(
        `SELECT id_opcao
         FROM opcao_registro
         WHERE id_opcao IN (${placeholders})
           AND ativo = TRUE`,
        idsOpcoes
      );

      if (opcoesValidas.length !== idsOpcoes.length) {
        await conexao.rollback();
        transacaoAtiva = false;

        return res.status(400).json({
          mensagem: "Uma ou mais opções selecionadas são inválidas ou estão inativas."
        });
      }
    }

    await conexao.query(
      `UPDATE registro_diario
       SET aluno_id = ?,
           dificuldades = ?,
           melhorias = ?,
           observacoes = ?
       WHERE id_registro = ? AND professor_id = ?`,
      [
        aluno_id,
        typeof dificuldades === "string" && dificuldades.trim()
          ? dificuldades.trim()
          : null,
        typeof melhorias === "string" && melhorias.trim()
          ? melhorias.trim()
          : null,
        typeof observacoes === "string" && observacoes.trim()
          ? observacoes.trim()
          : null,
        id,
        professor_id
      ]
    );

    await conexao.query(
      "DELETE FROM registro_opcao WHERE registro_id = ?",
      [id]
    );

    for (const opcaoId of idsOpcoes) {
      await conexao.query(
        `INSERT INTO registro_opcao (registro_id, opcao_id)
         VALUES (?, ?)`,
        [id, opcaoId]
      );
    }

    await conexao.commit();
    transacaoAtiva = false;

await registrarHistorico(
  professor_id,
  `Registro de ${nomeDoAluno} atualizado`
);

res.json({
  mensagem: "Registro atualizado com sucesso!"
});
  } catch (erro) {
    if (conexao && transacaoAtiva) {
      try { await conexao.rollback(); } catch (erroRollback) {
        console.error("Erro ao desfazer transação do registro:", erroRollback);
      }
    }

    console.error("ERRO AO EDITAR REGISTRO:", erro);

    res.status(500).json({
      mensagem: "Erro ao atualizar o registro."
    });
  } finally {
    if (conexao) conexao.release();
  }
});

/* =========================================
   REGISTROS — EXCLUIR
========================================= */

app.delete("/api/registros/:id", async (req, res) => {
  let conexao;

  try {
    const { id } = req.params;
    const { professor_id } = req.query;

    if (!professor_id) {
      return res.status(400).json({
        mensagem: "O professor é obrigatório."
      });
    }

    conexao = await pool.getConnection();

    const [registros] = await conexao.query(
      `SELECT r.id_registro, a.nome AS aluno_nome
       FROM registro_diario r
       INNER JOIN aluno a ON a.id_aluno = r.aluno_id
       WHERE r.id_registro = ?
         AND r.professor_id = ?
         AND a.professor_id = ?
       LIMIT 1`,
      [id, professor_id, professor_id]
    );

    if (registros.length === 0) {
      return res.status(404).json({
        mensagem: "Registro não encontrado."
      });
    }

    const nomeDoAluno = registros[0].aluno_nome || `registro #${id}`;

    await conexao.beginTransaction();

    await conexao.query(
      "DELETE FROM registro_opcao WHERE registro_id = ?",
      [id]
    );

    await conexao.query(
      `DELETE FROM registro_diario
       WHERE id_registro = ? AND professor_id = ?`,
      [id, professor_id]
    );

    await conexao.commit();

await registrarHistorico(
  professor_id,
  `Registro de ${nomeDoAluno} excluído`
);

res.json({
  mensagem: "Registro excluído com sucesso!"
});
  } catch (erro) {
    if (conexao) {
      await conexao.rollback();
    }

    console.error("ERRO AO EXCLUIR REGISTRO:", erro);

    res.status(500).json({
      mensagem: "Erro ao excluir o registro."
    });
  } finally {
    if (conexao) conexao.release();
  }
});

/* =========================================
   CATEGORIAS — LISTAR
========================================= */

app.get("/api/categorias", async (req, res) => {
  try {
    const [categorias] = await pool.query(
      `SELECT id_categoria, nome, descricao
       FROM categoria
       ORDER BY nome ASC`
    );

    res.json({ categorias });
  } catch (erro) {
    console.error("ERRO AO LISTAR CATEGORIAS:", erro);

    res.status(500).json({
      mensagem: "Erro ao carregar as categorias."
    });
  }
});

/* =========================================
   CATEGORIAS — CRIAR
========================================= */

app.post("/api/categorias", async (req, res) => {
  try {
    const { nome, descricao } = req.body;

    if (typeof nome !== "string" || !nome.trim()) {
      return res.status(400).json({
        mensagem: "Informe o nome da categoria."
      });
    }

    const nomeLimpo = nome.trim();
    const descricaoLimpa =
      typeof descricao === "string" && descricao.trim()
        ? descricao.trim()
        : null;

    const [existentes] = await pool.query(
      `SELECT id_categoria
       FROM categoria
       WHERE nome = ?
       LIMIT 1`,
      [nomeLimpo]
    );

    if (existentes.length > 0) {
      return res.status(409).json({
        mensagem: "Já existe uma categoria com esse nome."
      });
    }

    const [resultado] = await pool.query(
      `INSERT INTO categoria (nome, descricao)
       VALUES (?, ?)`,
      [nomeLimpo, descricaoLimpa]
    );

    const [categorias] = await pool.query(
      `SELECT id_categoria, nome, descricao
       FROM categoria
       WHERE id_categoria = ?
       LIMIT 1`,
      [resultado.insertId]
    );

    res.status(201).json({
      mensagem: "Categoria criada com sucesso!",
      categoria: categorias[0]
    });
  } catch (erro) {
    console.error("ERRO AO CRIAR CATEGORIA:", erro);

    if (erro.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        mensagem: "Já existe uma categoria com esse nome."
      });
    }

    res.status(500).json({
      mensagem: "Erro ao criar a categoria."
    });
  }
});

/* =========================================
   CATEGORIAS — EDITAR
========================================= */

app.put("/api/categorias/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, descricao } = req.body;

    if (typeof nome !== "string" || !nome.trim()) {
      return res.status(400).json({
        mensagem: "Informe o nome da categoria."
      });
    }

    const nomeLimpo = nome.trim();
    const descricaoLimpa =
      typeof descricao === "string" && descricao.trim()
        ? descricao.trim()
        : null;

    const [existentes] = await pool.query(
      `SELECT id_categoria
       FROM categoria
       WHERE id_categoria = ?
       LIMIT 1`,
      [id]
    );

    if (existentes.length === 0) {
      return res.status(404).json({
        mensagem: "Categoria não encontrada."
      });
    }

    const [duplicadas] = await pool.query(
      `SELECT id_categoria
       FROM categoria
       WHERE nome = ?
         AND id_categoria <> ?
       LIMIT 1`,
      [nomeLimpo, id]
    );

    if (duplicadas.length > 0) {
      return res.status(409).json({
        mensagem: "Já existe outra categoria com esse nome."
      });
    }

    await pool.query(
      `UPDATE categoria
       SET nome = ?, descricao = ?
       WHERE id_categoria = ?`,
      [nomeLimpo, descricaoLimpa, id]
    );

    const [atualizadas] = await pool.query(
      `SELECT id_categoria, nome, descricao
       FROM categoria
       WHERE id_categoria = ?
       LIMIT 1`,
      [id]
    );

    res.json({
      mensagem: "Categoria atualizada com sucesso!",
      categoria: atualizadas[0]
    });
  } catch (erro) {
    console.error("ERRO AO EDITAR CATEGORIA:", erro);

    if (erro.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        mensagem: "Já existe outra categoria com esse nome."
      });
    }

    res.status(500).json({
      mensagem: "Erro ao atualizar a categoria."
    });
  }
});

/* =========================================
   CATEGORIAS — EXCLUIR
========================================= */

app.delete("/api/categorias/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [categorias] = await pool.query(
      `SELECT id_categoria
       FROM categoria
       WHERE id_categoria = ?
       LIMIT 1`,
      [id]
    );

    if (categorias.length === 0) {
      return res.status(404).json({
        mensagem: "Categoria não encontrada."
      });
    }

    await pool.query(
      "DELETE FROM categoria WHERE id_categoria = ?",
      [id]
    );

    res.json({
      mensagem: "Categoria excluída com sucesso!"
    });
  } catch (erro) {
    console.error("ERRO AO EXCLUIR CATEGORIA:", erro);

    if (
      erro.code === "ER_ROW_IS_REFERENCED_2" ||
      erro.code === "ER_ROW_IS_REFERENCED"
    ) {
      return res.status(409).json({
        mensagem:
          "Não é possível excluir esta categoria porque ela está vinculada a opções de registro ou outros conteúdos."
      });
    }

    res.status(500).json({
      mensagem: "Erro ao excluir a categoria."
    });
  }
});


/* =========================================
   MATERIAIS DE APOIO — UPLOAD
========================================= */

const pastaMateriais = path.join(pastaUploads, "materiais");

if (!fs.existsSync(pastaMateriais)) {
  fs.mkdirSync(pastaMateriais, { recursive: true });
}

const armazenamentoMaterial = multer.diskStorage({
  destination: (req, arquivo, callback) => {
    callback(null, pastaMateriais);
  },

  filename: (req, arquivo, callback) => {
    const extensao = path.extname(arquivo.originalname);
    const nome = `material-${Date.now()}-${Math.round(Math.random() * 1e9)}${extensao}`;

    callback(null, nome);
  }
});

const uploadMaterial = multer({
  storage: armazenamentoMaterial,
  limits: { fileSize: 20 * 1024 * 1024 }
});

/* =========================================
   MATERIAIS — LISTAR PUBLICADOS
========================================= */

app.get("/api/materiais", async (req, res) => {
  try {
    const professorId = req.query.professor_id
      ? Number(req.query.professor_id)
      : null;

    // Quando o administrador_id é enviado, lista todos os materiais
    // pertencentes a esse administrador, incluindo rascunhos.
    // Sem esse parâmetro, a rota continua mostrando apenas publicados.
    const administradorInformado =
      req.query.administrador_id !== undefined &&
      req.query.administrador_id !== "";

    let sql = `
      SELECT
        c.id_conteudo,
        c.administrador_id,
        c.titulo,
        c.texto_conteudo,
        c.arquivo_url,
        c.arquivo_url AS arquivo,
        c.status,
        c.criado_em,
        c.atualizado_em
      FROM conteudo c
    `;
    const parametros = [];

    if (administradorInformado) {
      const administradorId = Number(req.query.administrador_id);

      if (!Number.isInteger(administradorId) || administradorId <= 0) {
        return res.status(400).json({
          mensagem: "Administrador inválido."
        });
      }

      sql += `
        WHERE c.administrador_id = ?
        ORDER BY c.criado_em DESC
      `;
      parametros.push(administradorId);
    } else {
      sql += `
        WHERE c.status = 'publicado'
        ORDER BY c.criado_em DESC
      `;
    }

    const [materiais] = await pool.query(sql, parametros);

    for (const material of materiais) {
      const [categorias] = await pool.query(
        `SELECT cat.id_categoria, cat.nome
         FROM conteudo_categoria cc
         INNER JOIN categoria cat
           ON cat.id_categoria = cc.categoria_id
         WHERE cc.conteudo_id = ?
         ORDER BY cat.nome ASC`,
        [material.id_conteudo]
      );

      material.categorias = categorias;
      material.favorito = false;
      material.pode_editar = administradorInformado &&
        Number(material.administrador_id) === Number(req.query.administrador_id);

      const [questoesContagem] = await pool.query(
        `SELECT COUNT(*) AS total FROM questao WHERE conteudo_id = ?`,
        [material.id_conteudo]
      );
      material.tem_questionario = questoesContagem[0].total > 0;
      material.questionario_respondido = false;

      if (
        material.status === "publicado" &&
        professorId &&
        Number.isInteger(professorId)
      ) {
        const [favoritos] = await pool.query(
          `SELECT professor_id
           FROM favorito
           WHERE professor_id = ?
             AND conteudo_id = ?
           LIMIT 1`,
          [professorId, material.id_conteudo]
        );

        material.favorito = favoritos.length > 0;

        if (material.tem_questionario) {
          const [pontuacoes] = await pool.query(
            `SELECT id_pontuacao
             FROM pontuacao_questionario
             WHERE professor_id = ?
               AND conteudo_id = ?
             LIMIT 1`,
            [professorId, material.id_conteudo]
          );

          material.questionario_respondido = pontuacoes.length > 0;
        }
      }
    }

    return res.json({ materiais });
  } catch (erro) {
    console.error("ERRO AO LISTAR MATERIAIS:", erro);

    return res.status(500).json({
      mensagem: "Erro ao carregar os materiais de apoio."
    });
  }
});

/* =========================================
   MATERIAIS — CADASTRAR
   Envio multipart/form-data:
   administrador_id, titulo, texto_conteudo,
   status, categorias (IDs separados por vírgula),
   arquivo (opcional)
========================================= */

app.post(
  "/api/materiais",
  uploadMaterial.single("arquivo"),
  async (req, res) => {
    let conexao;

    try {
      const administradorId = Number(req.body.administrador_id);
      const titulo = String(req.body.titulo || "").trim();
      const texto = String(req.body.texto_conteudo || "").trim();
      const status = req.body.status || "rascunho";

      if (!Number.isInteger(administradorId) || administradorId <= 0) {
        return res.status(400).json({
          mensagem: "Administrador inválido."
        });
      }

      if (!titulo) {
        return res.status(400).json({
          mensagem: "Informe o título do material."
        });
      }

      if (!texto && !req.file) {
        return res.status(400).json({
          mensagem: "Adicione um texto ou um arquivo ao material."
        });
      }

      if (!["rascunho", "publicado"].includes(status)) {
        return res.status(400).json({
          mensagem: "Status inválido."
        });
      }

      const [administradores] = await pool.query(
        `SELECT id_usuario
         FROM usuario
         WHERE id_usuario = ?
           AND perfil_id = 2
         LIMIT 1`,
        [administradorId]
      );

      if (administradores.length === 0) {
        if (req.file) fs.unlink(req.file.path, () => {});

        return res.status(403).json({
          mensagem: "Administrador não encontrado."
        });
      }

      const arquivoUrl = req.file
        ? `/uploads/materiais/${req.file.filename}`
        : null;

      let categoriasIds = [];

      if (req.body.categorias) {
        try {
          const valor = req.body.categorias;
          const categoriasLidas = Array.isArray(valor)
            ? valor
            : JSON.parse(String(valor));

          categoriasIds = Array.isArray(categoriasLidas)
            ? categoriasLidas.map(Number)
            : [];
        } catch {
          return res.status(400).json({
            mensagem: "Categorias inválidas."
          });
        }
      }

      let questoesFormulario = [];
      if (req.body.questoes) {
        try {
          questoesFormulario = Array.isArray(req.body.questoes)
            ? req.body.questoes
            : JSON.parse(String(req.body.questoes));
          if (!Array.isArray(questoesFormulario)) throw new Error("Lista inválida");
        } catch {
          return res.status(400).json({ mensagem: "Questionário inválido." });
        }
      }

      for (let i = 0; i < questoesFormulario.length; i++) {
        const questao = questoesFormulario[i];
        const alternativas = Array.isArray(questao.alternativas) ? questao.alternativas : [];
        if (!String(questao.enunciado || "").trim() || alternativas.length < 2 ||
            alternativas.some(a => !String(a.texto || "").trim()) ||
            alternativas.filter(a => Boolean(a.correta)).length !== 1) {
          if (req.file) fs.unlink(req.file.path, () => {});
          return res.status(400).json({
            mensagem: `A questão ${i + 1} ou suas alternativas são inválidas.`
          });
        }
      }

      categoriasIds = [
        ...new Set(
          categoriasIds.filter(
            id => Number.isInteger(id) && id > 0
          )
        )
      ];

      conexao = await pool.getConnection();
      await conexao.beginTransaction();

      if (categoriasIds.length > 0) {
        const placeholders = categoriasIds.map(() => "?").join(",");

        const [categorias] = await conexao.query(
          `SELECT id_categoria
           FROM categoria
           WHERE id_categoria IN (${placeholders})`,
          categoriasIds
        );

        if (categorias.length !== categoriasIds.length) {
          await conexao.rollback();

          if (req.file) fs.unlink(req.file.path, () => {});

          return res.status(400).json({
            mensagem: "Uma ou mais categorias não existem."
          });
        }
      }

      const [resultado] = await conexao.query(
        `INSERT INTO conteudo (
           administrador_id,
           titulo,
           texto_conteudo,
           arquivo_url,
           status
         )
         VALUES (?, ?, ?, ?, ?)`,
        [
          administradorId,
          titulo,
          texto || null,
          arquivoUrl,
          status
        ]
      );

      for (const categoriaId of categoriasIds) {
        await conexao.query(
          `INSERT INTO conteudo_categoria
             (conteudo_id, categoria_id)
           VALUES (?, ?)`,
          [resultado.insertId, categoriaId]
        );
      }

      for (const questao of questoesFormulario) {
        const [resultadoQuestao] = await conexao.query(
          `INSERT INTO questao (conteudo_id, enunciado)
           VALUES (?, ?)`,
          [resultado.insertId, String(questao.enunciado).trim()]
        );

        for (const alternativa of questao.alternativas) {
          await conexao.query(
            `INSERT INTO alternativa (questao_id, texto, correta)
             VALUES (?, ?, ?)`,
            [resultadoQuestao.insertId, String(alternativa.texto).trim(), Boolean(alternativa.correta) ? 1 : 0]
          );
        }
      }

      await conexao.commit();

      res.status(201).json({
        mensagem: "Material cadastrado com sucesso!",
        id_conteudo: resultado.insertId
      });
    } catch (erro) {
      if (conexao) await conexao.rollback();

      if (req.file) fs.unlink(req.file.path, () => {});

      console.error("ERRO AO CADASTRAR MATERIAL:", erro);

      res.status(500).json({
        mensagem: "Erro ao cadastrar o material."
      });
    } finally {
      if (conexao) conexao.release();
    }
  }
);

/* =========================================
   MATERIAIS — QUESTÕES PARA EDIÇÃO
========================================= */
app.get("/api/materiais/:id/questoes", async (req, res) => {
  try {
    const materialId = Number(req.params.id);
    const administradorId = Number(req.query.administrador_id);

    if (!Number.isInteger(materialId) || materialId <= 0 ||
        !Number.isInteger(administradorId) || administradorId <= 0) {
      return res.status(400).json({ mensagem: "Material ou administrador inválido." });
    }

    const [materiais] = await pool.query(
      `SELECT id_conteudo FROM conteudo
       WHERE id_conteudo = ? AND administrador_id = ? LIMIT 1`,
      [materialId, administradorId]
    );
    if (materiais.length === 0) {
      return res.status(404).json({ mensagem: "Material não encontrado." });
    }

    const [questoes] = await pool.query(
      `SELECT id_questao, enunciado FROM questao
       WHERE conteudo_id = ? ORDER BY id_questao`,
      [materialId]
    );

    const formatadas = [];
    for (const questao of questoes) {
      const [alternativas] = await pool.query(
        `SELECT texto, correta FROM alternativa
         WHERE questao_id = ? ORDER BY id_alternativa`,
        [questao.id_questao]
      );
      formatadas.push({
        enunciado: questao.enunciado,
        alternativas: alternativas.map(a => ({
          texto: a.texto,
          correta: Number(a.correta) === 1
        }))
      });
    }

    return res.json({ questoes: formatadas });
  } catch (erro) {
    console.error("ERRO AO BUSCAR QUESTÕES DO MATERIAL:", erro);
    return res.status(500).json({ mensagem: "Não foi possível carregar as questões." });
  }
});

/* =========================================
   MATERIAIS — EXTRAIR TEXTO FORMATADO DE DOCX
========================================= */
app.get("/api/materiais/:id/docx-html", async (req, res) => {
  try {
    const materialId = Number(req.params.id);
    if (!Number.isInteger(materialId) || materialId <= 0) {
      return res.status(400).json({ mensagem: "ID do material inválido." });
    }

    const [materiais] = await pool.query(
      `SELECT arquivo_url, texto_conteudo FROM conteudo WHERE id_conteudo = ? LIMIT 1`,
      [materialId]
    );

    if (materiais.length === 0 || !materiais[0].arquivo_url) {
      return res.status(404).json({ mensagem: "Material ou arquivo não encontrado." });
    }

    const arquivoUrl = materiais[0].arquivo_url;
    const nomeBase = path.basename(String(arquivoUrl).split('?')[0].split('#')[0]);
    const caminhosParaTentar = [
      path.join(__dirname, String(arquivoUrl).replace(/^\//, '')),
      path.join(pastaMateriais, nomeBase),
      path.join(pastaUploads, nomeBase),
      path.join(__dirname, 'uploads', nomeBase),
      path.join(__dirname, 'uploads', 'materiais', nomeBase),
      path.join(__dirname, '..', 'ARQUIVOS_CORRIGIDOS', 'backend', 'uploads', 'materiais', nomeBase),
      path.join(__dirname, '..', 'ARQUIVOS_CORRIGIDOS', 'backend', 'uploads', nomeBase),
      path.join(__dirname, '..', 'SITEA-15-10', 'backend', 'uploads', 'materiais', nomeBase),
      path.join(__dirname, '..', 'SITEA-15-10', 'backend', 'uploads', nomeBase),
    ];

    const caminhoArquivo = caminhosParaTentar.find(p => fs.existsSync(p));

    if (!caminhoArquivo) {
      console.warn('Arquivo DOCX não encontrado:', arquivoUrl, 'Tentativas:', caminhosParaTentar);
      return res.status(404).json({ mensagem: 'Arquivo DOCX não encontrado no servidor.' });
    }

    const extensao = path.extname(caminhoArquivo).toLowerCase();
    if (extensao !== '.docx') {
      return res.status(400).json({ mensagem: 'O arquivo informado não é um documento .docx.' });
    }

    const resultado = await mammoth.convertToHtml({ path: caminhoArquivo });
    return res.json({
      html: resultado.value,
      mensagens: resultado.messages
    });
  } catch (erro) {
    console.error('ERRO AO PROCESSAR ARQUIVO DOCX:', erro);
    return res.status(500).json({ mensagem: 'Erro ao extrair conteúdo do documento DOCX.' });
  }
});

app.get('/api/docx-html', async (req, res) => {
  try {
    const urlArquivo = req.query.url;
    if (!urlArquivo) {
      return res.status(400).json({ mensagem: 'URL do arquivo não informada.' });
    }

    const nomeBase = path.basename(String(urlArquivo).split('?')[0].split('#')[0]);
    const caminhosParaTentar = [
      path.join(__dirname, String(urlArquivo).replace(/^\//, '')),
      path.join(pastaMateriais, nomeBase),
      path.join(pastaUploads, nomeBase),
      path.join(__dirname, 'uploads', nomeBase),
      path.join(__dirname, 'uploads', 'materiais', nomeBase),
      path.join(__dirname, '..', 'ARQUIVOS_CORRIGIDOS', 'backend', 'uploads', 'materiais', nomeBase),
      path.join(__dirname, '..', 'ARQUIVOS_CORRIGIDOS', 'backend', 'uploads', nomeBase),
      path.join(__dirname, '..', 'SITEA-15-10', 'backend', 'uploads', 'materiais', nomeBase),
      path.join(__dirname, '..', 'SITEA-15-10', 'backend', 'uploads', nomeBase),
    ];

    const caminhoArquivo = caminhosParaTentar.find(p => fs.existsSync(p));

    if (!caminhoArquivo) {
      return res.status(404).json({ mensagem: 'Arquivo DOCX não encontrado no servidor.' });
    }

    const resultado = await mammoth.convertToHtml({ path: caminhoArquivo });
    return res.json({
      html: resultado.value,
      mensagens: resultado.messages
    });
  } catch (erro) {
    console.error('ERRO AO PROCESSAR ARQUIVO DOCX:', erro);
    return res.status(500).json({ mensagem: 'Erro ao converter DOCX.' });
  }
});

/* =========================================
   MATERIAIS — ATUALIZAR
========================================= */
app.put(
  "/api/materiais/:id",
  uploadMaterial.single("arquivo"),
  async (req, res) => {
    let conexao;
    let arquivoAntigo = null;

    try {
      const materialId = Number(req.params.id);
      const administradorId = Number(req.body.administrador_id);
      const titulo = String(req.body.titulo || "").trim();
      const texto = String(req.body.texto_conteudo || "").trim();
      const status = String(req.body.status || "rascunho");
      const removerArquivo = String(req.body.remover_arquivo || "false") === "true";

      if (!Number.isInteger(materialId) || materialId <= 0 ||
          !Number.isInteger(administradorId) || administradorId <= 0) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(400).json({ mensagem: "Material ou administrador inválido." });
      }
      if (!titulo) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(400).json({ mensagem: "Informe o título do material." });
      }
      if (!texto && !req.file && !removerArquivo) {
        // O arquivo existente poderá ser mantido; a validação final ocorre após consultá-lo.
      }
      if (!["rascunho", "publicado"].includes(status)) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(400).json({ mensagem: "Status inválido." });
      }

      let categoriasIds;
      let questoesFormulario;
      try {
        const valorCategorias = req.body.categorias;
        categoriasIds = Array.isArray(valorCategorias)
          ? valorCategorias.map(Number)
          : JSON.parse(String(valorCategorias || "[]")).map(Number);
        const valorQuestoes = req.body.questoes;
        questoesFormulario = Array.isArray(valorQuestoes)
          ? valorQuestoes
          : JSON.parse(String(valorQuestoes || "[]"));
        if (!Array.isArray(categoriasIds) || !Array.isArray(questoesFormulario)) {
          throw new Error("Listas inválidas");
        }
      } catch {
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(400).json({ mensagem: "Categorias ou questionário inválidos." });
      }

      categoriasIds = [...new Set(categoriasIds.filter(id => Number.isInteger(id) && id > 0))];
      if (categoriasIds.length === 0) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(400).json({ mensagem: "Selecione pelo menos uma categoria." });
      }
      for (let i = 0; i < questoesFormulario.length; i++) {
        const q = questoesFormulario[i];
        const alternativas = Array.isArray(q.alternativas) ? q.alternativas : [];
        if (!String(q.enunciado || "").trim() || alternativas.length < 2 ||
            alternativas.some(a => !String(a.texto || "").trim()) ||
            alternativas.filter(a => Boolean(a.correta)).length !== 1) {
          if (req.file) fs.unlink(req.file.path, () => {});
          return res.status(400).json({ mensagem: `A questão ${i + 1} ou suas alternativas são inválidas.` });
        }
      }

      conexao = await pool.getConnection();
      await conexao.beginTransaction();

      const [materiais] = await conexao.query(
        `SELECT id_conteudo, arquivo_url FROM conteudo
         WHERE id_conteudo = ? AND administrador_id = ? FOR UPDATE`,
        [materialId, administradorId]
      );
      if (materiais.length === 0) {
        await conexao.rollback();
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(404).json({ mensagem: "Material não encontrado ou sem permissão para editá-lo." });
      }

      const materialAtual = materiais[0];
      arquivoAntigo = materialAtual.arquivo_url;
      let arquivoUrl = materialAtual.arquivo_url;
      if (req.file) arquivoUrl = `/uploads/materiais/${req.file.filename}`;
      else if (removerArquivo) arquivoUrl = null;

      if (!texto && !arquivoUrl) {
        await conexao.rollback();
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(400).json({ mensagem: "Adicione um texto ou mantenha um arquivo no material." });
      }

      const placeholders = categoriasIds.map(() => "?").join(",");
      const [categoriasExistentes] = await conexao.query(
        `SELECT id_categoria FROM categoria WHERE id_categoria IN (${placeholders})`,
        categoriasIds
      );
      if (categoriasExistentes.length !== categoriasIds.length) {
        await conexao.rollback();
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(400).json({ mensagem: "Uma ou mais categorias não existem." });
      }

      await conexao.query(
        `UPDATE conteudo
         SET titulo = ?, texto_conteudo = ?, arquivo_url = ?, status = ?, atualizado_em = NOW()
         WHERE id_conteudo = ? AND administrador_id = ?`,
        [titulo, texto || null, arquivoUrl, status, materialId, administradorId]
      );

      await conexao.query(`DELETE FROM conteudo_categoria WHERE conteudo_id = ?`, [materialId]);
      for (const categoriaId of categoriasIds) {
        await conexao.query(
          `INSERT INTO conteudo_categoria (conteudo_id, categoria_id) VALUES (?, ?)`,
          [materialId, categoriaId]
        );
      }

      // Rascunhos ainda não possuem respostas de professores, então suas questões
      // podem ser substituídas ao salvar as alterações.
      const [questoesAntigas] = await conexao.query(
        `SELECT id_questao FROM questao WHERE conteudo_id = ?`, [materialId]
      );
      const idsAntigos = questoesAntigas.map(q => Number(q.id_questao));
      if (idsAntigos.length > 0) {
        const ids = idsAntigos.map(() => "?").join(",");
        await conexao.query(`DELETE FROM alternativa WHERE questao_id IN (${ids})`, idsAntigos);
        await conexao.query(`DELETE FROM questao WHERE id_questao IN (${ids})`, idsAntigos);
      }
      for (const q of questoesFormulario) {
        const [novaQuestao] = await conexao.query(
          `INSERT INTO questao (conteudo_id, enunciado) VALUES (?, ?)`,
          [materialId, String(q.enunciado).trim()]
        );
        for (const a of q.alternativas) {
          await conexao.query(
            `INSERT INTO alternativa (questao_id, texto, correta) VALUES (?, ?, ?)`,
            [novaQuestao.insertId, String(a.texto).trim(), Boolean(a.correta) ? 1 : 0]
          );
        }
      }

      await conexao.commit();

      if (arquivoAntigo && (req.file || removerArquivo)) {
        const caminhoAntigo = path.join(__dirname, arquivoAntigo.replace(/^\/+/, ""));
        fs.unlink(caminhoAntigo, () => {});
      }

      return res.json({ mensagem: "Material atualizado com sucesso!", id_conteudo: materialId });
    } catch (erro) {
      if (conexao) await conexao.rollback();
      if (req.file) fs.unlink(req.file.path, () => {});
      console.error("ERRO AO ATUALIZAR MATERIAL:", erro);
      return res.status(500).json({ mensagem: "Erro ao atualizar o material." });
    } finally {
      if (conexao) conexao.release();
    }
  }
);

/* =========================================
   MATERIAIS — PUBLICAR RASCUNHO
========================================= */
const publicarMaterialHandler = async (req, res) => {
  let conexao;
  try {
    const materialId = Number(req.params.id);
    const administradorId = Number(req.query.administrador_id || req.body?.administrador_id);

    if (
      !Number.isInteger(materialId) || materialId <= 0 ||
      !Number.isInteger(administradorId) || administradorId <= 0
    ) {
      return res.status(400).json({ mensagem: "Material ou administrador inválido." });
    }

    conexao = await pool.getConnection();
    await conexao.beginTransaction();

    // Valida se o usuário é administrador
    const [administradores] = await conexao.query(
      `SELECT id_usuario FROM usuario WHERE id_usuario = ? AND perfil_id = 2 LIMIT 1`,
      [administradorId]
    );

    if (administradores.length === 0) {
      await conexao.rollback();
      return res.status(403).json({ mensagem: "Apenas administradores podem publicar materiais." });
    }

    // Busca o material
    const [materiais] = await conexao.query(
      `SELECT id_conteudo, titulo, status, texto_conteudo, arquivo_url
       FROM conteudo
       WHERE id_conteudo = ? FOR UPDATE`,
      [materialId]
    );

    if (materiais.length === 0) {
      await conexao.rollback();
      return res.status(404).json({ mensagem: "Material não encontrado." });
    }

    const material = materiais[0];

    const textoLimpo = String(material.texto_conteudo || "").replace(/<[^>]*>/g, "").trim();
    if (!textoLimpo && !material.arquivo_url) {
      await conexao.rollback();
      return res.status(400).json({ mensagem: "O material precisa ter um texto ou arquivo anexado para ser publicado." });
    }

    await conexao.query(
      `UPDATE conteudo
       SET status = 'publicado', atualizado_em = NOW()
       WHERE id_conteudo = ?`,
      [materialId]
    );

    await conexao.commit();

    return res.json({
      sucesso: true,
      mensagem: "Material publicado com sucesso!"
    });
  } catch (erro) {
    if (conexao) await conexao.rollback();
    console.error("ERRO AO PUBLICAR MATERIAL:", erro);
    return res.status(500).json({ mensagem: "Erro ao publicar o material." });
  } finally {
    if (conexao) conexao.release();
  }
};

app.patch("/api/materiais/:id/publicar", publicarMaterialHandler);
app.put("/api/materiais/:id/publicar", publicarMaterialHandler);
app.post("/api/materiais/:id/publicar", publicarMaterialHandler);

/* =========================================
   MATERIAIS — EXCLUIR
========================================= */
app.delete("/api/materiais/:id", async (req, res) => {
  let conexao;
  try {
    const materialId = Number(req.params.id);
    const administradorId = Number(req.query.administrador_id);
    if (!Number.isInteger(materialId) || materialId <= 0 ||
        !Number.isInteger(administradorId) || administradorId <= 0) {
      return res.status(400).json({ mensagem: "Material ou administrador inválido." });
    }

    conexao = await pool.getConnection();
    await conexao.beginTransaction();
    const [materiais] = await conexao.query(
      `SELECT id_conteudo, arquivo_url FROM conteudo
       WHERE id_conteudo = ? AND administrador_id = ? FOR UPDATE`,
      [materialId, administradorId]
    );
    if (materiais.length === 0) {
      await conexao.rollback();
      return res.status(404).json({ mensagem: "Material não encontrado." });
    }
    const arquivoUrl = materiais[0].arquivo_url;

    await conexao.query(
      `DELETE FROM publicacao_comunidade
       WHERE conteudo_id = ? AND (texto IS NULL OR TRIM(texto) = '')`,
      [materialId]
    );
    await conexao.query(
      `UPDATE publicacao_comunidade SET conteudo_id = NULL WHERE conteudo_id = ?`,
      [materialId]
    );
    await conexao.query(`DELETE FROM favorito WHERE conteudo_id = ?`, [materialId]);
    await conexao.query(`DELETE FROM pontuacao_questionario WHERE conteudo_id = ?`, [materialId]);
    await conexao.query(
      `DELETE rq FROM resposta_questionario rq
       INNER JOIN tentativa_questionario tq ON tq.id_tentativa = rq.tentativa_id
       WHERE tq.conteudo_id = ?`, [materialId]
    );
    await conexao.query(`DELETE FROM tentativa_questionario WHERE conteudo_id = ?`, [materialId]);

    const [questoes] = await conexao.query(
      `SELECT id_questao FROM questao WHERE conteudo_id = ?`, [materialId]
    );
    const ids = questoes.map(q => Number(q.id_questao));
    if (ids.length > 0) {
      const placeholders = ids.map(() => "?").join(",");
      await conexao.query(`DELETE FROM resposta_questionario WHERE questao_id IN (${placeholders})`, ids);
      await conexao.query(`DELETE FROM alternativa WHERE questao_id IN (${placeholders})`, ids);
      await conexao.query(`DELETE FROM questao WHERE id_questao IN (${placeholders})`, ids);
    }
    await conexao.query(`DELETE FROM conteudo_categoria WHERE conteudo_id = ?`, [materialId]);
    await conexao.query(`DELETE FROM conteudo WHERE id_conteudo = ? AND administrador_id = ?`, [materialId, administradorId]);
    await conexao.commit();

    if (arquivoUrl) {
      const caminho = path.join(__dirname, arquivoUrl.replace(/^\/+/, ""));
      fs.unlink(caminho, () => {});
    }
    return res.json({ mensagem: "Material excluído com sucesso!" });
  } catch (erro) {
    if (conexao) await conexao.rollback();
    console.error("ERRO AO EXCLUIR MATERIAL:", erro);
    return res.status(500).json({ mensagem: "Erro ao excluir o material." });
  } finally {
    if (conexao) conexao.release();
  }
});

/* =========================================
   FAVORITOS — LISTAR
========================================= */

app.get("/api/favoritos", async (req, res) => {
  try {
    const professorId = Number(req.query.professor_id);

    if (!Number.isInteger(professorId) || professorId <= 0) {
      return res.status(400).json({
        mensagem: "Informe um professor válido."
      });
    }

    const [materiais] = await pool.query(
      `SELECT
         c.id_conteudo,
         c.titulo,
         c.texto_conteudo,
         c.arquivo_url,
         c.criado_em,
         c.atualizado_em
       FROM favorito f
       INNER JOIN conteudo c
         ON c.id_conteudo = f.conteudo_id
       WHERE f.professor_id = ?
         AND c.status = 'publicado'
       ORDER BY f.criado_em DESC`,
      [professorId]
    );

    for (const material of materiais) {
      const [categorias] = await pool.query(
        `SELECT cat.id_categoria, cat.nome
         FROM conteudo_categoria cc
         INNER JOIN categoria cat
           ON cat.id_categoria = cc.categoria_id
         WHERE cc.conteudo_id = ?
         ORDER BY cat.nome ASC`,
        [material.id_conteudo]
      );

      material.categorias = categorias;
      material.favorito = true;
    }

    res.json({ materiais });
  } catch (erro) {
    console.error("ERRO AO LISTAR FAVORITOS:", erro);

    res.status(500).json({
      mensagem: "Erro ao carregar os favoritos."
    });
  }
});

/* =========================================
   FAVORITOS — ADICIONAR
========================================= */

app.post("/api/favoritos", async (req, res) => {
  try {
    const professorId = Number(req.body.professor_id);
    const conteudoId = Number(req.body.conteudo_id);

    if (
      !Number.isInteger(professorId) ||
      professorId <= 0 ||
      !Number.isInteger(conteudoId) ||
      conteudoId <= 0
    ) {
      return res.status(400).json({
        mensagem: "Professor e material são obrigatórios."
      });
    }

    const [professores] = await pool.query(
      `SELECT id_usuario
       FROM usuario
       WHERE id_usuario = ?
         AND perfil_id = 1
       LIMIT 1`,
      [professorId]
    );

    if (professores.length === 0) {
      return res.status(403).json({
        mensagem: "Professor não encontrado."
      });
    }

    const [materiais] = await pool.query(
      `SELECT id_conteudo
       FROM conteudo
       WHERE id_conteudo = ?
         AND status = 'publicado'
       LIMIT 1`,
      [conteudoId]
    );

    if (materiais.length === 0) {
      return res.status(404).json({
        mensagem: "Material publicado não encontrado."
      });
    }

    await pool.query(
      `INSERT INTO favorito (professor_id, conteudo_id)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE
         conteudo_id = VALUES(conteudo_id)`,
      [professorId, conteudoId]
    );

    res.status(201).json({
      mensagem: "Material adicionado aos favoritos!"
    });
  } catch (erro) {
    console.error("ERRO AO ADICIONAR FAVORITO:", erro);

    res.status(500).json({
      mensagem: "Erro ao adicionar o favorito."
    });
  }
});

/* =========================================
   FAVORITOS — REMOVER
========================================= */

app.delete("/api/favoritos", async (req, res) => {
  try {
    const professorId = Number(req.query.professor_id);
    const conteudoId = Number(req.query.conteudo_id);

    if (
      !Number.isInteger(professorId) ||
      professorId <= 0 ||
      !Number.isInteger(conteudoId) ||
      conteudoId <= 0
    ) {
      return res.status(400).json({
        mensagem: "Professor e material são obrigatórios."
      });
    }

    await pool.query(
      `DELETE FROM favorito
       WHERE professor_id = ?
         AND conteudo_id = ?`,
      [professorId, conteudoId]
    );

    res.json({
      mensagem: "Material removido dos favoritos."
    });
  } catch (erro) {
    console.error("ERRO AO REMOVER FAVORITO:", erro);

    res.status(500).json({
      mensagem: "Erro ao remover o favorito."
    });
  }
});


/* =====================================================
   QUESTIONÁRIOS DOS MATERIAIS
===================================================== */

// Buscar as perguntas de um material publicado.
// A resposta correta NÃO é enviada para o navegador.
app.get("/api/questionarios/:conteudoId", async (req, res) => {
  try {
    const conteudoId = Number(req.params.conteudoId);
    const professorId = Number(req.query.professor_id);

    if (!Number.isInteger(conteudoId) || conteudoId <= 0) {
      return res.status(400).json({
        mensagem: "Material inválido.",
      });
    }

    const [materiais] = await pool.query(
      `SELECT id_conteudo
       FROM conteudo
       WHERE id_conteudo = ? AND status = 'publicado'`,
      [conteudoId]
    );

    if (materiais.length === 0) {
      return res.status(404).json({
        mensagem: "Material não encontrado ou não publicado.",
      });
    }

    const [questoes] = await pool.query(
      `SELECT id_questao, enunciado
       FROM questao
       WHERE conteudo_id = ?
       ORDER BY id_questao`,
      [conteudoId]
    );

    if (questoes.length === 0) {
      return res.json({ questoes: [] });
    }

    const idsQuestoes = questoes.map((q) => q.id_questao);
    const placeholders = idsQuestoes.map(() => "?").join(",");

    const [alternativas] = await pool.query(
      `SELECT id_alternativa, questao_id, texto, correta
       FROM alternativa
       WHERE questao_id IN (${placeholders})
       ORDER BY id_alternativa`,
      idsQuestoes
    );

    let jaPontuado = false;

    if (Number.isInteger(professorId) && professorId > 0) {
      const [pontuacoes] = await pool.query(
        `SELECT id_pontuacao
         FROM pontuacao_questionario
         WHERE professor_id = ? AND conteudo_id = ?
         LIMIT 1`,
        [professorId, conteudoId]
      );

      jaPontuado = pontuacoes.length > 0;
    }

    let respostasSalvas = [];
    let respostasCorrecao = [];
    let resultadoAnterior = null;
    let jaRespondido = false;

    if (Number.isInteger(professorId) && professorId > 0) {
      const [tentativas] = await pool.query(
        `SELECT id_tentativa FROM tentativa_questionario
         WHERE professor_id = ? AND conteudo_id = ? AND finalizada_em IS NOT NULL
         ORDER BY finalizada_em DESC, id_tentativa DESC LIMIT 1`,
        [professorId, conteudoId]
      );
      if (tentativas.length > 0) {
        jaRespondido = true;
        const tentativaId = tentativas[0].id_tentativa;
        const [respostasRegistradas] = await pool.query(
          `SELECT rq.questao_id, rq.alternativa_id, a.correta
           FROM resposta_questionario rq
           JOIN alternativa a ON a.id_alternativa = rq.alternativa_id
           WHERE rq.tentativa_id = ?`, [tentativaId]
        );
        respostasSalvas = respostasRegistradas.map(r => ({
          questao_id: Number(r.questao_id), alternativa_id: Number(r.alternativa_id)
        }));
        respostasCorrecao = respostasRegistradas.map(r => ({
          questao_id: Number(r.questao_id), alternativa_id: Number(r.alternativa_id),
          correta: Number(r.correta) === 1
        }));
        const acertosAnteriores = respostasRegistradas.filter(r => Number(r.correta) === 1).length;
        
        const [pontuacoesGravadas] = await pool.query(
          `SELECT pontos FROM pontuacao_questionario WHERE professor_id = ? AND conteudo_id = ? LIMIT 1`,
          [professorId, conteudoId]
        );
        let pontosGravados = acertosAnteriores * 5;
        if (pontuacoesGravadas.length > 0 && Number.isInteger(Number(pontuacoesGravadas[0].pontos))) {
          pontosGravados = Number(pontuacoesGravadas[0].pontos);
        }

        resultadoAnterior = {
          total_questoes: questoes.length,
          acertos: acertosAnteriores,
          pontos_obtidos: pontosGravados
        };
      }
    }

    const questoesFormatadas = questoes.map((questao) => {
      const alternativasDaQuestao = alternativas.filter((a) => Number(a.questao_id) === Number(questao.id_questao));
      const altCorreta = alternativasDaQuestao.find((a) => Number(a.correta) === 1 || a.correta === true);
      const respUser = respostasSalvas.find((r) => Number(r.questao_id) === Number(questao.id_questao));

      if (jaRespondido) {
        return {
          id_questao: questao.id_questao,
          enunciado: questao.enunciado,
          id_alternativa_respondida: respUser ? respUser.alternativa_id : null,
          id_alternativa_correta: altCorreta ? altCorreta.id_alternativa : null,
          acertou: respUser && altCorreta ? Number(respUser.alternativa_id) === Number(altCorreta.id_alternativa) : false,
          alternativas: alternativasDaQuestao.map((a) => ({
            id_alternativa: a.id_alternativa,
            texto: a.texto,
            correta: Number(a.correta) === 1 || a.correta === true,
          })),
        };
      }

      return {
        id_questao: questao.id_questao,
        enunciado: questao.enunciado,
        alternativas: alternativasDaQuestao.map((a) => ({
          id_alternativa: a.id_alternativa,
          texto: a.texto,
        })),
      };
    });

    return res.json({
      questoes: questoesFormatadas,
      ja_pontuado: jaPontuado,
      ja_respondido: jaRespondido,
      respostas_salvas: respostasSalvas,
      respostas_correcao: respostasCorrecao,
      resultado: resultadoAnterior,
    });
  } catch (erro) {
    console.error("Erro ao buscar questionário:", erro);
    return res.status(500).json({
      mensagem: "Não foi possível carregar o questionário.",
    });
  }
});


/* =====================================================
   RESPONDER QUESTIONÁRIO
   5 pontos por resposta correta.
   Pontuação contabilizada somente uma vez por
   professor e material.
===================================================== */

app.post(
  "/api/questionarios/:conteudoId/responder",
  async (req, res) => {
    let conexao;

    try {
      const conteudoId = Number(req.params.conteudoId);
      const professorId = Number(req.body.professor_id);
      const respostas = req.body.respostas;

      if (
        !Number.isInteger(conteudoId) ||
        conteudoId <= 0 ||
        !Number.isInteger(professorId) ||
        professorId <= 0 ||
        !Array.isArray(respostas)
      ) {
        return res.status(400).json({
          mensagem: "Dados enviados inválidos.",
        });
      }

      conexao = await pool.getConnection();
      await conexao.beginTransaction();

      const [professores] = await conexao.query(
        `SELECT id_usuario
         FROM usuario
         WHERE id_usuario = ? AND perfil_id = 1`,
        [professorId]
      );

      if (professores.length === 0) {
        await conexao.rollback();
        return res.status(403).json({
          mensagem: "Professor não encontrado.",
        });
      }

      const [materiais] = await conexao.query(
        `SELECT id_conteudo
         FROM conteudo
         WHERE id_conteudo = ? AND status = 'publicado'`,
        [conteudoId]
      );

      if (materiais.length === 0) {
        await conexao.rollback();
        return res.status(404).json({
          mensagem: "Material não encontrado ou não publicado.",
        });
      }

      const [tentativasExistentes] = await conexao.query(
        `SELECT id_tentativa FROM tentativa_questionario
         WHERE professor_id = ? AND conteudo_id = ? AND finalizada_em IS NOT NULL
         LIMIT 1`,
        [professorId, conteudoId]
      );
      if (tentativasExistentes.length > 0) {
        await conexao.rollback();
        return res.status(409).json({
          mensagem: "Questionário já respondido. Suas respostas não podem ser alteradas."
        });
      }

      const [questoes] = await conexao.query(
        `SELECT id_questao
         FROM questao
         WHERE conteudo_id = ?
         ORDER BY id_questao`,
        [conteudoId]
      );

      if (questoes.length === 0) {
        await conexao.rollback();
        return res.status(400).json({
          mensagem: "Este material não possui questionário.",
        });
      }

      // Exigir exatamente uma resposta para cada questão.
      const idsQuestaoEsperados = questoes.map(
        (q) => Number(q.id_questao)
      );

      const respostasNormalizadas = respostas.map((r) => ({
        questao_id: Number(r.questao_id),
        alternativa_id: Number(r.alternativa_id),
      }));

      const idsRespondidos = respostasNormalizadas.map(
        (r) => r.questao_id
      );

      if (
        respostasNormalizadas.length !== questoes.length ||
        new Set(idsRespondidos).size !== idsRespondidos.length ||
        idsRespondidos.some(
          (id) => !idsQuestaoEsperados.includes(id)
        ) ||
        respostasNormalizadas.some(
          (r) =>
            !Number.isInteger(r.alternativa_id) ||
            r.alternativa_id <= 0
        )
      ) {
        await conexao.rollback();
        return res.status(400).json({
          mensagem: "Responda a todas as perguntas antes de enviar.",
        });
      }

      let acertos = 0;
      const respostasParaSalvar = [];

      for (const resposta of respostasNormalizadas) {
        const [alternativas] = await conexao.query(
          `SELECT id_alternativa, questao_id, correta
           FROM alternativa
           WHERE id_alternativa = ?
             AND questao_id = ?`,
          [resposta.alternativa_id, resposta.questao_id]
        );

        if (alternativas.length === 0) {
          await conexao.rollback();
          return res.status(400).json({
            mensagem: "Uma das alternativas selecionadas é inválida.",
          });
        }

        if (Number(alternativas[0].correta) === 1) {
          acertos += 1;
        }

        respostasParaSalvar.push({
          questao_id: resposta.questao_id,
          alternativa_id: resposta.alternativa_id,
          correta: Number(alternativas[0].correta) === 1,
        });
      }

      // Criar a tentativa independentemente de ser a primeira.
      const [tentativa] = await conexao.query(
        `INSERT INTO tentativa_questionario
          (professor_id, conteudo_id, iniciada_em, finalizada_em)
         VALUES (?, ?, NOW(), NOW())`,
        [professorId, conteudoId]
      );

      const tentativaId = tentativa.insertId;

      for (const resposta of respostasParaSalvar) {
        await conexao.query(
          `INSERT INTO resposta_questionario
            (tentativa_id, questao_id, alternativa_id)
           VALUES (?, ?, ?)`,
          [
            tentativaId,
            resposta.questao_id,
            resposta.alternativa_id,
          ]
        );
      }

      /*
       * INSERT IGNORE depende da restrição UNIQUE
       * (professor_id, conteudo_id) criada no banco.
       *
       * Mesmo que acertos seja zero, registramos a primeira
       * tentativa para impedir pontuação em tentativas futuras.
       */
      const pontosPorAcerto = 5;
      const pontosObtidos = acertos * pontosPorAcerto;

      const [pontuacao] = await conexao.query(
        `INSERT IGNORE INTO pontuacao_questionario
          (professor_id, conteudo_id, tentativa_id, pontos, criada_em)
         VALUES (?, ?, ?, ?, NOW())`,
        [professorId, conteudoId, tentativaId, pontosObtidos]
      );

      const primeiraTentativa = pontuacao.affectedRows === 1;
      const pontosContabilizados = primeiraTentativa ? pontosObtidos : 0;

      const placeholdersQuestoes = idsQuestaoEsperados.map(() => "?").join(",");
      const [todasAlternativas] = await conexao.query(
        `SELECT id_alternativa, questao_id, texto, correta
         FROM alternativa
         WHERE questao_id IN (${placeholdersQuestoes})
         ORDER BY id_alternativa`,
        idsQuestaoEsperados
      );

      const questoesFormatadas = questoes.map((q) => {
        const alts = todasAlternativas.filter((a) => Number(a.questao_id) === Number(q.id_questao));
        const altCorreta = alts.find((a) => Number(a.correta) === 1 || a.correta === true);
        const respUser = respostasParaSalvar.find((r) => Number(r.questao_id) === Number(q.id_questao));

        return {
          id_questao: q.id_questao,
          enunciado: q.enunciado,
          id_alternativa_respondida: respUser ? respUser.alternativa_id : null,
          id_alternativa_correta: altCorreta ? altCorreta.id_alternativa : null,
          acertou: respUser && altCorreta ? Number(respUser.alternativa_id) === Number(altCorreta.id_alternativa) : false,
          alternativas: alts.map((a) => ({
            id_alternativa: a.id_alternativa,
            texto: a.texto,
            correta: Number(a.correta) === 1 || a.correta === true,
          })),
        };
      });

      await conexao.commit();

      return res.json({
        mensagem: primeiraTentativa
          ? "Questionário enviado com sucesso!"
          : "Questionário enviado. Esta nova tentativa não gera pontos adicionais.",
        total_questoes: questoes.length,
        acertos,
        pontos_obtidos: pontosObtidos,
        pontos_contabilizados: pontosContabilizados,
        primeira_tentativa: primeiraTentativa,
        questoes: questoesFormatadas,
        resultado: {
          total_questoes: questoes.length,
          acertos,
          pontos_obtidos: pontosObtidos,
        },
        respostas_correcao: respostasParaSalvar.map((r) => ({
          questao_id: r.questao_id,
          alternativa_id: r.alternativa_id,
          correta: r.correta,
        })),
      });
    } catch (erro) {
      if (conexao) {
        await conexao.rollback();
      }

      console.error("Erro ao responder questionário:", erro);

      return res.status(500).json({
        mensagem: "Não foi possível enviar suas respostas.",
      });
    } finally {
      if (conexao) {
        conexao.release();
      }
    }
  }
);


/* =====================================================
   PONTUAÇÃO DO PROFESSOR
===================================================== */

app.get("/api/pontuacao", async (req, res) => {
  try {
    const professorId = Number(req.query.professor_id);

    if (!Number.isInteger(professorId) || professorId <= 0) {
      return res.status(400).json({
        mensagem: "Professor inválido.",
      });
    }

    const [professores] = await pool.query(
      `SELECT id_usuario
       FROM usuario
       WHERE id_usuario = ? AND perfil_id = 1`,
      [professorId]
    );

    if (professores.length === 0) {
      return res.status(404).json({
        mensagem: "Professor não encontrado.",
      });
    }

    // Sincroniza tentativas anteriores salvas antes do ajuste para 5 pontos por questão acertada
    try {
      await pool.query(`
        UPDATE pontuacao_questionario pq
        JOIN (
          SELECT rq.tentativa_id, COUNT(*) * 5 AS pontos_corretos
          FROM resposta_questionario rq
          JOIN alternativa a ON a.id_alternativa = rq.alternativa_id
          WHERE a.correta = 1
          GROUP BY rq.tentativa_id
        ) calc ON calc.tentativa_id = pq.tentativa_id
        SET pq.pontos = calc.pontos_corretos
        WHERE pq.pontos < calc.pontos_corretos
      `);
    } catch (erroSinc) {
      console.warn("Aviso ao sincronizar pontuações anteriores:", erroSinc.message);
    }

    const [resultado] = await pool.query(
      `SELECT
         COALESCE(SUM(pontos), 0) AS total_pontos,
         COUNT(*) AS materiais_pontuados
       FROM pontuacao_questionario
       WHERE professor_id = ?`,
      [professorId]
    );

    return res.json({
      total_pontos: Number(resultado[0].total_pontos),
      materiais_pontuados: Number(resultado[0].materiais_pontuados),
    });
  } catch (erro) {
    console.error("Erro ao buscar pontuação:", erro);

    return res.status(500).json({
      mensagem: "Não foi possível carregar a pontuação.",
    });
  }
});


/* =========================================
   TRATAMENTO DE ERROS DO MULTER
========================================= */

app.use((erro, req, res, next) => {
  if (erro instanceof multer.MulterError) {
    if (erro.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        mensagem: "O arquivo não pode ultrapassar 20 MB."
      });
    }

    return res.status(400).json({
      mensagem: "Erro ao enviar o arquivo."
    });
  }

  if (erro?.message === "Apenas arquivos PDF são permitidos.") {
    return res.status(400).json({
      mensagem: "Apenas arquivos PDF são permitidos."
    });
  }

  
if (
  erro?.message ===
  "Envie uma imagem JPG, PNG ou WEBP válida."
) {
  return res.status(400).json({
    mensagem: erro.message,
  });
}


  console.error("ERRO NO SERVIDOR:", erro);

  res.status(500).json({
    mensagem: "Erro interno do servidor."
  });
});

// ========================================
// HISTÓRICO DE ATIVIDADES
// ========================================

app.get("/api/historico", async (req, res) => {
  try {
    const professorId = Number(req.query.professor_id);

    if (!Number.isInteger(professorId) || professorId <= 0) {
      return res.status(400).json({
        mensagem: "ID do professor inválido.",
      });
    }

    const [historico] = await pool.query(
      `SELECT
        id_historico,
        professor_id,
        descricao,
        data_acao
      FROM historico_atividade
      WHERE professor_id = ?
      ORDER BY data_acao DESC`,
      [professorId]
    );

    const [alunos] = await pool.query(
      `SELECT id_aluno, nome FROM aluno WHERE professor_id = ?`,
      [professorId]
    );

    const mapaAlunos = new Map();
    for (const a of alunos) {
      if (a.nome) {
        mapaAlunos.set(Number(a.id_aluno), a.nome.trim());
      }
    }

    const historicoFormatado = historico.map((item) => {
      let desc = String(item.descricao || "").trim();

      // Substitui referências antigas como "aluno #1", "para #1", "aluno 1", etc.
      desc = desc.replace(/(?:aluno\s*#|para\s+o\s+aluno\s*#|para\s+#|de\s+#|registro\s+para\s*#|#)(\d+)/gi, (match, idStr) => {
        const id = Number(idStr);
        if (mapaAlunos.has(id)) {
          return `${mapaAlunos.get(id)}`;
        }
        return match;
      });

      if (desc.includes("#") && mapaAlunos.size === 1) {
        const [primeiroNome] = mapaAlunos.values();
        desc = desc.replace(/#\d+/g, primeiroNome);
      }

      return {
        ...item,
        descricao: desc,
      };
    });

    return res.json({ historico: historicoFormatado });
  } catch (erro) {
    console.error("Erro ao consultar histórico:", erro);

    return res.status(500).json({
      mensagem: "Erro ao consultar o histórico.",
    });
  }
});

/* =========================================
   COMUNIDADE — GARANTIR TABELAS NO BANCO
========================================= */

async function garantirTabelasComunidade() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS publicacao_comunidade (
        id_publicacao int NOT NULL AUTO_INCREMENT,
        professor_id int NOT NULL,
        conteudo_id int DEFAULT NULL,
        texto text COLLATE utf8mb4_unicode_ci,
        criado_em timestamp NULL DEFAULT CURRENT_TIMESTAMP,
        atualizado_em timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id_publicacao),
        KEY fk_publicacao_professor (professor_id),
        KEY fk_publicacao_conteudo (conteudo_id),
        CONSTRAINT fk_publicacao_conteudo FOREIGN KEY (conteudo_id) REFERENCES conteudo (id_conteudo) ON DELETE SET NULL ON UPDATE CASCADE,
        CONSTRAINT fk_publicacao_professor FOREIGN KEY (professor_id) REFERENCES usuario (id_usuario) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS curtida_publicacao (
        publicacao_id int NOT NULL,
        professor_id int NOT NULL,
        criado_em timestamp NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (publicacao_id, professor_id),
        KEY fk_curtida_professor (professor_id),
        CONSTRAINT fk_curtida_professor FOREIGN KEY (professor_id) REFERENCES usuario (id_usuario) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_curtida_publicacao FOREIGN KEY (publicacao_id) REFERENCES publicacao_comunidade (id_publicacao) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS comentario_publicacao (
        id_comentario int NOT NULL AUTO_INCREMENT,
        publicacao_id int NOT NULL,
        professor_id int NOT NULL,
        texto text COLLATE utf8mb4_unicode_ci NOT NULL,
        criado_em timestamp NULL DEFAULT CURRENT_TIMESTAMP,
        atualizado_em timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id_comentario),
        KEY fk_comentario_publicacao (publicacao_id),
        KEY fk_comentario_professor (professor_id),
        CONSTRAINT fk_comentario_professor FOREIGN KEY (professor_id) REFERENCES usuario (id_usuario) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_comentario_publicacao FOREIGN KEY (publicacao_id) REFERENCES publicacao_comunidade (id_publicacao) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS denuncia_publicacao (
        id_denuncia int NOT NULL AUTO_INCREMENT,
        publicacao_id int NOT NULL,
        professor_denunciante_id int NOT NULL,
        motivo varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
        status enum('pendente','mantida','excluida') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendente',
        administrador_id int DEFAULT NULL,
        analisado_em timestamp NULL DEFAULT NULL,
        criado_em timestamp NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id_denuncia),
        UNIQUE KEY uq_denuncia_publicacao_professor (publicacao_id, professor_denunciante_id),
        KEY fk_denuncia_professor (professor_denunciante_id),
        KEY fk_denuncia_administrador (administrador_id),
        CONSTRAINT fk_denuncia_administrador FOREIGN KEY (administrador_id) REFERENCES usuario (id_usuario) ON DELETE SET NULL ON UPDATE CASCADE,
        CONSTRAINT fk_denuncia_professor FOREIGN KEY (professor_denunciante_id) REFERENCES usuario (id_usuario) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_denuncia_publicacao FOREIGN KEY (publicacao_id) REFERENCES publicacao_comunidade (id_publicacao) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  } catch (erro) {
    console.error("Erro ao garantir tabelas da comunidade:", erro.message);
  }
}

async function buscarUsuarioPorPerfil(usuarioId, perfilId) {
  const [linhas] = await pool.query(
    `SELECT id_usuario, nome, foto_perfil
     FROM usuario
     WHERE id_usuario = ? AND perfil_id = ?
     LIMIT 1`,
    [usuarioId, perfilId]
  );
  return linhas[0] || null;
}

/* =========================================
   COMUNIDADE — LISTAR PUBLICAÇÕES
========================================= */

app.get("/api/comunidade/publicacoes", async (req, res) => {
  try {
    const professorId = Number(req.query.professor_id || 0);

    const [publicacoes] = await pool.query(
      `SELECT
         p.id_publicacao,
         p.professor_id,
         p.conteudo_id,
         p.texto,
         p.criado_em,
         p.atualizado_em,
         u.nome AS autor_nome,
         u.foto_perfil AS autor_foto,
         c.titulo AS material_titulo,
         c.texto_conteudo AS material_texto,
         c.arquivo_url AS material_arquivo,
         c.status AS material_status
       FROM publicacao_comunidade p
       INNER JOIN usuario u ON u.id_usuario = p.professor_id
       LEFT JOIN conteudo c
         ON c.id_conteudo = p.conteudo_id AND c.status = 'publicado'
       ORDER BY p.criado_em DESC, p.id_publicacao DESC`
    );

    if (publicacoes.length === 0) {
      return res.json({ publicacoes: [] });
    }

    const idsPublicacoes = publicacoes.map((p) => p.id_publicacao);
    const placeholders = idsPublicacoes.map(() => "?").join(",");

    const [contagemCurtidas] = await pool.query(
      `SELECT publicacao_id, COUNT(*) AS total
       FROM curtida_publicacao
       WHERE publicacao_id IN (${placeholders})
       GROUP BY publicacao_id`,
      idsPublicacoes
    );

    const mapaCurtidas = new Map(
      contagemCurtidas.map((c) => [Number(c.publicacao_id), Number(c.total)])
    );

    let minhasCurtidas = new Set();
    let minhasDenuncias = new Set();

    if (Number.isInteger(professorId) && professorId > 0) {
      const [curtidasProf] = await pool.query(
        `SELECT publicacao_id
         FROM curtida_publicacao
         WHERE professor_id = ? AND publicacao_id IN (${placeholders})`,
        [professorId, ...idsPublicacoes]
      );
      minhasCurtidas = new Set(curtidasProf.map((c) => Number(c.publicacao_id)));

      const [denunciasProf] = await pool.query(
        `SELECT publicacao_id
         FROM denuncia_publicacao
         WHERE professor_denunciante_id = ? AND publicacao_id IN (${placeholders})`,
        [professorId, ...idsPublicacoes]
      );
      minhasDenuncias = new Set(denunciasProf.map((d) => Number(d.publicacao_id)));
    }

    const [comentarios] = await pool.query(
      `SELECT
         cm.id_comentario,
         cm.publicacao_id,
         cm.professor_id,
         cm.texto,
         cm.criado_em,
         u.nome AS autor_nome,
         u.foto_perfil AS autor_foto
       FROM comentario_publicacao cm
       INNER JOIN usuario u ON u.id_usuario = cm.professor_id
       WHERE cm.publicacao_id IN (${placeholders})
       ORDER BY cm.criado_em ASC, cm.id_comentario ASC`,
      idsPublicacoes
    );

    const mapaComentarios = new Map();
    for (const c of comentarios) {
      const pubId = Number(c.publicacao_id);
      if (!mapaComentarios.has(pubId)) mapaComentarios.set(pubId, []);
      mapaComentarios.get(pubId).push(c);
    }

    const conteudosIds = [
      ...new Set(
        publicacoes
          .map((p) => Number(p.conteudo_id))
          .filter((id) => Number.isInteger(id) && id > 0)
      ),
    ];

    const mapaCategoriasMaterial = new Map();
    if (conteudosIds.length > 0) {
      const catPlaceholders = conteudosIds.map(() => "?").join(",");
      const [cats] = await pool.query(
        `SELECT cc.conteudo_id, cat.id_categoria, cat.nome
         FROM conteudo_categoria cc
         INNER JOIN categoria cat ON cat.id_categoria = cc.categoria_id
         WHERE cc.conteudo_id IN (${catPlaceholders})
         ORDER BY cat.nome ASC`,
        conteudosIds
      );
      for (const cat of cats) {
        const cId = Number(cat.conteudo_id);
        if (!mapaCategoriasMaterial.has(cId)) mapaCategoriasMaterial.set(cId, []);
        mapaCategoriasMaterial.get(cId).push({
          id_categoria: cat.id_categoria,
          nome: cat.nome,
        });
      }
    }

    const publicacoesFormatadas = publicacoes.map((pub) => {
      const idPub = Number(pub.id_publicacao);
      const listaComentarios = mapaComentarios.get(idPub) || [];
      const materialCompartilhado =
        pub.conteudo_id && pub.material_titulo
          ? {
              id_conteudo: Number(pub.conteudo_id),
              titulo: pub.material_titulo,
              arquivo_url: pub.material_arquivo || null,
              categorias: mapaCategoriasMaterial.get(Number(pub.conteudo_id)) || [],
            }
          : null;

      return {
        id_publicacao: idPub,
        professor_id: Number(pub.professor_id),
        autor_nome: pub.autor_nome,
        autor_foto: pub.autor_foto || null,
        texto: pub.texto || "",
        conteudo_id: pub.conteudo_id ? Number(pub.conteudo_id) : null,
        material: materialCompartilhado,
        criado_em: pub.criado_em,
        atualizado_em: pub.atualizado_em,
        total_curtidas: mapaCurtidas.get(idPub) || 0,
        curtido_por_mim: minhasCurtidas.has(idPub),
        total_comentarios: listaComentarios.length,
        comentarios: listaComentarios,
        ja_denunciada_por_mim: minhasDenuncias.has(idPub),
      };
    });

    return res.json({ publicacoes: publicacoesFormatadas });
  } catch (erro) {
    console.error("ERRO AO LISTAR PUBLICAÇÕES DA COMUNIDADE:", erro);
    return res.status(500).json({
      mensagem: "Erro ao carregar as publicações da comunidade.",
    });
  }
});

/* =========================================
   COMUNIDADE — CRIAR PUBLICAÇÃO (RF016)
========================================= */

app.post("/api/comunidade/publicacoes", async (req, res) => {
  try {
    const professorId = Number(req.body.professor_id);
    const texto = String(req.body.texto || "").trim();
    const conteudoIdBruto = req.body.conteudo_id;
    const conteudoId =
      conteudoIdBruto !== undefined &&
      conteudoIdBruto !== null &&
      conteudoIdBruto !== ""
        ? Number(conteudoIdBruto)
        : null;

    if (!Number.isInteger(professorId) || professorId <= 0) {
      return res.status(400).json({ mensagem: "Professor inválido." });
    }

    const professor = await buscarUsuarioPorPerfil(professorId, 1);
    if (!professor) {
      return res.status(403).json({
        mensagem: "Apenas professores podem publicar na comunidade.",
      });
    }

    if (!texto && !conteudoId) {
      return res.status(400).json({
        mensagem: "Escreva uma mensagem ou selecione um material de apoio para publicar.",
      });
    }

    if (texto.length > 3000) {
      return res.status(400).json({
        mensagem: "O texto da publicação não pode ultrapassar 3000 caracteres.",
      });
    }

    let materialCompartilhado = null;
    if (conteudoId !== null) {
      if (!Number.isInteger(conteudoId) || conteudoId <= 0) {
        return res.status(400).json({ mensagem: "Material de apoio inválido." });
      }

      const [materiais] = await pool.query(
        `SELECT id_conteudo, titulo, arquivo_url
         FROM conteudo
         WHERE id_conteudo = ? AND status = 'publicado'
         LIMIT 1`,
        [conteudoId]
      );

      if (materiais.length === 0) {
        return res.status(404).json({
          mensagem: "Material de apoio publicado não encontrado.",
        });
      }

      const [cats] = await pool.query(
        `SELECT cat.id_categoria, cat.nome
         FROM conteudo_categoria cc
         INNER JOIN categoria cat ON cat.id_categoria = cc.categoria_id
         WHERE cc.conteudo_id = ?
         ORDER BY cat.nome ASC`,
        [conteudoId]
      );

      materialCompartilhado = {
        id_conteudo: Number(materiais[0].id_conteudo),
        titulo: materiais[0].titulo,
        arquivo_url: materiais[0].arquivo_url || null,
        categorias: cats,
      };
    }

    const [resultado] = await pool.query(
      `INSERT INTO publicacao_comunidade (professor_id, conteudo_id, texto)
       VALUES (?, ?, ?)`,
      [professorId, conteudoId, texto || null]
    );

    await registrarHistorico(professorId, "Criou uma publicação na comunidade");

    const [criadas] = await pool.query(
      `SELECT id_publicacao, professor_id, conteudo_id, texto, criado_em, atualizado_em
       FROM publicacao_comunidade
       WHERE id_publicacao = ?
       LIMIT 1`,
      [resultado.insertId]
    );

    const pub = criadas[0];

    return res.status(201).json({
      mensagem: "Publicação criada com sucesso!",
      publicacao: {
        id_publicacao: Number(pub.id_publicacao),
        professor_id: professorId,
        autor_nome: professor.nome,
        autor_foto: professor.foto_perfil || null,
        texto: pub.texto || "",
        conteudo_id: conteudoId,
        material: materialCompartilhado,
        criado_em: pub.criado_em,
        atualizado_em: pub.atualizado_em,
        total_curtidas: 0,
        curtido_por_mim: false,
        total_comentarios: 0,
        comentarios: [],
        ja_denunciada_por_mim: false,
      },
    });
  } catch (erro) {
    console.error("ERRO AO CRIAR PUBLICAÇÃO:", erro);
    return res.status(500).json({
      mensagem: "Erro ao criar a publicação na comunidade.",
    });
  }
});

/* =========================================
   COMUNIDADE — EXCLUIR PUBLICAÇÃO (RF016)
========================================= */

app.delete("/api/comunidade/publicacoes/:id", async (req, res) => {
  try {
    const publicacaoId = Number(req.params.id);
    const professorId = Number(req.query.professor_id);

    if (
      !Number.isInteger(publicacaoId) ||
      publicacaoId <= 0 ||
      !Number.isInteger(professorId) ||
      professorId <= 0
    ) {
      return res.status(400).json({
        mensagem: "Publicação ou professor inválido.",
      });
    }

    const [existentes] = await pool.query(
      `SELECT id_publicacao, professor_id
       FROM publicacao_comunidade
       WHERE id_publicacao = ?
       LIMIT 1`,
      [publicacaoId]
    );

    if (existentes.length === 0) {
      return res.status(404).json({
        mensagem: "Publicação não encontrada.",
      });
    }

    if (Number(existentes[0].professor_id) !== professorId) {
      return res.status(403).json({
        mensagem: "Você só pode excluir suas próprias publicações.",
      });
    }

    await pool.query(
      `DELETE FROM publicacao_comunidade WHERE id_publicacao = ? AND professor_id = ?`,
      [publicacaoId, professorId]
    );

    await registrarHistorico(professorId, "Excluiu uma publicação da comunidade");

    return res.json({
      mensagem: "Publicação excluída com sucesso!",
    });
  } catch (erro) {
    console.error("ERRO AO EXCLUIR PUBLICAÇÃO:", erro);
    return res.status(500).json({
      mensagem: "Erro ao excluir a publicação.",
    });
  }
});

/* =========================================
   COMUNIDADE — CURTIR / DESCURTIR (RF018)
========================================= */

app.post("/api/comunidade/publicacoes/:id/curtir", async (req, res) => {
  try {
    const publicacaoId = Number(req.params.id);
    const professorId = Number(req.body.professor_id);

    if (
      !Number.isInteger(publicacaoId) ||
      publicacaoId <= 0 ||
      !Number.isInteger(professorId) ||
      professorId <= 0
    ) {
      return res.status(400).json({ mensagem: "Dados inválidos para curtida." });
    }

    const professor = await buscarUsuarioPorPerfil(professorId, 1);
    if (!professor) {
      return res.status(403).json({
        mensagem: "Apenas professores podem curtir publicações.",
      });
    }

    const [pubs] = await pool.query(
      `SELECT id_publicacao FROM publicacao_comunidade WHERE id_publicacao = ? LIMIT 1`,
      [publicacaoId]
    );

    if (pubs.length === 0) {
      return res.status(404).json({ mensagem: "Publicação não encontrada." });
    }

    const [curtidas] = await pool.query(
      `SELECT publicacao_id
       FROM curtida_publicacao
       WHERE publicacao_id = ? AND professor_id = ?
       LIMIT 1`,
      [publicacaoId, professorId]
    );

    let curtida = false;
    if (curtidas.length > 0) {
      await pool.query(
        `DELETE FROM curtida_publicacao WHERE publicacao_id = ? AND professor_id = ?`,
        [publicacaoId, professorId]
      );
      curtida = false;
    } else {
      await pool.query(
        `INSERT INTO curtida_publicacao (publicacao_id, professor_id) VALUES (?, ?)`,
        [publicacaoId, professorId]
      );
      curtida = true;
    }

    const [contagem] = await pool.query(
      `SELECT COUNT(*) AS total FROM curtida_publicacao WHERE publicacao_id = ?`,
      [publicacaoId]
    );

    return res.json({
      mensagem: curtida ? "Publicação curtida!" : "Curtida removida.",
      curtida,
      total_curtidas: Number(contagem[0]?.total || 0),
    });
  } catch (erro) {
    console.error("ERRO AO CURTIR PUBLICAÇÃO:", erro);
    return res.status(500).json({
      mensagem: "Erro ao registrar curtida.",
    });
  }
});

/* =========================================
   COMUNIDADE — COMENTAR PUBLICAÇÃO (RF018)
========================================= */

app.post("/api/comunidade/publicacoes/:id/comentarios", async (req, res) => {
  try {
    const publicacaoId = Number(req.params.id);
    const professorId = Number(req.body.professor_id);
    const texto = String(req.body.texto || "").trim();

    if (
      !Number.isInteger(publicacaoId) ||
      publicacaoId <= 0 ||
      !Number.isInteger(professorId) ||
      professorId <= 0
    ) {
      return res.status(400).json({ mensagem: "Dados inválidos para comentário." });
    }

    if (!texto) {
      return res.status(400).json({ mensagem: "Escreva um comentário antes de enviar." });
    }

    if (texto.length > 1500) {
      return res.status(400).json({
        mensagem: "O comentário não pode ultrapassar 1500 caracteres.",
      });
    }

    const professor = await buscarUsuarioPorPerfil(professorId, 1);
    if (!professor) {
      return res.status(403).json({
        mensagem: "Apenas professores podem comentar publicações.",
      });
    }

    const [pubs] = await pool.query(
      `SELECT id_publicacao FROM publicacao_comunidade WHERE id_publicacao = ? LIMIT 1`,
      [publicacaoId]
    );

    if (pubs.length === 0) {
      return res.status(404).json({ mensagem: "Publicação não encontrada." });
    }

    const [resultado] = await pool.query(
      `INSERT INTO comentario_publicacao (publicacao_id, professor_id, texto)
       VALUES (?, ?, ?)`,
      [publicacaoId, professorId, texto]
    );

    const [comentarios] = await pool.query(
      `SELECT
         cm.id_comentario,
         cm.publicacao_id,
         cm.professor_id,
         cm.texto,
         cm.criado_em,
         u.nome AS autor_nome,
         u.foto_perfil AS autor_foto
       FROM comentario_publicacao cm
       INNER JOIN usuario u ON u.id_usuario = cm.professor_id
       WHERE cm.id_comentario = ?
       LIMIT 1`,
      [resultado.insertId]
    );

    return res.status(201).json({
      mensagem: "Comentário adicionado com sucesso!",
      comentario: comentarios[0],
    });
  } catch (erro) {
    console.error("ERRO AO COMENTAR PUBLICAÇÃO:", erro);
    return res.status(500).json({
      mensagem: "Erro ao publicar comentário.",
    });
  }
});

/* =========================================
   COMUNIDADE — EXCLUIR PRÓPRIO COMENTÁRIO
========================================= */

app.delete("/api/comunidade/comentarios/:id", async (req, res) => {
  try {
    const comentarioId = Number(req.params.id);
    const professorId = Number(req.query.professor_id);

    if (
      !Number.isInteger(comentarioId) ||
      comentarioId <= 0 ||
      !Number.isInteger(professorId) ||
      professorId <= 0
    ) {
      return res.status(400).json({ mensagem: "Comentário ou professor inválido." });
    }

    const [existentes] = await pool.query(
      `SELECT id_comentario, professor_id
       FROM comentario_publicacao
       WHERE id_comentario = ?
       LIMIT 1`,
      [comentarioId]
    );

    if (existentes.length === 0) {
      return res.status(404).json({ mensagem: "Comentário não encontrado." });
    }

    if (Number(existentes[0].professor_id) !== professorId) {
      return res.status(403).json({
        mensagem: "Você só pode excluir seus próprios comentários.",
      });
    }

    await pool.query(
      `DELETE FROM comentario_publicacao WHERE id_comentario = ? AND professor_id = ?`,
      [comentarioId, professorId]
    );

    return res.json({ mensagem: "Comentário excluído com sucesso!" });
  } catch (erro) {
    console.error("ERRO AO EXCLUIR COMENTÁRIO:", erro);
    return res.status(500).json({
      mensagem: "Erro ao excluir o comentário.",
    });
  }
});

/* =========================================
   COMUNIDADE — DENUNCIAR PUBLICAÇÃO (RF017)
========================================= */

app.post("/api/comunidade/publicacoes/:id/denunciar", async (req, res) => {
  try {
    const publicacaoId = Number(req.params.id);
    const professorId = Number(req.body.professor_id);
    const motivo = String(req.body.motivo || "").trim();

    if (
      !Number.isInteger(publicacaoId) ||
      publicacaoId <= 0 ||
      !Number.isInteger(professorId) ||
      professorId <= 0
    ) {
      return res.status(400).json({ mensagem: "Dados inválidos para denúncia." });
    }

    if (!motivo) {
      return res.status(400).json({
        mensagem: "Informe o motivo da denúncia.",
      });
    }

    if (motivo.length > 255) {
      return res.status(400).json({
        mensagem: "O motivo da denúncia não pode ultrapassar 255 caracteres.",
      });
    }

    const professor = await buscarUsuarioPorPerfil(professorId, 1);
    if (!professor) {
      return res.status(403).json({
        mensagem: "Apenas professores podem denunciar publicações.",
      });
    }

    const [pubs] = await pool.query(
      `SELECT id_publicacao, professor_id
       FROM publicacao_comunidade
       WHERE id_publicacao = ?
       LIMIT 1`,
      [publicacaoId]
    );

    if (pubs.length === 0) {
      return res.status(404).json({ mensagem: "Publicação não encontrada." });
    }

    if (Number(pubs[0].professor_id) === professorId) {
      return res.status(400).json({
        mensagem: "Você não pode denunciar sua própria publicação.",
      });
    }

    const [jaDenunciou] = await pool.query(
      `SELECT id_denuncia
       FROM denuncia_publicacao
       WHERE publicacao_id = ? AND professor_denunciante_id = ?
       LIMIT 1`,
      [publicacaoId, professorId]
    );

    if (jaDenunciou.length > 0) {
      return res.status(409).json({
        mensagem: "Você já denunciou esta publicação.",
      });
    }

    await pool.query(
      `INSERT INTO denuncia_publicacao
         (publicacao_id, professor_denunciante_id, motivo, status)
       VALUES (?, ?, ?, 'pendente')`,
      [publicacaoId, professorId, motivo]
    );

    return res.status(201).json({
      mensagem: "Denúncia enviada para análise do administrador.",
    });
  } catch (erro) {
    console.error("ERRO AO DENUNCIAR PUBLICAÇÃO:", erro);
    return res.status(500).json({
      mensagem: "Erro ao registrar a denúncia.",
    });
  }
});

/* =========================================
   ADMINISTRAÇÃO — DENÚNCIAS DA COMUNIDADE
========================================= */

app.get("/api/admin/denuncias", async (req, res) => {
  try {
    const administradorId = Number(req.query.administrador_id);

    if (!Number.isInteger(administradorId) || administradorId <= 0) {
      return res.status(400).json({ mensagem: "Administrador inválido." });
    }

    const admin = await buscarUsuarioPorPerfil(administradorId, 2);
    if (!admin) {
      return res.status(403).json({
        mensagem: "Apenas administradores podem visualizar denúncias.",
      });
    }

    const [denuncias] = await pool.query(
      `SELECT
         d.id_denuncia,
         d.publicacao_id,
         d.professor_denunciante_id,
         d.motivo,
         d.status,
         d.administrador_id,
         d.analisado_em,
         d.criado_em AS denuncia_criada_em,
         denunciante.nome AS denunciante_nome,
         p.professor_id AS autor_id,
         p.texto AS publicacao_texto,
         p.conteudo_id AS publicacao_conteudo_id,
         p.criado_em AS publicacao_criada_em,
         autor.nome AS autor_nome,
         autor.foto_perfil AS autor_foto,
         c.titulo AS material_titulo,
         c.arquivo_url AS material_arquivo,
         adm.nome AS administrador_nome
       FROM denuncia_publicacao d
       INNER JOIN publicacao_comunidade p ON p.id_publicacao = d.publicacao_id
       INNER JOIN usuario autor ON autor.id_usuario = p.professor_id
       INNER JOIN usuario denunciante ON denunciante.id_usuario = d.professor_denunciante_id
       LEFT JOIN conteudo c ON c.id_conteudo = p.conteudo_id
       LEFT JOIN usuario adm ON adm.id_usuario = d.administrador_id
       ORDER BY
         CASE WHEN d.status = 'pendente' THEN 0 ELSE 1 END,
         d.criado_em DESC`
    );

    const totalPendentes = denuncias.filter((d) => d.status === "pendente").length;

    return res.json({
      denuncias,
      total_pendentes: totalPendentes,
    });
  } catch (erro) {
    console.error("ERRO AO LISTAR DENÚNCIAS:", erro);
    return res.status(500).json({
      mensagem: "Erro ao carregar as denúncias da comunidade.",
    });
  }
});

const resolverDenunciaHandler = async (req, res) => {
  let conexao;

  try {
    const denunciaId = Number(req.params.id);
    const administradorId = Number(req.body?.administrador_id || req.query.administrador_id);
    const acao = String(req.body?.acao || "").trim().toLowerCase();

    if (
      !Number.isInteger(denunciaId) ||
      denunciaId <= 0 ||
      !Number.isInteger(administradorId) ||
      administradorId <= 0
    ) {
      return res.status(400).json({ mensagem: "Denúncia ou administrador inválido." });
    }

    if (acao !== "excluir" && acao !== "manter") {
      return res.status(400).json({
        mensagem: "Ação inválida. Escolha entre manter ou excluir a publicação.",
      });
    }

    const admin = await buscarUsuarioPorPerfil(administradorId, 2);
    if (!admin) {
      return res.status(403).json({
        mensagem: "Apenas administradores podem analisar denúncias.",
      });
    }

    conexao = await pool.getConnection();
    await conexao.beginTransaction();

    const [denuncias] = await conexao.query(
      `SELECT id_denuncia, publicacao_id, status
       FROM denuncia_publicacao
       WHERE id_denuncia = ?
       FOR UPDATE`,
      [denunciaId]
    );

    if (denuncias.length === 0) {
      await conexao.rollback();
      return res.status(404).json({ mensagem: "Denúncia não encontrada." });
    }

    const publicacaoId = Number(denuncias[0].publicacao_id);

    if (acao === "excluir") {
      await conexao.query(
        `DELETE FROM publicacao_comunidade WHERE id_publicacao = ?`,
        [publicacaoId]
      );
      await conexao.commit();
      return res.json({
        mensagem: "Publicação excluída da comunidade com sucesso!",
        acao: "excluir",
      });
    }

    await conexao.query(
      `UPDATE denuncia_publicacao
       SET status = 'mantida',
           administrador_id = ?,
           analisado_em = NOW()
       WHERE publicacao_id = ? AND status = 'pendente'`,
      [administradorId, publicacaoId]
    );

    await conexao.commit();
    return res.json({
      mensagem: "Publicação mantida na comunidade.",
      acao: "manter",
    });
  } catch (erro) {
    if (conexao) await conexao.rollback();
    console.error("ERRO AO RESOLVER DENÚNCIA:", erro);
    return res.status(500).json({
      mensagem: "Erro ao processar a análise da denúncia.",
    });
  } finally {
    if (conexao) conexao.release();
  }
};

app.post("/api/admin/denuncias/:id/resolver", resolverDenunciaHandler);
app.put("/api/admin/denuncias/:id/resolver", resolverDenunciaHandler);
app.patch("/api/admin/denuncias/:id/resolver", resolverDenunciaHandler);

/* =========================================
   INICIAR SERVIDOR
========================================= */

garantirTabelasComunidade().finally(() => {
  app.listen(PORT, () => {
    console.log("");
    console.log("======================================");
    console.log("          SITEA - BACKEND");
    console.log("======================================");
    console.log(`Servidor rodando em http://localhost:${PORT}`);
    console.log("======================================");
    console.log("");
  });
});
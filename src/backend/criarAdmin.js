const bcrypt = require('bcryptjs');
const pool = require('./db');

async function criarAdmin() {
  try {
    const nome = 'Marina';
    const email = 'Marina@admin';
    const senha = 'MarinaAdmin';
    const perfilId = 2;

    // Verifica se já existe um usuário com esse e-mail
    const [usuarios] = await pool.query(
      'SELECT id_usuario FROM usuario WHERE email = ?',
      [email]
    );

    if (usuarios.length > 0) {
      console.log('⚠️ Já existe um usuário com este e-mail.');
      console.log(`E-mail: ${email}`);
      return;
    }

    // Cria o hash da senha
    const senhaHash = await bcrypt.hash(senha, 10);

    // Cria o administrador
    const [resultado] = await pool.query(
      `
      INSERT INTO usuario (
        perfil_id,
        nome,
        email,
        senha
      )
      VALUES (?, ?, ?, ?)
      `,
      [
        perfilId,
        nome,
        email,
        senhaHash
      ]
    );

    console.log('');
    console.log('======================================');
    console.log('✅ ADMINISTRADOR CRIADO COM SUCESSO!');
    console.log('======================================');
    console.log(`ID: ${resultado.insertId}`);
    console.log(`Nome: ${nome}`);
    console.log(`E-mail: ${email}`);
    console.log(`Senha: ${senha}`);
    console.log('Perfil: Administrador');
    console.log('======================================');

  } catch (erro) {

    console.error('');
    console.error('❌ ERRO AO CRIAR ADMINISTRADOR:');
    console.error(erro);

  } finally {

    await pool.end();

  }
}

criarAdmin();
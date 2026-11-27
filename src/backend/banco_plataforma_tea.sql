-- ========================================================
-- BANCO DE DADOS: plataforma_tea
-- SITEA - Sistema de Apoio ao Ensino e Aprendizagem
-- ========================================================

CREATE DATABASE IF NOT EXISTS `plataforma_tea` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `plataforma_tea`;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `alternativa`;
CREATE TABLE `alternativa` (
  `id_alternativa` int(11) NOT NULL AUTO_INCREMENT,
  `questao_id` int(11) NOT NULL,
  `texto` varchar(255) NOT NULL,
  `correta` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id_alternativa`),
  KEY `fk_alternativa_questao` (`questao_id`),
  CONSTRAINT `fk_alternativa_questao` FOREIGN KEY (`questao_id`) REFERENCES `questao` (`id_questao`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `aluno`;
CREATE TABLE `aluno` (
  `id_aluno` int(11) NOT NULL AUTO_INCREMENT,
  `professor_id` int(11) NOT NULL,
  `nome` varchar(100) NOT NULL,
  `serie` varchar(50) NOT NULL,
  `data_nascimento` date NOT NULL,
  `laudo_texto` text DEFAULT NULL,
  `laudo_arquivo` varchar(255) DEFAULT NULL,
  `observacoes` text DEFAULT NULL,
  `criado_em` timestamp NULL DEFAULT current_timestamp(),
  `atualizado_em` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_aluno`),
  KEY `fk_aluno_professor` (`professor_id`),
  CONSTRAINT `fk_aluno_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `aluno` (`id_aluno`, `professor_id`, `nome`, `serie`, `data_nascimento`, `laudo_texto`, `laudo_arquivo`, `observacoes`, `criado_em`, `atualizado_em`) VALUES
  (1, 1, 'Nala Cristina', '3ºAI', '2007-02-20 02:00:00', NULL, NULL, NULL, '2026-10-04 20:55:18', '2026-10-04 20:55:18'),
  (6, 1, 'Marina', '3ºAI', '2009-05-02 03:00:00', NULL, NULL, NULL, '2026-10-11 21:43:16', '2026-10-11 21:43:16'),
  (7, 1, 'Silvia', '3ºAI', '2009-05-06 03:00:00', NULL, NULL, NULL, '2026-10-14 11:06:54', '2026-10-14 11:06:54');

DROP TABLE IF EXISTS `categoria`;
CREATE TABLE `categoria` (
  `id_categoria` int(11) NOT NULL AUTO_INCREMENT,
  `nome` varchar(100) NOT NULL,
  `descricao` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id_categoria`),
  UNIQUE KEY `nome` (`nome`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `categoria` (`id_categoria`, `nome`, `descricao`) VALUES
  (2, 'Comunicação', NULL),
  (3, 'Crises', NULL);

DROP TABLE IF EXISTS `conteudo`;
CREATE TABLE `conteudo` (
  `id_conteudo` int(11) NOT NULL AUTO_INCREMENT,
  `administrador_id` int(11) NOT NULL,
  `titulo` varchar(200) NOT NULL,
  `texto_conteudo` text DEFAULT NULL,
  `arquivo_url` varchar(255) DEFAULT NULL,
  `status` enum('rascunho','publicado') NOT NULL DEFAULT 'rascunho',
  `criado_em` timestamp NULL DEFAULT current_timestamp(),
  `atualizado_em` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_conteudo`),
  KEY `fk_conteudo_administrador` (`administrador_id`),
  CONSTRAINT `fk_conteudo_administrador` FOREIGN KEY (`administrador_id`) REFERENCES `usuario` (`id_usuario`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `conteudo` (`id_conteudo`, `administrador_id`, `titulo`, `texto_conteudo`, `arquivo_url`, `status`, `criado_em`, `atualizado_em`) VALUES
  (1, 2, 'Teste', '<h2>Teste</h2><h3>Teste</h3>Teste', '/uploads/materiais/material-1791975683379-878426542.docx', 'rascunho', '2026-10-14 11:01:23', '2026-10-14 11:01:23'),
  (2, 2, 'teste', 'teste', NULL, 'publicado', '2026-10-14 11:02:09', '2026-10-14 11:02:09'),
  (3, 2, 'Teste2', NULL, '/uploads/materiais/material-1792001283615-487512936.docx', 'publicado', '2026-10-14 18:08:03', '2026-10-14 18:08:03');

DROP TABLE IF EXISTS `conteudo_categoria`;
CREATE TABLE `conteudo_categoria` (
  `conteudo_id` int(11) NOT NULL,
  `categoria_id` int(11) NOT NULL,
  PRIMARY KEY (`conteudo_id`,`categoria_id`),
  KEY `fk_conteudo_categoria_categoria` (`categoria_id`),
  CONSTRAINT `fk_conteudo_categoria_categoria` FOREIGN KEY (`categoria_id`) REFERENCES `categoria` (`id_categoria`) ON UPDATE CASCADE,
  CONSTRAINT `fk_conteudo_categoria_conteudo` FOREIGN KEY (`conteudo_id`) REFERENCES `conteudo` (`id_conteudo`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `favorito`;
CREATE TABLE `favorito` (
  `professor_id` int(11) NOT NULL,
  `conteudo_id` int(11) NOT NULL,
  `criado_em` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`professor_id`,`conteudo_id`),
  KEY `fk_favorito_conteudo` (`conteudo_id`),
  CONSTRAINT `fk_favorito_conteudo` FOREIGN KEY (`conteudo_id`) REFERENCES `conteudo` (`id_conteudo`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_favorito_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `favorito` (`professor_id`, `conteudo_id`, `criado_em`) VALUES
  (1, 2, '2026-10-14 13:42:47');

DROP TABLE IF EXISTS `historico_atividade`;
CREATE TABLE `historico_atividade` (
  `id_historico` int(11) NOT NULL AUTO_INCREMENT,
  `professor_id` int(11) NOT NULL,
  `descricao` varchar(255) NOT NULL,
  `data_acao` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_historico`),
  KEY `fk_historico_professor` (`professor_id`),
  CONSTRAINT `fk_historico_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `historico_atividade` (`id_historico`, `professor_id`, `descricao`, `data_acao`) VALUES
  (1, 1, 'Criou um registro para o aluno #6.', '2026-10-11 21:55:53'),
  (2, 1, 'Excluiu o registro #2.', '2026-10-11 21:56:44'),
  (3, 1, 'Criou um registro para o aluno #6.', '2026-10-14 11:07:58'),
  (4, 1, 'Criou um registro para o aluno #7.', '2026-10-14 18:16:54'),
  (5, 1, 'Editou o registro #4 do aluno #7.', '2026-10-14 18:17:16'),
  (6, 1, 'Criou um registro para o aluno #7.', '2026-10-14 18:17:55');

DROP TABLE IF EXISTS `opcao_registro`;
CREATE TABLE `opcao_registro` (
  `id_opcao` int(11) NOT NULL AUTO_INCREMENT,
  `categoria_id` int(11) NOT NULL,
  `tipo` enum('dificuldade','melhoria') NOT NULL,
  `texto` varchar(255) NOT NULL,
  `ativo` tinyint(1) NOT NULL DEFAULT 1,
  `criado_em` timestamp NULL DEFAULT current_timestamp(),
  `atualizado_em` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_opcao`),
  KEY `fk_opcao_categoria` (`categoria_id`),
  CONSTRAINT `fk_opcao_categoria` FOREIGN KEY (`categoria_id`) REFERENCES `categoria` (`id_categoria`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `opcao_registro` (`id_opcao`, `categoria_id`, `tipo`, `texto`, `ativo`, `criado_em`, `atualizado_em`) VALUES
  (1, 2, 'dificuldade', 'Dificuldade para compreender instruções verbais', 1, '2026-10-04 22:26:23', '2026-10-04 22:26:23'),
  (2, 2, 'melhoria', 'Demonstra maior compreensão de instruções verbais', 1, '2026-10-04 22:26:41', '2026-10-04 22:26:41'),
  (3, 3, 'dificuldade', 'Mais crises ultimamente', 1, '2026-10-14 11:05:25', '2026-10-14 11:05:25');

DROP TABLE IF EXISTS `perfil`;
CREATE TABLE `perfil` (
  `id_perfil` int(11) NOT NULL AUTO_INCREMENT,
  `nome` varchar(50) NOT NULL,
  PRIMARY KEY (`id_perfil`),
  UNIQUE KEY `nome` (`nome`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `perfil` (`id_perfil`, `nome`) VALUES
  (2, 'Administrador'),
  (1, 'Professor');

DROP TABLE IF EXISTS `pontuacao_questionario`;
CREATE TABLE `pontuacao_questionario` (
  `id_pontuacao` int(11) NOT NULL AUTO_INCREMENT,
  `professor_id` int(11) NOT NULL,
  `conteudo_id` int(11) NOT NULL,
  `tentativa_id` int(11) NOT NULL,
  `pontos` int(11) NOT NULL DEFAULT 0,
  `criada_em` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_pontuacao`),
  UNIQUE KEY `uq_pontuacao_professor_conteudo` (`professor_id`,`conteudo_id`),
  KEY `fk_pontuacao_conteudo` (`conteudo_id`),
  KEY `fk_pontuacao_tentativa` (`tentativa_id`),
  CONSTRAINT `fk_pontuacao_conteudo` FOREIGN KEY (`conteudo_id`) REFERENCES `conteudo` (`id_conteudo`),
  CONSTRAINT `fk_pontuacao_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`),
  CONSTRAINT `fk_pontuacao_tentativa` FOREIGN KEY (`tentativa_id`) REFERENCES `tentativa_questionario` (`id_tentativa`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `questao`;
CREATE TABLE `questao` (
  `id_questao` int(11) NOT NULL AUTO_INCREMENT,
  `conteudo_id` int(11) NOT NULL,
  `enunciado` text NOT NULL,
  PRIMARY KEY (`id_questao`),
  KEY `fk_questao_conteudo` (`conteudo_id`),
  CONSTRAINT `fk_questao_conteudo` FOREIGN KEY (`conteudo_id`) REFERENCES `conteudo` (`id_conteudo`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `registro_diario`;
CREATE TABLE `registro_diario` (
  `id_registro` int(11) NOT NULL AUTO_INCREMENT,
  `professor_id` int(11) NOT NULL,
  `aluno_id` int(11) NOT NULL,
  `dificuldades` text DEFAULT NULL,
  `melhorias` text DEFAULT NULL,
  `observacoes` text DEFAULT NULL,
  `criado_em` timestamp NULL DEFAULT current_timestamp(),
  `atualizado_em` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_registro`),
  KEY `fk_registro_professor` (`professor_id`),
  KEY `fk_registro_aluno` (`aluno_id`),
  CONSTRAINT `fk_registro_aluno` FOREIGN KEY (`aluno_id`) REFERENCES `aluno` (`id_aluno`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_registro_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `registro_diario` (`id_registro`, `professor_id`, `aluno_id`, `dificuldades`, `melhorias`, `observacoes`, `criado_em`, `atualizado_em`) VALUES
  (3, 1, 6, NULL, NULL, NULL, '2026-10-14 11:07:58', '2026-10-14 11:07:58'),
  (4, 1, 7, NULL, NULL, NULL, '2026-10-14 18:16:54', '2026-10-14 18:16:54'),
  (5, 1, 7, NULL, NULL, NULL, '2026-10-14 18:17:55', '2026-10-14 18:17:55');

DROP TABLE IF EXISTS `registro_opcao`;
CREATE TABLE `registro_opcao` (
  `registro_id` int(11) NOT NULL,
  `opcao_id` int(11) NOT NULL,
  PRIMARY KEY (`registro_id`,`opcao_id`),
  KEY `fk_registro_opcao_opcao` (`opcao_id`),
  CONSTRAINT `fk_registro_opcao_opcao` FOREIGN KEY (`opcao_id`) REFERENCES `opcao_registro` (`id_opcao`) ON UPDATE CASCADE,
  CONSTRAINT `fk_registro_opcao_registro` FOREIGN KEY (`registro_id`) REFERENCES `registro_diario` (`id_registro`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `registro_opcao` (`registro_id`, `opcao_id`) VALUES
  (3, 1),
  (3, 2),
  (4, 2),
  (5, 2),
  (5, 3);

DROP TABLE IF EXISTS `resposta_questionario`;
CREATE TABLE `resposta_questionario` (
  `id_resposta` int(11) NOT NULL AUTO_INCREMENT,
  `tentativa_id` int(11) NOT NULL,
  `questao_id` int(11) NOT NULL,
  `alternativa_id` int(11) NOT NULL,
  PRIMARY KEY (`id_resposta`),
  UNIQUE KEY `uq_resposta_tentativa_questao` (`tentativa_id`,`questao_id`),
  KEY `fk_resposta_questao` (`questao_id`),
  KEY `fk_resposta_alternativa` (`alternativa_id`),
  CONSTRAINT `fk_resposta_alternativa` FOREIGN KEY (`alternativa_id`) REFERENCES `alternativa` (`id_alternativa`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_resposta_questao` FOREIGN KEY (`questao_id`) REFERENCES `questao` (`id_questao`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_resposta_tentativa` FOREIGN KEY (`tentativa_id`) REFERENCES `tentativa_questionario` (`id_tentativa`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `tentativa_questionario`;
CREATE TABLE `tentativa_questionario` (
  `id_tentativa` int(11) NOT NULL AUTO_INCREMENT,
  `professor_id` int(11) NOT NULL,
  `conteudo_id` int(11) NOT NULL,
  `iniciada_em` timestamp NULL DEFAULT current_timestamp(),
  `finalizada_em` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id_tentativa`),
  KEY `fk_tentativa_professor` (`professor_id`),
  KEY `fk_tentativa_conteudo` (`conteudo_id`),
  CONSTRAINT `fk_tentativa_conteudo` FOREIGN KEY (`conteudo_id`) REFERENCES `conteudo` (`id_conteudo`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_tentativa_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `usuario`;
CREATE TABLE `usuario` (
  `id_usuario` int(11) NOT NULL AUTO_INCREMENT,
  `perfil_id` int(11) NOT NULL,
  `nome` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `senha` varchar(255) NOT NULL,
  `foto_perfil` varchar(255) DEFAULT NULL,
  `criado_em` timestamp NULL DEFAULT current_timestamp(),
  `atualizado_em` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_usuario`),
  UNIQUE KEY `email` (`email`),
  KEY `fk_usuario_perfil` (`perfil_id`),
  CONSTRAINT `fk_usuario_perfil` FOREIGN KEY (`perfil_id`) REFERENCES `perfil` (`id_perfil`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `usuario` (`id_usuario`, `perfil_id`, `nome`, `email`, `senha`, `foto_perfil`, `criado_em`, `atualizado_em`) VALUES
  (1, 1, 'Professor Teste', 'teste@gmail.com', '$2b$10$yO0S2wYSV2TsKItuaLaLWOpz8wkpDfjCrF3dn3uOTCY69hgFipu/.', '/uploads/perfis/perfil-1792005067817-918389007.png', '2026-10-04 20:02:32', '2026-10-14 19:11:07'),
  (2, 2, 'Marina', 'Marina@admin', '$2b$10$48Tvx0HH1IuBZFBnchtq.uqd/x/WQlGAQzJKCgFNlsvaygD/Rwqba', NULL, '2026-10-04 21:16:55', '2026-10-04 21:16:55'),
  (3, 1, 'Silvia', 'silvia@gmail.com', '$2b$10$GOuQN6z3yqM2w6Fawo9zSuEuWBS/7CIg3wP4HmDMcrXbXEUH/AHT2', '/uploads/perfis/perfil-1792005084352-362050354.jpg', '2026-10-14 12:37:53', '2026-10-14 19:11:55');

DROP TABLE IF EXISTS `denuncia_publicacao`;
DROP TABLE IF EXISTS `comentario_publicacao`;
DROP TABLE IF EXISTS `curtida_publicacao`;
DROP TABLE IF EXISTS `publicacao_comunidade`;

CREATE TABLE `publicacao_comunidade` (
  `id_publicacao` int(11) NOT NULL AUTO_INCREMENT,
  `professor_id` int(11) NOT NULL,
  `conteudo_id` int(11) DEFAULT NULL,
  `texto` text DEFAULT NULL,
  `criado_em` timestamp NULL DEFAULT current_timestamp(),
  `atualizado_em` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_publicacao`),
  KEY `fk_publicacao_professor` (`professor_id`),
  KEY `fk_publicacao_conteudo` (`conteudo_id`),
  CONSTRAINT `fk_publicacao_conteudo` FOREIGN KEY (`conteudo_id`) REFERENCES `conteudo` (`id_conteudo`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_publicacao_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `curtida_publicacao` (
  `publicacao_id` int(11) NOT NULL,
  `professor_id` int(11) NOT NULL,
  `criado_em` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`publicacao_id`,`professor_id`),
  KEY `fk_curtida_professor` (`professor_id`),
  CONSTRAINT `fk_curtida_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_curtida_publicacao` FOREIGN KEY (`publicacao_id`) REFERENCES `publicacao_comunidade` (`id_publicacao`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `comentario_publicacao` (
  `id_comentario` int(11) NOT NULL AUTO_INCREMENT,
  `publicacao_id` int(11) NOT NULL,
  `professor_id` int(11) NOT NULL,
  `texto` text NOT NULL,
  `criado_em` timestamp NULL DEFAULT current_timestamp(),
  `atualizado_em` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id_comentario`),
  KEY `fk_comentario_publicacao` (`publicacao_id`),
  KEY `fk_comentario_professor` (`professor_id`),
  CONSTRAINT `fk_comentario_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_comentario_publicacao` FOREIGN KEY (`publicacao_id`) REFERENCES `publicacao_comunidade` (`id_publicacao`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `denuncia_publicacao` (
  `id_denuncia` int(11) NOT NULL AUTO_INCREMENT,
  `publicacao_id` int(11) NOT NULL,
  `professor_denunciante_id` int(11) NOT NULL,
  `motivo` varchar(255) NOT NULL,
  `status` enum('pendente','mantida','excluida') NOT NULL DEFAULT 'pendente',
  `administrador_id` int(11) DEFAULT NULL,
  `analisado_em` timestamp NULL DEFAULT NULL,
  `criado_em` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id_denuncia`),
  UNIQUE KEY `uq_denuncia_publicacao_professor` (`publicacao_id`,`professor_denunciante_id`),
  KEY `fk_denuncia_professor` (`professor_denunciante_id`),
  KEY `fk_denuncia_administrador` (`administrador_id`),
  CONSTRAINT `fk_denuncia_administrador` FOREIGN KEY (`administrador_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_denuncia_professor` FOREIGN KEY (`professor_denunciante_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_denuncia_publicacao` FOREIGN KEY (`publicacao_id`) REFERENCES `publicacao_comunidade` (`id_publicacao`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

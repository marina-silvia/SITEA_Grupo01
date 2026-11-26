-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: plataforma_tea
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `alternativa`
--

DROP TABLE IF EXISTS `alternativa`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `alternativa` (
  `id_alternativa` int NOT NULL AUTO_INCREMENT,
  `questao_id` int NOT NULL,
  `texto` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `correta` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id_alternativa`),
  KEY `fk_alternativa_questao` (`questao_id`),
  CONSTRAINT `fk_alternativa_questao` FOREIGN KEY (`questao_id`) REFERENCES `questao` (`id_questao`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `alternativa`
--

LOCK TABLES `alternativa` WRITE;
/*!40000 ALTER TABLE `alternativa` DISABLE KEYS */;
/*!40000 ALTER TABLE `alternativa` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `aluno`
--

DROP TABLE IF EXISTS `aluno`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `aluno` (
  `id_aluno` int NOT NULL AUTO_INCREMENT,
  `professor_id` int NOT NULL,
  `nome` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `serie` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `data_nascimento` date NOT NULL,
  `laudo_texto` text COLLATE utf8mb4_unicode_ci,
  `laudo_arquivo` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `observacoes` text COLLATE utf8mb4_unicode_ci,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_aluno`),
  KEY `fk_aluno_professor` (`professor_id`),
  CONSTRAINT `fk_aluno_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `aluno`
--

LOCK TABLES `aluno` WRITE;
/*!40000 ALTER TABLE `aluno` DISABLE KEYS */;
INSERT INTO `aluno` VALUES (1,1,'Nala Cristina','3ºAI','2007-02-20',NULL,NULL,NULL,'2026-10-04 20:55:18','2026-10-04 20:55:18'),(6,1,'Marina','3ºAI','2009-05-02',NULL,NULL,NULL,'2026-10-11 21:43:16','2026-10-11 21:43:16'),(7,1,'Silvia','3ºAI','2009-05-06',NULL,NULL,NULL,'2026-10-14 11:06:54','2026-10-14 11:06:54'),(9,3,'Nala Cristina','3ºAI','2007-05-05',NULL,NULL,NULL,'2026-10-15 18:55:04','2026-10-15 18:55:04');
/*!40000 ALTER TABLE `aluno` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `categoria`
--

DROP TABLE IF EXISTS `categoria`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categoria` (
  `id_categoria` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descricao` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id_categoria`),
  UNIQUE KEY `nome` (`nome`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categoria`
--

LOCK TABLES `categoria` WRITE;
/*!40000 ALTER TABLE `categoria` DISABLE KEYS */;
INSERT INTO `categoria` VALUES (2,'Comunicação',NULL),(3,'Crises',NULL),(4,'TEA',NULL);
/*!40000 ALTER TABLE `categoria` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `conteudo`
--

DROP TABLE IF EXISTS `conteudo`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `conteudo` (
  `id_conteudo` int NOT NULL AUTO_INCREMENT,
  `administrador_id` int NOT NULL,
  `titulo` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `texto_conteudo` text COLLATE utf8mb4_unicode_ci,
  `arquivo_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('rascunho','publicado') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'rascunho',
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_conteudo`),
  KEY `fk_conteudo_administrador` (`administrador_id`),
  CONSTRAINT `fk_conteudo_administrador` FOREIGN KEY (`administrador_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `conteudo`
--

LOCK TABLES `conteudo` WRITE;
/*!40000 ALTER TABLE `conteudo` DISABLE KEYS */;
INSERT INTO `conteudo` VALUES (11,2,'O que TEA?',NULL,'/uploads/materiais/material-1795371029625-151518111.docx','publicado','2026-11-22 18:10:29','2026-11-22 18:10:29'),(12,2,'Crises - Parte 1',NULL,'/uploads/materiais/material-1795371080573-701244093.docx','publicado','2026-11-22 18:11:20','2026-11-22 18:11:20'),(13,2,'Crises - Parte 2',NULL,'/uploads/materiais/material-1795371123793-911363183.docx','publicado','2026-11-22 18:12:03','2026-11-22 18:12:03');
/*!40000 ALTER TABLE `conteudo` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `conteudo_categoria`
--

DROP TABLE IF EXISTS `conteudo_categoria`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `conteudo_categoria` (
  `conteudo_id` int NOT NULL,
  `categoria_id` int NOT NULL,
  PRIMARY KEY (`conteudo_id`,`categoria_id`),
  KEY `fk_conteudo_categoria_categoria` (`categoria_id`),
  CONSTRAINT `fk_conteudo_categoria_categoria` FOREIGN KEY (`categoria_id`) REFERENCES `categoria` (`id_categoria`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_conteudo_categoria_conteudo` FOREIGN KEY (`conteudo_id`) REFERENCES `conteudo` (`id_conteudo`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `conteudo_categoria`
--

LOCK TABLES `conteudo_categoria` WRITE;
/*!40000 ALTER TABLE `conteudo_categoria` DISABLE KEYS */;
INSERT INTO `conteudo_categoria` VALUES (12,3),(13,3),(11,4);
/*!40000 ALTER TABLE `conteudo_categoria` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `favorito`
--

DROP TABLE IF EXISTS `favorito`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `favorito` (
  `professor_id` int NOT NULL,
  `conteudo_id` int NOT NULL,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`professor_id`,`conteudo_id`),
  KEY `fk_favorito_conteudo` (`conteudo_id`),
  CONSTRAINT `fk_favorito_conteudo` FOREIGN KEY (`conteudo_id`) REFERENCES `conteudo` (`id_conteudo`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_favorito_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `favorito`
--

LOCK TABLES `favorito` WRITE;
/*!40000 ALTER TABLE `favorito` DISABLE KEYS */;
/*!40000 ALTER TABLE `favorito` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `historico_atividade`
--

DROP TABLE IF EXISTS `historico_atividade`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `historico_atividade` (
  `id_historico` int NOT NULL AUTO_INCREMENT,
  `professor_id` int NOT NULL,
  `descricao` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `data_acao` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_historico`),
  KEY `fk_historico_professor` (`professor_id`),
  CONSTRAINT `fk_historico_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `historico_atividade`
--

LOCK TABLES `historico_atividade` WRITE;
/*!40000 ALTER TABLE `historico_atividade` DISABLE KEYS */;
INSERT INTO `historico_atividade` VALUES (1,1,'Criou um registro para o aluno #6.','2026-10-11 21:55:53'),(2,1,'Excluiu o registro #2.','2026-10-11 21:56:44'),(3,1,'Criou um registro para o aluno #6.','2026-10-14 11:07:58'),(4,1,'Criou um registro para o aluno #7.','2026-10-14 18:16:54'),(5,1,'Editou o registro #4 do aluno #7.','2026-10-14 18:17:16'),(6,1,'Criou um registro para o aluno #7.','2026-10-14 18:17:55'),(7,3,'Criou um registro para o aluno #9.','2026-10-15 18:55:27'),(8,3,'Excluiu o registro #6.','2026-10-15 18:56:11'),(9,3,'Criou um registro para o aluno #9.','2026-10-15 19:00:33'),(10,1,'Criou um registro para o aluno #6.','2026-10-15 23:59:48'),(11,1,'Criou um registro para o aluno #1.','2026-10-16 03:09:09'),(12,1,'Dados do aluno Marina atualizados','2026-10-16 04:16:13'),(13,1,'Novo aluno bgc cadastrado','2026-10-16 04:16:38'),(14,1,'Novo registro para bgc','2026-10-16 04:16:57'),(15,1,'Aluno bgc excluído','2026-11-22 18:12:32');
/*!40000 ALTER TABLE `historico_atividade` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `opcao_registro`
--

DROP TABLE IF EXISTS `opcao_registro`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `opcao_registro` (
  `id_opcao` int NOT NULL AUTO_INCREMENT,
  `categoria_id` int NOT NULL,
  `tipo` enum('dificuldade','melhoria') COLLATE utf8mb4_unicode_ci NOT NULL,
  `texto` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ativo` tinyint(1) NOT NULL DEFAULT '1',
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_opcao`),
  KEY `fk_opcao_categoria` (`categoria_id`),
  CONSTRAINT `fk_opcao_categoria` FOREIGN KEY (`categoria_id`) REFERENCES `categoria` (`id_categoria`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `opcao_registro`
--

LOCK TABLES `opcao_registro` WRITE;
/*!40000 ALTER TABLE `opcao_registro` DISABLE KEYS */;
INSERT INTO `opcao_registro` VALUES (1,2,'dificuldade','Dificuldade para compreender instruções verbais',1,'2026-10-04 22:26:23','2026-10-04 22:26:23'),(2,2,'melhoria','Demonstra maior compreensão de instruções verbais',1,'2026-10-04 22:26:41','2026-10-04 22:26:41'),(3,3,'dificuldade','Mais crises ultimamente',1,'2026-10-14 11:05:25','2026-10-14 11:05:25');
/*!40000 ALTER TABLE `opcao_registro` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `perfil`
--

DROP TABLE IF EXISTS `perfil`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `perfil` (
  `id_perfil` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_perfil`),
  UNIQUE KEY `nome` (`nome`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `perfil`
--

LOCK TABLES `perfil` WRITE;
/*!40000 ALTER TABLE `perfil` DISABLE KEYS */;
INSERT INTO `perfil` VALUES (2,'Administrador'),(1,'Professor');
/*!40000 ALTER TABLE `perfil` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pontuacao_questionario`
--

DROP TABLE IF EXISTS `pontuacao_questionario`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pontuacao_questionario` (
  `id_pontuacao` int NOT NULL AUTO_INCREMENT,
  `professor_id` int NOT NULL,
  `conteudo_id` int NOT NULL,
  `tentativa_id` int NOT NULL,
  `pontos` int NOT NULL DEFAULT '0',
  `criada_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_pontuacao`),
  UNIQUE KEY `uq_pontuacao_professor_conteudo` (`professor_id`,`conteudo_id`),
  KEY `fk_pontuacao_conteudo` (`conteudo_id`),
  KEY `fk_pontuacao_tentativa` (`tentativa_id`),
  CONSTRAINT `fk_pontuacao_conteudo` FOREIGN KEY (`conteudo_id`) REFERENCES `conteudo` (`id_conteudo`),
  CONSTRAINT `fk_pontuacao_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`),
  CONSTRAINT `fk_pontuacao_tentativa` FOREIGN KEY (`tentativa_id`) REFERENCES `tentativa_questionario` (`id_tentativa`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pontuacao_questionario`
--

LOCK TABLES `pontuacao_questionario` WRITE;
/*!40000 ALTER TABLE `pontuacao_questionario` DISABLE KEYS */;
/*!40000 ALTER TABLE `pontuacao_questionario` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `questao`
--

DROP TABLE IF EXISTS `questao`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `questao` (
  `id_questao` int NOT NULL AUTO_INCREMENT,
  `conteudo_id` int NOT NULL,
  `enunciado` text COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_questao`),
  KEY `fk_questao_conteudo` (`conteudo_id`),
  CONSTRAINT `fk_questao_conteudo` FOREIGN KEY (`conteudo_id`) REFERENCES `conteudo` (`id_conteudo`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `questao`
--

LOCK TABLES `questao` WRITE;
/*!40000 ALTER TABLE `questao` DISABLE KEYS */;
/*!40000 ALTER TABLE `questao` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `registro_diario`
--

DROP TABLE IF EXISTS `registro_diario`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `registro_diario` (
  `id_registro` int NOT NULL AUTO_INCREMENT,
  `professor_id` int NOT NULL,
  `aluno_id` int NOT NULL,
  `dificuldades` text COLLATE utf8mb4_unicode_ci,
  `melhorias` text COLLATE utf8mb4_unicode_ci,
  `observacoes` text COLLATE utf8mb4_unicode_ci,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_registro`),
  KEY `fk_registro_professor` (`professor_id`),
  KEY `fk_registro_aluno` (`aluno_id`),
  CONSTRAINT `fk_registro_aluno` FOREIGN KEY (`aluno_id`) REFERENCES `aluno` (`id_aluno`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_registro_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `registro_diario`
--

LOCK TABLES `registro_diario` WRITE;
/*!40000 ALTER TABLE `registro_diario` DISABLE KEYS */;
INSERT INTO `registro_diario` VALUES (3,1,6,NULL,NULL,NULL,'2026-10-14 11:07:58','2026-10-14 11:07:58'),(4,1,7,NULL,NULL,NULL,'2026-10-14 18:16:54','2026-10-14 18:16:54'),(5,1,7,NULL,NULL,NULL,'2026-10-14 18:17:55','2026-10-14 18:17:55'),(7,3,9,NULL,NULL,NULL,'2026-10-15 19:00:33','2026-10-15 19:00:33'),(8,1,6,NULL,NULL,NULL,'2026-10-15 23:59:48','2026-10-15 23:59:48'),(9,1,1,NULL,NULL,NULL,'2026-10-16 03:09:09','2026-10-16 03:09:09');
/*!40000 ALTER TABLE `registro_diario` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `registro_opcao`
--

DROP TABLE IF EXISTS `registro_opcao`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `registro_opcao` (
  `registro_id` int NOT NULL,
  `opcao_id` int NOT NULL,
  PRIMARY KEY (`registro_id`,`opcao_id`),
  KEY `fk_registro_opcao_opcao` (`opcao_id`),
  CONSTRAINT `fk_registro_opcao_opcao` FOREIGN KEY (`opcao_id`) REFERENCES `opcao_registro` (`id_opcao`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_registro_opcao_registro` FOREIGN KEY (`registro_id`) REFERENCES `registro_diario` (`id_registro`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `registro_opcao`
--

LOCK TABLES `registro_opcao` WRITE;
/*!40000 ALTER TABLE `registro_opcao` DISABLE KEYS */;
INSERT INTO `registro_opcao` VALUES (3,1),(8,1),(3,2),(4,2),(5,2),(8,2),(5,3),(7,3),(9,3);
/*!40000 ALTER TABLE `registro_opcao` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `resposta_questionario`
--

DROP TABLE IF EXISTS `resposta_questionario`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `resposta_questionario` (
  `id_resposta` int NOT NULL AUTO_INCREMENT,
  `tentativa_id` int NOT NULL,
  `questao_id` int NOT NULL,
  `alternativa_id` int NOT NULL,
  PRIMARY KEY (`id_resposta`),
  UNIQUE KEY `uq_resposta_tentativa_questao` (`tentativa_id`,`questao_id`),
  KEY `fk_resposta_questao` (`questao_id`),
  KEY `fk_resposta_alternativa` (`alternativa_id`),
  CONSTRAINT `fk_resposta_alternativa` FOREIGN KEY (`alternativa_id`) REFERENCES `alternativa` (`id_alternativa`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_resposta_questao` FOREIGN KEY (`questao_id`) REFERENCES `questao` (`id_questao`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_resposta_tentativa` FOREIGN KEY (`tentativa_id`) REFERENCES `tentativa_questionario` (`id_tentativa`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `resposta_questionario`
--

LOCK TABLES `resposta_questionario` WRITE;
/*!40000 ALTER TABLE `resposta_questionario` DISABLE KEYS */;
/*!40000 ALTER TABLE `resposta_questionario` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tentativa_questionario`
--

DROP TABLE IF EXISTS `tentativa_questionario`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tentativa_questionario` (
  `id_tentativa` int NOT NULL AUTO_INCREMENT,
  `professor_id` int NOT NULL,
  `conteudo_id` int NOT NULL,
  `iniciada_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `finalizada_em` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id_tentativa`),
  KEY `fk_tentativa_professor` (`professor_id`),
  KEY `fk_tentativa_conteudo` (`conteudo_id`),
  CONSTRAINT `fk_tentativa_conteudo` FOREIGN KEY (`conteudo_id`) REFERENCES `conteudo` (`id_conteudo`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_tentativa_professor` FOREIGN KEY (`professor_id`) REFERENCES `usuario` (`id_usuario`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tentativa_questionario`
--

LOCK TABLES `tentativa_questionario` WRITE;
/*!40000 ALTER TABLE `tentativa_questionario` DISABLE KEYS */;
/*!40000 ALTER TABLE `tentativa_questionario` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuario`
--

DROP TABLE IF EXISTS `usuario`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuario` (
  `id_usuario` int NOT NULL AUTO_INCREMENT,
  `perfil_id` int NOT NULL,
  `nome` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `senha` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `foto_perfil` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `criado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_usuario`),
  UNIQUE KEY `email` (`email`),
  KEY `fk_usuario_perfil` (`perfil_id`),
  CONSTRAINT `fk_usuario_perfil` FOREIGN KEY (`perfil_id`) REFERENCES `perfil` (`id_perfil`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuario`
--

LOCK TABLES `usuario` WRITE;
/*!40000 ALTER TABLE `usuario` DISABLE KEYS */;
INSERT INTO `usuario` VALUES (1,1,'Marina','teste@gmail.com','$2b$10$yO0S2wYSV2TsKItuaLaLWOpz8wkpDfjCrF3dn3uOTCY69hgFipu/.','/uploads/perfis/perfil-1792005067817-918389007.png','2026-10-04 20:02:32','2026-10-16 03:30:12'),(2,2,'Marina','Marina@admin','$2b$10$48Tvx0HH1IuBZFBnchtq.uqd/x/WQlGAQzJKCgFNlsvaygD/Rwqba',NULL,'2026-10-04 21:16:55','2026-10-04 21:16:55'),(3,2,'Silvia','silvia@gmail.com','$2b$10$GOuQN6z3yqM2w6Fawo9zSuEuWBS/7CIg3wP4HmDMcrXbXEUH/AHT2','/uploads/perfis/perfil-1792005084352-362050354.jpg','2026-10-14 12:37:53','2026-10-16 04:25:28');
/*!40000 ALTER TABLE `usuario` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-26 11:52:09

import { useEffect, useState } from 'react'
import {
  House,
  UsersRound,
  BookOpen,
  Tags,
  ClipboardList,
  Flag,
  LogOut,
  ArrowRight,
  FolderTree,
} from 'lucide-react'

import './Administrador.css'
import logoSitea from '../../../logos-sitea/icon-1.png'

import Categorias from './Categorias/Categorias'
import MateriaisApoio from './MateriaisApoio/MateriaisApoio'
import ProfessorAdimin from './ProfessorAdimin/ProfessorAdimin'
import OpcoesRegistro from './OpcoesRegistro/OpcoesRegistro'
import Denuncias from './Denuncias/Denuncias'

interface Usuario {
  id_usuario: number
  nome: string
  email: string
  perfil: string
  foto_perfil?: string | null
}

interface AdministradorProps {
  usuario: Usuario
  onLogout: () => void
  tema?: 'escuro' | 'claro'
  onAlternarTema?: () => void
}

type Pagina =
  | 'inicio'
  | 'professores'
  | 'materiais'
  | 'categorias'
  | 'opcoes-registro'
  | 'denuncias'

const API = 'http://localhost:3001'

function nomeFormatado(nome: string) {
  if (!nome) return ''

  return nome.charAt(0).toUpperCase() + nome.slice(1)
}

function Administrador({
  usuario,
  onLogout,
  tema,
  onAlternarTema,
}: AdministradorProps) {
  const [paginaAtual, setPaginaAtual] =
    useState<Pagina>('inicio')

  const [materiaisInicio, setMateriaisInicio] = useState<any[]>([])
  const [categoriasInicio, setCategoriasInicio] = useState<any[]>([])
  const [opcoesInicio, setOpcoesInicio] = useState<any[]>([])
  const [denunciasPendentes, setDenunciasPendentes] = useState<number>(0)
  const [carregandoInicio, setCarregandoInicio] = useState<boolean>(true)
  const [erroInicio, setErroInicio] = useState<string>('')

  function abrirPagina(pagina: Pagina) {
    setPaginaAtual(pagina)
  }

  useEffect(() => {
    let ativo = true

    async function carregarDadosDashboard() {
      try {
        setCarregandoInicio(true)
        setErroInicio('')

        const [resMat, resCat, resOpc, resDen] = await Promise.all([
          fetch(`${API}/api/materiais?administrador_id=${usuario.id_usuario}`),
          fetch(`${API}/api/categorias`),
          fetch(`${API}/api/opcoes-registro`),
          fetch(`${API}/api/admin/denuncias?administrador_id=${usuario.id_usuario}`),
        ])

        const [dadosMat, dadosCat, dadosOpc, dadosDen] = await Promise.all([
          resMat.ok ? resMat.json() : { materiais: [] },
          resCat.ok ? resCat.json() : { categorias: [] },
          resOpc.ok ? resOpc.json() : { opcoes: [] },
          resDen.ok ? resDen.json() : { total_pendentes: 0 },
        ])

        if (!ativo) return

        const listaMat = Array.isArray(dadosMat)
          ? dadosMat
          : dadosMat.materiais || []
        const listaCat = Array.isArray(dadosCat)
          ? dadosCat
          : dadosCat.categorias || []
        const listaOpc = Array.isArray(dadosOpc)
          ? dadosOpc
          : dadosOpc.opcoes || []

        setMateriaisInicio(listaMat)
        setCategoriasInicio(listaCat)
        setOpcoesInicio(listaOpc)
        setDenunciasPendentes(Number(dadosDen?.total_pendentes || 0))
      } catch (err) {
        console.error('Erro ao carregar dashboard admin:', err)
        if (ativo) {
          setErroInicio('Não foi possível carregar as informações do início.')
        }
      } finally {
        if (ativo) setCarregandoInicio(false)
      }
    }

    carregarDadosDashboard()

    return () => {
      ativo = false
    }
  }, [usuario.id_usuario])

  const fotoPerfil = usuario.foto_perfil
    ? usuario.foto_perfil.startsWith('http')
      ? usuario.foto_perfil
      : `${API}${usuario.foto_perfil}`
    : ''

  const titulos: Record<Pagina, string> = {
    inicio: `Olá, ${nomeFormatado(usuario.nome)}!`,
    professores: 'Professores',
    materiais: 'Materiais de apoio',
    categorias: 'Categorias',
    'opcoes-registro': 'Opções de registro',
    denuncias: 'Denúncias da Comunidade',
  }

  function renderizarInicio() {
    return (
      <section className="administrador-inicio">
        {erroInicio && (
          <div className="inicio-mensagem erro" role="alert">
            <p>{erroInicio}</p>
          </div>
        )}

        {denunciasPendentes > 0 && (
          <div className="inicio-mensagem" role="status">
            <p>
              Existem <strong>{denunciasPendentes}</strong>{' '}
              {denunciasPendentes === 1
                ? 'publicação denunciada aguardando análise.'
                : 'publicações denunciadas aguardando análise.'}
            </p>
            <button
              type="button"
              onClick={() => abrirPagina('denuncias')}
            >
              Analisar denúncias
            </button>
          </div>
        )}

        <div className="inicio-colunas">
          {/* MATERIAIS DE APOIO */}
          <section className="inicio-coluna" aria-labelledby="titulo-materiais">
            <div className="inicio-coluna-cabecalho">
              <div className="inicio-icone inicio-icone-favoritos">
                <BookOpen size={23} strokeWidth={1.8} />
              </div>

              <div className="inicio-titulo-grupo">
                <h3 id="titulo-materiais">Materiais de apoio</h3>
                <p>Últimos materiais cadastrados</p>
              </div>
            </div>

            {carregandoInicio ? (
              <p className="inicio-estado">Carregando materiais...</p>
            ) : materiaisInicio.length === 0 ? (
              <p className="inicio-estado">Nenhum material cadastrado.</p>
            ) : (
              <ul className="inicio-lista">
                {materiaisInicio.slice(0, 5).map(material => (
                  <li className="inicio-item" key={material.id_conteudo}>
                    <BookOpen
                      className="inicio-item-icone"
                      size={20}
                      strokeWidth={1.8}
                    />

                    <div className="inicio-item-textos">
                      <span className="inicio-item-titulo">
                        {material.titulo}
                      </span>
                      <span className="inicio-item-detalhe">
                        {material.status === 'publicado'
                          ? '✓ Publicado'
                          : 'Rascunho'}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              className="inicio-link"
              onClick={() => abrirPagina('materiais')}
            >
              Ver materiais
              <ArrowRight size={18} />
            </button>
          </section>

          {/* CATEGORIAS */}
          <section className="inicio-coluna" aria-labelledby="titulo-categorias">
            <div className="inicio-coluna-cabecalho">
              <div className="inicio-icone inicio-icone-alunos">
                <FolderTree size={23} strokeWidth={1.8} />
              </div>

              <div className="inicio-titulo-grupo">
                <h3 id="titulo-categorias">Categorias</h3>
                <p>Últimas categorias cadastradas</p>
              </div>
            </div>

            {carregandoInicio ? (
              <p className="inicio-estado">Carregando categorias...</p>
            ) : categoriasInicio.length === 0 ? (
              <p className="inicio-estado">Nenhuma categoria cadastrada.</p>
            ) : (
              <ul className="inicio-lista">
                {categoriasInicio.slice(0, 5).map(cat => (
                  <li className="inicio-item" key={cat.id_categoria}>
                    <FolderTree
                      className="inicio-item-icone"
                      size={20}
                      strokeWidth={1.8}
                    />

                    <div className="inicio-item-textos">
                      <span className="inicio-item-titulo">{cat.nome}</span>
                      <span className="inicio-item-detalhe">
                        Categoria ativa
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              className="inicio-link"
              onClick={() => abrirPagina('categorias')}
            >
              Ver categorias
              <ArrowRight size={18} />
            </button>
          </section>

          {/* OPÇÕES DE REGISTRO */}
          <section className="inicio-coluna" aria-labelledby="titulo-opcoes">
            <div className="inicio-coluna-cabecalho">
              <div className="inicio-icone inicio-icone-registros">
                <ClipboardList size={23} strokeWidth={1.8} />
              </div>

              <div className="inicio-titulo-grupo">
                <h3 id="titulo-opcoes">Opções de registro</h3>
                <p>Últimas opções cadastradas</p>
              </div>
            </div>

            {carregandoInicio ? (
              <p className="inicio-estado">Carregando opções...</p>
            ) : opcoesInicio.length === 0 ? (
              <p className="inicio-estado">Nenhuma opção cadastrada.</p>
            ) : (
              <ul className="inicio-lista">
                {opcoesInicio.slice(0, 5).map(op => (
                  <li className="inicio-item" key={op.id_opcao}>
                    <ClipboardList
                      className="inicio-item-icone"
                      size={20}
                      strokeWidth={1.8}
                    />

                    <div className="inicio-item-textos">
                      <span className="inicio-item-titulo">{op.texto}</span>
                      <span className="inicio-item-detalhe">
                        {op.categoria_nome || 'Opção de registro'}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              className="inicio-link"
              onClick={() => abrirPagina('opcoes-registro')}
            >
              Ver opções de registro
              <ArrowRight size={18} />
            </button>
          </section>
        </div>
      </section>
    )
  }

  function renderizarConteudo() {
    switch (paginaAtual) {
      case 'professores':
        return <ProfessorAdimin usuarioLogado={usuario} />

      case 'materiais':
        return <MateriaisApoio usuario={usuario} />

      case 'categorias':
        return <Categorias />

      case 'opcoes-registro':
        return <OpcoesRegistro />

      case 'denuncias':
        return (
          <Denuncias
            usuario={usuario}
            onAtualizarTotalPendentes={setDenunciasPendentes}
          />
        )

      case 'inicio':
      default:
        return renderizarInicio()
    }
  }

  return (
    <main className="administrador-container">

      {/* =====================================
          BARRA LATERAL
      ===================================== */}

      <aside className="administrador-sidebar">

        {/* PERFIL E LOGO */}

        <div className="administrador-sidebar-top">

          <div className="administrador-perfil">
            {fotoPerfil ? (
              <img
                src={fotoPerfil}
                alt="Foto de perfil do administrador"
                className="administrador-avatar profile-photo"
              />
            ) : (
              <div
                className="administrador-avatar profile-photo-placeholder"
                aria-label={`Perfil de ${usuario.nome}`}
              >
                {usuario.nome?.charAt(0).toUpperCase() || 'A'}
              </div>
            )}

            <span className="administrador-nome">
              {nomeFormatado(usuario.nome)}
            </span>
          </div>

          <div className="administrador-logo-container">
            <img
              src={logoSitea}
              alt="Logo SITEA"
              className="administrador-logo"
            />
          </div>

        </div>


        {/* MENU LATERAL */}

        <nav
          className="administrador-menu"
          aria-label="Menu principal"
        >

          {/* INÍCIO */}

          <button
            type="button"
            className={`administrador-menu-item ${
              paginaAtual === 'inicio' ? 'ativo' : ''
            }`}
            onClick={() => abrirPagina('inicio')}
            aria-current={
              paginaAtual === 'inicio' ? 'page' : undefined
            }
          >
            <House
              className="menu-icone"
              size={23}
              strokeWidth={1.8}
            />

            <span>Início</span>
          </button>


          {/* PROFESSORES */}

          <button
            type="button"
            className={`administrador-menu-item ${
              paginaAtual === 'professores' ? 'ativo' : ''
            }`}
            onClick={() => abrirPagina('professores')}
            aria-current={
              paginaAtual === 'professores' ? 'page' : undefined
            }
          >
            <UsersRound
              className="menu-icone"
              size={23}
              strokeWidth={1.8}
            />

            <span>Professores</span>
          </button>


          {/* MATERIAL DE APOIO */}

          <button
            type="button"
            className={`administrador-menu-item ${
              paginaAtual === 'materiais' ? 'ativo' : ''
            }`}
            onClick={() => abrirPagina('materiais')}
            aria-current={
              paginaAtual === 'materiais' ? 'page' : undefined
            }
          >
            <BookOpen
              className="menu-icone"
              size={23}
              strokeWidth={1.8}
            />

            <span>Material de apoio</span>
          </button>


          {/* CATEGORIAS */}

          <button
            type="button"
            className={`administrador-menu-item ${
              paginaAtual === 'categorias' ? 'ativo' : ''
            }`}
            onClick={() => abrirPagina('categorias')}
            aria-current={
              paginaAtual === 'categorias' ? 'page' : undefined
            }
          >
            <Tags
              className="menu-icone"
              size={23}
              strokeWidth={1.8}
            />

            <span>Categorias</span>
          </button>


          {/* OPÇÕES DE REGISTRO */}

          <button
            type="button"
            className={`administrador-menu-item ${
              paginaAtual === 'opcoes-registro' ? 'ativo' : ''
            }`}
            onClick={() => abrirPagina('opcoes-registro')}
            aria-current={
              paginaAtual === 'opcoes-registro' ? 'page' : undefined
            }
          >
            <ClipboardList
              className="menu-icone"
              size={23}
              strokeWidth={1.8}
            />

            <span>Opções de registro</span>
          </button>

          {/* DENÚNCIAS */}

          <button
            type="button"
            className={`administrador-menu-item ${
              paginaAtual === 'denuncias' ? 'ativo' : ''
            }`}
            onClick={() => abrirPagina('denuncias')}
            aria-current={
              paginaAtual === 'denuncias' ? 'page' : undefined
            }
          >
            <Flag
              className="menu-icone"
              size={23}
              strokeWidth={1.8}
            />

            <span>Denúncias</span>

            {denunciasPendentes > 0 && (
              <span className="administrador-badge-pendentes">
                {denunciasPendentes}
              </span>
            )}
          </button>

        </nav>


        {/* RODAPÉ */}

        <div className="administrador-sidebar-footer">
          {onAlternarTema && (
            <button
              type="button"
              className="botao-alternar-tema"
              onClick={onAlternarTema}
              title={`Alternar para modo ${tema === 'claro' ? 'escuro' : 'claro'}`}
            >
              <span className="tema-icone">{tema === 'claro' ? '🌙' : '☀️'}</span>
              <span>Modo {tema === 'claro' ? 'Escuro' : 'Claro'}</span>
            </button>
          )}

          <button
            type="button"
            className="administrador-sair"
            onClick={onLogout}
          >
            <LogOut
              className="menu-icone"
              size={23}
              strokeWidth={1.8}
            />

            <span>Sair</span>
          </button>

        </div>

      </aside>


      {/* =====================================
          CONTEÚDO PRINCIPAL
      ===================================== */}

      <section className="administrador-conteudo">

        {/* CABEÇALHO */}

        <header
          className={`administrador-header ${
            paginaAtual !== 'inicio' ? 'pagina-header' : ''
          }`}
        >
          <h1>{titulos[paginaAtual]}</h1>
        </header>


        {/* CONTEÚDO COM ROLAGEM */}

        <div
          className="administrador-conteudo-area"
          key={paginaAtual}
        >
          {renderizarConteudo()}
        </div>

      </section>

    </main>
  )
}

export default Administrador
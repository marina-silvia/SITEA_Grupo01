import { useEffect, useState } from 'react'
import {
  House,
  UsersRound,
  ClipboardList,
  BookOpen,
  MessagesSquare,
  History as HistoryIcon,
  Settings,
  LogOut,
  Heart,
  ArrowRight,
} from 'lucide-react'

import './Professor.css'
import logoSitea from '../../../logos-sitea/icon-1.png'

import Alunos from './Alunos/Alunos'
import Registros from './Registros/Registros'
import Material from './Material/Material'
import Comunidade from './Comunidade/Comunidade'
import Historico from './Historico/Historico'
import Perfil from './Perfil/Perfil'

const API = 'http://localhost:3001'

interface Usuario {
  id_usuario: number
  nome: string
  email: string
  perfil: string
  id_perfil?: number
  foto_perfil?: string | null
}

interface ProfessorProps {
  usuario: Usuario
  onLogout: () => void
  onAtualizarUsuario: (dados: Partial<Usuario>) => void
  tema?: 'escuro' | 'claro'
  onAlternarTema?: () => void
}

type PaginaAtiva =
  | 'inicio'
  | 'alunos'
  | 'registros'
  | 'material'
  | 'comunidade'
  | 'historico'
  | 'perfil'

interface MaterialFavorito {
  id_conteudo: number
  titulo: string
  criado_em?: string
  atualizado_em?: string
  favorito?: boolean
}

interface Aluno {
  id_aluno: number
  nome: string
  serie?: string
  turma?: string
  criado_em?: string
  data_cadastro?: string
  cadastrado_em?: string
}

interface Registro {
  id_registro: number
  aluno_id?: number
  aluno_nome?: string
  aluno_serie?: string
  dificuldades?: string
  melhorias?: string
  observacoes?: string
  criado_em?: string
  atualizado_em?: string
}

interface RespostaLista<T> {
  materiais?: T[]
  alunos?: T[]
  registros?: T[]
  [chave: string]: unknown
}

function nomeFormatado(nome: string) {
  if (!nome) return ''
  return nome.charAt(0).toUpperCase() + nome.slice(1)
}

function dataFormatada(data?: string) {
  if (!data) return ''

  const dataValida = new Date(data)

  if (Number.isNaN(dataValida.getTime())) return ''

  return dataValida.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function extrairLista<T>(
  dados: RespostaLista<T> | T[],
  chave: 'materiais' | 'alunos' | 'registros',
): T[] {
  if (Array.isArray(dados)) return dados

  if (Array.isArray(dados[chave])) {
    return dados[chave] as T[]
  }

  return []
}

function ordenarPorData<T>(
  lista: T[],
  obterData: (item: T) => string | undefined,
): T[] {
  return [...lista].sort((a, b) => {
    const dataA = obterData(a)
    const dataB = obterData(b)

    const tempoA = dataA ? new Date(dataA).getTime() : 0
    const tempoB = dataB ? new Date(dataB).getTime() : 0

    return (
      (Number.isNaN(tempoB) ? 0 : tempoB) -
      (Number.isNaN(tempoA) ? 0 : tempoA)
    )
  })
}

function Professor({
  usuario,
  onLogout,
  onAtualizarUsuario,
  tema,
  onAlternarTema,
}: ProfessorProps) {
  const [paginaAtiva, setPaginaAtiva] =
    useState<PaginaAtiva>('inicio')
  const [materialIdAberto, setMaterialIdAberto] = useState<number | null>(null)
  const [alunoIdParaRegistro, setAlunoIdParaRegistro] =
    useState<number | null>(null)

  const [favoritos, setFavoritos] = useState<MaterialFavorito[]>([])
  const [alunos, setAlunos] = useState<Aluno[]>([])
  const [registros, setRegistros] = useState<Registro[]>([])

  const [carregandoInicio, setCarregandoInicio] = useState(true)
  const [erroInicio, setErroInicio] = useState('')

  useEffect(() => {
    let ativo = true

    async function carregarResumo() {
      setCarregandoInicio(true)
      setErroInicio('')

      try {
        let professorId = Number(usuario?.id_usuario || (usuario as any)?.id || 0)

        if (!Number.isInteger(professorId) || professorId <= 0) {
          try {
            const salvo = JSON.parse(sessionStorage.getItem('usuario') || '{}')
            professorId = Number(salvo.id_usuario || salvo.id || 0)
          } catch {}
        }

        if ((!Number.isInteger(professorId) || professorId <= 0) && usuario?.email) {
          try {
            const respostaId = await fetch(
              `${API}/api/usuario/por-email?email=${encodeURIComponent(usuario.email)}`
            )
            if (respostaId.ok) {
              const dadosId = await respostaId.json()
              if (dadosId?.usuario?.id_usuario) {
                professorId = Number(dadosId.usuario.id_usuario)
                onAtualizarUsuario({
                  ...dadosId.usuario,
                  id_usuario: professorId
                })
              }
            }
          } catch {}
        }

        if (!Number.isInteger(professorId) || professorId <= 0) {
          throw new Error(
            'Não foi possível identificar o professor conectado. Entre novamente na sua conta.',
          )
        }

        const [respostaFavoritos, respostaAlunos, respostaRegistros, respostaPerfil] =
          await Promise.all([
            fetch(`${API}/api/favoritos?professor_id=${professorId}`).catch(() => null),
            fetch(`${API}/api/alunos?professor_id=${professorId}`).catch(() => null),
            fetch(`${API}/api/registros?professor_id=${professorId}`).catch(() => null),
            fetch(`${API}/api/professores/${professorId}/perfil`).catch(() => null),
          ])

        if (!ativo) return

        if (!respostaFavoritos && !respostaAlunos && !respostaRegistros) {
          throw new Error(
            'Não foi possível conectar ao servidor (porta 3001). Certifique-se de que o backend está em execução.'
          )
        }

        const dadosFavoritos = respostaFavoritos?.ok ? await respostaFavoritos.json().catch(() => null) : null
        const dadosAlunos = respostaAlunos?.ok ? await respostaAlunos.json().catch(() => null) : null
        const dadosRegistros = respostaRegistros?.ok ? await respostaRegistros.json().catch(() => null) : null
        const dadosPerfil = respostaPerfil?.ok ? await respostaPerfil.json().catch(() => null) : null

        if (!ativo) return

        if (dadosPerfil?.usuario?.foto_perfil && dadosPerfil.usuario.foto_perfil !== usuario.foto_perfil) {
          onAtualizarUsuario({ foto_perfil: dadosPerfil.usuario.foto_perfil })
        }

        const listaFavoritos = extrairLista<MaterialFavorito>(
          dadosFavoritos,
          'materiais',
        )

        const listaAlunos = extrairLista<Aluno>(
          dadosAlunos,
          'alunos',
        )

        const listaRegistros = extrairLista<Registro>(
          dadosRegistros,
          'registros',
        )

        setFavoritos(listaFavoritos.slice(0, 3))

        setAlunos(
          ordenarPorData(
            listaAlunos,
            aluno =>
              aluno.criado_em ??
              aluno.data_cadastro ??
              aluno.cadastrado_em,
          ).slice(0, 3),
        )

        setRegistros(
          ordenarPorData(
            listaRegistros,
            registro => registro.criado_em,
          ).slice(0, 3),
        )
      } catch (erro) {
        if (!ativo) return

        setErroInicio(
          erro instanceof Error
            ? erro.message
            : 'Ocorreu um erro ao carregar a página inicial.',
        )
      } finally {
        if (ativo) setCarregandoInicio(false)
      }
    }

    carregarResumo()

    return () => {
      ativo = false
    }
  }, [usuario.id_usuario])

  function abrirPagina(pagina: PaginaAtiva) {
    if (pagina !== 'registros') {
      setAlunoIdParaRegistro(null)
    }
    if (pagina !== 'material') {
      setMaterialIdAberto(null)
    }
    setPaginaAtiva(pagina)
  }

  function abrirMaterialDireto(id: number) {
    setMaterialIdAberto(id)
    setPaginaAtiva('material')
  }

  function abrirRegistroComAluno(alunoId: number) {
    setAlunoIdParaRegistro(alunoId)
    setPaginaAtiva('registros')
  }

  function renderizarInicio() {
    return (
      <>
        {/* Título fora do container */}
        <h2 className="inicio-titulo inicio-titulo-externo">
          Página Inicial - sua atividade
        </h2>

        {/* Container com as três colunas */}
        <section className="professor-content">
       
          {erroInicio && (
            <div className="inicio-mensagem erro" role="alert">
              <p>{erroInicio}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
              >
                Tentar novamente
              </button>
            </div>
          )}

          <div className="inicio-colunas">
            {/* MATERIAIS FAVORITOS */}
            <section
              className="inicio-coluna"
              aria-labelledby="titulo-favoritos"
            >
              <div className="inicio-coluna-cabecalho">
                <div className="inicio-icone inicio-icone-favoritos">
                  <Heart size={23} strokeWidth={1.8} />
                </div>

                <div className="inicio-titulo-grupo">
                  <h3 id="titulo-favoritos">Materiais favoritos</h3>
                  <p>Seus materiais salvos</p>
                </div>
              </div>

              {carregandoInicio ? (
                <p className="inicio-estado">
                  Carregando materiais...
                </p>
              ) : favoritos.length === 0 ? (
                <p className="inicio-estado">
                  Você ainda não favoritou nenhum material.
                </p>
              ) : (
                <ul className="inicio-lista">
                  {favoritos.map(material => (
                    <li
                      className="inicio-item"
                      key={material.id_conteudo}
                    >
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
                          Material de apoio
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                className="inicio-link"
                onClick={() => abrirPagina('material')}
              >
                Ver materiais
                <ArrowRight size={18} />
              </button>
            </section>

            {/* ALUNOS CADASTRADOS */}
            <section
              className="inicio-coluna"
              aria-labelledby="titulo-alunos"
            >
              <div className="inicio-coluna-cabecalho">
                <div className="inicio-icone inicio-icone-alunos">
                  <UsersRound size={23} strokeWidth={1.8} />
                </div>

                <div className="inicio-titulo-grupo">
                  <h3 id="titulo-alunos">Alunos cadastrados</h3>
                  <p>Seus alunos recentes</p>
                </div>
              </div>

              {carregandoInicio ? (
                <p className="inicio-estado">Carregando alunos...</p>
              ) : alunos.length === 0 ? (
                <p className="inicio-estado">
                  Você ainda não cadastrou nenhum aluno.
                </p>
              ) : (
                <ul className="inicio-lista">
                  {alunos.map(aluno => (
                    <li
                      className="inicio-item"
                      key={aluno.id_aluno}
                    >
                      <div className="inicio-avatar">
                        {aluno.nome?.charAt(0).toUpperCase() || 'A'}
                      </div>

                      <div className="inicio-item-textos">
                        <span className="inicio-item-titulo">
                          {aluno.nome}
                        </span>
                        <span className="inicio-item-detalhe">
                          {aluno.serie ||
                            aluno.turma ||
                            'Aluno cadastrado'}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                className="inicio-link"
                onClick={() => abrirPagina('alunos')}
              >
                Ver alunos
                <ArrowRight size={18} />
              </button>
            </section>

            {/* REGISTROS FEITOS */}
            <section
              className="inicio-coluna"
              aria-labelledby="titulo-registros"
            >
              <div className="inicio-coluna-cabecalho">
                <div className="inicio-icone inicio-icone-registros">
                  <ClipboardList size={23} strokeWidth={1.8} />
                </div>

                <div className="inicio-titulo-grupo">
                  <h3 id="titulo-registros">Registros feitos</h3>
                  <p>Suas observações recentes</p>
                </div>
              </div>

              {carregandoInicio ? (
                <p className="inicio-estado">
                  Carregando registros...
                </p>
              ) : registros.length === 0 ? (
                <p className="inicio-estado">
                  Você ainda não fez nenhum registro.
                </p>
              ) : (
                <ul className="inicio-lista">
                  {registros.map(registro => (
                    <li
                      className="inicio-item"
                      key={registro.id_registro}
                    >
                      <ClipboardList
                        className="inicio-item-icone"
                        size={20}
                        strokeWidth={1.8}
                      />

                      <div className="inicio-item-textos">
                        <span className="inicio-item-titulo">
                          {registro.aluno_nome || 'Registro de aluno'}
                        </span>
                        <span className="inicio-item-detalhe">
                          {dataFormatada(registro.criado_em) ||
                            'Registro recente'}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                className="inicio-link"
                onClick={() => abrirPagina('registros')}
              >
                Ver registros
                <ArrowRight size={18} />
              </button>
            </section>
          </div>
        </section>
      </>
    )
  }

  function renderizarConteudo() {
    switch (paginaAtiva) {
      case 'alunos':
        return (
          <Alunos
            usuario={usuario}
            onCriarRegistroAluno={abrirRegistroComAluno}
            onAbrirMaterial={abrirMaterialDireto}
          />
        )

      case 'registros':
        return (
          <Registros
            usuario={usuario}
            onAbrirMaterial={abrirMaterialDireto}
            alunoPreSelecionadoId={alunoIdParaRegistro}
          />
        )

      case 'material':
        return <Material materialInicialId={materialIdAberto} />

      case 'comunidade':
        return (
          <Comunidade
            usuario={usuario}
            onAbrirMaterial={abrirMaterialDireto}
          />
        )

      case 'historico':
        return <Historico usuario={usuario} />

      case 'perfil':
        return (
          <Perfil
            usuario={usuario}
            onAtualizarUsuario={onAtualizarUsuario}
          />
        )

      case 'inicio':
      default:
        return renderizarInicio()
    }
  }

const fotoPerfil = usuario.foto_perfil?.trim()
  ? usuario.foto_perfil.trim().startsWith('http')
    ? usuario.foto_perfil.trim()
    : `${API}${
        usuario.foto_perfil.trim().startsWith('/')
          ? usuario.foto_perfil.trim()
          : `/${usuario.foto_perfil.trim()}`
      }`
  : ''

  return (
    <main className="professor-page">
      <aside className="professor-sidebar">
        <div className="professor-sidebar-top">
          <div className="professor-profile">
{fotoPerfil ? (
  <img
    key={fotoPerfil}
    src={fotoPerfil}
    alt={`Foto de perfil de ${usuario.nome}`}
    className="profile-icon profile-photo"
    onError={(evento) => {
      console.error(
        'Não foi possível carregar a foto de perfil:',
        fotoPerfil,
      )

      evento.currentTarget.style.display = 'none'
    }}
  />
) : (
  <div className="profile-icon profile-photo-placeholder">
    {usuario.nome?.charAt(0).toUpperCase() || 'P'}
  </div>
)}

            <span>{nomeFormatado(usuario.nome)}</span>
          </div>

          <div className="professor-logo-container">
            <img
              src={logoSitea}
              alt="Logo SITEA"
              className="professor-logo"
            />
          </div>
        </div>

        <nav className="professor-menu">
          <button
            type="button"
            className={`menu-item ${paginaAtiva === 'inicio' ? 'active' : ''}`}
            onClick={() => abrirPagina('inicio')}
            aria-current={paginaAtiva === 'inicio' ? 'page' : undefined}
          >
            <House className="menu-icon" size={23} strokeWidth={1.8} />
            <span>Início</span>
          </button>

          <button
            type="button"
            className={`menu-item ${paginaAtiva === 'alunos' ? 'active' : ''}`}
            onClick={() => abrirPagina('alunos')}
            aria-current={paginaAtiva === 'alunos' ? 'page' : undefined}
          >
            <UsersRound className="menu-icon" size={23} strokeWidth={1.8} />
            <span>Alunos</span>
          </button>

          <button
            type="button"
            className={`menu-item ${paginaAtiva === 'registros' ? 'active' : ''}`}
            onClick={() => abrirPagina('registros')}
            aria-current={paginaAtiva === 'registros' ? 'page' : undefined}
          >
            <ClipboardList className="menu-icon" size={23} strokeWidth={1.8} />
            <span>Registros</span>
          </button>

          <button
            type="button"
            className={`menu-item ${paginaAtiva === 'material' ? 'active' : ''}`}
            onClick={() => abrirPagina('material')}
            aria-current={paginaAtiva === 'material' ? 'page' : undefined}
          >
            <BookOpen className="menu-icon" size={23} strokeWidth={1.8} />
            <span>Material de apoio</span>
          </button>

          <button
            type="button"
            className={`menu-item ${paginaAtiva === 'comunidade' ? 'active' : ''}`}
            onClick={() => abrirPagina('comunidade')}
            aria-current={paginaAtiva === 'comunidade' ? 'page' : undefined}
          >
            <MessagesSquare className="menu-icon" size={23} strokeWidth={1.8} />
            <span>Comunidade</span>
          </button>

          <button
            type="button"
            className={`menu-item ${paginaAtiva === 'historico' ? 'active' : ''}`}
            onClick={() => abrirPagina('historico')}
            aria-current={paginaAtiva === 'historico' ? 'page' : undefined}
          >
            <HistoryIcon className="menu-icon" size={23} strokeWidth={1.8} />
            <span>Histórico de atividade</span>
          </button>

          <button
            type="button"
            className={`menu-item ${paginaAtiva === 'perfil' ? 'active' : ''}`}
            onClick={() => abrirPagina('perfil')}
            aria-current={paginaAtiva === 'perfil' ? 'page' : undefined}
          >
            <Settings className="menu-icon" size={23} strokeWidth={1.8} />
            <span>Meu perfil</span>
          </button>
        </nav>

        <div className="professor-sidebar-footer">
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
            className="logout-button"
            onClick={onLogout}
          >
            <LogOut className="menu-icon" size={23} strokeWidth={1.8} />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      <section className="professor-main">
        {paginaAtiva === 'inicio' && (
          <header className="professor-header">
            <h1 className="professor-page-title">
              Olá, {nomeFormatado(usuario.nome)}!
            </h1>
          </header>
        )}

        <div
          className="professor-content-area"
          key={paginaAtiva}
        >
          {renderizarConteudo()}
        </div>
      </section>
    </main>
  )
}

export default Professor

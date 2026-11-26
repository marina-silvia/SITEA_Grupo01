import { useEffect, useState } from 'react'
import './ProfessorAdimin.css'

interface Professor {
  id_usuario: number
  nome: string
  email: string
  perfil_id: number
  foto_perfil?: string | null
}

const API = 'http://localhost:3001'

function formatarUrlFoto(foto?: string | null): string {
  if (!foto || !foto.trim()) return ''
  const limpa = foto.trim()
  if (limpa.startsWith('http')) return limpa
  return `${API}${limpa.startsWith('/') ? limpa : `/${limpa}`}`
}

type TipoConfirmacao = 'promover' | null

interface ProfessorAdiminProps {
  usuarioLogado?: {
    id_usuario: number
    nome?: string
    email?: string
    perfil?: string
  }
}

function ProfessorAdimin({ usuarioLogado }: ProfessorAdiminProps) {
  const [professores, setProfessores] =
    useState<Professor[]>([])

  const [carregando, setCarregando] =
    useState(true)

  const [erro, setErro] =
    useState('')

  const [mensagem, setMensagem] =
    useState('')

  const [tipoMensagem, setTipoMensagem] =
    useState<'sucesso' | 'erro' | ''>('')

  const [promovendo, setPromovendo] =
    useState<number | null>(null)

  const [tipoConfirmacao, setTipoConfirmacao] =
    useState<TipoConfirmacao>(null)

  const [professorParaPromover, setProfessorParaPromover] =
    useState<Professor | null>(null)

  useEffect(() => {
    buscarProfessores()
  }, [])

  /* =====================================
     CARREGAR PROFESSORES
  ===================================== */

  async function buscarProfessores() {
    try {
      setCarregando(true)
      setErro('')

      const queryAdmin = usuarioLogado?.id_usuario ? `?admin_id=${usuarioLogado.id_usuario}` : ''
      const resposta = await fetch(
        `http://localhost:3001/api/professores${queryAdmin}`
      )

      const dados = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ||
            'Não foi possível carregar os professores.'
        )
      }

      const listaBruta: Professor[] = Array.isArray(dados)
        ? dados
        : Array.isArray(dados.professores)
          ? dados.professores
          : []

      const lista = listaBruta.filter(prof => {
        if (Number(prof.perfil_id) === 2) return false
        if (usuarioLogado?.id_usuario && Number(prof.id_usuario) === Number(usuarioLogado.id_usuario)) return false
        if (usuarioLogado?.email && prof.email?.toLowerCase().trim() === usuarioLogado.email?.toLowerCase().trim()) return false
        return true
      })

      setProfessores(lista)
    } catch (error) {
      console.error(
        'ERRO AO CARREGAR PROFESSORES:',
        error
      )

      setErro(
        'Não foi possível carregar os professores.'
      )

      mostrarMensagem(
        'Não foi possível carregar os professores.',
        'erro'
      )
    } finally {
      setCarregando(false)
    }
  }

  /* =====================================
     MENSAGEM
  ===================================== */

  function mostrarMensagem(
    texto: string,
    tipo: 'sucesso' | 'erro'
  ) {
    setMensagem(texto)
    setTipoMensagem(tipo)

    setTimeout(() => {
      setMensagem('')
      setTipoMensagem('')
    }, 1800)
  }

  /* =====================================
     TENTAR PROMOVER
  ===================================== */

  function tentarPromover(
    professor: Professor
  ) {
    setProfessorParaPromover(professor)
    setTipoConfirmacao('promover')
  }

  /* =====================================
     CONFIRMAR PROMOÇÃO
  ===================================== */

  async function confirmarPromocao() {
    if (!professorParaPromover) {
      return
    }

    const idProfessor =
      professorParaPromover.id_usuario

    const nomeProfessor =
      professorParaPromover.nome

    try {
      setPromovendo(idProfessor)
      setErro('')

      const resposta = await fetch(
        `http://localhost:3001/api/professores/${idProfessor}/promover`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )

      const dados = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ||
            'Não foi possível tornar o professor administrador.'
        )
      }

      setProfessores(
        professoresAtuais =>
          professoresAtuais.filter(
            professor =>
              professor.id_usuario !==
              idProfessor
          )
      )

      setTipoConfirmacao(null)
      setProfessorParaPromover(null)

      mostrarMensagem(
        `${nomeProfessor} agora é administrador da plataforma!`,
        'sucesso'
      )
    } catch (error) {
      console.error(
        'ERRO AO PROMOVER PROFESSOR:',
        error
      )

      if (error instanceof Error) {
        setErro(error.message)

        mostrarMensagem(
          error.message,
          'erro'
        )
      } else {
        setErro(
          'Não foi possível tornar o professor administrador.'
        )

        mostrarMensagem(
          'Não foi possível tornar o professor administrador.',
          'erro'
        )
      }

      setTipoConfirmacao(null)
      setProfessorParaPromover(null)
    } finally {
      setPromovendo(null)
    }
  }

  /* =====================================
     CANCELAR CONFIRMAÇÃO
  ===================================== */

  function cancelarConfirmacao() {
    if (promovendo !== null) {
      return
    }

    setTipoConfirmacao(null)
    setProfessorParaPromover(null)
  }

  return (
    <section className="professores-page">

      {/* =====================================
          CABEÇALHO DA PÁGINA
      ===================================== */}

      <header className="professores-header">

        <div className="professores-titulo-area">

          <h2>
            Professores cadastrados
          </h2>

          <p>
            Visualize os professores cadastrados
            na plataforma e gerencie seus acessos.
          </p>

        </div>

      </header>


      {/* =====================================
          MENSAGEM
      ===================================== */}

      {mensagem && (

        <div
          className={`professor-mensagem ${tipoMensagem}`}
        >

          <span className="mensagem-icone">

            {tipoMensagem === 'sucesso'
              ? '✓'
              : '!'}

          </span>

          <span>
            {mensagem}
          </span>

        </div>

      )}


      {/* =====================================
          LISTA DE PROFESSORES
      ===================================== */}

      <div className="professores-lista">

        {carregando ? (

          <div className="professores-vazia">

            <p>
              Carregando professores...
            </p>

          </div>

        ) : erro && professores.length === 0 ? (

          <div className="professores-vazia">

            <h3>
              Não foi possível carregar os professores
            </h3>

            <p>
              Tente novamente mais tarde.
            </p>

          </div>

        ) : professores.length === 0 ? (

          <div className="professores-vazia">

            <h3>
              Nenhum professor cadastrado
            </h3>

            <p>
              Ainda não existem professores
              cadastrados na plataforma.
            </p>

          </div>

        ) : (

          <div className="professores-grid">

            {professores.map(
              professor => (

                <div
                  key={
                    professor.id_usuario
                  }
                  className="professor-card"
                >

                  <div className="professor-card-conteudo">

                    <div className="professor-inicial">
                      {professor.foto_perfil ? (
                        <img
                          src={formatarUrlFoto(professor.foto_perfil)}
                          alt={`Foto de ${professor.nome}`}
                          className="professor-avatar-img"
                          onError={(e) => {
                            ;(e.target as HTMLElement).style.display = 'none'
                          }}
                        />
                      ) : null}
                      <span>{professor.nome.charAt(0).toUpperCase()}</span>
                    </div>

                    <div className="professor-informacoes">

                      <span className="professor-card-label">
                        Professor
                      </span>

                      <h3>
                        {professor.nome}
                      </h3>

                      <p>
                        {professor.email}
                      </p>

                    </div>

                  </div>


                  <div className="professor-acoes">

                    <button
                      type="button"
                      className="promover-professor-button"
                      onClick={() =>
                        tentarPromover(
                          professor
                        )
                      }
                      disabled={
                        promovendo ===
                        professor.id_usuario
                      }
                    >

                      {promovendo ===
                      professor.id_usuario
                        ? 'Promovendo...'
                        : 'Tornar administrador'}

                    </button>

                  </div>

                </div>

              )
            )}

          </div>

        )}

      </div>


      {/* =====================================
          MODAL DE CONFIRMAÇÃO
      ===================================== */}

      {tipoConfirmacao && (

        <div
          className="modal-confirmacao-overlay"
          onClick={cancelarConfirmacao}
        >
          <div
            className="modal-confirmacao-caixa"
            onClick={evento =>
              evento.stopPropagation()
            }
          >
            <div className="modal-confirmacao-icone primario">
              ✓
            </div>

            <h3>
              Tornar administrador?
            </h3>

            <p>
              Deseja realmente conceder privilégios de administrador ao professor{' '}
              <strong>
                "{professorParaPromover?.nome}"
              </strong>
              ? Ele terá acesso total às configurações e materiais da plataforma.
            </p>

            <div className="modal-confirmacao-botoes">
              <button
                type="button"
                className="modal-confirmacao-cancelar"
                onClick={cancelarConfirmacao}
                disabled={
                  promovendo !== null
                }
              >
                Cancelar
              </button>

              <button
                type="button"
                className="modal-confirmacao-confirmar primario"
                onClick={confirmarPromocao}
                disabled={
                  promovendo !== null
                }
              >
                {promovendo !== null
                  ? 'Aguarde...'
                  : 'Sim, tornar administrador'}
              </button>
            </div>
          </div>
        </div>

      )}

    </section>
  )
}

export default ProfessorAdimin
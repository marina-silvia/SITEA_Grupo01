import { useEffect, useState } from 'react'
import './Historico.css'

interface Usuario {
  id_usuario: number
  nome: string
  email: string
  perfil: string
}

interface HistoricoProps {
  usuario: Usuario
}

interface Atividade {
  id_historico: number
  professor_id: number
  descricao: string
  data_acao: string | null
}

export default function Historico({
  usuario,
}: HistoricoProps) {
  const [atividades, setAtividades] =
    useState<Atividade[]>([])

  const [carregando, setCarregando] =
    useState(true)

  const [mensagemErro, setMensagemErro] =
    useState('')

  // =========================================
  // BUSCAR HISTÓRICO
  // =========================================

  useEffect(() => {
    let ativo = true

    const buscarHistorico = async () => {
      try {
        setCarregando(true)
        setMensagemErro('')

        const resposta = await fetch(
          `http://localhost:3001/api/historico?professor_id=${usuario.id_usuario}`
        )

        if (!resposta.ok) {
          throw new Error(
            `Erro ao buscar histórico: ${resposta.status}`
          )
        }

        const dados = await resposta.json()

        if (!ativo) return

        if (!Array.isArray(dados.historico)) {
          throw new Error(
            'O formato da resposta do histórico é inválido.'
          )
        }

        setAtividades(dados.historico)
      } catch (erro) {
        console.error(
          'Erro ao buscar histórico:',
          erro
        )

        if (ativo) {
          setMensagemErro(
            'Não foi possível carregar o histórico.'
          )
        }
      } finally {
        if (ativo) {
          setCarregando(false)
        }
      }
    }

    buscarHistorico()

    return () => {
      ativo = false
    }
  }, [usuario.id_usuario])

  // =========================================
  // OBTER DATA
  // =========================================

  const obterData = (
    data: string | null
  ): Date | null => {
    if (!data) {
      return null
    }

    const dataConvertida = new Date(data)

    if (
      Number.isNaN(dataConvertida.getTime())
    ) {
      return null
    }

    return dataConvertida
  }

  // =========================================
  // FORMATAR DATA
  // =========================================

  const formatarData = (
    data: string | null
  ) => {
    const dataConvertida = obterData(data)

    if (!dataConvertida) {
      return 'Data não informada'
    }

    return dataConvertida.toLocaleDateString(
      'pt-BR'
    )
  }

  // =========================================
  // FORMATAR HORÁRIO
  // =========================================

  const formatarHorario = (
    data: string | null
  ) => {
    const dataConvertida = obterData(data)

    if (!dataConvertida) {
      return ''
    }

    return dataConvertida.toLocaleTimeString(
      'pt-BR',
      {
        hour: '2-digit',
        minute: '2-digit',
      }
    )
  }

  // =========================================
  // VERIFICAR SE É HOJE
  // =========================================

  const ehHoje = (
    data: string | null
  ) => {
    const dataConvertida = obterData(data)

    if (!dataConvertida) {
      return false
    }

    const hoje = new Date()

    return (
      dataConvertida.getDate() === hoje.getDate() &&
      dataConvertida.getMonth() === hoje.getMonth() &&
      dataConvertida.getFullYear() === hoje.getFullYear()
    )
  }

  // =========================================
  // VERIFICAR SE É ONTEM
  // =========================================

  const ehOntem = (
    data: string | null
  ) => {
    const dataConvertida = obterData(data)

    if (!dataConvertida) {
      return false
    }

    const ontem = new Date()
    ontem.setDate(ontem.getDate() - 1)

    return (
      dataConvertida.getDate() === ontem.getDate() &&
      dataConvertida.getMonth() === ontem.getMonth() &&
      dataConvertida.getFullYear() === ontem.getFullYear()
    )
  }

  // =========================================
  // TÍTULO DA DATA
  // =========================================

  const obterTituloData = (
    data: string | null
  ) => {
    if (ehHoje(data)) {
      return 'Hoje'
    }

    if (ehOntem(data)) {
      return 'Ontem'
    }

    return formatarData(data)
  }

  // =========================================
  // ÍCONE BASEADO NA DESCRIÇÃO
  // =========================================

  const obterIcone = (
    descricao: string
  ) => {
    const texto = descricao.toLowerCase()

    if (
      texto.includes('exclu') ||
      texto.includes('delet') ||
      texto.includes('remov')
    ) {
      return '🗑️'
    }

    if (
      texto.includes('edit') ||
      texto.includes('atualiz') ||
      texto.includes('alter')
    ) {
      return '✏️'
    }

    if (
      texto.includes('aluno') ||
      texto.includes('cadastr')
    ) {
      return '👤'
    }

    if (
      texto.includes('registro') ||
      texto.includes('observaç')
    ) {
      return '📝'
    }

    if (
      texto.includes('login') ||
      texto.includes('acess')
    ) {
      return '🔑'
    }

    if (
      texto.includes('material') ||
      texto.includes('conteúdo') ||
      texto.includes('conteudo')
    ) {
      return '📚'
    }

    return '•'
  }

  // =========================================
  // AGRUPAR ATIVIDADES POR DATA
  // =========================================

  const grupos: {
    titulo: string
    atividades: Atividade[]
  }[] = []

  atividades.forEach((atividade) => {
    const titulo = obterTituloData(
      atividade.data_acao
    )

    const grupoExistente = grupos.find(
      (grupo) => grupo.titulo === titulo
    )

    if (grupoExistente) {
      grupoExistente.atividades.push(atividade)
    } else {
      grupos.push({
        titulo,
        atividades: [atividade],
      })
    }
  })

  // =========================================
  // RENDERIZAÇÃO
  // =========================================

  return (
    <section className="historico-page">

      {/* CABEÇALHO */}

      <header className="historico-header">
        <div className="historico-titulo-area">
          <h1>Histórico de atividades</h1>


        </div>
      </header>

      {/* MENSAGEM DE ERRO */}

      {mensagemErro && (
        <div className="historico-mensagem erro">
          <span className="historico-mensagem-icone">
            !
          </span>

          <span>{mensagemErro}</span>
        </div>
      )}

      {/* CARREGANDO */}

      {carregando && (
        <div className="historico-vazio">
          <p>Carregando histórico...</p>
        </div>
      )}

      {/* NENHUMA ATIVIDADE */}

      {!carregando &&
        !mensagemErro &&
        atividades.length === 0 && (
          <div className="historico-vazio">
            <div className="historico-vazio-icone">
              •
            </div>

            <h2>Nenhuma atividade encontrada</h2>

            <p>
              As atividades realizadas na plataforma
              aparecerão aqui.
            </p>
          </div>
        )}

      {/* LISTA DE ATIVIDADES */}

      {!carregando &&
        !mensagemErro &&
        atividades.length > 0 && (
          <div className="historico-lista">
            {grupos.map((grupo, indiceGrupo) => (
              <section
                key={`${grupo.titulo}-${indiceGrupo}`}
                className="historico-grupo"
              >

                {/* DATA */}

                <div className="historico-data">
                  <span className="historico-data-linha" />

                  <h2 className="historico-data-titulo">
                    {grupo.titulo}
                  </h2>

                  <span className="historico-data-linha" />
                </div>

                {/* ATIVIDADES */}

                <div className="historico-atividades">
                  {grupo.atividades.map((atividade) => (
                    <article
                      key={atividade.id_historico}
                      className="historico-atividade"
                    >

                      {/* ÍCONE */}

                      <div className="historico-atividade-icone">
                        <span>
                          {obterIcone(atividade.descricao)}
                        </span>
                      </div>

                      {/* CONTEÚDO */}

                      <div className="historico-atividade-conteudo">
                        <p>{atividade.descricao}</p>

                        <span className="historico-horario">
                          {formatarHorario(
                            atividade.data_acao
                          )}
                        </span>
                      </div>

                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

    </section>
  )
}
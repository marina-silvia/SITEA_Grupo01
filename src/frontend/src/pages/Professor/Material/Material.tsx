import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './Material.css'

const API = 'http://localhost:3001'

interface Categoria {
  id_categoria: number
  nome: string
}

interface Material {
  id_conteudo: number
  administrador_id: number
  titulo: string
  texto_conteudo: string | null
  arquivo_url: string | null
  arquivo?: string | null
  status: 'rascunho' | 'publicado'
  criado_em?: string
  atualizado_em?: string
  categorias?: Categoria[]
  favorito?: boolean
  tem_questionario?: boolean
  questionario_respondido?: boolean
}

interface Alternativa {
  id_alternativa: number
  texto: string
  correta?: boolean
}

interface Questao {
  id_questao: number
  enunciado: string
  alternativas: Alternativa[]
  id_alternativa_respondida?: number | null
  id_alternativa_correta?: number | null
  acertou?: boolean
}

interface ResultadoQuestionario {
  total_questoes: number
  acertos: number
  pontos_obtidos: number
  pontos_contabilizados?: number
  primeira_tentativa?: boolean
  mensagem?: string
}

interface UsuarioSessao {
  id_usuario?: number
  id_perfil?: number
  perfil?: string
}

type AbaMaterial = 'todos' | 'favoritos'

function obterProfessorId(): number {
  try {
    const usuario = sessionStorage.getItem('usuario')

    if (!usuario) return 0

    const dados = JSON.parse(usuario) as UsuarioSessao
    const perfil = String(dados.perfil ?? '').toLowerCase()

    if (perfil && !perfil.includes('professor')) return 0

    return Number(dados.id_usuario) || 0
  } catch {
    return 0
  }
}

async function lerResposta(
  resposta: Response
): Promise<Record<string, any>> {
  const tipo = resposta.headers.get('content-type') || ''

  if (!tipo.includes('application/json')) {
    const texto = await resposta.text()

    console.error(
      'A API retornou uma resposta que não é JSON:',
      texto.slice(0, 300)
    )

    throw new Error(
      'O servidor retornou HTML em vez de JSON. Confira se o backend está rodando na porta 3001 e se a rota solicitada existe.'
    )
  }

  return resposta.json()
}

function obterUrlArquivo(arquivo: string): string {
  if (/^https?:\/\//i.test(arquivo)) return arquivo

  return `${API}${arquivo.startsWith('/') ? '' : '/'}${arquivo}`
}

function nomeArquivo(arquivo: string): string {
  return arquivo.split('/').pop()?.split('?')[0] || 'material'
}

function ehPdf(arquivo: string): boolean {
  return /\.pdf($|[?#])/i.test(arquivo)
}

function ehImagem(arquivo: string): boolean {
  return /\.(png|jpe?g|gif|webp|svg|bmp)($|[?#])/i.test(arquivo)
}

function ehDocx(arquivo: string): boolean {
  return /\.(docx?|odt)($|[?#])/i.test(arquivo)
}

/** Remove elementos e atributos perigosos antes de exibir HTML criado no editor. */
function prepararHtmlSeguro(conteudo: string): string {
  if (typeof window === 'undefined') return conteudo

  const parser = new DOMParser()
  const documento = parser.parseFromString(conteudo, 'text/html')

  documento.body
    .querySelectorAll(
      'script, style, iframe, object, embed, form, input, button, textarea, select, link, meta'
    )
    .forEach(elemento => elemento.remove())

  documento.body.querySelectorAll('*').forEach(elemento => {
    Array.from(elemento.attributes).forEach(atributo => {
      const nome = atributo.name.toLowerCase()
      const valor = atributo.value.trim().toLowerCase()

      if (nome.startsWith('on')) {
        elemento.removeAttribute(atributo.name)
      }

      if (
        ['href', 'src', 'xlink:href'].includes(nome) &&
        (
          valor.startsWith('javascript:') ||
          valor.startsWith('vbscript:') ||
          valor.startsWith('data:text/html')
        )
      ) {
        elemento.removeAttribute(atributo.name)
      }
    })
  })

  return documento.body.innerHTML
}

function textoSemTags(conteudo: string): string {
  if (typeof window === 'undefined') {
    return conteudo.replace(/<[^>]*>/g, ' ')
  }

  const documento = new DOMParser().parseFromString(conteudo, 'text/html')

  return (documento.body.textContent || '')
    .replace(/\s+/g, ' ')
    .trim()
}

interface MaterialProps {
  materialInicialId?: number | null
}

export default function Material({ materialInicialId }: MaterialProps = {}) {
  const professorId = useMemo(() => obterProfessorId(), [])

  const [materiais, setMateriais] = useState<Material[]>([])
  const [registrosDoProfessor, setRegistrosDoProfessor] = useState<any[]>([])
  const [filtroAlunoRecomendado, setFiltroAlunoRecomendado] = useState('todos')
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')

  const [busca, setBusca] = useState('')
  const [categoriaSelecionada, setCategoriaSelecionada] = useState('todas')
  const [abaAtiva, setAbaAtiva] = useState<AbaMaterial>('todos')

  const [materialAberto, setMaterialAberto] = useState<Material | null>(null)
  const [confirmarSaidaQuiz, setConfirmarSaidaQuiz] = useState(false)

  const [questoes, setQuestoes] = useState<Questao[]>([])
  const [respostas, setRespostas] = useState<Record<number, number>>({})
  const [questionarioIniciado, setQuestionarioIniciado] = useState(false)
  const [carregandoQuiz, setCarregandoQuiz] = useState(false)
  const [enviandoQuiz, setEnviandoQuiz] = useState(false)
  const [erroQuiz, setErroQuiz] = useState('')
  const [resultadoQuiz, setResultadoQuiz] =
    useState<ResultadoQuestionario | null>(null)

  const [totalPontos, setTotalPontos] = useState(0)
  const [docxConteudo, setDocxConteudo] = useState<Record<number, string>>({})
  const [carregandoDocx, setCarregandoDocx] = useState(false)

  const buscarMateriais = useCallback(async () => {
    try {
      setCarregando(true)
      setErro('')

      const url = professorId
        ? `${API}/api/materiais?professor_id=${professorId}`
        : `${API}/api/materiais`

      const resposta = await fetch(url)
      const dados = await lerResposta(resposta)

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível carregar os materiais.'
        )
      }

      const lista: Material[] = Array.isArray(dados.materiais)
        ? dados.materiais
        : []

      const publicados = lista.filter(
        material => material.status === 'publicado'
      )

      setMateriais(publicados)

      const mapaCategorias = new Map<number, Categoria>()

      publicados.forEach(material => {
        if (Array.isArray(material.categorias)) {
          material.categorias.forEach(categoria => {
            mapaCategorias.set(categoria.id_categoria, categoria)
          })
        }
      })

      setCategorias(
        Array.from(mapaCategorias.values()).sort((a, b) =>
          a.nome.localeCompare(b.nome, 'pt-BR')
        )
      )
    } catch (error) {
      console.error('Erro ao buscar materiais:', error)

      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível carregar os materiais de apoio.'
      )
    } finally {
      setCarregando(false)
    }
  }, [professorId])

  const materialInicialProcessadoRef = useRef<number | null>(null)

  useEffect(() => {
    if (
      materialInicialId &&
      materiais.length > 0 &&
      materialInicialProcessadoRef.current !== materialInicialId
    ) {
      const encontrado = materiais.find(
        (m) => m.id_conteudo === materialInicialId,
      )
      if (encontrado) {
        materialInicialProcessadoRef.current = materialInicialId
        void abrirMaterial(encontrado)
      }
    }
  }, [materialInicialId, materiais])


  const buscarPontuacao = useCallback(async () => {
    if (!professorId) return

    try {
      const resposta = await fetch(
        `${API}/api/pontuacao?professor_id=${professorId}`
      )

      const dados = await lerResposta(resposta)

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível carregar a pontuação.'
        )
      }

      setTotalPontos(Number(dados.total_pontos) || 0)
    } catch (error) {
      console.error('Erro ao buscar pontuação:', error)
    }
  }, [professorId])

  useEffect(() => {
    void buscarMateriais()
    void buscarPontuacao()
  }, [buscarMateriais, buscarPontuacao])

  useEffect(() => {
    if (!professorId) {
      setRegistrosDoProfessor([])
      return
    }

    let cancelado = false

    async function buscarCategoriasDosRegistros() {
      try {
        const resposta = await fetch(
          `${API}/api/registros?professor_id=${professorId}`
        )

        const dados = await lerResposta(resposta)

        if (!resposta.ok) {
          throw new Error(dados.mensagem || 'Erro ao buscar registros.')
        }

        const registros = Array.isArray(dados.registros)
          ? dados.registros
          : []

        if (!cancelado) {
          setRegistrosDoProfessor(registros)
        }
      } catch (error) {
        console.error('Erro ao buscar categorias dos registros:', error)

        if (!cancelado) {
          setRegistrosDoProfessor([])
        }
      }
    }

    void buscarCategoriasDosRegistros()

    return () => {
      cancelado = true
    }
  }, [professorId])

  const alunosComRegistros = useMemo(() => {
    const nomes = new Set<string>()
    registrosDoProfessor.forEach((r) => {
      if (r.aluno_nome) nomes.add(r.aluno_nome)
    })
    return Array.from(nomes).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [registrosDoProfessor])

  const categoriasDosRegistros = useMemo(() => {
    const ids = new Set<number>()
    const registrosFiltradosPorAluno =
      filtroAlunoRecomendado === 'todos'
        ? registrosDoProfessor
        : registrosDoProfessor.filter(
            (r) => r.aluno_nome === filtroAlunoRecomendado,
          )

    registrosFiltradosPorAluno.forEach((registro: any) => {
      const opcoes = Array.isArray(registro.opcoes) ? registro.opcoes : []

      opcoes.forEach((opcao: any) => {
        const id = Number(opcao.categoria_id)

        if (Number.isFinite(id) && id > 0) {
          ids.add(id)
        }
      })
    })

    return Array.from(ids)
  }, [registrosDoProfessor, filtroAlunoRecomendado])

  function obterDadosRecomendacao(material: Material) {
    const idsCatMaterial = new Set(
      (material.categorias || []).map((c) => Number(c.id_categoria)),
    )

    const registrosCorrespondentes = registrosDoProfessor.filter((reg) =>
      (reg.opcoes || []).some((op: any) =>
        idsCatMaterial.has(Number(op.categoria_id)),
      ),
    )

    const alunosNomes = Array.from(
      new Set(
        registrosCorrespondentes
          .map((r) => r.aluno_nome)
          .filter(Boolean),
      ),
    )

    const datas = Array.from(
      new Set(
        registrosCorrespondentes
          .map((r) =>
            r.criado_em
              ? new Date(r.criado_em).toLocaleDateString('pt-BR')
              : '',
          )
          .filter(Boolean),
      ),
    )

    return { alunosNomes, datas }
  }

  const quantidadeFavoritos = useMemo(
    () => materiais.filter(material => material.favorito === true).length,
    [materiais]
  )

  const materiaisFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR')

    return materiais.filter(material => {
      const correspondeBusca =
        !termo ||
        material.titulo.toLocaleLowerCase('pt-BR').includes(termo) ||
        (material.texto_conteudo ?? '')
          .toLocaleLowerCase('pt-BR')
          .includes(termo) ||
        (material.categorias ?? []).some(categoria =>
          categoria.nome.toLocaleLowerCase('pt-BR').includes(termo)
        )

      const correspondeCategoria =
        categoriaSelecionada === 'todas' ||
        (material.categorias ?? []).some(
          categoria =>
            String(categoria.id_categoria) === categoriaSelecionada
        )

      const correspondeAba =
        abaAtiva === 'todos' || material.favorito === true

      return correspondeBusca && correspondeCategoria && correspondeAba
    })
  }, [materiais, busca, categoriaSelecionada, abaAtiva])

  const materiaisRecomendados = useMemo(() => {
    if (categoriasDosRegistros.length === 0) return []

    const idsCategorias = new Set(categoriasDosRegistros)

    return materiaisFiltrados.filter(material =>
      (material.categorias ?? []).some(categoria =>
        idsCategorias.has(Number(categoria.id_categoria))
      )
    )
  }, [materiaisFiltrados, categoriasDosRegistros])

  const idsRecomendados = useMemo(
    () => new Set(materiaisRecomendados.map(material => material.id_conteudo)),
    [materiaisRecomendados]
  )

  const materiaisGerais = useMemo(
    () =>
      materiaisFiltrados.filter(
        material => !idsRecomendados.has(material.id_conteudo)
      ),
    [materiaisFiltrados, idsRecomendados]
  )

  async function alternarFavorito(material: Material) {
    if (!professorId) {
      setMensagem('')
      setErro(
        'Não foi possível identificar o professor conectado. Saia da conta e entre novamente.'
      )
      return
    }

    const eraFavorito = material.favorito === true

    try {
      setErro('')
      setMensagem('')

      const url = eraFavorito
        ? `${API}/api/favoritos?professor_id=${professorId}&conteudo_id=${material.id_conteudo}`
        : `${API}/api/favoritos`

      const resposta = await fetch(url, {
        method: eraFavorito ? 'DELETE' : 'POST',
        ...(eraFavorito
          ? {}
          : {
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                professor_id: professorId,
                conteudo_id: material.id_conteudo,
              }),
            }),
      })

      const dados = await lerResposta(resposta)

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível atualizar os favoritos.'
        )
      }

      setMateriais(lista =>
        lista.map(item =>
          item.id_conteudo === material.id_conteudo
            ? { ...item, favorito: !eraFavorito }
            : item
        )
      )

      setMensagem(
        eraFavorito
          ? 'Material removido dos favoritos.'
          : 'Material adicionado aos favoritos.'
      )
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : 'Erro ao atualizar os favoritos.'
      )
    }
  }

  async function abrirMaterial(material: Material) {
    setMaterialAberto(material)
    setQuestoes([])
    setRespostas({})
    setQuestionarioIniciado(false)
    setResultadoQuiz(null)
    setErroQuiz('')
    setConfirmarSaidaQuiz(false)

    const arquivoMaterial = material.arquivo_url || (material as any).arquivo
    if (arquivoMaterial && ehDocx(arquivoMaterial) && !docxConteudo[material.id_conteudo]) {
      setCarregandoDocx(true)
      fetch(`${API}/api/materiais/${material.id_conteudo}/docx-html`)
        .then(async (res) => {
          if (!res.ok) {
            const fallbackRes = await fetch(`${API}/api/docx-html?url=${encodeURIComponent(arquivoMaterial)}`)
            return fallbackRes.json()
          }
          return res.json()
        })
        .then((dados) => {
          if (dados && dados.html) {
            setDocxConteudo((prev) => ({ ...prev, [material.id_conteudo]: dados.html }))
          }
        })
        .catch((err) => {
          console.error('Erro ao converter DOCX:', err)
        })
        .finally(() => {
          setCarregandoDocx(false)
        })
    }

    await carregarQuestionario(material)
  }

  useEffect(() => {
    if (!materialAberto) return
    const arquivo = materialAberto.arquivo_url || (materialAberto as any).arquivo
    if (arquivo && ehDocx(arquivo) && !docxConteudo[materialAberto.id_conteudo]) {
      setCarregandoDocx(true)
      fetch(`${API}/api/materiais/${materialAberto.id_conteudo}/docx-html`)
        .then(async (res) => {
          if (!res.ok) {
            const fallbackRes = await fetch(`${API}/api/docx-html?url=${encodeURIComponent(arquivo)}`)
            return fallbackRes.json()
          }
          return res.json()
        })
        .then((dados) => {
          if (dados && dados.html) {
            setDocxConteudo((prev) => ({ ...prev, [materialAberto.id_conteudo]: dados.html }))
          }
        })
        .catch((err) => {
          console.error('Erro ao converter DOCX via effect:', err)
        })
        .finally(() => {
          setCarregandoDocx(false)
        })
    }
  }, [materialAberto])

  async function carregarQuestionario(material: Material) {
    if (!professorId) {
      setErroQuiz(
        'Não foi possível identificar o professor conectado. Saia da conta e entre novamente.'
      )
      return
    }

    setCarregandoQuiz(true)

    try {
      const resposta = await fetch(
        `${API}/api/questionarios/${material.id_conteudo}?professor_id=${professorId}`
      )

      const dados = await lerResposta(resposta)

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível carregar o questionário.'
        )
      }

      setQuestoes(Array.isArray(dados.questoes) ? dados.questoes : [])

      // O status histórico vem do backend.
      const jaRespondido =
        dados.ja_respondido === true ||
        dados.questionario_respondido === true

      if (jaRespondido && dados.resultado) {
        setResultadoQuiz(dados.resultado)
        if (Array.isArray(dados.respostas_salvas)) {
          const mapaRespostas: Record<number, number> = {}
          dados.respostas_salvas.forEach((r: { questao_id: number; alternativa_id: number }) => {
            mapaRespostas[r.questao_id] = r.alternativa_id
          })
          setRespostas(mapaRespostas)
        }
      }

      setMateriais(lista =>
        lista.map(item =>
          item.id_conteudo === material.id_conteudo
            ? { ...item, questionario_respondido: jaRespondido }
            : item
        )
      )
    } catch (error) {
      setErroQuiz(
        error instanceof Error
          ? error.message
          : 'Erro ao carregar o questionário.'
      )
    } finally {
      setCarregandoQuiz(false)
    }
  }

  function iniciarQuestionario() {
    setRespostas({})
    setResultadoQuiz(null)
    setErroQuiz('')
    setQuestionarioIniciado(true)
  }

  async function enviarQuestionario() {
    if (!materialAberto || !professorId || enviandoQuiz) return

    const todasRespondidas = questoes.every(
      questao => Boolean(respostas[questao.id_questao])
    )

    if (!todasRespondidas) {
      setErroQuiz('Responda a todas as perguntas antes de enviar.')
      return
    }

    setEnviandoQuiz(true)
    setErroQuiz('')

    try {
      const resposta = await fetch(
        `${API}/api/questionarios/${materialAberto.id_conteudo}/responder`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            professor_id: professorId,
            respostas: questoes.map(questao => ({
              questao_id: questao.id_questao,
              alternativa_id: respostas[questao.id_questao],
            })),
          }),
        }
      )

      const dados = await lerResposta(resposta)

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível enviar suas respostas.'
        )
      }

      if (Array.isArray(dados.questoes) && dados.questoes.length > 0) {
        setQuestoes(dados.questoes)
      } else {
        await carregarQuestionario(materialAberto)
      }

      setResultadoQuiz({
        total_questoes: dados.total_questoes,
        acertos: dados.acertos,
        pontos_obtidos: dados.pontos_obtidos,
        pontos_contabilizados: dados.pontos_contabilizados,
        primeira_tentativa: dados.primeira_tentativa,
        mensagem: dados.mensagem,
      })
      setQuestionarioIniciado(false)

      // Atualiza imediatamente o status na lista.
      setMateriais(lista =>
        lista.map(material =>
          material.id_conteudo === materialAberto.id_conteudo
            ? { ...material, questionario_respondido: true }
            : material
        )
      )

      // Atualiza os dados persistidos do servidor e a pontuação.
      await buscarMateriais()
      await buscarPontuacao()

      // Garante que o status visual continue atualizado após a resposta.
      setMateriais(lista =>
        lista.map(material =>
          material.id_conteudo === materialAberto.id_conteudo
            ? { ...material, questionario_respondido: true }
            : material
        )
      )
    } catch (error) {
      setErroQuiz(
        error instanceof Error
          ? error.message
          : 'Erro ao enviar o questionário.'
      )
    } finally {
      setEnviandoQuiz(false)
    }
  }

  function solicitarFechamentoMaterial() {
    if (!materialAberto) return

    // Após o envio, fecha sem perguntar se deseja descartar.
    if (resultadoQuiz) {
      fecharMaterialConfirmado()
      return
    }

    // Só existe progresso pendente se o questionário foi iniciado
    // e pelo menos uma alternativa foi selecionada.
    const possuiRespostas = Object.keys(respostas).some(
      idQuestao => Boolean(respostas[Number(idQuestao)])
    )

    if (questionarioIniciado && possuiRespostas) {
      setConfirmarSaidaQuiz(true)
      return
    }

    // Sem respostas selecionadas, fecha normalmente.
    fecharMaterialConfirmado()
  }

  function fecharMaterialConfirmado() {
    setMaterialAberto(null)
    setQuestoes([])
    setRespostas({})
    setQuestionarioIniciado(false)
    setResultadoQuiz(null)
    setErroQuiz('')
    setConfirmarSaidaQuiz(false)
  }

  function renderVisualizador(material: Material) {
    const arquivo = material.arquivo_url || (material as any).arquivo
    const url = arquivo ? obterUrlArquivo(arquivo) : ''

    const conteudoTexto = material.texto_conteudo?.trim() || ''
    const temTexto = Boolean(conteudoTexto)

    let htmlTexto = ''
    if (temTexto) {
      const pareceHtml = /<\/?[a-z][\s\S]*>/i.test(conteudoTexto)
      htmlTexto = pareceHtml
        ? prepararHtmlSeguro(conteudoTexto)
        : conteudoTexto
            .split(/\n{2,}/)
            .map(paragrafo => `<p>${paragrafo.replace(/\n/g, '<br>')}</p>`)
            .join('')
    }

    if (!temTexto && !arquivo) {
      return <p>Este material não possui conteúdo disponível.</p>
    }

    return (
      <div className="material-visualizador-unificado">
        {temTexto && (
          <div
            className="material-texto-completo material-conteudo-formatado"
            dangerouslySetInnerHTML={{ __html: htmlTexto }}
          />
        )}

        {arquivo && (
          <div className="material-arquivo-anexo-secao">
            {ehDocx(arquivo) ? (
              <div className="material-docx-visualizador">
                {carregandoDocx && !docxConteudo[material.id_conteudo] ? (
                  <div className="material-carregando-docx">
                    <p>Formatando e carregando texto do documento...</p>
                  </div>
                ) : docxConteudo[material.id_conteudo] ? (
                  <div
                    className="material-texto-completo material-conteudo-formatado"
                    dangerouslySetInnerHTML={{
                      __html: prepararHtmlSeguro(docxConteudo[material.id_conteudo]),
                    }}
                  />
                ) : (
                  <div className="material-sem-visualizacao">
                    <p>Documento DOCX anexado. Você pode baixá-lo abaixo.</p>
                  </div>
                )}
              </div>
            ) : ehPdf(arquivo) ? (
              <div className="material-pdf-container">
                <div className="material-pdf-toolbar">
                  <span className="material-pdf-titulo">📄 Documento PDF: {nomeArquivo(arquivo)}</span>
                  <a
                    className="material-pdf-download-btn"
                    href={url}
                    download={nomeArquivo(arquivo)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    ⬇ Baixar PDF
                  </a>
                </div>
                <iframe
                  className="material-visualizador-pdf"
                  src={`${url}#toolbar=1`}
                  title={`Visualização de ${material.titulo}`}
                />
              </div>
            ) : ehImagem(arquivo) ? (
              <div className="material-visualizador-imagem">
                <img src={url} alt={material.titulo} />
                <div className="material-download-area" style={{ marginTop: 12 }}>
                  <a
                    className="material-download-button"
                    href={url}
                    download={nomeArquivo(arquivo)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    ⬇ Baixar imagem
                  </a>
                </div>
              </div>
            ) : (
              <div className="material-sem-visualizacao">
                <h3>Documento anexado: {nomeArquivo(arquivo)}</h3>
                <p>Você pode baixar o arquivo para abri-lo no seu dispositivo.</p>
                <a
                  className="material-download-button"
                  href={url}
                  download={nomeArquivo(arquivo)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  ⬇ Baixar arquivo ({nomeArquivo(arquivo)})
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  function renderStatusQuestionario(material: Material) {
    if (!material.tem_questionario) {
      return null
    }

    return (
      <span
        className={`material-status ${
          material.questionario_respondido
            ? 'material-status-respondido'
            : 'material-status-pendente'
        }`}
      >
        {material.questionario_respondido
          ? 'Questionário respondido'
          : 'Questionário não respondido'}
      </span>
    )
  }

  function renderCartaoMaterial(
    material: Material,
    ehRecomendado: boolean = false,
  ) {
    const dadosRec = ehRecomendado ? obterDadosRecomendacao(material) : null

    return (
      <article
        key={material.id_conteudo}
        className="material-card material-card-clicavel"
        role="button"
        tabIndex={0}
        onClick={() => void abrirMaterial(material)}
        onKeyDown={evento => {
          if (evento.key === 'Enter' || evento.key === ' ') {
            evento.preventDefault()
            void abrirMaterial(material)
          }
        }}
        aria-label={`Abrir material ${material.titulo}`}
      >
        <div className="material-card-conteudo">
          <div className="material-card-topo">
            <button
              type="button"
              className={`material-favorito-button ${
                material.favorito ? 'ativo' : ''
              }`}
              onClick={evento => {
                evento.stopPropagation()
                void alternarFavorito(material)
              }}
              onKeyDown={evento => evento.stopPropagation()}
              aria-label={
                material.favorito
                  ? 'Remover dos favoritos'
                  : 'Adicionar aos favoritos'
              }
              title={
                material.favorito
                  ? 'Remover dos favoritos'
                  : 'Adicionar aos favoritos'
              }
            >
              {material.favorito ? '★' : '☆'}
            </button>
          </div>

          <h2>{material.titulo}</h2>

          {ehRecomendado && dadosRec && dadosRec.alunosNomes.length > 0 && (
            <div className="material-aluno-ocasiao-badge">
              <span className="material-aluno-tag">
                👤 Relacionado ao aluno:{' '}
                <strong>{dadosRec.alunosNomes.join(', ')}</strong>
              </span>
              {dadosRec.datas.length > 0 && (
                <span className="material-ocasiao-tag">
                  📅 Ocasião relatada em: {dadosRec.datas.slice(0, 2).join(', ')}
                </span>
              )}
            </div>
          )}

          {renderStatusQuestionario(material)}

          {material.texto_conteudo && (
            <p className="material-resumo">
              {(() => {
                const resumo = textoSemTags(material.texto_conteudo || '')

                return resumo.length > 150
                  ? `${resumo.slice(0, 150).trim()}…`
                  : resumo
              })()}
            </p>
          )}

          {Boolean(material.arquivo_url || material.arquivo) && (
            <div className="material-arquivo">
              <span className="material-arquivo-icone" aria-hidden="true">
                📎
              </span>

              <div>
                <span className="material-arquivo-label">Arquivo anexado</span>
                <p className="material-arquivo-nome">
                  {nomeArquivo(material.arquivo_url || material.arquivo || '')}
                </p>
              </div>
            </div>
          )}

          {!!material.categorias?.length && (
            <div className="material-tags">
              {material.categorias.map(categoria => (
                <span
                  key={categoria.id_categoria}
                  className="material-tag"
                >
                  {categoria.nome}
                </span>
              ))}
            </div>
          )}
        </div>
      </article>
    )
  }

  return (
    <section className="material-page">
      <header className="material-header">
        <div className="material-titulo-area">
          <h1>Materiais de apoio</h1>
        </div>

        <div className="material-pontuacao">
          <span className="material-pontuacao-icone" aria-hidden="true">
            ★
          </span>

          <div>
            <span className="material-pontuacao-label">
              Minha pontuação
            </span>

            <strong>
              {totalPontos} {totalPontos === 1 ? 'ponto' : 'pontos'}
            </strong>
          </div>
        </div>
      </header>

      {mensagem && (
        <div className="material-mensagem sucesso" role="status">
          <span>{mensagem}</span>
          <button
            type="button"
            onClick={() => setMensagem('')}
            aria-label="Fechar mensagem"
          >
            ×
          </button>
        </div>
      )}

      {erro && (
        <div className="material-mensagem erro" role="alert">
          <span>{erro}</span>
          <button type="button" onClick={() => setErro('')}>
            Fechar
          </button>
        </div>
      )}

      <div
        className="material-abas"
        role="tablist"
        aria-label="Seção de materiais"
      >
        <button
          type="button"
          role="tab"
          aria-selected={abaAtiva === 'todos'}
          className={`material-aba ${abaAtiva === 'todos' ? 'ativa' : ''}`}
          onClick={() => setAbaAtiva('todos')}
        >
          Todos os materiais
          <span className="material-aba-contador">{materiais.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={abaAtiva === 'favoritos'}
          className={`material-aba ${
            abaAtiva === 'favoritos' ? 'ativa' : ''
          }`}
          onClick={() => setAbaAtiva('favoritos')}
        >
          Meus favoritos
          <span className="material-aba-contador">
            {quantidadeFavoritos}
          </span>
        </button>
      </div>

      <div className="material-filtros">
        <div className="material-busca">
          <label htmlFor="material-busca">Buscar materiais</label>

          <input
            id="material-busca"
            type="search"
            placeholder="Digite o título, conteúdo ou categoria..."
            value={busca}
            onChange={evento => setBusca(evento.target.value)}
          />
        </div>

        <div className="material-filtro-categoria">
          <label htmlFor="material-categoria">Categoria</label>

          <select
            id="material-categoria"
            value={categoriaSelecionada}
            onChange={evento =>
              setCategoriaSelecionada(evento.target.value)
            }
          >
            <option value="todas">Todas as categorias</option>

            {categorias.map(categoria => (
              <option
                key={categoria.id_categoria}
                value={String(categoria.id_categoria)}
              >
                {categoria.nome}
              </option>
            ))}
          </select>
        </div>
      </div>

      {carregando && (
        <div className="material-vazio">
          <p>Carregando materiais...</p>
        </div>
      )}

      {!carregando && !erro && materiaisFiltrados.length === 0 && (
        <div className="material-vazio">
          <div className="material-vazio-icone">
            {abaAtiva === 'favoritos' ? '★' : '⌕'}
          </div>

          <h2>
            {abaAtiva === 'favoritos'
              ? 'Você ainda não tem favoritos'
              : materiais.length === 0
                ? 'Nenhum material disponível'
                : 'Nenhum material encontrado'}
          </h2>

          <p>
            {abaAtiva === 'favoritos'
              ? 'Na aba Todos os materiais, clique na estrela de um material para adicioná-lo aqui.'
              : materiais.length === 0
                ? 'Os materiais publicados pelo administrador aparecerão aqui.'
                : 'Experimente alterar a busca ou a categoria selecionada.'}
          </p>

          {abaAtiva === 'favoritos' && (
            <button
              type="button"
              className="material-visualizar-button"
              onClick={() => setAbaAtiva('todos')}
            >
              Ver todos os materiais
            </button>
          )}

          {(busca || categoriaSelecionada !== 'todas') && (
            <button
              type="button"
              className="material-visualizar-button"
              onClick={() => {
                setBusca('')
                setCategoriaSelecionada('todas')
              }}
            >
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {!carregando && !erro && materiaisFiltrados.length > 0 && (
        <>
          {materiaisRecomendados.length > 0 && (
            <section
              className="material-secao-recomendados"
              aria-labelledby="materiais-recomendados-titulo"
            >
              <div className="material-secao-cabecalho">
                <div className="material-recomendados-textos">
                  <h2 id="materiais-recomendados-titulo">
                    Materiais recomendados
                  </h2>
                  <p>
                    Selecionados com base nas categorias usadas nos relatórios
                    de ocasiões dos alunos.
                  </p>
                </div>

                {alunosComRegistros.length > 1 && (
                  <div className="material-filtro-aluno-rec">
                    <label htmlFor="filtro-aluno-rec">
                      Filtrar por aluno da ocasião:
                    </label>
                    <select
                      id="filtro-aluno-rec"
                      value={filtroAlunoRecomendado}
                      onChange={(e) =>
                        setFiltroAlunoRecomendado(e.target.value)
                      }
                    >
                      <option value="todos">
                        Todos os alunos ({alunosComRegistros.length})
                      </option>
                      {alunosComRegistros.map((nome) => (
                        <option key={nome} value={nome}>
                          {nome}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="material-lista">
                {materiaisRecomendados.map((m) =>
                  renderCartaoMaterial(m, true),
                )}
              </div>
            </section>
          )}

          <section
            className="material-secao-gerais"
            aria-labelledby="materiais-gerais-titulo"
          >
            <div className="material-secao-cabecalho">
              <h2 id="materiais-gerais-titulo">Materiais gerais</h2>
              <p>Outros materiais de apoio disponíveis.</p>
            </div>

            {materiaisGerais.length > 0 ? (
              <div className="material-lista">
                {materiaisGerais.map(m => renderCartaoMaterial(m))}
              </div>
            ) : materiaisRecomendados.length > 0 ? (
              <p className="material-secao-vazia">
                Todos os materiais encontrados já aparecem nas recomendações.
              </p>
            ) : null}
          </section>
        </>
      )}

      {materialAberto && (
        <div
          className="material-modal-fundo"
          role="presentation"
          onMouseDown={evento => {
            if (evento.target === evento.currentTarget) {
              solicitarFechamentoMaterial()
            }
          }}
        >
          <section
            className="material-modal material-modal-visualizador"
            role="dialog"
            aria-modal="true"
            aria-labelledby="material-visualizador-titulo"
          >
            <header className="material-modal-topo">
              <div>
                <h2 id="material-visualizador-titulo">
                  {materialAberto.titulo}
                </h2>
              </div>

              <button
                type="button"
                className="material-modal-fechar"
                onClick={solicitarFechamentoMaterial}
                aria-label="Fechar material"
              >
                ×
              </button>
            </header>

            <div className="material-modal-corpo material-modal-corpo-integrado">
              <div className="material-conteudo-principal">
                {renderVisualizador(materialAberto)}
              </div>

              {materialAberto.arquivo_url && (
                <div className="material-download-area">
                  <a
                    className="material-download-button"
                    href={obterUrlArquivo(materialAberto.arquivo_url)}
                    download={nomeArquivo(materialAberto.arquivo_url)}
                  >
                    Baixar arquivo original
                  </a>
                </div>
              )}

              <section
                className="material-questionario-integrado"
                aria-labelledby={
                  questoes.length > 0 ? 'material-quiz-titulo' : undefined
                }
              >
                {carregandoQuiz && <p>Carregando questionário...</p>}

                {erroQuiz && (
                  <p className="material-quiz-mensagem" role="alert">
                    {erroQuiz}
                  </p>
                )}

                {!carregandoQuiz && !erroQuiz && questoes.length === 0 && (
                  <p className="material-quiz-mensagem">
                    Não há questionário cadastrado para este material.
                  </p>
                )}

                {!carregandoQuiz && questoes.length > 0 && (
                  <>
                    <div className="material-questionario-divisor" />

                    <h2 id="material-quiz-titulo">Questionário</h2>

                    {!questionarioIniciado && !resultadoQuiz && (
                      <>
                        <p className="material-quiz-descricao">
                          Responda às perguntas depois de ler o material.
                          Suas respostas serão registradas quando você enviar
                          o questionário.
                        </p>

                        <button
                          type="button"
                          className="material-quiz-button"
                          onClick={iniciarQuestionario}
                        >
                          Responder questionário
                        </button>
                      </>
                    )}
                  </>
                )}

                {!carregandoQuiz &&
                  questionarioIniciado &&
                  questoes.length > 0 &&
                  !resultadoQuiz && (
                    <>
                      <p className="material-quiz-instrucao">
                        Selecione uma alternativa para cada pergunta.
                      </p>

                      <p className="material-quiz-pontuacao-maxima">
                        Pontuação máxima: {questoes.length * 5}{' '}
                        {questoes.length * 5 === 1 ? 'ponto' : 'pontos'}
                      </p>

                      {questoes.map((questao, indice) => (
                        <fieldset
                          className="material-questao"
                          key={questao.id_questao}
                        >
                          <legend>
                            <span className="material-questao-numero">
                              {indice + 1}
                            </span>
                            {questao.enunciado}
                          </legend>

                          {questao.alternativas.map(alternativa => (
                            <label
                              key={alternativa.id_alternativa}
                              className={`material-alternativa ${
                                respostas[questao.id_questao] ===
                                alternativa.id_alternativa
                                  ? 'selecionada'
                                  : ''
                              }`}
                            >
                              <input
                                type="radio"
                                name={`questao-${questao.id_questao}`}
                                value={alternativa.id_alternativa}
                                checked={
                                  respostas[questao.id_questao] ===
                                  alternativa.id_alternativa
                                }
                                onChange={() =>
                                  setRespostas(anteriores => ({
                                    ...anteriores,
                                    [questao.id_questao]:
                                      alternativa.id_alternativa,
                                  }))
                                }
                              />

                              <span>{alternativa.texto}</span>
                            </label>
                          ))}
                        </fieldset>
                      ))}

                      <button
                        type="button"
                        className="material-quiz-button"
                        onClick={() => void enviarQuestionario()}
                        disabled={enviandoQuiz || carregandoQuiz}
                      >
                        {enviandoQuiz ? 'Enviando...' : 'Enviar respostas'}
                      </button>
                    </>
                  )}

                {resultadoQuiz && (
                  <div className="material-resultado-quiz-container">
                    <div className="material-resultado-quiz">
                      <span
                        className="material-resultado-icone"
                        aria-hidden="true"
                      >
                        ✓
                      </span>

                      <h3>Questionário já respondido</h3>

                      <p>
                        Você acertou <strong>{resultadoQuiz.acertos}</strong> de{' '}
                        <strong>{resultadoQuiz.total_questoes}</strong> perguntas.
                      </p>

                      <div className="material-resultado-pontos">
                        <span>Pontuação final obtida</span>
                        <strong>
                          {resultadoQuiz.pontos_obtidos}{' '}
                          {resultadoQuiz.pontos_obtidos === 1 ? 'ponto' : 'pontos'}
                        </strong>
                      </div>

                      <p className="material-resultado-nota">
                        Suas respostas já foram contabilizadas. Veja abaixo a correção das suas respostas com o indicativo para as corretas.
                      </p>
                    </div>

                    <div className="material-revisao-questoes">
                      <h3 className="material-revisao-titulo">
                        Gabarito e revisão das suas respostas:
                      </h3>

                      {questoes.map((questao, indice) => {
                        const respostaUsuarioId =
                          respostas[questao.id_questao] ??
                          questao.id_alternativa_respondida

                        return (
                          <div
                            key={questao.id_questao}
                            className="material-questao-revisao"
                          >
                            <h4 className="material-questao-revisao-enunciado">
                              <span className="material-questao-numero">
                                {indice + 1}
                              </span>
                              {questao.enunciado}
                            </h4>

                            <div className="material-alternativas-revisao-lista">
                              {questao.alternativas.map(alternativa => {
                                const foiMarcada =
                                  respostaUsuarioId != null &&
                                  Number(respostaUsuarioId) === Number(alternativa.id_alternativa)

                                const ehCorreta =
                                  alternativa.correta === true ||
                                  Number(alternativa.correta) === 1 ||
                                  Boolean(alternativa.correta) === true ||
                                  (questao.id_alternativa_correta != null &&
                                    Number(questao.id_alternativa_correta) ===
                                      Number(alternativa.id_alternativa))

                                let classeRevisao = 'material-alternativa-revisao'
                                let badgeTexto = ''
                                let badgeClasse = ''

                                if (foiMarcada && ehCorreta) {
                                  classeRevisao += ' alternativa-acerto'
                                  badgeTexto = '✓ Sua resposta (Correta)'
                                  badgeClasse = 'badge-acerto'
                                } else if (foiMarcada && !ehCorreta) {
                                  classeRevisao += ' alternativa-erro'
                                  badgeTexto = '✕ Sua resposta (Incorreta)'
                                  badgeClasse = 'badge-erro'
                                } else if (!foiMarcada && ehCorreta) {
                                  classeRevisao += ' alternativa-gabarito'
                                  badgeTexto = '✓ Resposta correta'
                                  badgeClasse = 'badge-gabarito'
                                }

                                return (
                                  <div
                                    key={alternativa.id_alternativa}
                                    className={classeRevisao}
                                  >
                                    <div className="material-alternativa-texto-grupo">
                                      <span className="material-alternativa-radio-estatico">
                                        {foiMarcada ? '●' : '○'}
                                      </span>
                                      <span>{alternativa.texto}</span>
                                    </div>

                                    {badgeTexto && (
                                      <span
                                        className={`revisao-badge ${badgeClasse}`}
                                      >
                                        {badgeTexto}
                                      </span>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </section>
            </div>

            {confirmarSaidaQuiz && (
              <div className="material-confirmacao-fundo" role="presentation">
                <section
                  className="material-confirmacao-dialogo"
                  role="alertdialog"
                  aria-modal="true"
                  aria-labelledby="confirmar-saida-titulo"
                  aria-describedby="confirmar-saida-descricao"
                >
                  <h3 id="confirmar-saida-titulo">
                    Sair do questionário?
                  </h3>

                  <p id="confirmar-saida-descricao">
                    Se você sair agora, perderá as alternativas selecionadas
                    que ainda não foram enviadas. Deseja continuar?
                  </p>

                  <div className="material-confirmacao-acoes">
                    <button
                      type="button"
                      className="material-visualizar-button"
                      onClick={() => setConfirmarSaidaQuiz(false)}
                    >
                      Continuar respondendo
                    </button>

                    <button
                      type="button"
                      className="material-quiz-button"
                      onClick={fecharMaterialConfirmado}
                    >
                      Sair e descartar respostas
                    </button>
                  </div>
                </section>
              </div>
            )}
          </section>
        </div>
      )}
    </section>
  )
}

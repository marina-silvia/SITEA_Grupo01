
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import './MateriaisApoio.css'

interface Usuario {
  id_usuario: number
  nome: string
  email: string
  perfil: string
  id_perfil?: number
}

interface Categoria {
  id_categoria: number
  nome: string
}

interface AlternativaFormulario {
  texto: string
  correta: boolean
}

interface QuestaoFormulario {
  enunciado: string
  alternativas: AlternativaFormulario[]
}

interface Material {
  id_conteudo: number
  administrador_id: number
  titulo: string
  texto_conteudo: string | null
  arquivo: string | null
  status: 'rascunho' | 'publicado'
  criado_em: string
  atualizado_em: string
  categorias: Categoria[]
  pode_editar: boolean
  tem_questionario?: boolean
  total_questoes?: number
}

type Aba = 'publicados' | 'rascunhos'
type Acao = 'publicar' | 'excluir' | null

interface Props {
  usuario: Usuario
}

const API = 'http://localhost:3001/api'
const URL_ARQUIVOS = 'http://localhost:3001'

function criarQuestao(): QuestaoFormulario {
  return {
    enunciado: '',
    alternativas: [
      { texto: '', correta: true },
      { texto: '', correta: false },
    ],
  }
}

/* Permite apenas tags de formatação conhecidas no editor. */
function sanitizarHTML(html: string): string {
  if (!html || typeof window === 'undefined') return html || ''

  const documento = new DOMParser().parseFromString(html, 'text/html')
  const tagsPermitidas = new Set([
    'P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U',
    'UL', 'OL', 'LI', 'H2', 'H3', 'BLOCKQUOTE',
  ])

  function limparElemento(elemento: Element) {
    for (const filho of Array.from(elemento.children)) {
      if (!tagsPermitidas.has(filho.tagName)) {
        const textoFilho = documento.createTextNode(
          filho.textContent || ''
        )
        filho.replaceWith(textoFilho)
      } else {
        Array.from(filho.attributes).forEach((atributo) => {
          filho.removeAttribute(atributo.name)
        })
        limparElemento(filho)
      }
    }
  }

  limparElemento(documento.body)
  return documento.body.innerHTML
}

function textoSemHTML(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|li|h2|h3|blockquote)>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .trim()
}

export default function MateriaisApoio({ usuario }: Props) {
  const [materiais, setMateriais] = useState<Material[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [aba, setAba] = useState<Aba>('publicados')

  const [formularioAberto, setFormularioAberto] = useState(false)
  const [editandoId, setEditandoId] = useState<number | null>(null)

  const [titulo, setTitulo] = useState('')
  const [texto, setTexto] = useState('')
  const editorRef = useRef<HTMLDivElement>(null)

  const [arquivo, setArquivo] = useState<File | null>(null)
  const [arquivoAtual, setArquivoAtual] = useState<string | null>(null)
  const [categoriasSelecionadas, setCategoriasSelecionadas] =
    useState<number[]>([])

  const [questionarioAtivo, setQuestionarioAtivo] = useState(false)
  const [questoes, setQuestoes] = useState<QuestaoFormulario[]>([])

  const [carregando, setCarregando] = useState(false)
  const [carregandoLista, setCarregandoLista] = useState(true)
  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState(false)

  const [materialSelecionado, setMaterialSelecionado] =
    useState<Material | null>(null)
  const [acaoConfirmacao, setAcaoConfirmacao] = useState<Acao>(null)
  const [confirmarEnvioFormulario, setConfirmarEnvioFormulario] =
    useState<'rascunho' | 'publicado' | null>(null)

  const administradorId = Number(usuario.id_usuario)

  function notificar(textoMensagem: string, ocorreuErro = false) {
    setMensagem(textoMensagem)
    setErro(ocorreuErro)

    window.setTimeout(() => {
      setMensagem('')
      setErro(false)
    }, 3500)
  }

  async function buscarCategorias() {
    try {
      const resposta = await fetch(`${API}/categorias`)
      const dados = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível buscar categorias.'
        )
      }

      setCategorias(
        Array.isArray(dados.categorias) ? dados.categorias : []
      )
    } catch (e) {
      console.error(e)
      notificar('Não foi possível carregar as categorias.', true)
    }
  }

  async function buscarMateriais() {
    setCarregandoLista(true)

    try {
      const resposta = await fetch(
        `${API}/materiais?administrador_id=${administradorId}`
      )
      const dados = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível buscar materiais.'
        )
      }

      setMateriais(
        Array.isArray(dados.materiais) ? dados.materiais : []
      )
    } catch (e) {
      console.error(e)
      notificar('Não foi possível carregar os materiais.', true)
    } finally {
      setCarregandoLista(false)
    }
  }

  useEffect(() => {
    void buscarCategorias()
    void buscarMateriais()
  }, [administradorId])

  useEffect(() => {
    if (!formularioAberto || !editorRef.current) return

    editorRef.current.innerHTML = sanitizarHTML(texto)
  }, [formularioAberto, editandoId])

  function limparFormulario() {
    setTitulo('')
    setTexto('')
    setArquivo(null)
    setArquivoAtual(null)
    setCategoriasSelecionadas([])
    setEditandoId(null)
    setQuestionarioAtivo(false)
    setQuestoes([])
    setFormularioAberto(false)
  }

  function novoMaterial() {
    limparFormulario()
    setFormularioAberto(true)
    setAba('rascunhos')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function carregarQuestoes(idMaterial: number) {
    const resposta = await fetch(
      `${API}/materiais/${idMaterial}/questoes?administrador_id=${administradorId}`
    )
    const dados = await resposta.json()

    if (!resposta.ok) {
      throw new Error(
        dados.mensagem || 'Não foi possível carregar as questões.'
      )
    }

    const questoesCarregadas: QuestaoFormulario[] =
      Array.isArray(dados.questoes)
        ? dados.questoes.map((questao: {
            enunciado: string
            alternativas?: { texto: string; correta: boolean }[]
          }) => ({
            enunciado: questao.enunciado || '',
            alternativas: Array.isArray(questao.alternativas)
              ? questao.alternativas.map((alternativa) => ({
                  texto: alternativa.texto || '',
                  correta: Boolean(alternativa.correta),
                }))
              : [],
          }))
        : []

    setQuestoes(questoesCarregadas)
    setQuestionarioAtivo(questoesCarregadas.length > 0)
  }

  async function editarMaterial(material: Material) {
    if (!material.pode_editar) {
      notificar(
        'Você só pode editar materiais criados por você.',
        true
      )
      return
    }

    setEditandoId(material.id_conteudo)
    setTitulo(material.titulo)
    setTexto(material.texto_conteudo || '')
    setArquivo(null)
    setArquivoAtual(material.arquivo)
    setCategoriasSelecionadas(
      material.categorias.map((categoria) => categoria.id_categoria)
    )
    setQuestionarioAtivo(false)
    setQuestoes([])
    setFormularioAberto(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })

    try {
      await carregarQuestoes(material.id_conteudo)
    } catch (e) {
      notificar(
        e instanceof Error
          ? e.message
          : 'Não foi possível carregar as questões.',
        true
      )
    }
  }

  function alternarCategoria(id: number) {
    setCategoriasSelecionadas((atuais) =>
      atuais.includes(id)
        ? atuais.filter((item) => item !== id)
        : [...atuais, id]
    )
  }

  function formatarEditor(comando: string, valor?: string) {
    editorRef.current?.focus()
    document.execCommand(comando, false, valor)
    setTexto(editorRef.current?.innerHTML || '')
  }

  function atualizarQuestao(
    indice: number,
    campo: 'enunciado',
    valor: string
  ) {
    setQuestoes((atuais) =>
      atuais.map((questao, i) =>
        i === indice ? { ...questao, [campo]: valor } : questao
      )
    )
  }

  function atualizarAlternativa(
    indiceQuestao: number,
    indiceAlternativa: number,
    valor: string
  ) {
    setQuestoes((atuais) =>
      atuais.map((questao, i) =>
        i === indiceQuestao
          ? {
              ...questao,
              alternativas: questao.alternativas.map((alternativa, j) =>
                j === indiceAlternativa
                  ? { ...alternativa, texto: valor }
                  : alternativa
              ),
            }
          : questao
      )
    )
  }

  function marcarCorreta(
    indiceQuestao: number,
    indiceAlternativa: number
  ) {
    setQuestoes((atuais) =>
      atuais.map((questao, i) =>
        i === indiceQuestao
          ? {
              ...questao,
              alternativas: questao.alternativas.map(
                (alternativa, j) => ({
                  ...alternativa,
                  correta: j === indiceAlternativa,
                })
              ),
            }
          : questao
      )
    )
  }

  function adicionarAlternativa(indiceQuestao: number) {
    setQuestoes((atuais) =>
      atuais.map((questao, i) =>
        i === indiceQuestao
          ? {
              ...questao,
              alternativas: [
                ...questao.alternativas,
                { texto: '', correta: false },
              ],
            }
          : questao
      )
    )
  }

  function removerAlternativa(
    indiceQuestao: number,
    indiceAlternativa: number
  ) {
    setQuestoes((atuais) =>
      atuais.map((questao, i) => {
        if (i !== indiceQuestao) return questao

        const alternativas = questao.alternativas.filter(
          (_, j) => j !== indiceAlternativa
        )

        if (
          alternativas.length > 0 &&
          !alternativas.some((alternativa) => alternativa.correta)
        ) {
          alternativas[0] = {
            ...alternativas[0],
            correta: true,
          }
        }

        return { ...questao, alternativas }
      })
    )
  }

  function validarQuestionario(): boolean {
    if (!questionarioAtivo) return true

    if (questoes.length === 0) {
      notificar(
        'Adicione pelo menos uma questão ou desative o questionário.',
        true
      )
      return false
    }

    for (let i = 0; i < questoes.length; i++) {
      const questao = questoes[i]

      if (!questao.enunciado.trim()) {
        notificar(`Preencha o enunciado da questão ${i + 1}.`, true)
        return false
      }

      if (questao.alternativas.length < 2) {
        notificar(
          `A questão ${i + 1} precisa de pelo menos duas alternativas.`,
          true
        )
        return false
      }

      if (questao.alternativas.some((a) => !a.texto.trim())) {
        notificar(
          `Preencha todas as alternativas da questão ${i + 1}.`,
          true
        )
        return false
      }

      if (
        questao.alternativas.filter((a) => a.correta).length !== 1
      ) {
        notificar(
          `Marque uma única resposta correta na questão ${i + 1}.`,
          true
        )
        return false
      }
    }

    return true
  }

  function salvarMaterial(
    evento: FormEvent<HTMLFormElement>,
    status: 'rascunho' | 'publicado'
  ) {
    evento.preventDefault()

    const conteudoEditor = editorRef.current?.innerHTML || texto
    const conteudoSanitizado = sanitizarHTML(conteudoEditor)
    const conteudoVisivel = textoSemHTML(conteudoSanitizado)

    if (!titulo.trim()) {
      notificar('Informe o título do material.', true)
      return
    }

    if (!conteudoVisivel && !arquivo && !arquivoAtual) {
      notificar(
        'Adicione um texto ou selecione um arquivo.',
        true
      )
      return
    }

    if (categoriasSelecionadas.length === 0) {
      notificar('Selecione pelo menos uma categoria.', true)
      return
    }

    if (!validarQuestionario()) return

    setConfirmarEnvioFormulario(status)
  }

  async function executarSalvarMaterial(status: 'rascunho' | 'publicado') {
    const conteudoEditor = editorRef.current?.innerHTML || texto
    const conteudoSanitizado = sanitizarHTML(conteudoEditor)

    setCarregando(true)

    try {
      const formulario = new FormData()
      formulario.append('titulo', titulo.trim())
      formulario.append('texto_conteudo', conteudoSanitizado)
      formulario.append('administrador_id', String(administradorId))
      formulario.append('status', status)
      formulario.append(
        'categorias',
        JSON.stringify(categoriasSelecionadas)
      )
      formulario.append(
        'questoes',
        JSON.stringify(questionarioAtivo ? questoes : [])
      )

      if (arquivo) {
        formulario.append('arquivo', arquivo)
      }
      formulario.append(
        'remover_arquivo',
        String(editandoId !== null && !arquivo && !arquivoAtual)
      )

      const editando = editandoId !== null
      const url = editando
        ? `${API}/materiais/${editandoId}`
        : `${API}/materiais`

      const resposta = await fetch(url, {
        method: editando ? 'PUT' : 'POST',
        body: formulario,
      })

      const dados = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível salvar o material.'
        )
      }

      setConfirmarEnvioFormulario(null)
      notificar(
        editando
          ? 'Material atualizado com sucesso!'
          : status === 'publicado'
            ? 'Material publicado com sucesso!'
            : 'Rascunho salvo com sucesso!'
      )

      limparFormulario()
      setAba(status === 'publicado' ? 'publicados' : 'rascunhos')
      await buscarMateriais()
    } catch (e) {
      notificar(
        e instanceof Error ? e.message : 'Erro ao salvar material.',
        true
      )
    } finally {
      setCarregando(false)
    }
  }

  async function confirmarAcao() {
    if (!materialSelecionado || !acaoConfirmacao) return

    const material = materialSelecionado
    const acao = acaoConfirmacao

    setCarregando(true)

    try {
      let resposta: Response

      if (acao === 'publicar') {
        // Publica alterando somente o status, sem regravar o conteúdo ou questionário.
        resposta = await fetch(
          `${API}/materiais/${material.id_conteudo}/publicar?administrador_id=${administradorId}`,
          { method: 'PATCH' }
        )
      } else {
        resposta = await fetch(
          `${API}/materiais/${material.id_conteudo}?administrador_id=${administradorId}`,
          { method: 'DELETE' }
        )
      }

      let dados: { mensagem?: string } = {}
      try {
        dados = await resposta.json()
      } catch {
        dados = { mensagem: 'Resposta inesperada do servidor.' }
      }

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível concluir a ação.'
        )
      }

      notificar(
        acao === 'publicar'
          ? 'Material publicado com sucesso!'
          : 'Material excluído com sucesso!'
      )

      setAcaoConfirmacao(null)
      setMaterialSelecionado(null)

      if (acao === 'publicar') {
        setAba('publicados')
      }

      if (acao === 'excluir' && editandoId === material.id_conteudo) {
        limparFormulario()
        setAba('rascunhos')
      }

      await buscarMateriais()
    } catch (e) {
      notificar(
        e instanceof Error ? e.message : 'Erro ao executar a ação.',
        true
      )
    } finally {
      setCarregando(false)
    }
  }

  const materiaisVisiveis = materiais.filter((material) =>
    aba === 'publicados'
      ? material.status === 'publicado'
      : material.status === 'rascunho' &&
        Number(material.administrador_id) === administradorId
  )

  const materialEmEdicao = materiais.find(
    (material) => Number(material.id_conteudo) === editandoId
  )

  function formatarData(data?: string) {
    if (!data) return 'Data não disponível'

    const dataConvertida = new Date(data)

    if (Number.isNaN(dataConvertida.getTime())) {
      return 'Data não disponível'
    }

    return dataConvertida.toLocaleDateString('pt-BR')
  }

  return (
    <section className="materiais-page">
      {mensagem && (
        <div
          className={`materiais-mensagem ${erro ? 'erro' : ''}`}
          role="status"
          aria-live="polite"
        >
          <span className="materiais-mensagem-icone">
            {erro ? '!' : '✓'}
          </span>
          {mensagem}
        </div>
      )}

      <header className="materiais-header">
        <div className="materiais-titulo-area">
          <h2>Materiais de Apoio</h2>
          <p>
            Organize e publique recursos para apoiar a inclusão escolar.
          </p>
        </div>

        {!formularioAberto && (
  <button
    className="novo-material-button"
    type="button"
    onClick={novoMaterial}
  >
    <span>+</span> Novo material
  </button>
)}
      </header>

      {formularioAberto && (
        <form
          className="materiais-formulario"
          onSubmit={(evento) => void salvarMaterial(evento, 'publicado')}
        >
          <div className="materiais-formulario-cabecalho">
            <span className="materiais-formulario-label">
              {editandoId ? 'EDIÇÃO' : 'NOVO CADASTRO'}
            </span>
            <h3>
              {editandoId
                ? materialEmEdicao?.status === 'rascunho'
                  ? 'Editar rascunho'
                  : 'Editar material'
                : 'Cadastrar material'}
            </h3>
            <p className="materiais-descricao-formulario">
              Escreva o conteúdo, anexe um arquivo ou adicione um
              questionário opcional.
            </p>
          </div>

          <div className="materiais-campo">
            <label htmlFor="material-titulo">Título do material</label>
            <input
              id="material-titulo"
              type="text"
              value={titulo}
              maxLength={200}
              onChange={(evento) => setTitulo(evento.target.value)}
              placeholder="Ex.: Estratégias de comunicação em sala de aula"
              required
            />
          </div>

          <div className="materiais-campo">
            <label>Conteúdo em texto</label>

            <div className="editor-ferramentas" aria-label="Formatação do texto">
              <button
                type="button"
                title="Negrito"
                aria-label="Negrito"
                onClick={() => formatarEditor('bold')}
              >
                <strong>B</strong>
              </button>
              <button
                type="button"
                title="Itálico"
                aria-label="Itálico"
                onClick={() => formatarEditor('italic')}
              >
                <em>I</em>
              </button>
              <button
                type="button"
                title="Sublinhado"
                aria-label="Sublinhado"
                onClick={() => formatarEditor('underline')}
              >
                <u>U</u>
              </button>
              <span className="editor-separador" />
              <button
                type="button"
                title="Título"
                onClick={() => formatarEditor('formatBlock', 'h2')}
              >
                Título
              </button>
              <button
                type="button"
                title="Subtítulo"
                onClick={() => formatarEditor('formatBlock', 'h3')}
              >
                Subtítulo
              </button>
              <span className="editor-separador" />
              <button
                type="button"
                title="Lista com marcadores"
                aria-label="Lista com marcadores"
                onClick={() => formatarEditor('insertUnorderedList')}
              >
                • Lista
              </button>
              <button
                type="button"
                title="Lista numerada"
                aria-label="Lista numerada"
                onClick={() => formatarEditor('insertOrderedList')}
              >
                1. Lista
              </button>
            </div>

            <div
              ref={editorRef}
              className="materiais-editor"
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-label="Conteúdo do material"
              aria-multiline="true"
              data-placeholder="Digite o conteúdo do material aqui..."
              onInput={(evento) =>
                setTexto(evento.currentTarget.innerHTML)
              }
              onBlur={(evento) =>
                setTexto(sanitizarHTML(evento.currentTarget.innerHTML))
              }
            />

            <small className="materiais-ajuda">
              Use a barra de ferramentas para formatar títulos, textos e listas.
            </small>
          </div>

          <div className="materiais-campo">
            <label htmlFor="material-arquivo">
              Arquivo (opcional)
            </label>

            <div className="materiais-arquivo">
              <label
                className="arquivo-button"
                htmlFor="material-arquivo"
              >
                Escolher arquivo
              </label>
              <input
                id="material-arquivo"
                className="arquivo-input"
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx"
                onChange={(evento) =>
                  setArquivo(evento.target.files?.[0] || null)
                }
              />
              <span className="arquivo-nome">
                {arquivo?.name || 'Nenhum arquivo selecionado'}
              </span>
            </div>

            {arquivoAtual && !arquivo && (
              <div className="arquivo-atual">
                <span>Arquivo atual:</span>
                <strong>{arquivoAtual.split('/').pop()}</strong>
                <a
                  href={`${URL_ARQUIVOS}${arquivoAtual.startsWith('/') ? '' : '/'}${arquivoAtual}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Abrir
                </a>
                <button
                  type="button"
                  className="arquivo-remover"
                  onClick={() => {
                    setArquivoAtual(null)
                    notificar(
                      'O arquivo será removido ao salvar. Se não adicionar texto ou outro arquivo, o material não poderá ser salvo.',
                      true
                    )
                  }}
                >
                  Remover
                </button>
              </div>
            )}

            <small className="materiais-ajuda">
              Formatos permitidos: PDF, DOC, DOCX, PPT e PPTX.
            </small>
          </div>

          <div className="materiais-campo">
            <label>Categorias relacionadas</label>
            <div className="materiais-categorias">
              {categorias.length === 0 ? (
                <span className="sem-categorias">
                  Nenhuma categoria cadastrada.
                </span>
              ) : (
                categorias.map((categoria) => (
                  <button
                    key={categoria.id_categoria}
                    type="button"
                    className={`materiais-categoria ${
                      categoriasSelecionadas.includes(categoria.id_categoria)
                        ? 'selecionada'
                        : ''
                    }`}
                    aria-pressed={categoriasSelecionadas.includes(
                      categoria.id_categoria
                    )}
                    onClick={() =>
                      alternarCategoria(categoria.id_categoria)
                    }
                  >
                    {categoria.nome}
                  </button>
                ))
              )}
            </div>
          </div>

          <section className="questionario-editor">
            <div className="questionario-editor-cabecalho">
              <div>
                <span className="materiais-formulario-label">
                  AVALIAÇÃO OPCIONAL
                </span>
                <h4>Questionário do material</h4>
                <p>
                  Crie perguntas para verificar a compreensão do conteúdo.
                </p>
              </div>

              <label className="questionario-toggle">
                <input
                  type="checkbox"
                  checked={questionarioAtivo}
                  onChange={(evento) => {
                    const ativo = evento.target.checked
                    setQuestionarioAtivo(ativo)

                    if (ativo && questoes.length === 0) {
                      setQuestoes([criarQuestao()])
                    }
                  }}
                />
                <span>{questionarioAtivo ? 'Ativado' : 'Desativado'}</span>
              </label>
            </div>

            {questionarioAtivo && (
              <div className="questionario-questoes">
                {questoes.map((questao, indiceQuestao) => (
                  <article
                    className="questao-editor-card"
                    key={indiceQuestao}
                  >
                    <div className="questao-editor-cabecalho">
                      <h5>Questão {indiceQuestao + 1}</h5>
                      {questoes.length > 1 && (
                        <button
                          type="button"
                          className="questao-remover"
                          onClick={() =>
                            setQuestoes((atuais) =>
                              atuais.filter((_, i) => i !== indiceQuestao)
                            )
                          }
                        >
                          Remover questão
                        </button>
                      )}
                    </div>

                    <div className="materiais-campo">
                      <label
                        htmlFor={`questao-enunciado-${indiceQuestao}`}
                      >
                        Enunciado
                      </label>
                      <textarea
                        id={`questao-enunciado-${indiceQuestao}`}
                        className="materiais-textarea questao-enunciado"
                        value={questao.enunciado}
                        onChange={(evento) =>
                          atualizarQuestao(
                            indiceQuestao,
                            'enunciado',
                            evento.target.value
                          )
                        }
                        placeholder="Digite a pergunta..."
                        rows={3}
                      />
                    </div>

                    <div className="alternativas-cabecalho">
                      <span>Alternativas</span>
                      <small>
                        Marque a opção correta usando o círculo.
                      </small>
                    </div>

                    {questao.alternativas.map(
                      (alternativa, indiceAlternativa) => (
                        <div
                          className="alternativa-editor"
                          key={indiceAlternativa}
                        >
                          <input
                            className="alternativa-correta"
                            type="radio"
                            name={`questao-correta-${indiceQuestao}`}
                            checked={alternativa.correta}
                            onChange={() =>
                              marcarCorreta(
                                indiceQuestao,
                                indiceAlternativa
                              )
                            }
                            aria-label={`Marcar alternativa ${indiceAlternativa + 1} como correta`}
                          />

                          <input
                            className="alternativa-texto"
                            type="text"
                            value={alternativa.texto}
                            onChange={(evento) =>
                              atualizarAlternativa(
                                indiceQuestao,
                                indiceAlternativa,
                                evento.target.value
                              )
                            }
                            placeholder={`Alternativa ${indiceAlternativa + 1}`}
                            aria-label={`Texto da alternativa ${indiceAlternativa + 1}`}
                          />

                          {questao.alternativas.length > 2 && (
                            <button
                              type="button"
                              className="alternativa-remover"
                              onClick={() =>
                                removerAlternativa(
                                  indiceQuestao,
                                  indiceAlternativa
                                )
                              }
                              aria-label={`Remover alternativa ${indiceAlternativa + 1}`}
                              title="Remover alternativa"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      )
                    )}

                    <button
                      type="button"
                      className="alternativa-adicionar"
                      onClick={() =>
                        adicionarAlternativa(indiceQuestao)
                      }
                    >
                      + Adicionar alternativa
                    </button>
                  </article>
                ))}

                <button
                  type="button"
                  className="questao-adicionar"
                  onClick={() =>
                    setQuestoes((atuais) => [...atuais, criarQuestao()])
                  }
                >
                  + Adicionar questão
                </button>

                <p className="questionario-regra">
                  Cada questão vale 5 pontos. Para a pontuação do professor,
                  somente a primeira tentativa será considerada.
                </p>
              </div>
            )}
          </section>

          <div className="materiais-formulario-acoes">
            <button
              type="button"
              className="materiais-cancelar-button"
              onClick={limparFormulario}
              disabled={carregando}
            >
              Cancelar
            </button>

            <button
              type="button"
              className="materiais-rascunho-button"
              disabled={carregando}
              onClick={(evento) => {
                const formulario = evento.currentTarget.form

                if (formulario) {
                  void salvarMaterial(
                    {
                      preventDefault: () => {},
                    } as FormEvent<HTMLFormElement>,
                    'rascunho'
                  )
                }
              }}
            >
              Salvar rascunho
            </button>

            {editandoId !== null && materialEmEdicao?.status === 'rascunho' && (
              <button
                type="button"
                className="material-excluir-button"
                disabled={carregando}
                onClick={() => {
                  if (!materialEmEdicao) return
                  setMaterialSelecionado(materialEmEdicao)
                  setAcaoConfirmacao('excluir')
                }}
              >
                Excluir rascunho
              </button>
            )}

            <button
              type="submit"
              className="materiais-publicar-form-button"
              disabled={carregando}
            >
              {carregando
                ? 'Salvando...'
                : editandoId !== null && materialEmEdicao?.status === 'rascunho'
                  ? 'Publicar rascunho'
                  : 'Publicar material'}
            </button>
          </div>
        </form>
      )}

      
            {!formularioAberto && (
        <>
          <nav className="materiais-abas">
            <button
              type="button"
              className={`materiais-aba ${aba === 'publicados' ? 'ativa' : ''}`}
              onClick={() => setAba('publicados')}
            >
              Publicados
            </button>

            <button
              type="button"
              className={`materiais-aba ${aba === 'rascunhos' ? 'ativa' : ''}`}
              onClick={() => setAba('rascunhos')}
            >
              Meus rascunhos
            </button>
          </nav>

          <div className="materiais-lista">
            {carregandoLista ? (
              <div className="materiais-vazio">
                <h3>Carregando materiais...</h3>
              </div>
            ) : materiaisVisiveis.length === 0 ? (
              <div className="materiais-vazio">
                <span className="materiais-vazio-label">SITEA</span>
                <h3>
                  {aba === 'publicados'
                    ? 'Nenhum material publicado'
                    : 'Nenhum rascunho salvo'}
                </h3>
                <p>
                  {aba === 'publicados'
                    ? 'Os materiais publicados aparecerão aqui.'
                    : 'Os materiais que você salvar como rascunho aparecerão aqui.'}
                </p>
              </div>
            ) : (
              materiaisVisiveis.map((material) => {
                const resumo = textoSemHTML(material.texto_conteudo || '')

                return (
                  <article
                    className={`material-item ${material.status === 'rascunho' && aba === 'rascunhos' ? 'material-rascunho-clicavel' : ''}`}
                    style={material.status === 'rascunho' && aba === 'rascunhos' ? { cursor: 'pointer' } : undefined}
                    key={material.id_conteudo}
                    onClick={() => {
                      if (aba === 'rascunhos' && material.status === 'rascunho') {
                        void editarMaterial(material)
                      }
                    }}
                    onKeyDown={(evento) => {
                      if (
                        (evento.key === 'Enter' || evento.key === ' ') &&
                        aba === 'rascunhos' &&
                        material.status === 'rascunho'
                      ) {
                        evento.preventDefault()
                        void editarMaterial(material)
                      }
                    }}
                    role={material.status === 'rascunho' && aba === 'rascunhos' ? 'button' : undefined}
                    tabIndex={material.status === 'rascunho' && aba === 'rascunhos' ? 0 : undefined}
                    aria-label={material.status === 'rascunho' && aba === 'rascunhos' ? `Editar rascunho ${material.titulo}` : undefined}
                  >
                    <div className="material-item-conteudo">
                      <div className="material-item-principal">
                        <span className="material-item-label">
                          {material.pode_editar
                            ? 'SEU MATERIAL'
                            : 'MATERIAL PUBLICADO'}
                        </span>

                        <h3>{material.titulo}</h3>

                        {material.arquivo && (
                          <a
                            className="material-arquivo-nome"
                            href={`${URL_ARQUIVOS}${material.arquivo.startsWith('/') ? '' : '/'}${material.arquivo}`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(evento) => evento.stopPropagation()}
                          >
                            Abrir arquivo: {material.arquivo.split('/').pop()}
                          </a>
                        )}

                        {resumo && (
                          <p className="material-resumo">
                            {resumo.length > 180
                              ? `${resumo.slice(0, 180)}...`
                              : resumo}
                          </p>
                        )}
                      </div>

                      <div className="material-item-info">
                        <span className={`material-status ${material.status}`}>
                          {material.status === 'publicado'
                            ? 'Publicado'
                            : 'Rascunho'}
                        </span>

                        <span className="material-data">
                          Atualizado: {formatarData(material.atualizado_em)}
                        </span>

                        {material.tem_questionario && (
                          <span className="material-questionario-badge">
                            <span aria-hidden="true">✓</span>
                            Questionário
                            {material.total_questoes
                              ? ` · ${material.total_questoes} questões`
                              : ''}
                          </span>
                        )}

                        <div className="material-tags">
                          {material.categorias.map((categoria) => (
                            <span
                              className="material-tag"
                              key={categoria.id_categoria}
                            >
                              {categoria.nome}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {material.pode_editar && (
                      <div className="material-card-acoes">
                        <button
                          type="button"
                          className="material-excluir-button"
                          onClick={(evento) => {
                            evento.stopPropagation()
                            setMaterialSelecionado(material)
                            setAcaoConfirmacao('excluir')
                          }}
                        >
                          Excluir
                        </button>

                        <button
                          type="button"
                          className="material-editar-button"
                          onClick={(evento) => {
                            evento.stopPropagation()
                            void editarMaterial(material)
                          }}
                        >
                          Editar
                        </button>

                        {material.status === 'rascunho' && (
                          <button
                            type="button"
                            className="material-publicar-button"
                            onClick={(evento) => {
                              evento.stopPropagation()
                              setMaterialSelecionado(material)
                              setAcaoConfirmacao('publicar')
                            }}
                          >
                            Publicar
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                )
              })
            )}
          </div>
        </>
      )}

      {/* MODAL DE CONFIRMAÇÃO DO FORMULÁRIO (CRIAR / EDITAR / RASCUNHO / PUBLICAR) */}
      {confirmarEnvioFormulario && (
        <div
          className="modal-confirmacao-overlay"
          onClick={() => !carregando && setConfirmarEnvioFormulario(null)}
        >
          <div
            className="modal-confirmacao-caixa"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`modal-confirmacao-icone ${confirmarEnvioFormulario === 'rascunho' ? 'aviso' : 'primario'}`}>
              {confirmarEnvioFormulario === 'rascunho' ? '✏' : '✓'}
            </div>
            <h3>
              {confirmarEnvioFormulario === 'rascunho'
                ? 'Salvar como rascunho?'
                : editandoId !== null
                  ? 'Confirmar alterações no material?'
                  : 'Publicar material de apoio?'}
            </h3>
            <p>
              {confirmarEnvioFormulario === 'rascunho'
                ? `Deseja salvar o material "${titulo.trim()}" como rascunho? Ele não ficará visível aos professores até ser publicado.`
                : editandoId !== null
                  ? `Deseja salvar as alterações feitas no material "${titulo.trim()}"?`
                  : `Deseja publicar o material "${titulo.trim()}"? Ele ficará visível imediatamente para os professores.`}
            </p>
            <div className="modal-confirmacao-botoes">
              <button
                type="button"
                className="modal-confirmacao-cancelar"
                onClick={() => setConfirmarEnvioFormulario(null)}
                disabled={carregando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="modal-confirmacao-confirmar primario"
                onClick={() => void executarSalvarMaterial(confirmarEnvioFormulario)}
                disabled={carregando}
              >
                {carregando
                  ? 'Salvando...'
                  : confirmarEnvioFormulario === 'rascunho'
                    ? 'Sim, salvar rascunho'
                    : editandoId !== null
                      ? 'Sim, salvar alterações'
                      : 'Sim, publicar material'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DA LISTA (PUBLICAR / EXCLUIR) */}
      {acaoConfirmacao && materialSelecionado && (
        <div
          className="modal-confirmacao-overlay"
          onClick={() => {
            if (!carregando) {
              setAcaoConfirmacao(null)
              setMaterialSelecionado(null)
            }
          }}
        >
          <div
            className="modal-confirmacao-caixa"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`modal-confirmacao-icone ${acaoConfirmacao === 'excluir' ? 'perigo' : 'primario'}`}>
              {acaoConfirmacao === 'excluir' ? '!' : '✓'}
            </div>
            <h3>
              {acaoConfirmacao === 'publicar'
                ? 'Publicar material?'
                : 'Excluir material?'}
            </h3>
            <p>
              {acaoConfirmacao === 'publicar'
                ? `"${materialSelecionado.titulo}" ficará disponível como material publicado para todos os professores.`
                : `Tem certeza que deseja excluir "${materialSelecionado.titulo}"? Esta ação não poderá ser desfeita.`}
            </p>

            <div className="modal-confirmacao-botoes">
              <button
                type="button"
                className="modal-confirmacao-cancelar"
                onClick={() => {
                  setAcaoConfirmacao(null)
                  setMaterialSelecionado(null)
                }}
                disabled={carregando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className={`modal-confirmacao-confirmar ${
                  acaoConfirmacao === 'excluir' ? '' : 'primario'
                }`}
                onClick={() => void confirmarAcao()}
                disabled={carregando}
              >
                {carregando
                  ? 'Aguarde...'
                  : acaoConfirmacao === 'publicar'
                    ? 'Sim, publicar'
                    : 'Sim, excluir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

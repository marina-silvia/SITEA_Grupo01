import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './Registros.css'

const API = 'http://localhost:3001/api'

interface Usuario {
  id_usuario: number
  nome: string
  email: string
  perfil: string
}

interface Aluno {
  id_aluno: number
  nome: string
  serie?: string
}

type TipoOpcao = 'dificuldade' | 'melhoria'

interface OpcaoRegistro {
  id_opcao: number
  categoria_id: number
  categoria_nome: string
  tipo: TipoOpcao
  texto: string
  ativo: boolean | number
}

interface Registro {
  id_registro: number
  professor_id: number
  aluno_id: number
  aluno_nome: string
  aluno_serie?: string
  dificuldades?: string | null
  melhorias?: string | null
  observacoes?: string | null
  criado_em: string
  atualizado_em?: string
  opcao_ids: number[]
  opcoes: OpcaoRegistro[]
  dificuldades_opcoes: OpcaoRegistro[]
  melhorias_opcoes: OpcaoRegistro[]
}

interface CategoriaMaterial {
  id_categoria: number
  nome: string
}

interface Material {
  id_conteudo: number
  titulo: string
  texto_conteudo: string | null
  arquivo_url?: string | null
  arquivo?: string | null
  status: string
  categorias?: CategoriaMaterial[]
}

interface RegistrosProps {
  usuario: Usuario
  onAbrirMaterial?: (idMaterial: number) => void
  alunoPreSelecionadoId?: number | null
}

interface FormularioRegistro {
  aluno_id: string
  opcao_ids: number[]
  observacoes: string
}

const formularioInicial: FormularioRegistro = {
  aluno_id: '',
  opcao_ids: [],
  observacoes: '',
}

function mensagemErroPadrao(
  erro: unknown,
  padrao: string,
): string {
  return erro instanceof Error ? erro.message : padrao
}

function formatarData(data?: string): string {
  if (!data) return '-'

  const dataLimpa = data.substring(0, 10)
  const partes = dataLimpa.split('-')

  if (partes.length === 3) {
    return `${partes[2]}/${partes[1]}/${partes[0]}`
  }

  return data
}

function obterOpcoesDoTipo(
  opcoes: OpcaoRegistro[],
  tipo: TipoOpcao,
): OpcaoRegistro[] {
  return opcoes.filter((opcao) => opcao.tipo === tipo)
}

function agruparPorCategoria(
  opcoes: OpcaoRegistro[],
): [string, OpcaoRegistro[]][] {
  const grupos = new Map<string, OpcaoRegistro[]>()

  for (const opcao of opcoes) {
    const categoria = opcao.categoria_nome || 'Sem categoria'
    const grupoAtual = grupos.get(categoria) || []

    grupoAtual.push(opcao)
    grupos.set(categoria, grupoAtual)
  }

  return Array.from(grupos.entries()).sort(([a], [b]) =>
    a.localeCompare(b, 'pt-BR'),
  )
}

function Registros({
  usuario,
  onAbrirMaterial,
  alunoPreSelecionadoId,
}: RegistrosProps) {
  const [registros, setRegistros] = useState<Registro[]>([])
  const [alunos, setAlunos] = useState<Aluno[]>([])
  const [opcoes, setOpcoes] = useState<OpcaoRegistro[]>([])
  const [materiais, setMateriais] = useState<Material[]>([])
  const [materialModalVisualizar, setMaterialModalVisualizar] =
    useState<Material | null>(null)

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [registroSelecionado, setRegistroSelecionado] =
    useState<Registro | null>(null)
  const [registroParaExcluir, setRegistroParaExcluir] =
    useState<Registro | null>(null)
  const [excluindoRegistro, setExcluindoRegistro] = useState(false)
  const [confirmacaoFormulario, setConfirmacaoFormulario] =
    useState<'criar' | 'editar' | null>(null)
  const [modoEdicao, setModoEdicao] = useState(false)

  const [formulario, setFormulario] =
    useState<FormularioRegistro>(formularioInicial)

  const [carregando, setCarregando] = useState(true)
  const [carregandoOpcoes, setCarregandoOpcoes] = useState(true)
  const [salvando, setSalvando] = useState(false)

  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState('')
  const [filtroAluno, setFiltroAluno] = useState('')

  const dificuldades = useMemo(
    () => obterOpcoesDoTipo(opcoes, 'dificuldade'),
    [opcoes],
  )

  const melhorias = useMemo(
    () => obterOpcoesDoTipo(opcoes, 'melhoria'),
    [opcoes],
  )

  const registrosFiltrados = useMemo(() => {
    const busca = filtroAluno.trim().toLocaleLowerCase('pt-BR')

    if (!busca) return registros

    return registros.filter((registro) =>
      registro.aluno_nome.toLocaleLowerCase('pt-BR').includes(busca),
    )
  }, [registros, filtroAluno])

  const carregarAlunos = useCallback(async () => {
    const resposta = await fetch(
      `${API}/alunos?professor_id=${usuario.id_usuario}`,
    )
    const dados = await resposta.json()

    if (!resposta.ok) {
      throw new Error(
        dados.mensagem || 'Não foi possível carregar os alunos.',
      )
    }

    setAlunos(dados.alunos || [])
  }, [usuario.id_usuario])

  const carregarOpcoes = useCallback(async () => {
    setCarregandoOpcoes(true)

    try {
      const [respostaDificuldades, respostaMelhorias] = await Promise.all([
        fetch(`${API}/opcoes-registro?tipo=dificuldade`),
        fetch(`${API}/opcoes-registro?tipo=melhoria`),
      ])

      const dadosDificuldades = await respostaDificuldades.json()
      const dadosMelhorias = await respostaMelhorias.json()

      if (!respostaDificuldades.ok) {
        throw new Error(
          dadosDificuldades.mensagem ||
            'Não foi possível carregar as dificuldades.',
        )
      }

      if (!respostaMelhorias.ok) {
        throw new Error(
          dadosMelhorias.mensagem ||
            'Não foi possível carregar as melhorias.',
        )
      }

      const combinadas: OpcaoRegistro[] = [
        ...(dadosDificuldades.opcoes || []),
        ...(dadosMelhorias.opcoes || []),
      ]

      setOpcoes(combinadas)
    } catch (error) {
      console.error('Erro ao carregar opções de registro:', error)

      setErro(
        mensagemErroPadrao(
          error,
          'Não foi possível carregar as opções de registro.',
        ),
      )
    } finally {
      setCarregandoOpcoes(false)
    }
  }, [])

  const carregarMateriais = useCallback(async () => {
    try {
      const resposta = await fetch(
        `http://localhost:3001/api/materiais?professor_id=${usuario.id_usuario}`,
      )
      const dados = await resposta.json()

      if (resposta.ok && Array.isArray(dados.materiais)) {
        setMateriais(
          dados.materiais.filter(
            (m: any) => m.status === 'publicado',
          ),
        )
      }
    } catch (error) {
      console.error('Erro ao carregar materiais em registros:', error)
    }
  }, [usuario.id_usuario])

  const carregarRegistros = useCallback(async (): Promise<Registro[]> => {
    setCarregando(true)

    try {
      const resposta = await fetch(
        `${API}/registros?professor_id=${usuario.id_usuario}`,
      )
      const dados = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível carregar os registros.',
        )
      }

      const lista = dados.registros || []
      setRegistros(lista)
      return lista
    } catch (error) {
      console.error('Erro ao carregar registros:', error)

      setErro(
        mensagemErroPadrao(
          error,
          'Não foi possível carregar os registros.',
        ),
      )
      return []
    } finally {
      setCarregando(false)
    }
  }, [usuario.id_usuario])

  useEffect(() => {
    void carregarAlunos().catch((error: unknown) => {
      console.error('Erro ao carregar alunos:', error)

      setErro(
        mensagemErroPadrao(
          error,
          'Não foi possível carregar os alunos.',
        ),
      )
    })

    void carregarOpcoes()
    void carregarRegistros()
    void carregarMateriais()
  }, [carregarAlunos, carregarOpcoes, carregarRegistros, carregarMateriais])

  useEffect(() => {
    if (alunoPreSelecionadoId) {
      setFormulario((anterior) => ({
        ...anterior,
        aluno_id: String(alunoPreSelecionadoId),
      }))
      setMostrarFormulario(true)
      setRegistroSelecionado(null)
    }
  }, [alunoPreSelecionadoId])

  const categoriasDoRegistroSelecionado = useMemo(() => {
    if (!registroSelecionado) return new Set<number>()
    const ids = new Set<number>()
    ;(registroSelecionado.opcoes || []).forEach((op) => {
      const catId = Number(op.categoria_id)
      if (Number.isFinite(catId) && catId > 0) ids.add(catId)
    })
    return ids
  }, [registroSelecionado])

  const materiaisRelacionados = useMemo(() => {
    if (categoriasDoRegistroSelecionado.size === 0) return []
    return materiais.filter((material) =>
      (material.categorias || []).some((cat) =>
        categoriasDoRegistroSelecionado.has(Number(cat.id_categoria)),
      ),
    )
  }, [materiais, categoriasDoRegistroSelecionado])

  const nomesCategoriasRelatadas = useMemo(() => {
    if (!registroSelecionado) return []
    const nomes = new Set<string>()
    ;(registroSelecionado.opcoes || []).forEach((op) => {
      if (op.categoria_nome) nomes.add(op.categoria_nome)
    })
    return Array.from(nomes)
  }, [registroSelecionado])

  function obterQtdMateriaisRelacionados(reg: Registro): number {
    const ids = new Set<number>()
    ;(reg.opcoes || []).forEach((op) => {
      const catId = Number(op.categoria_id)
      if (Number.isFinite(catId) && catId > 0) ids.add(catId)
    })
    if (ids.size === 0) return 0
    return materiais.filter((m) =>
      (m.categorias || []).some((c) => ids.has(Number(c.id_categoria))),
    ).length
  }

  function mostrarMensagemSucesso(texto: string) {
    setMensagem(texto)
    setErro('')
  }

  function abrirCadastro() {
    setRegistroSelecionado(null)
    setModoEdicao(false)
    setFormulario(formularioInicial)
    setMensagem('')
    setErro('')
    setMostrarFormulario(true)
  }

  function abrirEdicao(registro: Registro) {
    setRegistroSelecionado(registro)
    setModoEdicao(true)

    setFormulario({
      aluno_id: String(registro.aluno_id),
      opcao_ids: (registro.opcao_ids || []).map(Number),
      observacoes: registro.observacoes || '',
    })

    setMensagem('')
    setErro('')
    setMostrarFormulario(true)
  }

  function fecharFormulario() {
    setMostrarFormulario(false)
    setRegistroSelecionado(null)
    setModoEdicao(false)
    setFormulario(formularioInicial)
    setErro('')
  }

  function alterarAluno(valor: string) {
    setFormulario((anterior) => ({
      ...anterior,
      aluno_id: valor,
    }))
  }

  function alterarObservacoes(valor: string) {
    setFormulario((anterior) => ({
      ...anterior,
      observacoes: valor,
    }))
  }

  function alternarOpcao(idOpcao: number) {
    setFormulario((anterior) => {
      const selecionada = anterior.opcao_ids.includes(idOpcao)

      return {
        ...anterior,
        opcao_ids: selecionada
          ? anterior.opcao_ids.filter((id) => id !== idOpcao)
          : [...anterior.opcao_ids, idOpcao],
      }
    })
  }

  function salvarRegistro(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')
    setMensagem('')

    // O aluno continua sendo obrigatório.
    // Dificuldades, melhorias e observações são opcionais.
    if (!formulario.aluno_id) {
      setErro('Selecione o aluno deste registro.')
      return
    }

    setConfirmacaoFormulario(modoEdicao ? 'editar' : 'criar')
  }

  async function executarSalvarRegistro() {
    try {
      setSalvando(true)

      const dadosRegistro = {
        professor_id: usuario.id_usuario,
        aluno_id: Number(formulario.aluno_id),
        opcao_ids: formulario.opcao_ids,
        observacoes: formulario.observacoes.trim() || null,
      }

      const url =
        modoEdicao && registroSelecionado
          ? `${API}/registros/${registroSelecionado.id_registro}`
          : `${API}/registros`

      const resposta = await fetch(url, {
        method: modoEdicao ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dadosRegistro),
      })

      const dados = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível salvar o registro.',
        )
      }

      setConfirmacaoFormulario(null)
      fecharFormulario()
      const novosRegistros = await carregarRegistros()

      const idCriado =
        Number(dados.id_registro) ||
        (modoEdicao && registroSelecionado
          ? registroSelecionado.id_registro
          : 0)

      const rec =
        novosRegistros.find((r) => r.id_registro === idCriado) ||
        novosRegistros[0]

      if (rec) {
        setRegistroSelecionado(rec)
      }

      mostrarMensagemSucesso(
        modoEdicao
          ? 'Registro atualizado com sucesso!'
          : `Registro cadastrado para ${rec?.aluno_nome || 'o aluno'}! Veja abaixo os materiais de apoio relacionados a esta ocasião relatada.`,
      )
    } catch (error) {
      console.error('Erro ao salvar registro:', error)

      setErro(
        mensagemErroPadrao(
          error,
          'Não foi possível salvar o registro.',
        ),
      )
    } finally {
      setSalvando(false)
    }
  }

  function solicitarExclusaoRegistro(registro: Registro) {
    setRegistroParaExcluir(registro)
  }

  async function confirmarExclusaoRegistro() {
    if (!registroParaExcluir) return

    setErro('')
    setMensagem('')
    setExcluindoRegistro(true)

    try {
      const resposta = await fetch(
        `${API}/registros/${registroParaExcluir.id_registro}?professor_id=${usuario.id_usuario}`,
        { method: 'DELETE' },
      )

      const dados = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível excluir o registro.',
        )
      }

      if (registroSelecionado?.id_registro === registroParaExcluir.id_registro) {
        setRegistroSelecionado(null)
      }

      setRegistroParaExcluir(null)
      await carregarRegistros()
      mostrarMensagemSucesso('Registro excluído com sucesso!')
    } catch (error) {
      console.error('Erro ao excluir registro:', error)

      setErro(
        mensagemErroPadrao(
          error,
          'Não foi possível excluir o registro.',
        ),
      )
    } finally {
      setExcluindoRegistro(false)
    }
  }

  function visualizarRegistro(registro: Registro) {
    setRegistroSelecionado(registro)
    setMostrarFormulario(false)
    setMensagem('')
    setErro('')
  }

  function renderizarGrupoOpcoes(
    titulo: string,
    descricao: string,
    tipo: TipoOpcao,
    lista: OpcaoRegistro[],
  ) {
    const grupos = agruparPorCategoria(lista)

    return (
      <section
        className={`selecao-opcoes selecao-${tipo}`}
        aria-labelledby={`titulo-${tipo}`}
      >
        <div className="selecao-opcoes-cabecalho">
          <div>
            <h2 id={`titulo-${tipo}`}>{titulo}</h2>
            <p>{descricao}</p>
          </div>

          <span className="contador-opcoes">
            {
              formulario.opcao_ids.filter((id) =>
                lista.some((opcao) => opcao.id_opcao === id),
              ).length
            }{' '}
            selecionada(s)
          </span>
        </div>

        {lista.length === 0 ? (
          <div className="opcoes-indisponiveis">
            <span className="opcoes-indisponiveis-icone">i</span>

            <div>
              <strong>Nenhuma opção disponível</strong>
              <p>
                Não há opções de{' '}
                {tipo === 'dificuldade' ? 'dificuldades' : 'melhorias'}{' '}
                cadastradas no momento. Você pode continuar sem preencher
                esta seção.
              </p>
            </div>
          </div>
        ) : (
          <div className="opcoes-categorias">
            {grupos.map(([categoria, itens]) => (
              <div className="grupo-categoria" key={`${tipo}-${categoria}`}>
                <h3>{categoria}</h3>

                <div className="opcoes-checkbox-grid">
                  {itens.map((opcao) => {
                    const selecionada = formulario.opcao_ids.includes(
                      opcao.id_opcao,
                    )

                    return (
                      <label
                        key={opcao.id_opcao}
                        className={`opcao-checkbox-card ${
                          selecionada ? 'selecionada' : ''
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selecionada}
                          onChange={() => alternarOpcao(opcao.id_opcao)}
                        />

                        <span
                          className="checkbox-personalizado"
                          aria-hidden="true"
                        >
                          {selecionada ? '✓' : ''}
                        </span>

                        <span className="opcao-checkbox-texto">
                          {opcao.texto}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    )
  }

  function renderizarOpcoesResumo(lista: OpcaoRegistro[]) {
    if (!lista || lista.length === 0) {
      return (
        <span className="texto-sem-opcoes">
          Nenhuma opção selecionada.
        </span>
      )
    }

    return (
      <div className="chips-opcoes">
        {lista.map((opcao) => (
          <span className="chip-opcao" key={opcao.id_opcao}>
            {opcao.texto}
          </span>
        ))}
      </div>
    )
  }

  return (
    <section className="registros-page">
      {!mostrarFormulario && !registroSelecionado && (
        <>
          <header className="registros-header">
            <div className="registros-titulo">
              <h1>Registros</h1>
            </div>

            <button
              type="button"
              onClick={abrirCadastro}
              className="novo-registro-button"
            >
              <span aria-hidden="true">+</span>
              Novo registro
            </button>
          </header>

          {mensagem && (
            <div className="mensagem-sucesso" role="status">
              <span className="mensagem-icone">✓</span>
              <span>{mensagem}</span>

              <button
                type="button"
                className="mensagem-fechar"
                onClick={() => setMensagem('')}
                aria-label="Fechar mensagem"
              >
                ×
              </button>
            </div>
          )}

          {erro && (
            <div className="mensagem-erro" role="alert">
              <span className="mensagem-icone">!</span>
              <span>{erro}</span>

              <button
                type="button"
                className="mensagem-fechar"
                onClick={() => setErro('')}
                aria-label="Fechar mensagem"
              >
                ×
              </button>
            </div>
          )}

<div className="registros-filtros">
            <label htmlFor="filtro-aluno" className="sr-only">
              Buscar por nome do aluno
            </label>

            <div className="campo-busca-registros">
              <span aria-hidden="true">⌕</span>

              <input
                id="filtro-aluno"
                type="search"
                value={filtroAluno}
                onChange={(event) => setFiltroAluno(event.target.value)}
                placeholder="Digite o nome do aluno..."
              />
            </div>

            <span className="total-registros">
              {registrosFiltrados.length}{' '}
              {registrosFiltrados.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>

          {carregando ? (
            <div className="estado-vazio">
              <span className="estado-vazio-icone">◌</span>
              <h2>Carregando registros...</h2>
              <p>Aguarde enquanto buscamos suas informações.</p>
            </div>
          ) : registrosFiltrados.length === 0 ? (
            <div className="estado-vazio">
              <span className="estado-vazio-icone">▤</span>

              <h2>
                {filtroAluno
                  ? 'Nenhum registro encontrado'
                  : 'Nenhum registro cadastrado'}
              </h2>

              <p>
                {filtroAluno
                  ? 'Tente buscar por outro nome de aluno.'
                  : 'Crie seu primeiro registro para acompanhar o desenvolvimento dos alunos.'}
              </p>

              {!filtroAluno && (
                <button
                  type="button"
                  onClick={abrirCadastro}
                  className="novo-registro-button"
                >
                  <span aria-hidden="true">+</span>
                  Criar registro
                </button>
              )}
            </div>
          ) : (
            <div className="registros-grid">
              {registrosFiltrados.map((registro) => (
                <article
                  className="registro-card"
                  key={registro.id_registro}
                >
                  <div className="registro-card-topo">
                    <div className="registro-aluno-inicial">
                      {registro.aluno_nome
                        ?.charAt(0)
                        .toLocaleUpperCase('pt-BR') || '?'}
                    </div>

                    <div className="registro-aluno-identificacao">
                      <h2>{registro.aluno_nome}</h2>

                      {registro.aluno_serie && (
                        <span>{registro.aluno_serie}</span>
                      )}

                      <span className="registro-tipo">
                        Registro de desenvolvimento
                      </span>
                    </div>
                  </div>

                  <div className="registro-card-data">
                    <span aria-hidden="true">◷</span>
                    Criado em {formatarData(registro.criado_em)}
                  </div>

                  <div className="registro-card-resumo">
                    <div className="registro-resumo">
                      <strong>Dificuldades</strong>
                      {renderizarOpcoesResumo(
                        registro.dificuldades_opcoes || [],
                      )}
                    </div>

                    <div className="registro-resumo">
                      <strong>Melhorias</strong>
                      {renderizarOpcoesResumo(
                        registro.melhorias_opcoes || [],
                      )}
                    </div>
                  </div>

                  <div className="registro-card-materiais-info">
                    <span className="badge-materiais-qtd">
                      📚 {obterQtdMateriaisRelacionados(registro)}{' '}
                      {obterQtdMateriaisRelacionados(registro) === 1
                        ? 'material relacionado'
                        : 'materiais relacionados'}
                    </span>
                  </div>

                  <div className="registro-card-acoes">
                    <button
                      type="button"
                      onClick={() => visualizarRegistro(registro)}
                      className="botao-visualizar"
                    >
                      Visualizar
                    </button>

                    <button
                      type="button"
                      onClick={() => abrirEdicao(registro)}
                      className="botao-editar"
                    >
                      Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => solicitarExclusaoRegistro(registro)}
                      className="botao-excluir"
                    >
                      Excluir
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {mostrarFormulario && (
        <div className="registro-formulario-container">
          <header className="registro-formulario-header">
            <button
              type="button"
              onClick={fecharFormulario}
              className="botao-voltar"
            >
              <span aria-hidden="true">←</span>
              Voltar aos registros
            </button>

            <span className="registros-eyebrow">
              ACOMPANHAMENTO ESCOLAR
            </span>

            <h1>{modoEdicao ? 'Editar registro' : 'Novo registro'}</h1>

            <p>
              Selecione o aluno e preencha as informações que considerar
              relevantes para este acompanhamento. Dificuldades, melhorias e
              observações são opcionais.
            </p>
          </header>

          {erro && (
            <div className="mensagem-erro" role="alert">
              <span className="mensagem-icone">!</span>
              <span>{erro}</span>
            </div>
          )}

          {carregandoOpcoes && (
            <div className="aviso-carregamento">
              Carregando as opções de dificuldades e melhorias...
            </div>
          )}

          <form onSubmit={salvarRegistro} className="registro-form">
            <section className="registro-secao">
              <div className="registro-secao-titulo">
                <span className="registro-secao-numero">01</span>

                <div>
                  <h2>Identificação do aluno</h2>
                  <p>Escolha o aluno ao qual este registro pertence.</p>
                </div>
              </div>

              <div className="campo-formulario campo-formulario-largo">
                <label htmlFor="aluno_id">
                  Aluno <span>*</span>
                </label>

                <select
                  id="aluno_id"
                  value={formulario.aluno_id}
                  onChange={(event) => alterarAluno(event.target.value)}
                  required
                >
                  <option value="">Selecione o aluno</option>

                  {alunos.map((aluno) => (
                    <option
                      key={aluno.id_aluno}
                      value={aluno.id_aluno}
                    >
                      {aluno.nome}
                    </option>
                  ))}
                </select>

                {alunos.length === 0 && (
                  <small className="ajuda-campo">
                    Você ainda não possui alunos cadastrados.
                  </small>
                )}
              </div>
            </section>

            <section className="registro-secao">
              <div className="registro-secao-titulo">
                <span className="registro-secao-numero">02</span>

                <div>
                  <h2>Observações do acompanhamento</h2>
                  <p>
                    Registre informações adicionais que ajudem a contextualizar
                    este acompanhamento. Este campo é opcional.
                  </p>
                </div>
              </div>

              <div className="campo-formulario campo-formulario-largo">
                <label htmlFor="observacoes">
                  Observações{' '}
                  <span className="campo-opcional">(opcional)</span>
                </label>

                <textarea
                  id="observacoes"
                  value={formulario.observacoes}
                  onChange={(event) =>
                    alterarObservacoes(event.target.value)
                  }
                  placeholder="Escreva observações adicionais, se necessário..."
                  rows={4}
                />

                <small className="ajuda-campo">
                  Você pode deixar este campo vazio e preencher apenas as
                  informações que considerar relevantes.
                </small>
              </div>
            </section>

            <section className="registro-secao">
              <div className="registro-secao-titulo">
                <span className="registro-secao-numero">03</span>

                <div>
                  <h2>
                    Dificuldades observadas{' '}
                    <span className="campo-opcional">(opcional)</span>
                  </h2>

                  <p>
                    Se desejar, marque as dificuldades observadas no
                    acompanhamento do aluno. Você pode selecionar várias
                    opções ou deixar esta seção em branco.
                  </p>
                </div>
              </div>

              {renderizarGrupoOpcoes(
                'Selecione as dificuldades',
                'A seleção é opcional. Você pode marcar várias opções em diferentes categorias.',
                'dificuldade',
                dificuldades,
              )}
            </section>

            <section className="registro-secao">
              <div className="registro-secao-titulo">
                <span className="registro-secao-numero">04</span>

                <div>
                  <h2>
                    Melhorias percebidas{' '}
                    <span className="campo-opcional">(opcional)</span>
                  </h2>

                  <p>
                    Se desejar, marque as melhorias observadas no
                    desenvolvimento do aluno. Você também pode deixar esta
                    seção em branco.
                  </p>
                </div>
              </div>

              {renderizarGrupoOpcoes(
                'Selecione as melhorias',
                'A seleção é opcional. Você pode marcar várias opções em diferentes categorias.',
                'melhoria',
                melhorias,
              )}
            </section>

            <div className="formulario-acoes">
              <button
                type="button"
                onClick={fecharFormulario}
                className="botao-cancelar"
                disabled={salvando}
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={
                  salvando ||
                  carregandoOpcoes ||
                  alunos.length === 0
                }
                className="botao-salvar"
              >
                {salvando
                  ? 'Salvando...'
                  : modoEdicao
                    ? 'Salvar alterações'
                    : 'Cadastrar registro'}
              </button>
            </div>
          </form>
        </div>
      )}

      {registroSelecionado && !mostrarFormulario && (
        <div className="registro-detalhes">
          <header className="registro-detalhes-header">
            <button
              type="button"
              onClick={() => setRegistroSelecionado(null)}
              className="botao-voltar"
            >
              <span aria-hidden="true">←</span>
              Voltar aos registros
            </button>

            <span className="registros-eyebrow">
              HISTÓRICO DO ALUNO
            </span>

            <h1>Dados do registro</h1>
            <p>Consulte as informações deste acompanhamento.</p>
          </header>

          {mensagem && (
            <div className="mensagem-padronizada sucesso" role="status">
              <div className="mensagem-conteudo">
                <span className="mensagem-icone-circulo">✓</span>
                <span>{mensagem}</span>
              </div>
              <button
                type="button"
                className="mensagem-fechar-btn"
                onClick={() => setMensagem('')}
                aria-label="Fechar mensagem"
              >
                ×
              </button>
            </div>
          )}

          <section className="registro-detalhes-aluno">
            <div className="registro-aluno-inicial grande">
              {registroSelecionado.aluno_nome
                ?.charAt(0)
                .toLocaleUpperCase('pt-BR') || '?'}
            </div>

            <div>
              <span>Aluno</span>
              <strong>{registroSelecionado.aluno_nome}</strong>

              {registroSelecionado.aluno_serie && (
                <small>{registroSelecionado.aluno_serie}</small>
              )}

              <small>
                Registro realizado em{' '}
                {formatarData(registroSelecionado.criado_em)}
              </small>
            </div>
          </section>

          <div className="registro-detalhes-conteudo">
            {/* MATERIAIS DE APOIO RELACIONADOS À OCASIÃO DO ALUNO */}
            <section className="detalhe-bloco detalhe-bloco-largo detalhe-bloco-materiais">
              <div className="detalhe-bloco-titulo">
                <span className="detalhe-marcador material-marcador" />
                <h2>Materiais de apoio recomendados para esta ocasião</h2>
                <span className="detalhe-contador-badge">
                  {materiaisRelacionados.length}{' '}
                  {materiaisRelacionados.length === 1
                    ? 'material'
                    : 'materiais'}
                </span>
              </div>

              <p className="detalhe-materiais-subtitulo">
                Materiais recomendados segundo as categorias selecionadas no registro de{' '}
                <strong>{registroSelecionado.aluno_nome}</strong>{' '}
                {nomesCategoriasRelatadas.length > 0
                  ? `(${nomesCategoriasRelatadas.join(', ')})`
                  : '(Nenhuma categoria selecionada neste registro)'}
                :
              </p>

              {materiaisRelacionados.length === 0 ? (
                <div className="materiais-relacionados-vazio">
                  <p>
                    {nomesCategoriasRelatadas.length === 0
                      ? 'Este registro não possui dificuldades ou melhorias categorizadas selecionadas.'
                      : 'Ainda não há materiais de apoio publicados para as categorias desta ocasião relatada.'}
                  </p>
                </div>
              ) : (
                <div className="materiais-relacionados-cards-grid">
                  {materiaisRelacionados.map((material) => (
                    <article
                      key={material.id_conteudo}
                      className="card-material-relacionado"
                    >
                      <div className="card-material-topo">
                        <span className="badge-aluno-ocasiao">
                          Relacionado ao aluno: {registroSelecionado.aluno_nome}
                        </span>

                        {material.categorias &&
                          material.categorias.length > 0 && (
                            <div className="tags-categorias-relacionadas">
                              {material.categorias.map((cat) => (
                                <span
                                  key={cat.id_categoria}
                                  className="tag-categoria-pequena"
                                >
                                  {cat.nome}
                                </span>
                              ))}
                            </div>
                          )}
                      </div>

                      <h3>{material.titulo}</h3>

                      {material.texto_conteudo && (
                        <p className="resumo-texto-material">
                          {material.texto_conteudo
                            .replace(/<[^>]*>/g, ' ')
                            .replace(/\s+/g, ' ')
                            .trim()
                            .slice(0, 140)}
                          …
                        </p>
                      )}

                      <div className="acoes-card-material">
                        <button
                          type="button"
                          className="botao-abrir-material"
                          onClick={() => {
                            if (onAbrirMaterial) {
                              onAbrirMaterial(material.id_conteudo)
                            } else {
                              setMaterialModalVisualizar(material)
                            }
                          }}
                        >
                          📖 Acessar material de apoio
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="detalhe-bloco">
              <div className="detalhe-bloco-titulo">
                <span className="detalhe-marcador dificuldade-marcador" />
                <h2>Dificuldades observadas</h2>
                <span className="detalhe-opcional">Opcional</span>
              </div>

              {renderizarOpcoesResumo(
                registroSelecionado.dificuldades_opcoes || [],
              )}
            </section>

            <section className="detalhe-bloco">
              <div className="detalhe-bloco-titulo">
                <span className="detalhe-marcador melhoria-marcador" />
                <h2>Melhorias percebidas</h2>
                <span className="detalhe-opcional">Opcional</span>
              </div>

              {renderizarOpcoesResumo(
                registroSelecionado.melhorias_opcoes || [],
              )}
            </section>

            <section className="detalhe-bloco detalhe-bloco-largo">
              <div className="detalhe-bloco-titulo">
                <span className="detalhe-marcador observacao-marcador" />
                <h2>Observações</h2>
                <span className="detalhe-opcional">Opcional</span>
              </div>

              <p className="texto-observacoes">
                {registroSelecionado.observacoes?.trim() ||
                  'Nenhuma observação foi adicionada.'}
              </p>
            </section>

            {registroSelecionado.atualizado_em && (
              <p className="registro-data-atualizacao">
                Última atualização:{' '}
                {formatarData(registroSelecionado.atualizado_em)}
              </p>
            )}
          </div>

          <div className="registro-detalhes-acoes">
            <button
              type="button"
              onClick={() => abrirEdicao(registroSelecionado)}
              className="botao-editar"
            >
              Editar registro
            </button>

            <button
              type="button"
              onClick={() => solicitarExclusaoRegistro(registroSelecionado)}
              className="botao-excluir"
            >
              Excluir registro
            </button>
          </div>
        </div>
      )}

      {materialModalVisualizar && (
        <div
          className="modal-material-fundo"
          role="dialog"
          aria-modal="true"
          onClick={() => setMaterialModalVisualizar(null)}
        >
          <div
            className="modal-material-conteudo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-material-cabecalho">
              <h2>{materialModalVisualizar.titulo}</h2>
              <button
                type="button"
                className="modal-material-fechar"
                onClick={() => setMaterialModalVisualizar(null)}
              >
                ×
              </button>
            </div>

            <div className="modal-material-corpo">
              {materialModalVisualizar.categorias && (
                <div className="tags-categorias-relacionadas">
                  {materialModalVisualizar.categorias.map((c) => (
                    <span
                      key={c.id_categoria}
                      className="tag-categoria-pequena"
                    >
                      {c.nome}
                    </span>
                  ))}
                </div>
              )}

              {materialModalVisualizar.texto_conteudo ? (
                <div
                  className="modal-material-texto"
                  dangerouslySetInnerHTML={{
                    __html: materialModalVisualizar.texto_conteudo,
                  }}
                />
              ) : (
                <p>Este material não possui conteúdo em texto.</p>
              )}

              {(() => {
                const arq =
                  materialModalVisualizar.arquivo_url ||
                  materialModalVisualizar.arquivo
                if (!arq) return null

                const url = arq.startsWith('http')
                  ? arq
                  : `http://localhost:3001${arq.startsWith('/') ? '' : '/'}${arq}`
                const ehArquivoPdf = /\.pdf($|[?#])/i.test(arq)

                if (ehArquivoPdf) {
                  return (
                    <div className="material-pdf-container">
                      <div className="material-pdf-toolbar">
                        <span className="material-pdf-titulo">
                          📄 Visualização do documento PDF
                        </span>
                        <a
                          href={url}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          className="material-pdf-download-btn"
                        >
                          ⬇ Baixar PDF
                        </a>
                      </div>
                      <iframe
                        className="material-visualizador-pdf"
                        src={`${url}#toolbar=1`}
                        title={`Visualização de ${materialModalVisualizar.titulo}`}
                      />
                    </div>
                  )
                }

                return (
                  <div className="modal-material-arquivo">
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="botao-baixar-arquivo"
                      download
                    >
                      📎 Baixar anexo do material
                    </a>
                  </div>
                )
              })()}
            </div>

            <div className="modal-material-rodape">
              {onAbrirMaterial && (
                <button
                  type="button"
                  className="botao-ir-para-material"
                  onClick={() => {
                    const id = materialModalVisualizar.id_conteudo
                    setMaterialModalVisualizar(null)
                    onAbrirMaterial(id)
                  }}
                >
                  Ir para página de Material & Responder Questionário →
                </button>
              )}
              <button
                type="button"
                className="botao-fechar-modal"
                onClick={() => setMaterialModalVisualizar(null)}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE CRIAÇÃO / EDIÇÃO */}
      {confirmacaoFormulario && (
        <div
          className="modal-confirmacao-overlay"
          onClick={() => !salvando && setConfirmacaoFormulario(null)}
        >
          <div
            className="modal-confirmacao-caixa"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`modal-confirmacao-icone ${confirmacaoFormulario === 'criar' ? 'primario' : 'aviso'}`}>
              {confirmacaoFormulario === 'criar' ? '✓' : '✏'}
            </div>
            <h3>
              {confirmacaoFormulario === 'criar'
                ? 'Confirmar registro de ocasião?'
                : 'Confirmar alterações no registro?'}
            </h3>
            <p>
              {confirmacaoFormulario === 'criar'
                ? 'Deseja cadastrar este novo registro de ocasião para o aluno selecionado?'
                : 'Deseja salvar as alterações feitas neste registro de ocasião?'}
            </p>
            <div className="modal-confirmacao-botoes">
              <button
                type="button"
                className="modal-confirmacao-cancelar"
                onClick={() => setConfirmacaoFormulario(null)}
                disabled={salvando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="modal-confirmacao-confirmar primario"
                onClick={() => void executarSalvarRegistro()}
                disabled={salvando}
              >
                {salvando
                  ? 'Salvando...'
                  : confirmacaoFormulario === 'criar'
                    ? 'Sim, cadastrar'
                    : 'Sim, salvar alterações'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO */}
      {registroParaExcluir && (
        <div
          className="modal-confirmacao-overlay"
          onClick={() => !excluindoRegistro && setRegistroParaExcluir(null)}
        >
          <div
            className="modal-confirmacao-caixa"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-confirmacao-icone perigo">!</div>
            <h3>Excluir registro?</h3>
            <p>
              Tem certeza que deseja excluir o registro de{' '}
              <strong>"{registroParaExcluir.aluno_nome}"</strong>? Esta ação
              não poderá ser desfeita.
            </p>
            <div className="modal-confirmacao-botoes">
              <button
                type="button"
                className="modal-confirmacao-cancelar"
                onClick={() => setRegistroParaExcluir(null)}
                disabled={excluindoRegistro}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="modal-confirmacao-confirmar"
                onClick={() => void confirmarExclusaoRegistro()}
                disabled={excluindoRegistro}
              >
                {excluindoRegistro ? 'Excluindo...' : 'Confirmar exclusão'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default Registros
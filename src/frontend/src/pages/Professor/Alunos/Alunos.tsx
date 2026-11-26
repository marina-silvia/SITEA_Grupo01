
import { useEffect, useMemo, useState } from 'react'
import './Alunos.css'

interface Usuario {
  id_usuario: number
  nome: string
  email: string
  perfil: string
}

interface Aluno {
  id_aluno: number
  professor_id: number
  nome: string
  serie: string
  data_nascimento: string
  laudo_texto: string | null
  laudo_arquivo: string | null
  observacoes: string | null
  criado_em?: string
  atualizado_em?: string
}

interface AlunosProps {
  usuario: Usuario
  onCriarRegistroAluno?: (alunoId: number) => void
  onAbrirMaterial?: (idMaterial: number) => void
}

interface FormularioAluno {
  nome: string
  serie: string
  data_nascimento: string
  laudo_texto: string
  observacoes: string
}

const formularioInicial: FormularioAluno = {
  nome: '',
  serie: '',
  data_nascimento: '',
  laudo_texto: '',
  observacoes: '',
}

const series = [
  '1ºA',
  '2ºA',
  '3ºA',
  '1ºAI',
  '2ºAI',
  '3ºAI',
  '1ºADM',
  '2ºADM',
  '3ºADM',
  '1ºLOG',
  '2ºLOG',
  '3ºLOG',
  '1ºMKT',
  '2ºMKT',
  '3ºMKT',
]

function Alunos({
  usuario,
  onCriarRegistroAluno,
  onAbrirMaterial,
}: AlunosProps) {
  const [alunos, setAlunos] = useState<Aluno[]>([])
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [alunoSelecionado, setAlunoSelecionado] = useState<Aluno | null>(null)
  const [modoEdicao, setModoEdicao] = useState(false)
  const [formulario, setFormulario] = useState<FormularioAluno>(formularioInicial)
  const [arquivoLaudo, setArquivoLaudo] = useState<File | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState('')
  const [alunoParaExcluir, setAlunoParaExcluir] = useState<Aluno | null>(null)
  const [excluindoAluno, setExcluindoAluno] = useState(false)
  const [confirmacaoFormulario, setConfirmacaoFormulario] = useState<'criar' | 'editar' | null>(null)

  const [alunoRecente, setAlunoRecente] = useState<Aluno | null>(null)
  const [registrosDoAluno, setRegistrosDoAluno] = useState<any[]>([])
  const [materiais, setMateriais] = useState<any[]>([])
  const [carregandoDadosAluno, setCarregandoDadosAluno] = useState(false)

  useEffect(() => {
    carregarAlunos()
  }, [usuario.id_usuario])

  useEffect(() => {
    if (!alunoSelecionado) {
      setRegistrosDoAluno([])
      return
    }

    let cancelado = false
    setCarregandoDadosAluno(true)

    async function carregarRegistrosEMateriaisDoAluno() {
      try {
        const [resReg, resMat] = await Promise.all([
          fetch(
            `http://localhost:3001/api/registros?professor_id=${usuario.id_usuario}&aluno_id=${alunoSelecionado?.id_aluno}`,
          ),
          fetch(
            `http://localhost:3001/api/materiais?professor_id=${usuario.id_usuario}`,
          ),
        ])

        const dadosReg = await resReg.json()
        const dadosMat = await resMat.json()

        if (cancelado) return

        if (resReg.ok && Array.isArray(dadosReg.registros)) {
          setRegistrosDoAluno(dadosReg.registros)
        } else {
          setRegistrosDoAluno([])
        }

        if (resMat.ok && Array.isArray(dadosMat.materiais)) {
          setMateriais(
            dadosMat.materiais.filter(
              (m: any) => m.status === 'publicado',
            ),
          )
        }
      } catch (err) {
        console.error('Erro ao carregar dados do aluno:', err)
      } finally {
        if (!cancelado) setCarregandoDadosAluno(false)
      }
    }

    void carregarRegistrosEMateriaisDoAluno()

    return () => {
      cancelado = true
    }
  }, [alunoSelecionado, usuario.id_usuario])

  const categoriasDoAluno = useMemo(() => {
    const ids = new Set<number>()
    registrosDoAluno.forEach((reg) => {
      ;(reg.opcoes || []).forEach((op: any) => {
        const catId = Number(op.categoria_id)
        if (Number.isFinite(catId) && catId > 0) ids.add(catId)
      })
    })
    return ids
  }, [registrosDoAluno])

  const materiaisRelacionadosAluno = useMemo(() => {
    if (categoriasDoAluno.size === 0) return []
    return materiais.filter((material) =>
      (material.categorias || []).some((c: any) =>
        categoriasDoAluno.has(Number(c.id_categoria)),
      ),
    )
  }, [categoriasDoAluno, materiais])

  async function carregarAlunos() {
    try {
      setCarregando(true)
      setErro('')

      const resposta = await fetch(
        `http://localhost:3001/api/alunos?professor_id=${usuario.id_usuario}`
      )

      const dados = await resposta.json()

      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Erro ao carregar alunos.')
      }

      setAlunos(dados.alunos || [])
    } catch (error) {
      console.error('Erro ao carregar alunos:', error)

      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível carregar os alunos.'
      )
    } finally {
      setCarregando(false)
    }
  }

  function abrirCadastro() {
    setAlunoSelecionado(null)
    setModoEdicao(false)
    setFormulario(formularioInicial)
    setArquivoLaudo(null)
    setMensagem('')
    setErro('')
    setMostrarFormulario(true)
  }

  function abrirEdicao(aluno: Aluno) {
    setAlunoSelecionado(aluno)
    setModoEdicao(true)

    setFormulario({
      nome: aluno.nome || '',
      serie: aluno.serie || '',
      data_nascimento: aluno.data_nascimento
        ? aluno.data_nascimento.substring(0, 10)
        : '',
      laudo_texto: aluno.laudo_texto || '',
      observacoes: aluno.observacoes || '',
    })

    setArquivoLaudo(null)
    setMensagem('')
    setErro('')
    setMostrarFormulario(true)
  }

  function fecharFormulario() {
    setMostrarFormulario(false)
    setAlunoSelecionado(null)
    setModoEdicao(false)
    setFormulario(formularioInicial)
    setArquivoLaudo(null)
    setErro('')
  }

  function alterarCampo(
    campo: keyof FormularioAluno,
    valor: string
  ) {
    setFormulario((estadoAnterior) => ({
      ...estadoAnterior,
      [campo]: valor,
    }))
  }

  function selecionarArquivo(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const arquivo = event.target.files?.[0] || null

    setErro('')

    if (!arquivo) {
      setArquivoLaudo(null)
      return
    }

    const extensao = arquivo.name.split('.').pop()?.toLowerCase()

    if (extensao !== 'pdf') {
      setErro('O arquivo do laudo deve estar no formato PDF.')
      event.target.value = ''
      setArquivoLaudo(null)
      return
    }

    setArquivoLaudo(arquivo)
  }

  function validarDataNascimento(): boolean {
    if (!formulario.data_nascimento) {
      setErro('Informe a data de nascimento.')
      return false
    }

    const partesData = formulario.data_nascimento.split('-')

    if (
      partesData.length !== 3 ||
      partesData[0].length !== 4 ||
      partesData[1].length !== 2 ||
      partesData[2].length !== 2
    ) {
      setErro('Informe uma data de nascimento válida.')
      return false
    }

    const ano = Number(partesData[0])
    const mes = Number(partesData[1])
    const dia = Number(partesData[2])

    const dataInformada = new Date(ano, mes - 1, dia)

    if (
      !Number.isInteger(ano) ||
      !Number.isInteger(mes) ||
      !Number.isInteger(dia) ||
      dataInformada.getFullYear() !== ano ||
      dataInformada.getMonth() !== mes - 1 ||
      dataInformada.getDate() !== dia
    ) {
      setErro('Informe uma data de nascimento válida.')
      return false
    }

    const hoje = new Date()

    if (dataInformada > hoje) {
      setErro('A data de nascimento não pode ser futura.')
      return false
    }

    const anoAtual = hoje.getFullYear()

    if (ano < 1900 || ano > anoAtual) {
      setErro(
        `Informe um ano de nascimento entre 1900 e ${anoAtual}.`
      )
      return false
    }

    return true
  }

  function salvarAluno(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()
    setErro('')
    setMensagem('')

    if (!formulario.nome.trim()) {
      setErro('Informe o nome do aluno.')
      return
    }

    if (!formulario.serie) {
      setErro('Selecione a série do aluno.')
      return
    }

    if (!validarDataNascimento()) {
      return
    }

    setConfirmacaoFormulario(modoEdicao ? 'editar' : 'criar')
  }

  async function executarSalvarAluno() {
    try {
      setSalvando(true)

      const url = modoEdicao
        ? `http://localhost:3001/api/alunos/${alunoSelecionado?.id_aluno}`
        : 'http://localhost:3001/api/alunos'

      let resposta: Response

      if (arquivoLaudo) {
        const dados = new FormData()

        dados.append('professor_id', String(usuario.id_usuario))
        dados.append('nome', formulario.nome.trim())
        dados.append('serie', formulario.serie)
        dados.append('data_nascimento', formulario.data_nascimento)
        dados.append('laudo_texto', formulario.laudo_texto.trim())
        dados.append('observacoes', formulario.observacoes.trim())
        dados.append('laudo_arquivo', arquivoLaudo)

        resposta = await fetch(url, {
          method: modoEdicao ? 'PUT' : 'POST',
          body: dados,
        })
      } else {
        const dadosAluno = {
          professor_id: usuario.id_usuario,
          nome: formulario.nome.trim(),
          serie: formulario.serie,
          data_nascimento: formulario.data_nascimento,
          laudo_texto: formulario.laudo_texto.trim(),
          observacoes: formulario.observacoes.trim(),
        }

        resposta = await fetch(url, {
          method: modoEdicao ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(dadosAluno),
        })
      }

      const dados = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível salvar o aluno.'
        )
      }

      const estavaEditando = modoEdicao

      setConfirmacaoFormulario(null)
      fecharFormulario()
      await carregarAlunos()

      const novoAlunoCadastrado = dados.aluno || {
        id_aluno: Number(dados.id_aluno || dados.aluno?.id_aluno),
        nome: formulario.nome.trim(),
      }

      if (!estavaEditando && novoAlunoCadastrado.id_aluno) {
        setAlunoRecente(novoAlunoCadastrado)
        setMensagem(
          `Aluno "${formulario.nome.trim()}" cadastrado com sucesso! Registre uma ocasião para ver os materiais de apoio relacionados.`,
        )
      } else {
        setAlunoRecente(null)
        setMensagem(
          estavaEditando
            ? 'Aluno atualizado com sucesso!'
            : 'Aluno cadastrado com sucesso!',
        )
        setTimeout(() => setMensagem(''), 3000)
      }
    } catch (error) {
      console.error('Erro ao salvar aluno:', error)

      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar o aluno.'
      )
    } finally {
      setSalvando(false)
    }
  }

  function solicitarExclusaoAluno(aluno: Aluno) {
    setAlunoParaExcluir(aluno)
  }

  async function confirmarExclusaoAluno() {
    if (!alunoParaExcluir) return

    try {
      setExcluindoAluno(true)
      setErro('')
      setMensagem('')

      const resposta = await fetch(
        `http://localhost:3001/api/alunos/${alunoParaExcluir.id_aluno}?professor_id=${usuario.id_usuario}`,
        { method: 'DELETE' }
      )

      const dados = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível excluir o aluno.'
        )
      }

      if (alunoSelecionado?.id_aluno === alunoParaExcluir.id_aluno) {
        setAlunoSelecionado(null)
      }

      setAlunoParaExcluir(null)
      await carregarAlunos()

      setMensagem('Aluno excluído com sucesso!')
      setTimeout(() => setMensagem(''), 2500)
    } catch (error) {
      console.error('Erro ao excluir aluno:', error)

      setErro(
        error instanceof Error
          ? error.message
          : 'Não foi possível excluir o aluno.'
      )
    } finally {
      setExcluindoAluno(false)
    }
  }

  function visualizarAluno(aluno: Aluno) {
    setAlunoSelecionado(aluno)
    setMostrarFormulario(false)
    setErro('')
    setMensagem('')
  }

  function formatarData(data: string) {
    if (!data) return '-'

    const partes = data.substring(0, 10).split('-')

    if (partes.length !== 3) return data

    return `${partes[2]}/${partes[1]}/${partes[0]}`
  }

  return (
    <section className="alunos-page">
      {!mostrarFormulario && !alunoSelecionado && (
        <>
          <div className="alunos-topo">
            <h1>Alunos</h1>

            <button
              type="button"
              onClick={abrirCadastro}
              className="novo-aluno-button"
            >
              <span>+</span>
              Novo aluno
            </button>
          </div>

          {mensagem && (
            <div className="mensagem-sucesso mensagem-sucesso-com-acao">
              <span>{mensagem}</span>
              {alunoRecente && onCriarRegistroAluno && (
                <button
                  type="button"
                  className="botao-acao-rapida-registro"
                  onClick={() => {
                    const id = alunoRecente.id_aluno
                    setAlunoRecente(null)
                    setMensagem('')
                    onCriarRegistroAluno(id)
                  }}
                >
                  + Registrar ocasião para {alunoRecente.nome}
                </button>
              )}
            </div>
          )}

          {erro && (
            <div className="mensagem-erro">{erro}</div>
          )}

          {carregando ? (
            <div className="estado-vazio">
              <p>Carregando alunos...</p>
            </div>
          ) : alunos.length === 0 ? (
            <div className="estado-vazio">
              <h2>Nenhum aluno cadastrado</h2>
            </div>
          ) : (
            <div className="alunos-grid">
              {alunos.map((aluno) => (
                <article className="aluno-card" key={aluno.id_aluno}>
                  <div className="aluno-card-conteudo">
                    <div className="aluno-card-inicial">
                      {aluno.nome.charAt(0).toUpperCase()}
                    </div>

                    <div>
                      <h2>{aluno.nome}</h2>

                      <p>
                        <strong>Série:</strong> {aluno.serie || '-'}
                      </p>

                      <p>
                        <strong>Nascimento:</strong>{' '}
                        {formatarData(aluno.data_nascimento)}
                      </p>
                    </div>
                  </div>

                  <div className="aluno-card-acoes">
                    <button
                      type="button"
                      onClick={() => visualizarAluno(aluno)}
                      className="botao-visualizar"
                    >
                      Visualizar
                    </button>

                    <button
                      type="button"
                      onClick={() => abrirEdicao(aluno)}
                      className="botao-editar"
                    >
                      Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => solicitarExclusaoAluno(aluno)}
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
        <div className="aluno-formulario-container">
          <div className="aluno-formulario-header">
            <button
              type="button"
              onClick={fecharFormulario}
              className="botao-voltar"
            >
            Voltar
            </button>

            <div>
              <h1>
                {modoEdicao ? 'Editar aluno' : 'Cadastrar novo aluno'}
              </h1>

              <p>
                {modoEdicao
                  ? 'Atualize os dados do aluno.'
                  : 'Preencha os dados para cadastrar um novo aluno.'}
              </p>
            </div>
          </div>

          {erro && (
            <div className="mensagem-erro">{erro}</div>
          )}

          <form onSubmit={salvarAluno}>
            <div className="campos-formulario">
              <div className="campo-formulario">
                <label htmlFor="nome">Nome *</label>

                <input
                  id="nome"
                  type="text"
                  value={formulario.nome}
                  onChange={(event) =>
                    alterarCampo('nome', event.target.value)
                  }
                  placeholder="Digite o nome do aluno"
                  maxLength={100}
                  required
                />
              </div>

              <div className="campo-formulario">
                <label htmlFor="serie">Série *</label>

                <select
                  id="serie"
                  value={formulario.serie}
                  onChange={(event) =>
                    alterarCampo('serie', event.target.value)
                  }
                  required
                >
                  <option value="">Selecione a série</option>

                  {series.map((serie) => (
                    <option key={serie} value={serie}>
                      {serie}
                    </option>
                  ))}
                </select>
              </div>

              <div className="campo-formulario">
                <label htmlFor="data_nascimento">
                  Data de nascimento *
                </label>

                <input
                  id="data_nascimento"
                  type="date"
                  value={formulario.data_nascimento}
                  min="1900-01-01"
                  max={`${new Date().getFullYear()}-12-31`}
                  onChange={(event) =>
                    alterarCampo(
                      'data_nascimento',
                      event.target.value
                    )
                  }
                  required
                />
              </div>

              <div className="campo-formulario campo-formulario-largo">
                <label htmlFor="laudo_texto">Laudo</label>

                <div className="laudo-campo-unificado">
                  <textarea
                    id="laudo_texto"
                    value={formulario.laudo_texto}
                    onChange={(event) =>
                      alterarCampo(
                        'laudo_texto',
                        event.target.value
                      )
                    }
                    placeholder="Digite informações do laudo, se necessário..."
                    rows={5}
                  />

                  <div className="laudo-arquivo-area">
                    <div className="laudo-arquivo-texto">
                      <strong>Documento em PDF</strong>
                      <p>
                        Você também pode anexar o arquivo do laudo.
                      </p>
                    </div>

                    <label
                      htmlFor="laudo_arquivo"
                      className="laudo-arquivo-botao"
                    >
                      Escolher arquivo
                    </label>

                    <input
                      id="laudo_arquivo"
                      className="input-arquivo-laudo"
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={selecionarArquivo}
                    />

                    <div className="laudo-arquivo-nome">
                      {arquivoLaudo ? (
                        <span className="arquivo-selecionado">
                          {arquivoLaudo.name}
                        </span>
                      ) : modoEdicao &&
                        alunoSelecionado?.laudo_arquivo ? (
                        <span className="arquivo-atual">
                          Já existe um arquivo de laudo cadastrado.
                        </span>
                      ) : (
                        <span>Nenhum arquivo selecionado</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="campo-formulario campo-formulario-largo">
                <label htmlFor="observacoes">Observações</label>

                <textarea
                  id="observacoes"
                  value={formulario.observacoes}
                  onChange={(event) =>
                    alterarCampo(
                      'observacoes',
                      event.target.value
                    )
                  }
                  placeholder="Digite observações sobre o aluno, se necessário"
                  rows={5}
                />
              </div>
            </div>

            <div className="formulario-acoes">
              <button
                type="button"
                onClick={fecharFormulario}
                className="botao-cancelar"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={salvando}
                className="botao-salvar"
              >
                {salvando
                  ? 'Salvando...'
                  : modoEdicao
                    ? 'Salvar alterações'
                    : 'Cadastrar aluno'}
              </button>
            </div>
          </form>
        </div>
      )}

      {alunoSelecionado && !mostrarFormulario && (
        <div className="aluno-detalhes">
          <div className="aluno-detalhes-header">
            <button
              type="button"
              onClick={() => setAlunoSelecionado(null)}
              className="botao-voltar"
            >
              ← Voltar
            </button>

            <div>
              <h1>Dados do aluno</h1>
              <p>Consulte as informações cadastradas.</p>
            </div>
          </div>

          <div className="aluno-detalhes-conteudo">
            <div className="detalhe-aluno-principal">
              <div className="aluno-detalhe-inicial">
                {alunoSelecionado.nome.charAt(0).toUpperCase()}
              </div>

              <div>
                <strong>Nome</strong>
                <p>{alunoSelecionado.nome}</p>
              </div>
            </div>

            <div>
              <strong>Série</strong>
              <p>{alunoSelecionado.serie || '-'}</p>
            </div>

            <div>
              <strong>Data de nascimento</strong>
              <p>
                {formatarData(alunoSelecionado.data_nascimento)}
              </p>
            </div>

            <div className="detalhe-observacao">
              <strong>Laudo</strong>
              <p>
                {alunoSelecionado.laudo_texto ||
                  (alunoSelecionado.laudo_arquivo
                    ? 'Arquivo de laudo cadastrado.'
                    : 'Nenhum laudo informado.')}
              </p>
            </div>

            <div className="detalhe-observacao">
              <strong>Observações</strong>
              <p>
                {alunoSelecionado.observacoes ||
                  'Nenhuma observação informada.'}
              </p>
            </div>

            <div>
              <strong>Cadastro</strong>
              <p>
                {alunoSelecionado.criado_em
                  ? formatarData(alunoSelecionado.criado_em)
                  : '-'}
              </p>
            </div>
          </div>

          {/* SEÇÃO: OCASIÕES RELATADAS DESTE ALUNO */}
          <div className="aluno-detalhes-secao">
            <div className="aluno-secao-cabecalho">
              <h2>Ocasiões e Relatórios do Aluno</h2>
              {onCriarRegistroAluno && (
                <button
                  type="button"
                  className="botao-novo-registro-aluno"
                  onClick={() =>
                    onCriarRegistroAluno(alunoSelecionado.id_aluno)
                  }
                >
                  + Nova ocasião / relatório
                </button>
              )}
            </div>

            {carregandoDadosAluno ? (
              <p className="texto-carregando-aluno">
                Carregando ocasiões e materiais...
              </p>
            ) : registrosDoAluno.length === 0 ? (
              <div className="aluno-secao-vazia">
                <p>Nenhuma ocasião relatada para este aluno ainda.</p>
                {onCriarRegistroAluno && (
                  <button
                    type="button"
                    className="botao-registrar-primeira-ocasiao"
                    onClick={() =>
                      onCriarRegistroAluno(alunoSelecionado.id_aluno)
                    }
                  >
                    + Registrar primeira ocasião para {alunoSelecionado.nome}
                  </button>
                )}
              </div>
            ) : (
              <div className="aluno-registros-lista">
                {registrosDoAluno.map((reg) => (
                  <div key={reg.id_registro} className="aluno-registro-item">
                    <div className="aluno-registro-topo">
                      <span className="aluno-registro-data">
                        📅 Ocasião relatada em: {formatarData(reg.criado_em)}
                      </span>
                    </div>

                    {reg.dificuldades_opcoes &&
                      reg.dificuldades_opcoes.length > 0 && (
                        <div className="aluno-registro-bloco">
                          <strong>Dificuldades:</strong>
                          <div className="aluno-chips-wrap">
                            {reg.dificuldades_opcoes.map((op: any) => (
                              <span
                                key={op.id_opcao}
                                className="chip-opcao-aluno chip-dificuldade"
                              >
                                {op.texto} ({op.categoria_nome})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                    {reg.melhorias_opcoes &&
                      reg.melhorias_opcoes.length > 0 && (
                        <div className="aluno-registro-bloco">
                          <strong>Melhorias:</strong>
                          <div className="aluno-chips-wrap">
                            {reg.melhorias_opcoes.map((op: any) => (
                              <span
                                key={op.id_opcao}
                                className="chip-opcao-aluno chip-melhoria"
                              >
                                {op.texto} ({op.categoria_nome})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                    {reg.observacoes && (
                      <p className="aluno-registro-obs">
                        <strong>Observações:</strong> {reg.observacoes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SEÇÃO: MATERIAIS DE APOIO RELACIONADOS */}
          <div className="aluno-detalhes-secao">
            <div className="aluno-secao-cabecalho">
              <h2>Materiais de Apoio Relacionados</h2>
              <span className="badge-contador-aluno">
                {materiaisRelacionadosAluno.length}{' '}
                {materiaisRelacionadosAluno.length === 1
                  ? 'material'
                  : 'materiais'}
              </span>
            </div>

            <p className="subtitulo-secao-aluno">
              Materiais recomendados com a mesma categoria usada nos
              relatórios de <strong>{alunoSelecionado.nome}</strong>:
            </p>

            {materiaisRelacionadosAluno.length === 0 ? (
              <div className="aluno-secao-vazia">
                <p>
                  {registrosDoAluno.length === 0
                    ? 'Registre uma ocasião para este aluno para identificar as categorias e ver os materiais de apoio relacionados.'
                    : 'Ainda não há materiais de apoio publicados para as categorias dos relatórios deste aluno.'}
                </p>
              </div>
            ) : (
              <div className="aluno-materiais-grid">
                {materiaisRelacionadosAluno.map((mat) => (
                  <div key={mat.id_conteudo} className="aluno-material-card">
                    <div className="aluno-material-topo">
                      <span className="aluno-material-badge">
                        Relacionado a {alunoSelecionado.nome}
                      </span>
                      {mat.categorias && (
                        <div className="aluno-material-cats">
                          {mat.categorias.map((c: any) => (
                            <span
                              key={c.id_categoria}
                              className="tag-cat-aluno"
                            >
                              {c.nome}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <h3>{mat.titulo}</h3>

                    {mat.texto_conteudo && (
                      <p className="aluno-material-resumo">
                        {mat.texto_conteudo
                          .replace(/<[^>]*>/g, ' ')
                          .replace(/\s+/g, ' ')
                          .trim()
                          .slice(0, 130)}
                        …
                      </p>
                    )}

                    {onAbrirMaterial && (
                      <button
                        type="button"
                        className="botao-abrir-material-aluno"
                        onClick={() => onAbrirMaterial(mat.id_conteudo)}
                      >
                        📖 Acessar material de apoio
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="aluno-detalhes-acoes">
            {onCriarRegistroAluno && (
              <button
                type="button"
                onClick={() => onCriarRegistroAluno(alunoSelecionado.id_aluno)}
                className="botao-registrar-ocasiao-direto"
              >
                + Registrar nova ocasião
              </button>
            )}

            <button
              type="button"
              onClick={() => abrirEdicao(alunoSelecionado)}
              className="botao-editar"
            >
              Editar aluno
            </button>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE CADASTRO / EDIÇÃO */}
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
                ? 'Confirmar cadastro de aluno?'
                : 'Confirmar alterações?'}
            </h3>
            <p>
              {confirmacaoFormulario === 'criar'
                ? `Deseja realmente cadastrar o aluno "${formulario.nome.trim()}" no sistema?`
                : `Deseja salvar as alterações feitas nos dados do aluno "${formulario.nome.trim()}"?`}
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
                onClick={() => void executarSalvarAluno()}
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
      {alunoParaExcluir && (
        <div
          className="modal-confirmacao-overlay"
          onClick={() => !excluindoAluno && setAlunoParaExcluir(null)}
        >
          <div
            className="modal-confirmacao-caixa"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-confirmacao-icone perigo">!</div>
            <h3>Excluir aluno?</h3>
            <p>
              Tem certeza que deseja excluir o aluno{' '}
              <strong>"{alunoParaExcluir.nome}"</strong>? Todas as ocasiões e
              relatórios vinculados a este aluno também serão removidos.
            </p>
            <div className="modal-confirmacao-botoes">
              <button
                type="button"
                className="modal-confirmacao-cancelar"
                onClick={() => setAlunoParaExcluir(null)}
                disabled={excluindoAluno}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="modal-confirmacao-confirmar"
                onClick={() => void confirmarExclusaoAluno()}
                disabled={excluindoAluno}
              >
                {excluindoAluno ? 'Excluindo...' : 'Confirmar exclusão'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default Alunos

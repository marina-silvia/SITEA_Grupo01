import {
  useEffect,
  useState,
  type FormEvent,
} from 'react'

import './OpcoesRegistro.css'

interface Categoria {
  id_categoria: number
  nome: string
  descricao: string | null
}

interface OpcaoRegistro {
  id_opcao: number
  categoria_id: number
  tipo: 'dificuldade' | 'melhoria'
  texto: string
  ativo: boolean
  criado_em?: string
  atualizado_em?: string
  categoria_nome?: string
}

type TipoConfirmacao =
  | 'criar'
  | 'editar'
  | 'excluir'
  | 'status'
  | null

function OpcoesRegistro() {

  const [opcoes, setOpcoes] =
    useState<OpcaoRegistro[]>([])

  const [categorias, setCategorias] =
    useState<Categoria[]>([])

  const [mostrarFormulario, setMostrarFormulario] =
    useState(false)

  const [opcaoEditando, setOpcaoEditando] =
    useState<OpcaoRegistro | null>(null)

  const [tipo, setTipo] =
    useState<'dificuldade' | 'melhoria'>(
      'dificuldade'
    )

  const [texto, setTexto] =
    useState('')

  const [categoriaId, setCategoriaId] =
    useState('')

  const [mensagem, setMensagem] =
    useState('')

  const [tipoMensagem, setTipoMensagem] =
    useState<'sucesso' | 'erro' | ''>('')

  const [carregando, setCarregando] =
    useState(true)

  const [salvando, setSalvando] =
    useState(false)

  const [tipoConfirmacao, setTipoConfirmacao] =
    useState<TipoConfirmacao>(null)

  const [opcaoSelecionada, setOpcaoSelecionada] =
    useState<OpcaoRegistro | null>(null)


  /* =====================================
     MENSAGENS
  ===================================== */

  function mostrarMensagem(
    textoMensagem: string,
    tipoMensagemAtual: 'sucesso' | 'erro'
  ) {

    setMensagem(textoMensagem)

    setTipoMensagem(tipoMensagemAtual)

    setTimeout(() => {

      setMensagem('')

      setTipoMensagem('')

    }, 2200)
  }


  /* =====================================
     CARREGAR DADOS
  ===================================== */

  async function carregarDados() {

    try {

      setCarregando(true)

      const [
        respostaOpcoes,
        respostaCategorias,
      ] = await Promise.all([

        fetch(
          'http://localhost:3001/api/opcoes-registro?todos=true'
        ),

        fetch(
          'http://localhost:3001/api/categorias'
        ),

      ])


      const dadosOpcoes =
        await respostaOpcoes.json()

      const dadosCategorias =
        await respostaCategorias.json()


      if (!respostaOpcoes.ok) {

        throw new Error(
          dadosOpcoes.mensagem ||
          'Não foi possível carregar as opções.'
        )

      }


      if (!respostaCategorias.ok) {

        throw new Error(
          dadosCategorias.mensagem ||
          'Não foi possível carregar as categorias.'
        )

      }


      setOpcoes(
        Array.isArray(dadosOpcoes)
          ? dadosOpcoes
          : dadosOpcoes.opcoes || []
      )


      setCategorias(
        Array.isArray(dadosCategorias)
          ? dadosCategorias
          : dadosCategorias.categorias || []
      )

    } catch (erro) {

      console.error(
        'ERRO AO CARREGAR OPÇÕES:',
        erro
      )

      mostrarMensagem(
        'Não foi possível carregar as opções de registro.',
        'erro'
      )

    } finally {

      setCarregando(false)

    }

  }


  useEffect(() => {

    carregarDados()

  }, [])


  /* =====================================
     ABRIR FORMULÁRIO
  ===================================== */

  function abrirFormulario() {

    setOpcaoEditando(null)

    setTipo('dificuldade')

    setTexto('')

    setCategoriaId('')

    setMensagem('')

    setTipoMensagem('')

    setMostrarFormulario(true)

  }


  /* =====================================
     EDITAR
  ===================================== */

  function editarOpcao(
    opcao: OpcaoRegistro
  ) {

    setOpcaoEditando(opcao)

    setTipo(opcao.tipo)

    setTexto(opcao.texto)

    setCategoriaId(
      String(opcao.categoria_id)
    )

    setMensagem('')

    setTipoMensagem('')

    setMostrarFormulario(true)

  }


  /* =====================================
     FECHAR FORMULÁRIO
  ===================================== */

  function fecharFormulario() {

    if (salvando) {
      return
    }

    setMostrarFormulario(false)

    setOpcaoEditando(null)

    setTipo('dificuldade')

    setTexto('')

    setCategoriaId('')

    setMensagem('')

    setTipoMensagem('')

  }


  /* =====================================
     TENTAR SALVAR
  ===================================== */

  function tentarSalvar(
    evento: FormEvent
  ) {

    evento.preventDefault()

    setMensagem('')

    setTipoMensagem('')


    const textoLimpo =
      texto.trim()


    if (!textoLimpo) {

      mostrarMensagem(
        'Informe o texto da opção.',
        'erro'
      )

      return

    }


    if (textoLimpo.length > 255) {

      mostrarMensagem(
        'O texto da opção deve ter no máximo 255 caracteres.',
        'erro'
      )

      return

    }


    if (!categoriaId) {

      mostrarMensagem(
        'Selecione uma categoria.',
        'erro'
      )

      return

    }


    setTipoConfirmacao(
      opcaoEditando
        ? 'editar'
        : 'criar'
    )

  }


  /* =====================================
     CONFIRMAR SALVAMENTO
  ===================================== */

  async function confirmarSalvamento() {

    if (
      opcaoEditando === null &&
      tipoConfirmacao !== 'criar'
    ) {
      return
    }


    try {

      setSalvando(true)


      const estaEditando =
        opcaoEditando !== null


      const metodo =
        estaEditando
          ? 'PUT'
          : 'POST'


      let url =
        'http://localhost:3001/api/opcoes-registro'


      if (opcaoEditando !== null) {

        url =
          `http://localhost:3001/api/opcoes-registro/${opcaoEditando.id_opcao}`

      }


      const resposta =
        await fetch(
          url,
          {
            method: metodo,

            headers: {
              'Content-Type':
                'application/json',
            },

            body: JSON.stringify({

              categoria_id:
                Number(categoriaId),

              tipo,

              texto:
                texto.trim(),

            }),
          }
        )


      const dados =
        await resposta.json()


      if (!resposta.ok) {

        mostrarMensagem(
          dados.mensagem ||
          'Não foi possível salvar a opção.',
          'erro'
        )

        setTipoConfirmacao(null)

        return

      }


      await carregarDados()


      setTipoConfirmacao(null)

      setMostrarFormulario(false)

      setOpcaoEditando(null)

      setTexto('')

      setCategoriaId('')

      setTipo('dificuldade')


      mostrarMensagem(
        estaEditando
          ? 'Opção atualizada com sucesso!'
          : 'Opção criada com sucesso!',
        'sucesso'
      )

    } catch (erro) {

      console.error(
        'ERRO AO SALVAR OPÇÃO:',
        erro
      )

      mostrarMensagem(
        'Não foi possível conectar ao servidor.',
        'erro'
      )

      setTipoConfirmacao(null)

    } finally {

      setSalvando(false)

    }

  }


  /* =====================================
     ALTERAR STATUS
  ===================================== */

  function tentarAlterarStatus(
    opcao: OpcaoRegistro
  ) {

    setOpcaoSelecionada(opcao)

    setTipoConfirmacao('status')

  }


  async function confirmarAlteracaoStatus() {

    if (!opcaoSelecionada) {
      return
    }


    try {

      setSalvando(true)


      const resposta =
        await fetch(
          `http://localhost:3001/api/opcoes-registro/${opcaoSelecionada.id_opcao}`,
          {
            method: 'PUT',

            headers: {
              'Content-Type':
                'application/json',
            },

            body: JSON.stringify({

              categoria_id:
                opcaoSelecionada.categoria_id,

              tipo:
                opcaoSelecionada.tipo,

              texto:
                opcaoSelecionada.texto,

              ativo:
                !opcaoSelecionada.ativo,

            }),
          }
        )


      const dados =
        await resposta.json()


      if (!resposta.ok) {

        mostrarMensagem(
          dados.mensagem ||
          'Não foi possível alterar o status.',
          'erro'
        )

        setTipoConfirmacao(null)

        setOpcaoSelecionada(null)

        return

      }


      const estavaAtiva =
        opcaoSelecionada.ativo


      await carregarDados()


      setTipoConfirmacao(null)

      setOpcaoSelecionada(null)


      mostrarMensagem(
        estavaAtiva
          ? 'Opção desativada com sucesso!'
          : 'Opção ativada com sucesso!',
        'sucesso'
      )

    } catch (erro) {

      console.error(
        'ERRO AO ALTERAR STATUS:',
        erro
      )

      mostrarMensagem(
        'Não foi possível conectar ao servidor.',
        'erro'
      )

      setTipoConfirmacao(null)

      setOpcaoSelecionada(null)

    } finally {

      setSalvando(false)

    }

  }


  /* =====================================
     EXCLUIR
  ===================================== */

  function tentarExcluir(
    opcao: OpcaoRegistro
  ) {

    setOpcaoSelecionada(opcao)

    setTipoConfirmacao('excluir')

  }


  async function confirmarExclusao() {

    if (!opcaoSelecionada) {
      return
    }


    try {

      setSalvando(true)


      const resposta =
        await fetch(
          `http://localhost:3001/api/opcoes-registro/${opcaoSelecionada.id_opcao}`,
          {
            method: 'DELETE',
          }
        )


      const dados =
        await resposta.json()


      if (!resposta.ok) {

        mostrarMensagem(
          dados.mensagem ||
          'Não foi possível excluir a opção.',
          'erro'
        )

        setTipoConfirmacao(null)

        setOpcaoSelecionada(null)

        return

      }


      setOpcoes(
        opcoesAtuais =>
          opcoesAtuais.filter(
            opcao =>
              opcao.id_opcao !==
              opcaoSelecionada.id_opcao
          )
      )


      setTipoConfirmacao(null)

      setOpcaoSelecionada(null)


      mostrarMensagem(
        'Opção excluída com sucesso!',
        'sucesso'
      )

    } catch (erro) {

      console.error(
        'ERRO AO EXCLUIR OPÇÃO:',
        erro
      )

      mostrarMensagem(
        'Não foi possível conectar ao servidor.',
        'erro'
      )

      setTipoConfirmacao(null)

      setOpcaoSelecionada(null)

    } finally {

      setSalvando(false)

    }

  }


  /* =====================================
     CANCELAR CONFIRMAÇÃO
  ===================================== */

  function cancelarConfirmacao() {

    if (salvando) {
      return
    }

    setTipoConfirmacao(null)

    setOpcaoSelecionada(null)

  }


  /* =====================================
     RENDER
  ===================================== */

  return (

    <section className="opcoes-registro-page">

      {/* =====================================
          CABEÇALHO
      ===================================== */}

      <header className="opcoes-registro-header">

        <div>

          <h1>
            Opções de registro
          </h1>

          <p>
            Gerencie as dificuldades e melhorias
            utilizadas nos registros dos alunos.
          </p>

        </div>


        {!mostrarFormulario && (

          <button
            type="button"
            className="nova-opcao-button"
            onClick={abrirFormulario}
          >

            <span>
              +
            </span>

            Nova opção

          </button>

        )}

      </header>


      {/* =====================================
          MENSAGEM
      ===================================== */}

      {mensagem && (

        <div
          className={`opcao-mensagem ${tipoMensagem}`}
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
          FORMULÁRIO
      ===================================== */}

      {mostrarFormulario && (

        <form
          className="opcao-form"
          onSubmit={tentarSalvar}
        >

          <h3>

            {opcaoEditando
              ? 'Editar opção'
              : 'Nova opção'}

          </h3>


          {/* TIPO */}

          <div className="opcao-form-group">

            <label>
              Tipo
            </label>

            <div className="tipo-opcao">

              <button
                type="button"
                className={
                  tipo === 'dificuldade'
                    ? 'tipo-opcao-ativo'
                    : ''
                }
                onClick={() =>
                  setTipo('dificuldade')
                }
                disabled={salvando}
              >
                Dificuldade
              </button>


              <button
                type="button"
                className={
                  tipo === 'melhoria'
                    ? 'tipo-opcao-ativo'
                    : ''
                }
                onClick={() =>
                  setTipo('melhoria')
                }
                disabled={salvando}
              >
                Melhoria
              </button>

            </div>

          </div>


          {/* CATEGORIA */}

          <div className="opcao-form-group">

            <label htmlFor="categoria-opcao">
              Categoria
            </label>

            <select
              id="categoria-opcao"
              value={categoriaId}
              onChange={evento =>
                setCategoriaId(
                  evento.target.value
                )
              }
              disabled={salvando}
            >

              <option value="">
                Selecione uma categoria
              </option>

              {categorias.map(categoria => (

                <option
                  key={categoria.id_categoria}
                  value={categoria.id_categoria}
                >
                  {categoria.nome}
                </option>

              ))}

            </select>

          </div>


          {/* TEXTO */}

          <div className="opcao-form-group">

            <label htmlFor="texto-opcao">
              Texto da opção
            </label>

            <input
              id="texto-opcao"
              type="text"
              value={texto}
              onChange={evento =>
                setTexto(
                  evento.target.value
                )
              }
              placeholder={
                tipo === 'dificuldade'
                  ? 'Ex.: Dificuldade para iniciar interações'
                  : 'Ex.: Consegue iniciar interações com apoio'
              }
              maxLength={255}
              autoFocus
              disabled={salvando}
            />

            <small>
              {texto.length}/255 caracteres
            </small>

          </div>


          {/* AÇÕES */}

          <div className="opcao-form-acoes">

            <button
              type="button"
              className="cancelar-opcao-button"
              onClick={fecharFormulario}
              disabled={salvando}
            >
              Cancelar
            </button>


            <button
              type="submit"
              className="salvar-opcao-button"
              disabled={salvando}
            >

              {opcaoEditando
                ? 'Salvar alterações'
                : 'Salvar opção'}

            </button>

          </div>

        </form>

      )}


      {/* =====================================
          LISTA
      ===================================== */}

      {!mostrarFormulario && (

        <div className="opcoes-registro-lista">

          {carregando ? (

            <div className="opcoes-vazia">

              <p>
                Carregando opções...
              </p>

            </div>

          ) : opcoes.length === 0 ? (

            <div className="opcoes-vazia">

              <h3>
                Nenhuma opção cadastrada
              </h3>

              <p>
                Clique em "+ Nova opção" para
                adicionar uma dificuldade ou melhoria.
              </p>

            </div>

          ) : (

            <div className="opcoes-grid">

              {opcoes.map(opcao => (

                <div
                  key={opcao.id_opcao}
                  className={
                    `opcao-card ${
                      !opcao.ativo
                        ? 'opcao-inativa'
                        : ''
                    }`
                  }
                >

                  <div className="opcao-card-topo">

                    <span
                      className={
                        `opcao-tipo ${opcao.tipo}`
                      }
                    >

                      {opcao.tipo === 'dificuldade'
                        ? 'Dificuldade'
                        : 'Melhoria'}

                    </span>


                    <span
                      className={
                        opcao.ativo
                          ? 'opcao-status ativo'
                          : 'opcao-status inativo'
                      }
                    >

                      {opcao.ativo
                        ? 'Ativa'
                        : 'Inativa'}

                    </span>

                  </div>


                  <h3>
                    {opcao.texto}
                  </h3>


                  <p className="opcao-categoria">

                    Categoria:{' '}

                    <strong>
                      {opcao.categoria_nome ||
                        categorias.find(
                          categoria =>
                            categoria.id_categoria ===
                            opcao.categoria_id
                        )?.nome ||
                        'Não encontrada'}
                    </strong>

                  </p>


                  <div className="opcao-acoes">

                    <button
                      type="button"
                      className="editar-opcao-button"
                      onClick={() =>
                        editarOpcao(opcao)
                      }
                      disabled={salvando}
                    >
                      Editar
                    </button>


                    <button
                      type="button"
                      className="status-opcao-button"
                      onClick={() =>
                        tentarAlterarStatus(opcao)
                      }
                      disabled={salvando}
                    >

                      {opcao.ativo
                        ? 'Desativar'
                        : 'Ativar'}

                    </button>


                    <button
                      type="button"
                      className="excluir-opcao-button"
                      onClick={() =>
                        tentarExcluir(opcao)
                      }
                      disabled={salvando}
                    >
                      Excluir
                    </button>

                  </div>

                </div>

              ))}

            </div>

          )}

        </div>

      )}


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
            <div className={`modal-confirmacao-icone ${
              tipoConfirmacao === 'excluir'
                ? 'perigo'
                : tipoConfirmacao === 'status' || tipoConfirmacao === 'editar'
                  ? 'aviso'
                  : 'primario'
            }`}>
              {tipoConfirmacao === 'excluir'
                ? '!'
                : tipoConfirmacao === 'editar' || tipoConfirmacao === 'status'
                  ? '✏'
                  : '✓'}
            </div>

            <h3>
              {tipoConfirmacao === 'criar' &&
                'Criar opção?'}

              {tipoConfirmacao === 'editar' &&
                'Salvar alterações?'}

              {tipoConfirmacao === 'status' &&
                (
                  opcaoSelecionada?.ativo
                    ? 'Desativar opção?'
                    : 'Ativar opção?'
                )}

              {tipoConfirmacao === 'excluir' &&
                'Excluir opção?'}
            </h3>

            <p>
              {tipoConfirmacao === 'criar' &&
                'Deseja realmente cadastrar esta nova opção de registro?'}

              {tipoConfirmacao === 'editar' &&
                'Deseja realmente salvar as alterações desta opção?'}

              {tipoConfirmacao === 'status' && (
                <>
                  Deseja realmente{' '}
                  {opcaoSelecionada?.ativo
                    ? 'desativar'
                    : 'ativar'}
                  {' '}a opção{' '}
                  <strong>
                    "{opcaoSelecionada?.texto}"
                  </strong>
                  ?
                </>
              )}

              {tipoConfirmacao === 'excluir' && (
                <>
                  Deseja realmente excluir a opção{' '}
                  <strong>
                    "{opcaoSelecionada?.texto}"
                  </strong>
                  ?
                  <br />
                  Essa ação não poderá ser desfeita.
                </>
              )}
            </p>

            <div className="modal-confirmacao-botoes">
              <button
                type="button"
                className="modal-confirmacao-cancelar"
                onClick={cancelarConfirmacao}
                disabled={salvando}
              >
                Cancelar
              </button>

              <button
                type="button"
                className={`modal-confirmacao-confirmar ${
                  tipoConfirmacao === 'excluir'
                    ? ''
                    : 'primario'
                }`}
                onClick={
                  tipoConfirmacao === 'excluir'
                    ? confirmarExclusao
                    : tipoConfirmacao === 'status'
                      ? confirmarAlteracaoStatus
                      : confirmarSalvamento
                }
                disabled={salvando}
              >
                {salvando
                  ? 'Aguarde...'
                  : tipoConfirmacao === 'excluir'
                    ? 'Sim, excluir'
                    : tipoConfirmacao === 'status'
                      ? 'Sim, alterar'
                      : tipoConfirmacao === 'criar'
                        ? 'Sim, criar'
                        : 'Sim, salvar'}
              </button>
            </div>
          </div>
        </div>

      )}

    </section>

  )
}

export default OpcoesRegistro
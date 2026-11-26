import { useEffect, useState } from 'react'
import './Categorias.css'

interface Categoria {
  id_categoria: number
  nome: string
  descricao: string | null
}

type TipoConfirmacao =
  | 'criar'
  | 'editar'
  | 'excluir'
  | null

function Categorias() {
  const [categorias, setCategorias] = useState<Categoria[]>([])

  const [mostrarFormulario, setMostrarFormulario] =
    useState(false)

  const [categoriaEditando, setCategoriaEditando] =
    useState<Categoria | null>(null)

  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')

  const [mensagem, setMensagem] = useState('')

  const [tipoMensagem, setTipoMensagem] =
    useState<'sucesso' | 'erro' | ''>('')

  const [salvando, setSalvando] =
    useState(false)

  const [carregando, setCarregando] =
    useState(true)

  const [tipoConfirmacao, setTipoConfirmacao] =
    useState<TipoConfirmacao>(null)

  const [categoriaParaExcluir, setCategoriaParaExcluir] =
    useState<Categoria | null>(null)


  /* =====================================
     CARREGAR CATEGORIAS
  ===================================== */

  useEffect(() => {
    carregarCategorias()
  }, [])


  async function carregarCategorias() {
    try {
      setCarregando(true)

      const resposta = await fetch(
        'http://localhost:3001/api/categorias'
      )

      const dados = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ||
          'Não foi possível carregar as categorias.'
        )
      }

      setCategorias(dados.categorias || [])

    } catch (erro) {

      console.error(
        'ERRO AO CARREGAR CATEGORIAS:',
        erro
      )

      mostrarMensagem(
        'Não foi possível carregar as categorias.',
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
     ABRIR FORMULÁRIO
  ===================================== */

  function abrirFormulario() {

    setCategoriaEditando(null)

    setNome('')
    setDescricao('')

    setMensagem('')
    setTipoMensagem('')

    setMostrarFormulario(true)
  }


  /* =====================================
     EDITAR
  ===================================== */

  function editarCategoria(
    categoria: Categoria
  ) {

    setCategoriaEditando(categoria)

    setNome(categoria.nome)

    setDescricao(
      categoria.descricao || ''
    )

    setMensagem('')
    setTipoMensagem('')

    setMostrarFormulario(true)
  }


  /* =====================================
     FECHAR FORMULÁRIO
  ===================================== */

  function fecharFormulario() {

    if (salvando) return

    setMostrarFormulario(false)

    setCategoriaEditando(null)

    setNome('')
    setDescricao('')

    setMensagem('')
    setTipoMensagem('')
  }


  /* =====================================
     TENTAR SALVAR
  ===================================== */

  function tentarSalvar(
    evento: React.FormEvent
  ) {

    evento.preventDefault()

    setMensagem('')
    setTipoMensagem('')

    if (!nome.trim()) {

      mostrarMensagem(
        'Informe o nome da categoria.',
        'erro'
      )

      return
    }

    if (categoriaEditando) {

      setTipoConfirmacao('editar')

    } else {

      setTipoConfirmacao('criar')

    }
  }


  /* =====================================
     CONFIRMAR SALVAMENTO
  ===================================== */

  async function confirmarSalvamento() {

    const estaEditando =
      categoriaEditando !== null

    try {

      setSalvando(true)

      const metodo =
        estaEditando ? 'PUT' : 'POST'

      const url =
        estaEditando
          ? `http://localhost:3001/api/categorias/${categoriaEditando.id_categoria}`
          : 'http://localhost:3001/api/categorias'


      const resposta = await fetch(
        url,
        {
          method: metodo,

          headers: {
            'Content-Type': 'application/json'
          },

          body: JSON.stringify({
            nome: nome.trim(),
            descricao: descricao.trim() || null
          })
        }
      )


      const dados = await resposta.json()


      if (!resposta.ok) {

        mostrarMensagem(
          dados.mensagem ||
          'Não foi possível salvar a categoria.',
          'erro'
        )

        setTipoConfirmacao(null)

        return
      }


      await carregarCategorias()


      setTipoConfirmacao(null)

      setMostrarFormulario(false)

      setNome('')
      setDescricao('')

      setCategoriaEditando(null)


      mostrarMensagem(
        estaEditando
          ? 'Categoria atualizada com sucesso!'
          : 'Categoria criada com sucesso!',
        'sucesso'
      )

    } catch (erro) {

      console.error(
        'ERRO AO SALVAR CATEGORIA:',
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
     TENTAR EXCLUIR
  ===================================== */

  function tentarExcluir(
    categoria: Categoria
  ) {

    setCategoriaParaExcluir(categoria)

    setTipoConfirmacao('excluir')
  }


  /* =====================================
     CONFIRMAR EXCLUSÃO
  ===================================== */

  async function confirmarExclusao() {

    if (!categoriaParaExcluir) return

    try {

      setSalvando(true)

      const resposta = await fetch(
        `http://localhost:3001/api/categorias/${categoriaParaExcluir.id_categoria}`,
        {
          method: 'DELETE'
        }
      )


      const dados = await resposta.json()


      if (!resposta.ok) {

        mostrarMensagem(
          dados.mensagem ||
          'Não foi possível excluir a categoria.',
          'erro'
        )

        setTipoConfirmacao(null)

        setCategoriaParaExcluir(null)

        return
      }


      setCategorias(
        categoriasAtuais =>
          categoriasAtuais.filter(
            categoria =>
              categoria.id_categoria !==
              categoriaParaExcluir.id_categoria
          )
      )


      setTipoConfirmacao(null)

      setCategoriaParaExcluir(null)


      mostrarMensagem(
        'Categoria excluída com sucesso!',
        'sucesso'
      )

    } catch (erro) {

      console.error(
        'ERRO AO EXCLUIR CATEGORIA:',
        erro
      )

      mostrarMensagem(
        'Não foi possível conectar ao servidor.',
        'erro'
      )

      setTipoConfirmacao(null)

      setCategoriaParaExcluir(null)

    } finally {

      setSalvando(false)

    }
  }


  /* =====================================
     CANCELAR CONFIRMAÇÃO
  ===================================== */

  function cancelarConfirmacao() {

    if (salvando) return

    setTipoConfirmacao(null)

    setCategoriaParaExcluir(null)
  }


  return (

    <section className="categorias-page">


      {/* =====================================
          CABEÇALHO DA PÁGINA
      ===================================== */}

      <header className="categorias-header">

        <div className="categorias-titulo-area">

          <h1>Categorias</h1>

          <p>
            Gerencie as categorias utilizadas nos
            materiais de apoio.
          </p>

        </div>


        {!mostrarFormulario && (

          <button
            type="button"
            className="nova-categoria-button"
            onClick={abrirFormulario}
          >

            <span>+</span>

            Nova categoria

          </button>

        )}

      </header>


      {/* =====================================
          MENSAGEM
      ===================================== */}

      {mensagem && (

        <div
          className={`categoria-mensagem ${tipoMensagem}`}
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
          className="categoria-form"
          onSubmit={tentarSalvar}
        >

          <h3>
            {categoriaEditando
              ? 'Editar categoria'
              : 'Nova categoria'}
          </h3>


          {/* NOME */}

          <div className="categoria-form-group">

            <label htmlFor="nome-categoria">
              Nome da categoria
            </label>


            <input
              id="nome-categoria"
              type="text"
              value={nome}
              onChange={evento =>
                setNome(evento.target.value)
              }
              placeholder="Digite o nome da categoria"
              maxLength={100}
              autoFocus
              disabled={salvando}
            />

          </div>


          {/* DESCRIÇÃO */}

          <div className="categoria-form-group">

            <label htmlFor="descricao-categoria">
              <span>Descrição</span>
              <span className="campo-opcional">
                (opcional)
              </span>
            </label>


            <textarea
              id="descricao-categoria"
              value={descricao}
              onChange={evento =>
                setDescricao(evento.target.value)
              }
              placeholder="Descreva brevemente o que esta categoria representa."
              maxLength={255}
              rows={4}
              disabled={salvando}
            />

            <small>
              {descricao.length}/255 caracteres
            </small>

          </div>


          {/* AÇÕES */}

          <div className="categoria-form-acoes">

            <button
              type="button"
              className="cancelar-categoria-button"
              onClick={fecharFormulario}
              disabled={salvando}
            >
              Cancelar
            </button>


            <button
              type="submit"
              className="salvar-categoria-button"
              disabled={salvando}
            >

              {categoriaEditando
                ? 'Salvar alterações'
                : 'Salvar categoria'}

            </button>

          </div>

        </form>

      )}


      {/* =====================================
          LISTA DE CATEGORIAS
      ===================================== */}

      {!mostrarFormulario && (

        <div className="categorias-lista">

          {carregando ? (

            <div className="categorias-vazia">

              <p>
                Carregando categorias...
              </p>

            </div>

          ) : categorias.length === 0 ? (

            <div className="categorias-vazia">

              <h3>
                Nenhuma categoria cadastrada
              </h3>

              <p>
                Clique em "+ Nova categoria"
                para adicionar uma.
              </p>

            </div>

          ) : (

            <div className="categorias-grid">

              {categorias.map(categoria => (

                <div
                  key={categoria.id_categoria}
                  className="categoria-card"
                >

                  <div className="categoria-card-conteudo">

                    <span className="categoria-card-label">
                      Categoria
                    </span>

                    <h3>
                      {categoria.nome}
                    </h3>


                    {categoria.descricao && (

                      <p className="categoria-card-descricao">
                        {categoria.descricao}
                      </p>

                    )}

                  </div>


                  <div className="categoria-acoes">

                    <button
                      type="button"
                      className="editar-categoria-button"
                      onClick={() =>
                        editarCategoria(categoria)
                      }
                    >
                      Editar
                    </button>


                    <button
                      type="button"
                      className="excluir-categoria-button"
                      onClick={() =>
                        tentarExcluir(categoria)
                      }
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
                : tipoConfirmacao === 'editar'
                  ? 'aviso'
                  : 'primario'
            }`}>
              {tipoConfirmacao === 'excluir'
                ? '!'
                : tipoConfirmacao === 'editar'
                  ? '✏'
                  : '✓'}
            </div>

            <h3>
              {tipoConfirmacao === 'criar' &&
                'Criar categoria?'}

              {tipoConfirmacao === 'editar' &&
                'Salvar alterações?'}

              {tipoConfirmacao === 'excluir' &&
                'Excluir categoria?'}
            </h3>

            <p>
              {tipoConfirmacao === 'criar' &&
                'Deseja realmente cadastrar esta nova categoria no sistema?'}

              {tipoConfirmacao === 'editar' &&
                'Deseja realmente salvar as alterações feitas nesta categoria?'}

              {tipoConfirmacao === 'excluir' && (
                <>
                  Deseja realmente excluir a categoria{' '}
                  <strong>
                    "{categoriaParaExcluir?.nome}"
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
                    : confirmarSalvamento
                }
                disabled={salvando}
              >
                {salvando
                  ? 'Aguarde...'
                  : tipoConfirmacao === 'excluir'
                    ? 'Sim, excluir'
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

export default Categorias
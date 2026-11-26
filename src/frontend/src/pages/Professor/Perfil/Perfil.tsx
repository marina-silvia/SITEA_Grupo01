import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import './Perfil.css'

interface Usuario {
  id_usuario: number
  nome: string
  email: string
  perfil: string
  id_perfil?: number
  foto_perfil?: string | null
}

interface PerfilProps {
  usuario: Usuario
  onAtualizarUsuario: (dados: Partial<Usuario>) => void
}

const API_URL = 'http://localhost:3001'

function Perfil({ usuario, onAtualizarUsuario }: PerfilProps) {
  const [nome, setNome] = useState(usuario.nome || '')
  const [email, setEmail] = useState(usuario.email || '')
  const [fotoAtual, setFotoAtual] = useState<string | null>(
    usuario.foto_perfil || null
  )
  const [novaFoto, setNovaFoto] = useState<File | null>(null)
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [confirmandoSalvamento, setConfirmandoSalvamento] = useState(false)
  const [mensagem, setMensagem] = useState('')
  const [tipoMensagem, setTipoMensagem] = useState<'sucesso' | 'erro'>('sucesso')

  useEffect(() => {
    let ativo = true

    async function carregarPerfil() {
      setCarregando(true)
      setMensagem('')

      try {
        const resposta = await fetch(
          `${API_URL}/api/professores/${usuario.id_usuario}/perfil`
        )

        const dados = await resposta.json()

        if (!resposta.ok) {
          throw new Error(dados.mensagem || 'Não foi possível carregar seu perfil.')
        }

        if (!ativo) return

        const perfil = dados.usuario

        setNome(perfil.nome || '')
        setEmail(perfil.email || '')
        setFotoAtual(perfil.foto_perfil || null)
      } catch (erro) {
        if (!ativo) return

        setTipoMensagem('erro')
        setMensagem(
          erro instanceof Error
            ? erro.message
            : 'Erro ao carregar os dados do perfil.'
        )
      } finally {
        if (ativo) setCarregando(false)
      }
    }

    carregarPerfil()

    return () => {
      ativo = false
    }
  }, [usuario.id_usuario])

  const fotoUrl = fotoAtual
    ? fotoAtual.startsWith('http')
      ? fotoAtual
      : `${API_URL}${fotoAtual}`
    : ''

const [previaTemporaria, setPreviaTemporaria] = useState('')

useEffect(() => {
  if (!novaFoto) {
    setPreviaTemporaria('')
    return
  }

  const url = URL.createObjectURL(novaFoto)
  setPreviaTemporaria(url)

  return () => {
    URL.revokeObjectURL(url)
  }
}, [novaFoto])

const previaFoto = previaTemporaria || fotoUrl

  function selecionarFoto(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0]

    if (!arquivo) return

    const tiposPermitidos = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ]

    if (!tiposPermitidos.includes(arquivo.type)) {
      setTipoMensagem('erro')
      setMensagem('Escolha uma imagem JPG, PNG ou WEBP.')
      evento.target.value = ''
      return
    }

    if (arquivo.size > 5 * 1024 * 1024) {
      setTipoMensagem('erro')
      setMensagem('A imagem deve ter no máximo 5 MB.')
      evento.target.value = ''
      return
    }

    setNovaFoto(arquivo)
    setMensagem('')
  }

  function salvarPerfil(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setMensagem('')

    const nomeLimpo = nome.trim()
    const emailLimpo = email.trim()

    if (!nomeLimpo || !emailLimpo) {
      setTipoMensagem('erro')
      setMensagem('Preencha seu nome e e-mail.')
      return
    }

    if (nomeLimpo.length > 100 || emailLimpo.length > 100) {
      setTipoMensagem('erro')
      setMensagem('Nome e e-mail devem ter no máximo 100 caracteres.')
      return
    }

    if (novaSenha || senhaAtual || confirmarSenha) {
      if (!senhaAtual) {
        setTipoMensagem('erro')
        setMensagem('Informe sua senha atual para alterá-la.')
        return
      }

      if (novaSenha.length < 8) {
        setTipoMensagem('erro')
        setMensagem('A nova senha deve ter pelo menos 8 caracteres.')
        return
      }

      if (novaSenha !== confirmarSenha) {
        setTipoMensagem('erro')
        setMensagem('A confirmação da nova senha não corresponde.')
        return
      }
    }

    setConfirmandoSalvamento(true)
  }

  async function executarSalvarPerfil() {
    const nomeLimpo = nome.trim()
    const emailLimpo = email.trim()

    const formulario = new FormData()

    formulario.append('nome', nomeLimpo)
    formulario.append('email', emailLimpo)

    if (senhaAtual) formulario.append('senhaAtual', senhaAtual)
    if (novaSenha) formulario.append('novaSenha', novaSenha)
    if (novaFoto) formulario.append('foto_perfil', novaFoto)

    setSalvando(true)

    try {
      const resposta = await fetch(
        `${API_URL}/api/professores/${usuario.id_usuario}/perfil`,
        {
          method: 'PUT',
          body: formulario,
        }
      )

      const dados = await resposta.json()

      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível atualizar seu perfil.')
      }

      const perfilAtualizado = dados.usuario

      setNome(perfilAtualizado.nome || nomeLimpo)
      setEmail(perfilAtualizado.email || emailLimpo)
      setFotoAtual(perfilAtualizado.foto_perfil || null)
      setNovaFoto(null)
      setSenhaAtual('')
      setNovaSenha('')
      setConfirmarSenha('')

      onAtualizarUsuario({
        nome: perfilAtualizado.nome || nomeLimpo,
        email: perfilAtualizado.email || emailLimpo,
        foto_perfil: perfilAtualizado.foto_perfil ?? null,
      })

      setConfirmandoSalvamento(false)
      setTipoMensagem('sucesso')
      setMensagem(dados.mensagem || 'Perfil atualizado com sucesso!')
    } catch (erro) {
      setTipoMensagem('erro')
      setMensagem(
        erro instanceof Error
          ? erro.message
          : 'Ocorreu um erro ao salvar seu perfil.'
      )
    } finally {
      setSalvando(false)
    }
  }

  if (carregando) {
    return (
      <section className="perfil-page">
        <div className="perfil-card perfil-carregando">
          Carregando seus dados...
        </div>
      </section>
    )
  }

  return (
    <section className="perfil-page">
      <div className="perfil-heading">
        <div>
          <span className="perfil-eyebrow">CONTA</span>
          <h2>Meu perfil</h2>
          <p>Consulte e atualize suas informações pessoais.</p>
        </div>
      </div>

      <form className="perfil-card" onSubmit={salvarPerfil}>
        <div className="perfil-foto-area">
          <div className="perfil-foto">
            {previaFoto ? (
              <img src={previaFoto} alt="Prévia da foto de perfil" />
            ) : (
              <span>{nome.trim().charAt(0).toUpperCase() || 'P'}</span>
            )}
          </div>

          <div className="perfil-foto-info">
            <h3>Foto de perfil</h3>
            <p>JPG, PNG ou WEBP. Tamanho máximo de 5 MB.</p>

            <label className="perfil-upload-button">
              Escolher imagem
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={selecionarFoto}
              />
            </label>

            {novaFoto && (
              <button
                type="button"
                className="perfil-remover-foto"
                onClick={() => setNovaFoto(null)}
              >
                Cancelar nova imagem
              </button>
            )}
          </div>
        </div>

        <div className="perfil-separador" />

        <div className="perfil-secao-titulo">
          <h3>Informações pessoais</h3>
          <p>Os dados abaixo identificam sua conta no SITEA.</p>
        </div>

        <div className="perfil-campos">
          <div className="perfil-campo">
            <label htmlFor="perfil-nome">Nome completo</label>
            <input
              id="perfil-nome"
              type="text"
              value={nome}
              onChange={(evento) => setNome(evento.target.value)}
              maxLength={100}
              autoComplete="name"
              required
            />
          </div>

          <div className="perfil-campo">
            <label htmlFor="perfil-email">E-mail</label>
            <input
              id="perfil-email"
              type="email"
              value={email}
              onChange={(evento) => setEmail(evento.target.value)}
              maxLength={100}
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div className="perfil-separador" />

        <div className="perfil-secao-titulo">
          <h3>Alterar senha</h3>
          <p>Deixe os campos vazios se não quiser trocar sua senha.</p>
        </div>

        <div className="perfil-campos">
          <div className="perfil-campo">
            <label htmlFor="perfil-senha-atual">Senha atual</label>
            <input
              id="perfil-senha-atual"
              type="password"
              value={senhaAtual}
              onChange={(evento) => setSenhaAtual(evento.target.value)}
              autoComplete="current-password"
            />
          </div>

          <div className="perfil-campo">
            <label htmlFor="perfil-nova-senha">Nova senha</label>
            <input
              id="perfil-nova-senha"
              type="password"
              value={novaSenha}
              onChange={(evento) => setNovaSenha(evento.target.value)}
              minLength={8}
              autoComplete="new-password"
            />
          </div>

          <div className="perfil-campo perfil-campo-largo">
            <label htmlFor="perfil-confirmar-senha">Confirmar nova senha</label>
            <input
              id="perfil-confirmar-senha"
              type="password"
              value={confirmarSenha}
              onChange={(evento) => setConfirmarSenha(evento.target.value)}
              autoComplete="new-password"
            />
          </div>
        </div>

        {mensagem && (
          <div
            className={`perfil-mensagem ${tipoMensagem}`}
            role="status"
            aria-live="polite"
          >
            {mensagem}
          </div>
        )}

        <div className="perfil-acoes">
          <button
            type="submit"
            className="perfil-salvar"
            disabled={salvando}
          >
            {salvando ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </div>
      </form>

      {/* MODAL DE CONFIRMAÇÃO DE EDIÇÃO DE PERFIL */}
      {confirmandoSalvamento && (
        <div
          className="modal-confirmacao-overlay"
          onClick={() => !salvando && setConfirmandoSalvamento(false)}
        >
          <div
            className="modal-confirmacao-caixa"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-confirmacao-icone aviso">✏</div>
            <h3>Confirmar alterações no perfil?</h3>
            <p>
              Deseja salvar as novas informações do seu perfil? Se alterou a senha, precisará usá-la no próximo login.
            </p>
            <div className="modal-confirmacao-botoes">
              <button
                type="button"
                className="modal-confirmacao-cancelar"
                onClick={() => setConfirmandoSalvamento(false)}
                disabled={salvando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="modal-confirmacao-confirmar primario"
                onClick={() => void executarSalvarPerfil()}
                disabled={salvando}
              >
                {salvando ? 'Salvando...' : 'Sim, salvar alterações'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default Perfil
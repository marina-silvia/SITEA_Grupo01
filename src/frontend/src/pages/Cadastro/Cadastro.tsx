import { useEffect, useState } from 'react'

import './Cadastro.css'

import logo1 from '../../../logos-sitea/icon-1.png'
import logo2 from '../../../logos-sitea/icon-2.png'
import logo3 from '../../../logos-sitea/icon-3.png'
import logo4 from '../../../logos-sitea/icon-5.png'

interface Usuario {
  id_usuario: number
  nome: string
  email: string
  perfil: string
  id_perfil?: number
  foto_perfil?: string | null
}

interface CadastroProps {
  onIrParaLogin: () => void
  onVoltarParaApresentacao: () => void
  onCadastroSucesso: (usuario: Usuario) => void
}

function Cadastro({
  onIrParaLogin,
  onVoltarParaApresentacao,
  onCadastroSucesso,
}: CadastroProps) {

  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] =
    useState('')

  const [mostrarSenha, setMostrarSenha] =
    useState(false)

  const [
    mostrarConfirmarSenha,
    setMostrarConfirmarSenha
  ] = useState(false)

  const [mensagem, setMensagem] =
    useState('')

  const [erro, setErro] =
    useState(false)

  const [carregando, setCarregando] =
    useState(false)

  const logos = [
    logo1,
    logo2,
    logo3,
    logo4,
  ]

  const [logoAtual, setLogoAtual] =
    useState(0)

  // =========================
  // ANIMAÇÃO DA LOGO
  // =========================

  useEffect(() => {

    const intervalo = setInterval(() => {

      setLogoAtual((atual) =>
        (atual + 1) % logos.length
      )

    }, 1800)

    return () =>
      clearInterval(intervalo)

  }, [logos.length])

  // =========================
  // ANIMAÇÃO DO TEXTO
  // =========================

  const palavras = [
    'Observar.',
    'Entender.',
    'Incluir.',
  ]

  const [palavraAtual, setPalavraAtual] =
    useState(0)

  const [textoDigitado, setTextoDigitado] =
    useState('')

  const [apagando, setApagando] =
    useState(false)

  useEffect(() => {

    const palavra =
      palavras[palavraAtual]

    let velocidade =
      apagando
        ? 150
        : 220

    if (
      !apagando &&
      textoDigitado === palavra
    ) {

      velocidade = 3000

    }

    const temporizador =
      setTimeout(() => {

        if (!apagando) {

          const novoTexto =
            palavra.substring(
              0,
              textoDigitado.length + 1
            )

          setTextoDigitado(novoTexto)

          if (
            novoTexto.length ===
            palavra.length
          ) {

            setApagando(true)

          }

        } else {

          const novoTexto =
            palavra.substring(
              0,
              textoDigitado.length - 1
            )

          setTextoDigitado(novoTexto)

          if (
            textoDigitado.length === 1
          ) {

            setApagando(false)

            setPalavraAtual(
              (atual) =>
                (atual + 1) %
                palavras.length
            )

          }

        }

      }, velocidade)

    return () =>
      clearTimeout(temporizador)

  }, [
    textoDigitado,
    apagando,
    palavraAtual,
  ])

  // =========================
  // CADASTRO
  // =========================

  async function handleCadastro(
    event: React.FormEvent<HTMLFormElement>
  ) {

    event.preventDefault()

    setMensagem('')
    setErro(false)

    if (senha !== confirmarSenha) {

      setMensagem(
        'As senhas não coincidem.'
      )

      setErro(true)

      return
    }

    try {

      setCarregando(true)

      const resposta =
        await fetch(
          'http://localhost:3001/api/cadastro',
          {
            method: 'POST',

            headers: {
              'Content-Type':
                'application/json',
            },

            body: JSON.stringify({
              nome,
              email,
              senha,
              confirmarSenha,
            }),
          }
        )

      const dados =
        await resposta.json()

      if (!resposta.ok) {

        setMensagem(
          dados.mensagem ||
          'Não foi possível realizar o cadastro.'
        )

        setErro(true)

        return
      }

      const usuarioFinal = dados.usuario || dados
      const idUsuario = Number(
        usuarioFinal.id_usuario ??
        dados.id_usuario ??
        usuarioFinal.id ??
        dados.id ??
        0
      )

      onCadastroSucesso({
        id_usuario: idUsuario,
        nome: usuarioFinal.nome || nome,
        email: usuarioFinal.email || email,
        perfil: 'professor',
        id_perfil: Number(usuarioFinal.id_perfil || 1),
        foto_perfil: usuarioFinal.foto_perfil || null,
      })

    } catch (error) {

      console.error(error)

      setMensagem(
        'Não foi possível conectar ao servidor.'
      )

      setErro(true)

    } finally {

      setCarregando(false)

    }
  }

  // =========================
  // TELA
  // =========================

  return (
    <main className="cadastro-page">

      {/* FLOQUINHOS */}

      <div
        className="cadastro-particles"
        aria-hidden="true"
      >

        <span className="particle particle-1"></span>
        <span className="particle particle-2"></span>
        <span className="particle particle-3"></span>
        <span className="particle particle-4"></span>
        <span className="particle particle-5"></span>
        <span className="particle particle-6"></span>
        <span className="particle particle-7"></span>
        <span className="particle particle-8"></span>
        <span className="particle particle-9"></span>
        <span className="particle particle-10"></span>
        <span className="particle particle-11"></span>
        <span className="particle particle-12"></span>
        <span className="particle particle-13"></span>
        <span className="particle particle-14"></span>
        <span className="particle particle-15"></span>
        <span className="particle particle-16"></span>
        <span className="particle particle-17"></span>
        <span className="particle particle-18"></span>

      </div>

      <section className="cadastro-container">

        <div className="cadastro-image">

          <div className="image-placeholder">

            <div className="logo-animation">

              {logos.map((logo, index) => (

                <img
                  key={logo}
                  src={logo}
                  alt="Logo SITEA"
                  className={
                    index === logoAtual
                      ? 'sitea-logo active'
                      : 'sitea-logo'
                  }
                />

              ))}

            </div>

          </div>

          <div className="cadastro-slogan">

            <span className="typing-text">
              {textoDigitado}
            </span>

            <span
              className="typing-cursor"
              aria-hidden="true"
            >
              |
            </span>

          </div>

        </div>

        <div className="cadastro-content">

          {/* SETA PARA VOLTAR */}

          <button
            type="button"
            className="back-presentation-button"
            onClick={
              onVoltarParaApresentacao
            }
            aria-label="Voltar para a apresentação"
            title="Voltar para a apresentação"
          >
            ←
          </button>

          <div className="cadastro-header">

            <h1>
              Bem Vindo(a)!
            </h1>

            <p>
              Faça o cadastro para continuar
            </p>

          </div>

          <form
            className="cadastro-form"
            onSubmit={handleCadastro}
          >

            <div className="form-group">

              <label htmlFor="name">
                Nome
              </label>

              <input
                type="text"
                id="name"
                placeholder="Digite seu nome"
                value={nome}
                onChange={(event) =>
                  setNome(
                    event.target.value
                  )
                }
                required
              />

            </div>

            <div className="form-group">

              <label htmlFor="email">
                E-mail
              </label>

              <input
                type="email"
                id="email"
                placeholder="Digite seu e-mail"
                value={email}
                onChange={(event) =>
                  setEmail(
                    event.target.value
                  )
                }
                required
              />

            </div>

            <div className="form-group">

              <label htmlFor="password">
                Senha
              </label>

              <div className="password-container">

                <input
                  type={
                    mostrarSenha
                      ? 'text'
                      : 'password'
                  }
                  id="password"
                  placeholder="Digite sua senha"
                  value={senha}
                  onChange={(event) =>
                    setSenha(
                      event.target.value
                    )
                  }
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setMostrarSenha(
                      !mostrarSenha
                    )
                  }
                  aria-label={
                    mostrarSenha
                      ? 'Ocultar senha'
                      : 'Mostrar senha'
                  }
                >
                  {mostrarSenha
                    ? 'Ocultar'
                    : 'Mostrar'}
                </button>

              </div>

            </div>

            <div className="form-group">

              <label htmlFor="confirm-password">
                Confirmar senha
              </label>

              <div className="password-container">

                <input
                  type={
                    mostrarConfirmarSenha
                      ? 'text'
                      : 'password'
                  }
                  id="confirm-password"
                  placeholder="Repita a senha"
                  value={confirmarSenha}
                  onChange={(event) =>
                    setConfirmarSenha(
                      event.target.value
                    )
                  }
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setMostrarConfirmarSenha(
                      !mostrarConfirmarSenha
                    )
                  }
                  aria-label={
                    mostrarConfirmarSenha
                      ? 'Ocultar senha'
                      : 'Mostrar senha'
                  }
                >
                  {mostrarConfirmarSenha
                    ? 'Ocultar'
                    : 'Mostrar'}
                </button>

              </div>

            </div>

            {mensagem && (

              <p
                className={
                  erro
                    ? 'cadastro-message error'
                    : 'cadastro-message success'
                }
              >
                {mensagem}
              </p>

            )}

            <button
              className="cadastro-button"
              type="submit"
              disabled={carregando}
            >
              {carregando
                ? 'CADASTRANDO...'
                : 'CADASTRAR'}
            </button>

          </form>

          <div className="cadastro-links">

            <span>
              Já possui uma conta?
            </span>

            <button
              type="button"
              onClick={onIrParaLogin}
            >
              LOGIN
            </button>

          </div>

        </div>

      </section>

    </main>
  )
}

export default Cadastro
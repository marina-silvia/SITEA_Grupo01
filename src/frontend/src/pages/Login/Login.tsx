import { useEffect, useState } from 'react'
import './Login.css'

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

interface LoginProps {
  onIrParaCadastro: () => void
  onVoltarParaApresentacao: () => void
  onLoginSucesso: (usuario: Usuario) => void
}

function Login({
  onIrParaCadastro,
  onVoltarParaApresentacao,
  onLoginSucesso,
}: LoginProps) {

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')

  const [mostrarSenha, setMostrarSenha] =
    useState(false)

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
  // LOGIN
  // =========================

  async function handleLogin(
    event: React.FormEvent<HTMLFormElement>
  ) {

    event.preventDefault()

    console.log(
      'LOGIN: formulário enviado'
    )

    setMensagem('')
    setErro(false)

    if (
      !email.trim() ||
      !senha
    ) {

      setMensagem(
        'Preencha o e-mail e a senha.'
      )

      setErro(true)

      return
    }

    try {

      setCarregando(true)

      setMensagem('Entrando...')
      setErro(false)

      const resposta =
        await fetch(
          'http://localhost:3001/api/login',
          {
            method: 'POST',

            headers: {
              'Content-Type':
                'application/json',
            },

            body: JSON.stringify({
              email: email.trim(),
              senha,
            }),
          }
        )

      const textoResposta =
        await resposta.text()

      let dados: any = {}

      try {

        dados = textoResposta
          ? JSON.parse(textoResposta)
          : {}

      } catch {

        setMensagem(
          'O servidor retornou uma resposta inválida.'
        )

        setErro(true)

        return
      }

      if (!resposta.ok) {

        setMensagem(
          dados.mensagem ||
          'E-mail ou senha incorretos.'
        )

        setErro(true)

        return
      }

      if (!dados.usuario) {

        setMensagem(
          'O servidor não retornou os dados do usuário.'
        )

        setErro(true)

        return
      }

      setMensagem(
        'Login realizado com sucesso!'
      )

      setErro(false)

      onLoginSucesso({
        id_usuario:
          Number(dados.usuario?.id_usuario ?? dados?.id_usuario ?? dados.usuario?.id ?? 0),
        nome:
          dados.usuario.nome,
        email:
          dados.usuario.email,
        perfil:
          dados.usuario.perfil,
        id_perfil:
          Number(dados.usuario.id_perfil ?? 1),
        foto_perfil:
          dados.usuario.foto_perfil || null,
      })

    } catch (error) {

      console.error(
        'LOGIN: erro ao realizar login:',
        error
      )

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
    <main className="login-page">

      <div
        className="login-particles"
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

      <section className="login-container">

        <div className="login-image">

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

          <div className="login-slogan">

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

        <div className="login-content">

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

          <div className="login-header">

            <h1>
              Bem Vindo(a)!
            </h1>

            <p>
              Entre para continuar
            </p>

          </div>

          <form
            className="login-form"
            onSubmit={handleLogin}
          >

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

            <button
              type="button"
              className="forgot-password"
              onClick={() => {

                setMensagem(
                  'A recuperação de senha será disponibilizada em breve.'
                )

                setErro(false)

              }}
            >
              ESQUECI MINHA SENHA
            </button>

            {mensagem && (

              <p
                className={
                  erro
                    ? 'login-message error'
                    : 'login-message success'
                }
              >
                {mensagem}
              </p>

            )}

            <button
              className="login-button"
              type="submit"
              disabled={carregando}
            >
              {carregando
                ? 'ENTRANDO...'
                : 'ENTRAR'}
            </button>

          </form>

          <div className="login-links">

            <span>
              Ainda não possui uma conta?
            </span>

            <button
              type="button"
              onClick={
                onIrParaCadastro
              }
            >
              CADASTRE-SE
            </button>

          </div>

        </div>

      </section>

    </main>
  )
}

export default Login
import { useEffect, useState } from 'react'

import Apresentacao from './pages/Apresentacao/Apresentacao'
import Login from './pages/Login/Login'
import Cadastro from './pages/Cadastro/Cadastro'
import Professor from './pages/Professor/Professor'
import Administrador from './pages/Administrador/Administrador'

// =========================
// INTERFACE DO USUÁRIO
// =========================

interface Usuario {
  id_usuario: number
  nome: string
  email: string
  perfil: string
  id_perfil?: number
  foto_perfil?: string | null
}

// =========================
// TIPOS DE PÁGINA
// =========================

type Pagina =
  | 'apresentacao'
  | 'login'
  | 'cadastro'
  | 'professor'
  | 'administrador'

function App() {
  // =========================
  // RECUPERAR SESSÃO
  // =========================

  const usuarioSalvo = sessionStorage.getItem('usuario')
  const paginaSalva = sessionStorage.getItem('pagina')

  // =========================
  // USUÁRIO LOGADO
  // =========================

  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    if (!usuarioSalvo) {
      return null
    }

    try {
      const obj = JSON.parse(usuarioSalvo)
      if (!obj) return null
      return {
        ...obj,
        id_usuario: Number(obj.id_usuario ?? obj.id ?? 0),
      }
    } catch {
      sessionStorage.removeItem('usuario')
      return null
    }
  })

  // =========================
  // PÁGINA INICIAL
  // =========================

  const [pagina, setPagina] = useState<Pagina>(() => {
    if (usuarioSalvo) {
      try {
        const usuarioObjeto = JSON.parse(usuarioSalvo)

        const perfil = String(usuarioObjeto.perfil || '')
          .toLowerCase()
          .trim()

        if (perfil === 'professor') {
          return 'professor'
        }

        if (perfil === 'administrador') {
          return 'administrador'
        }
      } catch {
        sessionStorage.removeItem('usuario')
      }
    }

    if (paginaSalva === 'login') {
      return 'login'
    }

    if (paginaSalva === 'cadastro') {
      return 'cadastro'
    }

    return 'apresentacao'
  })

  // =========================
  // TEMA (CLARO / ESCURO)
  // =========================

  const [tema, setTema] = useState<'escuro' | 'claro'>(() => {
    const salvo = localStorage.getItem('sitea_tema')
    return salvo === 'claro' ? 'claro' : 'escuro'
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tema)
    localStorage.setItem('sitea_tema', tema)
  }, [tema])

  function alternarTema() {
    setTema((t) => (t === 'escuro' ? 'claro' : 'escuro'))
  }

  // =========================
  // MUDAR DE PÁGINA
  // =========================

  function mudarPagina(novaPagina: Pagina) {
    setPagina(novaPagina)

    sessionStorage.setItem('pagina', novaPagina)
  }

  // =========================
  // LOGIN / CADASTRO
  // =========================

  function entrar(usuarioLogado: Usuario) {
    const perfilNormalizado = String(usuarioLogado.perfil || '')
      .toLowerCase()
      .trim()

    const usuarioNormalizado: Usuario = {
      ...usuarioLogado,
      perfil: perfilNormalizado,
    }

    console.log('APP: usuário recebido:', usuarioNormalizado)

    setUsuario(usuarioNormalizado)

    sessionStorage.setItem(
      'usuario',
      JSON.stringify(usuarioNormalizado)
    )

    if (perfilNormalizado === 'professor') {
      sessionStorage.setItem('pagina', 'professor')
      setPagina('professor')
      return
    }

    if (perfilNormalizado === 'administrador') {
      sessionStorage.setItem('pagina', 'administrador')
      setPagina('administrador')
      return
    }

    console.error('Perfil desconhecido:', usuarioLogado.perfil)

    sessionStorage.removeItem('usuario')
    sessionStorage.setItem('pagina', 'login')

    setUsuario(null)
    setPagina('login')
  }

  // =========================
  // ATUALIZAR DADOS DO USUÁRIO
  // =========================

  function atualizarUsuario(dadosAtualizados: Partial<Usuario>) {
    setUsuario((usuarioAtual) => {
      if (!usuarioAtual) {
        return usuarioAtual
      }

      const usuarioAtualizado: Usuario = {
        ...usuarioAtual,
        ...dadosAtualizados,
      }

      sessionStorage.setItem(
        'usuario',
        JSON.stringify(usuarioAtualizado)
      )

      return usuarioAtualizado
    })
  }

  // =========================
  // LOGOUT
  // =========================

  function sair() {
    setUsuario(null)

    sessionStorage.removeItem('usuario')

    sessionStorage.setItem('pagina', 'apresentacao')

    setPagina('apresentacao')
  }

  // =========================
  // APRESENTAÇÃO
  // =========================

  if (pagina === 'apresentacao') {
    return (
      <Apresentacao
        onEntrar={() => {
          mudarPagina('login')
        }}
        onCadastrar={() => {
          mudarPagina('cadastro')
        }}
      />
    )
  }

  // =========================
  // PROTEÇÃO DO PROFESSOR
  // =========================

  if (pagina === 'professor') {
    if (!usuario) {
      sessionStorage.setItem('pagina', 'login')

      return (
        <Login
          onIrParaCadastro={() => {
            mudarPagina('cadastro')
          }}
          onVoltarParaApresentacao={() => {
            mudarPagina('apresentacao')
          }}
          onLoginSucesso={(usuarioLogado) => {
            entrar(usuarioLogado)
          }}
        />
      )
    }

    const perfil = String(usuario.perfil || '')
      .toLowerCase()
      .trim()

    if (perfil !== 'professor') {
      if (perfil === 'administrador') {
        sessionStorage.setItem('pagina', 'administrador')
        setPagina('administrador')
      } else {
        sessionStorage.removeItem('usuario')
        sessionStorage.setItem('pagina', 'login')

        setUsuario(null)
        setPagina('login')
      }

      return null
    }

    return (
      <Professor
        usuario={usuario}
        onLogout={sair}
        onAtualizarUsuario={atualizarUsuario}
        tema={tema}
        onAlternarTema={alternarTema}
      />
    )
  }

  // =========================
  // PROTEÇÃO DO ADMINISTRADOR
  // =========================

  if (pagina === 'administrador') {
    if (!usuario) {
      sessionStorage.setItem('pagina', 'login')

      return (
        <Login
          onIrParaCadastro={() => {
            mudarPagina('cadastro')
          }}
          onVoltarParaApresentacao={() => {
            mudarPagina('apresentacao')
          }}
          onLoginSucesso={(usuarioLogado) => {
            entrar(usuarioLogado)
          }}
        />
      )
    }

    const perfil = String(usuario.perfil || '')
      .toLowerCase()
      .trim()

    if (perfil !== 'administrador') {
      if (perfil === 'professor') {
        sessionStorage.setItem('pagina', 'professor')
        setPagina('professor')
      } else {
        sessionStorage.removeItem('usuario')
        sessionStorage.setItem('pagina', 'login')

        setUsuario(null)
        setPagina('login')
      }

      return null
    }

    return (
      <Administrador
        usuario={usuario}
        onLogout={sair}
        tema={tema}
        onAlternarTema={alternarTema}
      />
    )
  }

  // =========================
  // CADASTRO
  // =========================

  if (pagina === 'cadastro') {
    return (
      <Cadastro
        onIrParaLogin={() => {
          mudarPagina('login')
        }}
        onVoltarParaApresentacao={() => {
          mudarPagina('apresentacao')
        }}
        onCadastroSucesso={(novoUsuario) => {
          entrar(novoUsuario)
        }}
      />
    )
  }

  // =========================
  // LOGIN
  // =========================

  return (
    <Login
      onIrParaCadastro={() => {
        mudarPagina('cadastro')
      }}
      onVoltarParaApresentacao={() => {
        mudarPagina('apresentacao')
      }}
      onLoginSucesso={(usuarioLogado) => {
        entrar(usuarioLogado)
      }}
    />
  )
}

export default App
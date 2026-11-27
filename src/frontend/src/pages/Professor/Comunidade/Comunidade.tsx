import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  BookOpen,
  Flag,
  Heart,
  MessageCircle,
  Plus,
  Send,
  Trash2,
  X,
  ArrowUpRight,
  Search,
} from 'lucide-react'
import './Comunidade.css'

const API = 'http://localhost:3001'

interface Usuario {
  id_usuario: number
  nome: string
  email: string
  perfil: string
  foto_perfil?: string | null
}

interface CategoriaMaterial {
  id_categoria: number
  nome: string
}

interface MaterialDisponivel {
  id_conteudo: number
  titulo: string
  status: string
  arquivo_url?: string | null
  categorias?: CategoriaMaterial[]
}

interface Comentario {
  id_comentario: number
  publicacao_id: number
  professor_id: number
  autor_nome: string
  autor_foto?: string | null
  texto: string
  criado_em: string
}

interface MaterialCompartilhado {
  id_conteudo: number
  titulo: string
  arquivo_url?: string | null
  categorias?: CategoriaMaterial[]
}

interface Publicacao {
  id_publicacao: number
  professor_id: number
  autor_nome: string
  autor_foto?: string | null
  texto: string
  conteudo_id: number | null
  material: MaterialCompartilhado | null
  criado_em: string
  total_curtidas: number
  curtido_por_mim: boolean
  total_comentarios: number
  comentarios: Comentario[]
  ja_denunciada_por_mim: boolean
}

interface ComunidadeProps {
  usuario: Usuario
  onAbrirMaterial?: (idMaterial: number) => void
}

type FiltroFeed = 'todas' | 'minhas' | 'materiais'

const MOTIVOS_DENUNCIA = [
  'Conteúdo inadequado para a comunidade',
  'Linguagem ofensiva ou desrespeitosa',
  'Informação incorreta sobre TEA',
  'Divulgação ou spam fora do tema',
]

function formatarUrlFoto(foto?: string | null): string {
  if (!foto || !foto.trim()) return ''
  const limpa = foto.trim()
  if (limpa.startsWith('http')) return limpa
  return `${API}${limpa.startsWith('/') ? limpa : `/${limpa}`}`
}

function formatarDataHora(data?: string): string {
  if (!data) return ''
  const dt = new Date(data)
  if (Number.isNaN(dt.getTime())) return ''
  return dt.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

async function lerJsonSeguro(resposta: Response): Promise<Record<string, any>> {
  const tipo = resposta.headers.get('content-type') || ''
  if (!tipo.includes('application/json')) {
    return {}
  }
  return resposta.json().catch(() => ({}))
}

export default function Comunidade({ usuario, onAbrirMaterial }: ComunidadeProps) {
  const professorId = Number(usuario.id_usuario)

  const [publicacoes, setPublicacoes] = useState<Publicacao[]>([])
  const [materiais, setMateriais] = useState<MaterialDisponivel[]>([])
  const [carregando, setCarregando] = useState(true)

  const [mensagem, setMensagem] = useState('')
  const [tipoMensagem, setTipoMensagem] = useState<'sucesso' | 'erro' | ''>('')

  const [modalNovaPublicacaoAberto, setModalNovaPublicacaoAberto] = useState(false)
  const [textoNovaPub, setTextoNovaPub] = useState('')
  const [materialSelecionadoId, setMaterialSelecionadoId] = useState<string>('')
  const [publicando, setPublicando] = useState(false)

  const [busca, setBusca] = useState('')
  const [filtroFeed, setFiltroFeed] = useState<FiltroFeed>('todas')

  const [comentariosAbertos, setComentariosAbertos] = useState<Record<number, boolean>>({})
  const [rascunhoComentario, setRascunhoComentario] = useState<Record<number, string>>({})
  const [enviandoComentarioId, setEnviandoComentarioId] = useState<number | null>(null)
  const [curtindoId, setCurtindoId] = useState<number | null>(null)

  const [publicacaoParaExcluir, setPublicacaoParaExcluir] = useState<Publicacao | null>(null)
  const [excluindo, setExcluindo] = useState(false)

  const [publicacaoParaDenunciar, setPublicacaoParaDenunciar] = useState<Publicacao | null>(null)
  const [motivoDenuncia, setMotivoDenuncia] = useState('')
  const [enviandoDenuncia, setEnviandoDenuncia] = useState(false)

  function mostrarAlerta(texto: string, tipo: 'sucesso' | 'erro') {
    setMensagem(texto)
    setTipoMensagem(tipo)
    setTimeout(() => {
      setMensagem('')
      setTipoMensagem('')
    }, 4000)
  }

  const carregarDados = useCallback(async () => {
    try {
      setCarregando(true)
      const [resPubs, resMats] = await Promise.all([
        fetch(`${API}/api/comunidade/publicacoes?professor_id=${professorId}`),
        fetch(`${API}/api/materiais?professor_id=${professorId}`),
      ])

      const [dadosPubs, dadosMats] = await Promise.all([
        lerJsonSeguro(resPubs),
        lerJsonSeguro(resMats),
      ])

      if (resMats.ok) {
        const listaMateriais: MaterialDisponivel[] = Array.isArray(dadosMats.materiais)
          ? dadosMats.materiais.filter((m: MaterialDisponivel) => m.status === 'publicado')
          : []
        setMateriais(listaMateriais)
      }

      if (!resPubs.ok) {
        throw new Error(
          dadosPubs.mensagem ||
            'Não foi possível carregar as publicações da comunidade. Verifique se o servidor backend está atualizado e em execução.'
        )
      }

      setPublicacoes(Array.isArray(dadosPubs.publicacoes) ? dadosPubs.publicacoes : [])
    } catch (erro) {
      mostrarAlerta(
        erro instanceof Error ? erro.message : 'Erro ao carregar a comunidade.',
        'erro'
      )
    } finally {
      setCarregando(false)
    }
  }, [professorId])

  useEffect(() => {
    void carregarDados()
  }, [carregarDados])

  const materialSelecionadoObj = useMemo(() => {
    if (!materialSelecionadoId) return null
    return materiais.find((m) => String(m.id_conteudo) === materialSelecionadoId) || null
  }, [materiais, materialSelecionadoId])

  const publicacoesFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return publicacoes.filter((pub) => {
      if (filtroFeed === 'minhas' && Number(pub.professor_id) !== professorId) {
        return false
      }
      if (filtroFeed === 'materiais' && !pub.material) {
        return false
      }
      if (!termo) return true
      const emTexto = pub.texto.toLowerCase().includes(termo)
      const emAutor = pub.autor_nome.toLowerCase().includes(termo)
      const emMaterial = pub.material?.titulo.toLowerCase().includes(termo) || false
      return emTexto || emAutor || emMaterial
    })
  }, [publicacoes, filtroFeed, busca, professorId])

  function abrirModalNovaPublicacao() {
    setTextoNovaPub('')
    setMaterialSelecionadoId('')
    setModalNovaPublicacaoAberto(true)
  }

  function fecharModalNovaPublicacao() {
    if (publicando) return
    setModalNovaPublicacaoAberto(false)
  }

  async function handleCriarPublicacao(evento: FormEvent) {
    evento.preventDefault()

    const textoLimpo = textoNovaPub.trim()
    const conteudoId = materialSelecionadoId ? Number(materialSelecionadoId) : null

    if (!textoLimpo && !conteudoId) {
      mostrarAlerta('Escreva uma mensagem ou selecione um material de apoio para publicar.', 'erro')
      return
    }

    try {
      setPublicando(true)
      const resposta = await fetch(`${API}/api/comunidade/publicacoes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          professor_id: professorId,
          texto: textoLimpo,
          conteudo_id: conteudoId,
        }),
      })

      const dados = await lerJsonSeguro(resposta)
      if (!resposta.ok) {
        throw new Error(
          dados.mensagem ||
            'Não foi possível criar a publicação. Verifique se o backend está atualizado e conectado ao banco.'
        )
      }

      if (dados.publicacao) {
        setPublicacoes((anteriores) => [dados.publicacao, ...anteriores])
      } else {
        await carregarDados()
      }

      setTextoNovaPub('')
      setMaterialSelecionadoId('')
      setModalNovaPublicacaoAberto(false)
      mostrarAlerta('Publicação enviada para a comunidade!', 'sucesso')
    } catch (erro) {
      mostrarAlerta(
        erro instanceof Error ? erro.message : 'Erro ao criar a publicação.',
        'erro'
      )
    } finally {
      setPublicando(false)
    }
  }

  async function confirmarExclusao() {
    if (!publicacaoParaExcluir) return

    try {
      setExcluindo(true)
      const resposta = await fetch(
        `${API}/api/comunidade/publicacoes/${publicacaoParaExcluir.id_publicacao}?professor_id=${professorId}`,
        { method: 'DELETE' }
      )
      const dados = await lerJsonSeguro(resposta)
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível excluir a publicação.')
      }

      setPublicacoes((anteriores) =>
        anteriores.filter((p) => p.id_publicacao !== publicacaoParaExcluir.id_publicacao)
      )
      setPublicacaoParaExcluir(null)
      mostrarAlerta('Publicação excluída com sucesso!', 'sucesso')
    } catch (erro) {
      mostrarAlerta(
        erro instanceof Error ? erro.message : 'Erro ao excluir a publicação.',
        'erro'
      )
    } finally {
      setExcluindo(false)
    }
  }

  async function handleCurtir(pub: Publicacao) {
    if (curtindoId === pub.id_publicacao) return

    try {
      setCurtindoId(pub.id_publicacao)
      const resposta = await fetch(
        `${API}/api/comunidade/publicacoes/${pub.id_publicacao}/curtir`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ professor_id: professorId }),
        }
      )

      const dados = await lerJsonSeguro(resposta)
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível curtir a publicação.')
      }

      setPublicacoes((anteriores) =>
        anteriores.map((item) =>
          item.id_publicacao === pub.id_publicacao
            ? {
                ...item,
                curtido_por_mim: Boolean(dados.curtida),
                total_curtidas: Number(dados.total_curtidas ?? item.total_curtidas),
              }
            : item
        )
      )
    } catch (erro) {
      mostrarAlerta(
        erro instanceof Error ? erro.message : 'Erro ao curtir a publicação.',
        'erro'
      )
    } finally {
      setCurtindoId(null)
    }
  }

  function alternarComentarios(publicacaoId: number) {
    setComentariosAbertos((anterior) => ({
      ...anterior,
      [publicacaoId]: !anterior[publicacaoId],
    }))
  }

  async function handleEnviarComentario(evento: FormEvent, publicacaoId: number) {
    evento.preventDefault()

    const texto = (rascunhoComentario[publicacaoId] || '').trim()
    if (!texto) {
      mostrarAlerta('Escreva um comentário antes de enviar.', 'erro')
      return
    }

    try {
      setEnviandoComentarioId(publicacaoId)
      const resposta = await fetch(
        `${API}/api/comunidade/publicacoes/${publicacaoId}/comentarios`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            professor_id: professorId,
            texto,
          }),
        }
      )

      const dados = await lerJsonSeguro(resposta)
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível enviar o comentário.')
      }

      const novoComentario: Comentario | undefined = dados.comentario
      if (novoComentario) {
        setPublicacoes((anteriores) =>
          anteriores.map((item) =>
            item.id_publicacao === publicacaoId
              ? {
                  ...item,
                  comentarios: [...item.comentarios, novoComentario],
                  total_comentarios: item.total_comentarios + 1,
                }
              : item
          )
        )
      }

      setRascunhoComentario((anterior) => ({ ...anterior, [publicacaoId]: '' }))
      setComentariosAbertos((anterior) => ({ ...anterior, [publicacaoId]: true }))
    } catch (erro) {
      mostrarAlerta(
        erro instanceof Error ? erro.message : 'Erro ao enviar o comentário.',
        'erro'
      )
    } finally {
      setEnviandoComentarioId(null)
    }
  }

  async function handleExcluirComentario(publicacaoId: number, comentarioId: number) {
    try {
      const resposta = await fetch(
        `${API}/api/comunidade/comentarios/${comentarioId}?professor_id=${professorId}`,
        { method: 'DELETE' }
      )
      const dados = await lerJsonSeguro(resposta)
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível excluir o comentário.')
      }

      setPublicacoes((anteriores) =>
        anteriores.map((item) =>
          item.id_publicacao === publicacaoId
            ? {
                ...item,
                comentarios: item.comentarios.filter((c) => c.id_comentario !== comentarioId),
                total_comentarios: Math.max(0, item.total_comentarios - 1),
              }
            : item
        )
      )
      mostrarAlerta('Comentário excluído.', 'sucesso')
    } catch (erro) {
      mostrarAlerta(
        erro instanceof Error ? erro.message : 'Erro ao excluir o comentário.',
        'erro'
      )
    }
  }

  async function confirmarDenuncia(evento: FormEvent) {
    evento.preventDefault()
    if (!publicacaoParaDenunciar) return

    const motivoLimpo = motivoDenuncia.trim()
    if (!motivoLimpo) {
      mostrarAlerta('Informe o motivo da denúncia.', 'erro')
      return
    }

    try {
      setEnviandoDenuncia(true)
      const resposta = await fetch(
        `${API}/api/comunidade/publicacoes/${publicacaoParaDenunciar.id_publicacao}/denunciar`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            professor_id: professorId,
            motivo: motivoLimpo,
          }),
        }
      )

      const dados = await lerJsonSeguro(resposta)
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível enviar a denúncia.')
      }

      setPublicacoes((anteriores) =>
        anteriores.map((item) =>
          item.id_publicacao === publicacaoParaDenunciar.id_publicacao
            ? { ...item, ja_denunciada_por_mim: true }
            : item
        )
      )

      setPublicacaoParaDenunciar(null)
      setMotivoDenuncia('')
      mostrarAlerta('Denúncia enviada ao administrador para análise.', 'sucesso')
    } catch (erro) {
      mostrarAlerta(
        erro instanceof Error ? erro.message : 'Erro ao enviar a denúncia.',
        'erro'
      )
    } finally {
      setEnviandoDenuncia(false)
    }
  }

  return (
    <div className="comunidade-page">
      <header className="comunidade-header">
        <div className="comunidade-titulo-area">
          <h1>Comunidade de Professores</h1>
        </div>

        <button
          type="button"
          className="comunidade-btn-nova-postagem"
          onClick={abrirModalNovaPublicacao}
        >
          <Plus size={20} />
          <span>Criar nova postagem</span>
        </button>
      </header>

      {mensagem && (
        <div
          className={`mensagem-padronizada ${tipoMensagem === 'erro' ? 'erro' : 'sucesso'}`}
          role="status"
        >
          <div className="mensagem-conteudo">
            <span className="mensagem-icone-circulo">
              {tipoMensagem === 'erro' ? '!' : '✓'}
            </span>
            <span>{mensagem}</span>
          </div>
          <button
            type="button"
            className="mensagem-fechar-btn"
            onClick={() => {
              setMensagem('')
              setTipoMensagem('')
            }}
            aria-label="Fechar mensagem"
          >
            ×
          </button>
        </div>
      )}

      {/* FILTROS E BUSCA */}
      <section className="comunidade-filtros">
        <div className="comunidade-busca">
          <Search size={20} className="comunidade-busca-icone" />
          <input
            type="text"
            placeholder="Buscar por texto, professor ou material..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>

        <div className="comunidade-abas" role="tablist" aria-label="Filtrar publicações">
          <button
            type="button"
            className={`comunidade-aba ${filtroFeed === 'todas' ? 'ativa' : ''}`}
            onClick={() => setFiltroFeed('todas')}
          >
            Todas ({publicacoes.length})
          </button>
          <button
            type="button"
            className={`comunidade-aba ${filtroFeed === 'minhas' ? 'ativa' : ''}`}
            onClick={() => setFiltroFeed('minhas')}
          >
            Minhas publicações (
            {publicacoes.filter((p) => Number(p.professor_id) === professorId).length})
          </button>
          <button
            type="button"
            className={`comunidade-aba ${filtroFeed === 'materiais' ? 'ativa' : ''}`}
            onClick={() => setFiltroFeed('materiais')}
          >
            Com material ({publicacoes.filter((p) => Boolean(p.material)).length})
          </button>
        </div>
      </section>

      {/* LISTA DE PUBLICAÇÕES */}
      {carregando ? (
        <div className="comunidade-vazio">
          <p>Carregando publicações da comunidade...</p>
        </div>
      ) : publicacoesFiltradas.length === 0 ? (
        <div className="comunidade-vazio">
          <p>
            {publicacoes.length === 0
              ? 'Ainda não há publicações na comunidade. Clique em "Criar nova postagem" para compartilhar!'
              : 'Nenhuma publicação encontrada com esse filtro.'}
          </p>
        </div>
      ) : (
        <div className="comunidade-feed">
          {publicacoesFiltradas.map((pub) => {
            const ehAutor = Number(pub.professor_id) === professorId
            const fotoAutor = formatarUrlFoto(pub.autor_foto)
            const comentariosVisiveis = Boolean(comentariosAbertos[pub.id_publicacao])

            return (
              <article key={pub.id_publicacao} className="comunidade-post-card">
                <div className="comunidade-post-topo">
                  <div className="comunidade-post-autor">
                    {fotoAutor ? (
                      <img
                        src={fotoAutor}
                        alt={`Foto de ${pub.autor_nome}`}
                        className="comunidade-autor-foto"
                      />
                    ) : (
                      <div className="comunidade-autor-avatar">
                        {pub.autor_nome?.charAt(0).toUpperCase() || 'P'}
                      </div>
                    )}

                    <div className="comunidade-autor-info">
                      <h3>{pub.autor_nome}</h3>
                      <span className="comunidade-post-data">
                        {formatarDataHora(pub.criado_em)}
                      </span>
                    </div>
                  </div>

                  <div className="comunidade-post-topo-acoes">
                    {ehAutor ? (
                      <button
                        type="button"
                        className="comunidade-btn-excluir"
                        onClick={() => setPublicacaoParaExcluir(pub)}
                        title="Excluir sua publicação"
                      >
                        <Trash2 size={18} />
                        <span>Excluir</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={`comunidade-btn-denunciar ${
                          pub.ja_denunciada_por_mim ? 'denunciada' : ''
                        }`}
                        disabled={pub.ja_denunciada_por_mim}
                        onClick={() => {
                          setPublicacaoParaDenunciar(pub)
                          setMotivoDenuncia('')
                        }}
                        title={
                          pub.ja_denunciada_por_mim
                            ? 'Você já denunciou esta publicação'
                            : 'Denunciar publicação'
                        }
                      >
                        <Flag size={18} />
                        <span>
                          {pub.ja_denunciada_por_mim ? 'Denunciada' : 'Denunciar'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {pub.texto && (
                  <p className="comunidade-post-texto">{pub.texto}</p>
                )}

                {pub.material && (
                  <div className="comunidade-material-card">
                    <div className="comunidade-material-cabecalho">
                      <div className="comunidade-material-icone">
                        <BookOpen size={22} />
                      </div>
                      <div className="comunidade-material-detalhes">
                        <span className="comunidade-material-rotulo">
                          Material de apoio compartilhado
                        </span>
                        <h4>{pub.material.titulo}</h4>
                        {pub.material.categorias && pub.material.categorias.length > 0 && (
                          <div className="comunidade-material-tags">
                            {pub.material.categorias.map((cat) => (
                              <span key={cat.id_categoria} className="comunidade-material-tag">
                                {cat.nome}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {onAbrirMaterial && (
                      <button
                        type="button"
                        className="comunidade-btn-abrir-material"
                        onClick={() => onAbrirMaterial(pub.material!.id_conteudo)}
                      >
                        <span>Abrir material</span>
                        <ArrowUpRight size={18} />
                      </button>
                    )}
                  </div>
                )}

                {/* INTERAÇÕES (RF018) */}
                <div className="comunidade-post-interacoes">
                  <button
                    type="button"
                    className={`comunidade-btn-interacao ${
                      pub.curtido_por_mim ? 'curtido' : ''
                    }`}
                    onClick={() => handleCurtir(pub)}
                    disabled={curtindoId === pub.id_publicacao}
                  >
                    <Heart
                      size={20}
                      fill={pub.curtido_por_mim ? 'currentColor' : 'none'}
                    />
                    <span>
                      {pub.curtido_por_mim ? 'Curtido' : 'Curtir'} ({pub.total_curtidas})
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`comunidade-btn-interacao ${
                      comentariosVisiveis ? 'ativo' : ''
                    }`}
                    onClick={() => alternarComentarios(pub.id_publicacao)}
                  >
                    <MessageCircle size={20} />
                    <span>Comentários ({pub.total_comentarios})</span>
                  </button>
                </div>

                {/* COMENTÁRIOS */}
                {comentariosVisiveis && (
                  <div className="comunidade-comentarios-bloco">
                    {pub.comentarios.length === 0 ? (
                      <p className="comunidade-sem-comentarios">
                        Nenhum comentário ainda. Seja o primeiro a comentar!
                      </p>
                    ) : (
                      <ul className="comunidade-comentarios-lista">
                        {pub.comentarios.map((com) => {
                          const fotoCom = formatarUrlFoto(com.autor_foto)
                          const meuComentario = Number(com.professor_id) === professorId
                          return (
                            <li key={com.id_comentario} className="comunidade-comentario-item">
                              {fotoCom ? (
                                <img
                                  src={fotoCom}
                                  alt={`Foto de ${com.autor_nome}`}
                                  className="comunidade-comentario-foto"
                                />
                              ) : (
                                <div className="comunidade-comentario-avatar">
                                  {com.autor_nome?.charAt(0).toUpperCase() || 'P'}
                                </div>
                              )}

                              <div className="comunidade-comentario-corpo">
                                <div className="comunidade-comentario-topo">
                                  <strong>{com.autor_nome}</strong>
                                  <span>{formatarDataHora(com.criado_em)}</span>
                                </div>
                                <p>{com.texto}</p>
                              </div>

                              {meuComentario && (
                                <button
                                  type="button"
                                  className="comunidade-comentario-excluir"
                                  onClick={() =>
                                    handleExcluirComentario(pub.id_publicacao, com.id_comentario)
                                  }
                                  title="Excluir seu comentário"
                                  aria-label="Excluir comentário"
                                >
                                  <Trash2 size={16} />
                                </button>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    )}

                    <form
                      className="comunidade-comentario-form"
                      onSubmit={(e) => handleEnviarComentario(e, pub.id_publicacao)}
                    >
                      <input
                        type="text"
                        maxLength={1500}
                        placeholder="Escreva um comentário..."
                        value={rascunhoComentario[pub.id_publicacao] || ''}
                        onChange={(e) =>
                          setRascunhoComentario((anterior) => ({
                            ...anterior,
                            [pub.id_publicacao]: e.target.value,
                          }))
                        }
                      />
                      <button
                        type="submit"
                        disabled={enviandoComentarioId === pub.id_publicacao}
                      >
                        <Send size={18} />
                        <span>
                          {enviandoComentarioId === pub.id_publicacao
                            ? 'Enviando...'
                            : 'Comentar'}
                        </span>
                      </button>
                    </form>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      {/* MODAL NOVA PUBLICAÇÃO (RF016) */}
      {modalNovaPublicacaoAberto && (
        <div
          className="modal-confirmacao-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-nova-pub"
        >
          <div className="comunidade-modal-publicacao">
            <div className="comunidade-modal-denuncia-topo">
              <h2 id="titulo-modal-nova-pub">Nova publicação</h2>
              <button
                type="button"
                className="comunidade-modal-fechar"
                onClick={fecharModalNovaPublicacao}
                disabled={publicando}
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCriarPublicacao} className="comunidade-composer-form">
              <div className="comunidade-campo">
                <label htmlFor="texto-publicacao">Escreva algo para a comunidade</label>
                <textarea
                  id="texto-publicacao"
                  rows={4}
                  maxLength={3000}
                  placeholder="Compartilhe uma prática pedagógica, dúvida ou experiência..."
                  value={textoNovaPub}
                  onChange={(e) => setTextoNovaPub(e.target.value)}
                />
              </div>

              <div className="comunidade-campo">
                <label htmlFor="material-compartilhar">
                  Compartilhar material de apoio (opcional)
                </label>
                <select
                  id="material-compartilhar"
                  value={materialSelecionadoId}
                  onChange={(e) => setMaterialSelecionadoId(e.target.value)}
                >
                  <option value="">
                    {materiais.length === 0
                      ? 'Nenhum material publicado disponível'
                      : 'Nenhum material selecionado'}
                  </option>
                  {materiais.map((mat) => (
                    <option key={mat.id_conteudo} value={String(mat.id_conteudo)}>
                      {mat.titulo}
                      {mat.categorias && mat.categorias.length > 0
                        ? ` (${mat.categorias.map((c) => c.nome).join(', ')})`
                        : ''}
                    </option>
                  ))}
                </select>
              </div>

              {materialSelecionadoObj && (
                <div className="comunidade-material-preview">
                  <div className="comunidade-material-preview-info">
                    <BookOpen size={20} />
                    <span>Material anexado: {materialSelecionadoObj.titulo}</span>
                  </div>
                  <button
                    type="button"
                    className="comunidade-material-remover"
                    onClick={() => setMaterialSelecionadoId('')}
                    aria-label="Remover material anexado"
                  >
                    <X size={18} />
                  </button>
                </div>
              )}

              <div className="modal-confirmacao-botoes">
                <button
                  type="button"
                  className="modal-confirmacao-cancelar"
                  onClick={fecharModalNovaPublicacao}
                  disabled={publicando}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="comunidade-btn-publicar"
                  disabled={publicando}
                >
                  <Send size={20} />
                  <span>{publicando ? 'Publicando...' : 'Publicar'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CONFIRMAR EXCLUSÃO (RF016) */}
      {publicacaoParaExcluir && (
        <div
          className="modal-confirmacao-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-excluir-pub"
        >
          <div className="modal-confirmacao-caixa">
            <div className="modal-confirmacao-icone perigo">!</div>
            <h3 id="titulo-modal-excluir-pub">Excluir publicação?</h3>
            <p>
              Esta publicação, suas curtidas e seus comentários serão removidos permanentemente da comunidade.
            </p>
            <div className="modal-confirmacao-botoes">
              <button
                type="button"
                className="modal-confirmacao-cancelar"
                onClick={() => setPublicacaoParaExcluir(null)}
                disabled={excluindo}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="modal-confirmacao-confirmar"
                onClick={confirmarExclusao}
                disabled={excluindo}
              >
                {excluindo ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DENUNCIAR PUBLICAÇÃO (RF017) */}
      {publicacaoParaDenunciar && (
        <div
          className="modal-confirmacao-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-denunciar"
        >
          <div className="comunidade-modal-denuncia">
            <div className="comunidade-modal-denuncia-topo">
              <h3 id="titulo-modal-denunciar">Denunciar publicação</h3>
              <button
                type="button"
                className="comunidade-modal-fechar"
                onClick={() => setPublicacaoParaDenunciar(null)}
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
            </div>

            <p className="comunidade-modal-subtitulo">
              Publicação de <strong>{publicacaoParaDenunciar.autor_nome}</strong>. A denúncia será enviada para análise do administrador.
            </p>

            <form onSubmit={confirmarDenuncia} className="comunidade-modal-form">
              <div className="comunidade-motivos-rapidos">
                {MOTIVOS_DENUNCIA.map((motivo) => (
                  <button
                    key={motivo}
                    type="button"
                    className={`comunidade-motivo-chip ${
                      motivoDenuncia === motivo ? 'selecionado' : ''
                    }`}
                    onClick={() => setMotivoDenuncia(motivo)}
                  >
                    {motivo}
                  </button>
                ))}
              </div>

              <label htmlFor="motivo-denuncia-input">Motivo da denúncia</label>
              <textarea
                id="motivo-denuncia-input"
                rows={3}
                maxLength={255}
                placeholder="Descreva o motivo da denúncia..."
                value={motivoDenuncia}
                onChange={(e) => setMotivoDenuncia(e.target.value)}
                required
              />

              <div className="modal-confirmacao-botoes">
                <button
                  type="button"
                  className="modal-confirmacao-cancelar"
                  onClick={() => setPublicacaoParaDenunciar(null)}
                  disabled={enviandoDenuncia}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="modal-confirmacao-confirmar"
                  disabled={enviandoDenuncia}
                >
                  {enviandoDenuncia ? 'Enviando...' : 'Enviar denúncia'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

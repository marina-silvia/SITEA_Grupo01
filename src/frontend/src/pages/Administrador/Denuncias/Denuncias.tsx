import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Flag, Trash2, BookOpen } from 'lucide-react'
import './Denuncias.css'

const API = 'http://localhost:3001'

interface Usuario {
  id_usuario: number
  nome: string
  email: string
  perfil: string
}

interface Denuncia {
  id_denuncia: number
  publicacao_id: number
  professor_denunciante_id: number
  motivo: string
  status: 'pendente' | 'mantida' | 'excluida'
  administrador_id: number | null
  analisado_em: string | null
  denuncia_criada_em: string
  denunciante_nome: string
  autor_id: number
  publicacao_texto: string | null
  publicacao_conteudo_id: number | null
  publicacao_criada_em: string
  autor_nome: string
  autor_foto?: string | null
  material_titulo?: string | null
  administrador_nome?: string | null
}

interface DenunciasProps {
  usuario: Usuario
  onAtualizarTotalPendentes?: (total: number) => void
}

type FiltroStatus = 'pendentes' | 'mantidas'

function formatarDataHora(data?: string | null): string {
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

export default function Denuncias({
  usuario,
  onAtualizarTotalPendentes,
}: DenunciasProps) {
  const [denuncias, setDenuncias] = useState<Denuncia[]>([])
  const [carregando, setCarregando] = useState(true)
  const [filtro, setFiltro] = useState<FiltroStatus>('pendentes')

  const [mensagem, setMensagem] = useState('')
  const [tipoMensagem, setTipoMensagem] = useState<'sucesso' | 'erro' | ''>('')

  const [confirmacao, setConfirmacao] = useState<{
    denuncia: Denuncia
    acao: 'manter' | 'excluir'
  } | null>(null)
  const [processando, setProcessando] = useState(false)

  function mostrarAlerta(texto: string, tipo: 'sucesso' | 'erro') {
    setMensagem(texto)
    setTipoMensagem(tipo)
    setTimeout(() => {
      setMensagem('')
      setTipoMensagem('')
    }, 3500)
  }

  const carregarDenuncias = useCallback(async () => {
    try {
      setCarregando(true)
      const resposta = await fetch(
        `${API}/api/admin/denuncias?administrador_id=${usuario.id_usuario}`
      )
      const dados = await resposta.json().catch(() => ({}))

      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível carregar as denúncias.')
      }

      const lista: Denuncia[] = Array.isArray(dados.denuncias) ? dados.denuncias : []
      setDenuncias(lista)

      if (onAtualizarTotalPendentes) {
        const pendentes = lista.filter((d) => d.status === 'pendente').length
        onAtualizarTotalPendentes(pendentes)
      }
    } catch (erro) {
      mostrarAlerta(
        erro instanceof Error ? erro.message : 'Erro ao carregar as denúncias.',
        'erro'
      )
    } finally {
      setCarregando(false)
    }
  }, [usuario.id_usuario, onAtualizarTotalPendentes])

  useEffect(() => {
    void carregarDenuncias()
  }, [carregarDenuncias])

  const pendentes = useMemo(
    () => denuncias.filter((d) => d.status === 'pendente'),
    [denuncias]
  )

  const mantidas = useMemo(
    () => denuncias.filter((d) => d.status === 'mantida'),
    [denuncias]
  )

  const listaExibida = filtro === 'pendentes' ? pendentes : mantidas

  async function confirmarResolucao() {
    if (!confirmacao) return

    try {
      setProcessando(true)
      const resposta = await fetch(
        `${API}/api/admin/denuncias/${confirmacao.denuncia.id_denuncia}/resolver`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            administrador_id: usuario.id_usuario,
            acao: confirmacao.acao,
          }),
        }
      )

      const dados = await resposta.json().catch(() => ({}))
      if (!resposta.ok) {
        throw new Error(dados.mensagem || 'Não foi possível processar a denúncia.')
      }

      setConfirmacao(null)
      await carregarDenuncias()
      mostrarAlerta(
        confirmacao.acao === 'excluir'
          ? 'Publicação excluída da comunidade.'
          : 'Publicação mantida na comunidade.',
        'sucesso'
      )
    } catch (erro) {
      mostrarAlerta(
        erro instanceof Error ? erro.message : 'Erro ao analisar a denúncia.',
        'erro'
      )
    } finally {
      setProcessando(false)
    }
  }

  return (
    <div className="denuncias-page">
      <div className="denuncias-cabecalho">
        <div>
          <p className="denuncias-subtitulo">
            Analise as publicações da comunidade denunciadas por professores e decida se devem ser mantidas ou excluídas.
          </p>
        </div>

        <div className="denuncias-abas">
          <button
            type="button"
            className={`denuncias-aba ${filtro === 'pendentes' ? 'ativa' : ''}`}
            onClick={() => setFiltro('pendentes')}
          >
            Pendentes ({pendentes.length})
          </button>
          <button
            type="button"
            className={`denuncias-aba ${filtro === 'mantidas' ? 'ativa' : ''}`}
            onClick={() => setFiltro('mantidas')}
          >
            Mantidas ({mantidas.length})
          </button>
        </div>
      </div>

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

      {carregando ? (
        <div className="denuncias-vazio">
          <p>Carregando denúncias...</p>
        </div>
      ) : listaExibida.length === 0 ? (
        <div className="denuncias-vazio">
          <p>
            {filtro === 'pendentes'
              ? 'Nenhuma denúncia pendente no momento.'
              : 'Nenhuma publicação mantida após denúncia.'}
          </p>
        </div>
      ) : (
        <div className="denuncias-lista">
          {listaExibida.map((denuncia) => (
            <article key={denuncia.id_denuncia} className="denuncia-card">
              <div className="denuncia-topo">
                <div className="denuncia-meta">
                  <span
                    className={`denuncia-status ${
                      denuncia.status === 'pendente' ? 'pendente' : 'mantida'
                    }`}
                  >
                    <Flag size={16} />
                    <span>
                      {denuncia.status === 'pendente' ? 'Pendente' : 'Mantida'}
                    </span>
                  </span>

                  <span className="denuncia-data">
                    Denunciada em {formatarDataHora(denuncia.denuncia_criada_em)} por{' '}
                    <strong>{denuncia.denunciante_nome}</strong>
                  </span>
                </div>
              </div>

              <div className="denuncia-motivo-box">
                <strong>Motivo da denúncia:</strong>
                <p>{denuncia.motivo}</p>
              </div>

              <div className="denuncia-publicacao-box">
                <div className="denuncia-publicacao-autor">
                  <strong>Publicação de {denuncia.autor_nome}</strong>
                  <span>{formatarDataHora(denuncia.publicacao_criada_em)}</span>
                </div>

                {denuncia.publicacao_texto && (
                  <p className="denuncia-publicacao-texto">
                    {denuncia.publicacao_texto}
                  </p>
                )}

                {denuncia.material_titulo && (
                  <div className="denuncia-material-anexo">
                    <BookOpen size={18} />
                    <span>Material compartilhado: {denuncia.material_titulo}</span>
                  </div>
                )}
              </div>

              {denuncia.status === 'pendente' ? (
                <div className="denuncia-acoes">
                  <button
                    type="button"
                    className="denuncia-btn-manter"
                    onClick={() => setConfirmacao({ denuncia, acao: 'manter' })}
                  >
                    <CheckCircle2 size={18} />
                    <span>Manter publicação</span>
                  </button>

                  <button
                    type="button"
                    className="denuncia-btn-excluir"
                    onClick={() => setConfirmacao({ denuncia, acao: 'excluir' })}
                  >
                    <Trash2 size={18} />
                    <span>Excluir publicação</span>
                  </button>
                </div>
              ) : (
                <div className="denuncia-analisada-info">
                  Analisada em {formatarDataHora(denuncia.analisado_em)}
                  {denuncia.administrador_nome
                    ? ` por ${denuncia.administrador_nome}`
                    : ''}
                  .
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {confirmacao && (
        <div
          className="modal-confirmacao-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-resolver-denuncia"
        >
          <div className="modal-confirmacao-caixa">
            <div
              className={`modal-confirmacao-icone ${
                confirmacao.acao === 'excluir' ? 'perigo' : 'primario'
              }`}
            >
              {confirmacao.acao === 'excluir' ? '!' : '✓'}
            </div>
            <h3 id="titulo-modal-resolver-denuncia">
              {confirmacao.acao === 'excluir'
                ? 'Excluir publicação denunciada?'
                : 'Manter publicação na comunidade?'}
            </h3>
            <p>
              {confirmacao.acao === 'excluir'
                ? 'A publicação será removida permanentemente da comunidade junto com suas curtidas e comentários.'
                : 'A publicação continuará visível na comunidade e a denúncia será marcada como mantida.'}
            </p>
            <div className="modal-confirmacao-botoes">
              <button
                type="button"
                className="modal-confirmacao-cancelar"
                onClick={() => setConfirmacao(null)}
                disabled={processando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className={`modal-confirmacao-confirmar ${
                  confirmacao.acao === 'manter' ? 'primario' : ''
                }`}
                onClick={confirmarResolucao}
                disabled={processando}
              >
                {processando
                  ? 'Processando...'
                  : confirmacao.acao === 'excluir'
                    ? 'Excluir publicação'
                    : 'Manter publicação'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

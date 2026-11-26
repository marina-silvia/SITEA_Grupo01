import { useEffect, useState } from 'react'
import './Apresentacao.css'

import logo1 from '../../../logos-sitea/icon-1.png'
import logo2 from '../../../logos-sitea/icon-2.png'
import logo3 from '../../../logos-sitea/icon-3.png'
import logo4 from '../../../logos-sitea/icon-4.png'

interface ApresentacaoProps {
  onEntrar: () => void
  onCadastrar: () => void
}

const logos = [logo1, logo2, logo3, logo4]

function Apresentacao({
  onEntrar,
  onCadastrar,
}: ApresentacaoProps) {

  const [logoAtual, setLogoAtual] = useState(0)

  useEffect(() => {
    const intervalo = setInterval(() => {
      setLogoAtual((atual) => (atual + 1) % logos.length)
    }, 1800)

    return () => clearInterval(intervalo)
  }, [])

  function irParaComoFunciona() {
    document
      .getElementById('como-funciona')
      ?.scrollIntoView({
        behavior: 'smooth',
      })
  }

  return (
    <main className="apresentacao-page">

      {/* =========================
          CABEÇALHO
      ========================= */}

      <header className="apresentacao-header">

        <div className="apresentacao-header-inner">

          {/* LOGO ANIMADA */}

          <div className="header-logo-animation">

            {logos.map((logo, index) => (
              <img
                key={logo}
                src={logo}
                alt="Logo SITEA"
                className={
                  index === logoAtual
                    ? 'header-sitea-logo active'
                    : 'header-sitea-logo'
                }
              />
            ))}

          </div>

          <nav className="apresentacao-nav">

            <button
              type="button"
              onClick={irParaComoFunciona}
            >
              Como funciona
            </button>

            <button
              type="button"
              onClick={() => {
                document
                  .getElementById('sobre-projeto')
                  ?.scrollIntoView({
                    behavior: 'smooth',
                  })
              }}
            >
              Sobre o projeto
            </button>

            <button
              type="button"
              onClick={() => {
                document
                  .getElementById('desenvolvedoras')
                  ?.scrollIntoView({
                    behavior: 'smooth',
                  })
              }}
            >
              Desenvolvedoras
            </button>

          </nav>

          <div className="apresentacao-header-actions">

            <button
              type="button"
              className="header-login-button"
              onClick={onEntrar}
            >
              Entrar
            </button>

            <button
              type="button"
              className="header-register-button"
              onClick={onCadastrar}
            >
              Criar conta
            </button>

          </div>

        </div>

      </header>

      {/* =========================
          HERO
      ========================= */}

      <section className="apresentacao-hero">

        <div className="hero-content">

          <span className="hero-tag">
            PLATAFORMA WEB DE APOIO AO TEA
          </span>

          <h1>
            Apoiar.
            <br />
            Observar.
            <br />
            <span>Adaptar.</span>
            <br />
            Incluir.
          </h1>

          <p className="hero-description">
            O SITEA é uma plataforma desenvolvida para
            auxiliar professores no acompanhamento de
            estudantes com Transtorno do Espectro Autista,
            oferecendo informações, materiais de apoio e
            recomendações para inpirar práticas pedagógicas mais inclusivas.
          </p>

          <div className="hero-buttons">

            <button
              type="button"
              className="primary-button"
              onClick={onCadastrar}
            >
              Começar agora
            </button>

            <button
              type="button"
              className="secondary-button"
              onClick={irParaComoFunciona}
            >
              Conheça o SITEA
            </button>

          </div>

        </div>

        {/* =========================
            LOGO ANIMADA
        ========================= */}

        <div className="hero-visual">

          <div className="hero-visual-glow"></div>

          <div className="hero-logo-animation">

            {logos.map((logo, index) => (
              <img
                key={logo}
                src={logo}
                alt="Logo SITEA"
                className={
                  index === logoAtual
                    ? 'hero-sitea-logo active'
                    : 'hero-sitea-logo'
                }
              />
            ))}

          </div>

        </div>

      </section>

      {/* =========================
          COMO FUNCIONA
      ========================= */}

      <section
        id="como-funciona"
        className="apresentacao-section funcionamento-section"
      >

        <div className="section-heading">

          <span>COMO FUNCIONA</span>

          <h2>
            Um caminho para apoiar
            <br />
            o trabalho em sala de aula.
          </h2>

          <p>
            O SITEA organiza o processo em três etapas
            principais, conectando conhecimento,
            observação e adaptação.
          </p>

        </div>

        <div className="steps-container">

          <article className="step-card">

            <div className="step-number">
              01
            </div>

            <div className="step-icon">
              🧠
            </div>

            <h3>
              Entender
            </h3>

            <p>
              Acesse materiais e conteúdos de apoio
              relacionados ao TEA e às práticas que podem
              auxiliar o professor no contexto escolar.
            </p>

          </article>

          <div className="step-connector"></div>

          <article className="step-card">

            <div className="step-number">
              02
            </div>

            <div className="step-icon">
              📝
            </div>

            <h3>
              Acompanhar
            </h3>

            <p>
              Acompanhe o estudante em sala de aula,
               registrando observações sobre seu comportamento, desempenho e necessidades 
               específicas.
            </p>

          </article>

          <div className="step-connector"></div>

          <article className="step-card">

            <div className="step-number">
              03
            </div>

            <div className="step-icon">
              🤝
            </div>

            <h3>
              Auxiliar
            </h3>

            <p>Conhecedo as necessidades dos estudantes e mais sobre o TEA, auxilie seus
              alunos com adaptações e estratégias que promovam um ambiente de aprendizagem mais inclusivo.
            </p>

          </article>

        </div>

      </section>

      {/* =========================
          SOBRE O PROJETO
      ========================= */}

      <section
        id="sobre-projeto"
        className="apresentacao-section sobre-section"
      >

        <div className="sobre-visual">

          <div className="sobre-visual-card">

            <span>
              SITEA
            </span>

            <strong>
              Educação,
              <br />
              inclusão e apoio.
            </strong>

          </div>

        </div>

        <div className="sobre-content">

          <span className="section-label">
            SOBRE O PROJETO
          </span>

          <h2>
            Tecnologia como apoio
            <br />
            à inclusão.
          </h2>

          <p>
            O SITEA foi desenvolvido como um projeto
            acadêmico com o propósito de criar uma
            ferramenta de apoio ao professor no contexto
            escolar.
          </p>

          <p>
            A plataforma reúne materiais de apoio e
            possibilita o registro de observações sobre
            estudantes com TEA, permitindo relacionar as
            necessidades observadas aos conteúdos
            disponíveis na plataforma.
          </p>

          <p>
            Dessa forma, o SITEA busca facilitar o acesso
            a informações e recursos que possam contribuir
            para práticas pedagógicas mais individualizadas
            e inclusivas.
          </p>

        </div>

      </section>



      {/* =========================
          DESENVOLVEDORAS
      ========================= */}

      <section
        id="desenvolvedoras"
        className="apresentacao-section desenvolvedoras-section"
      >

        <div className="section-heading">

          <span>QUEM DESENVOLVEU</span>

          <h2>
            Por trás do SITEA.
          </h2>

        </div>

        <div className="desenvolvedoras-grid">

          <article className="desenvolvedora-card">

            <div className="desenvolvedora-info">

              <span>
                DESENVOLVEDORA
              </span>

              <h3>
                Marina da Silva Batista
              </h3>

              <p>
                Estudante da ETEC de Campo Limpo Paulista, observou em sua vivência como irmã mais velha de uma autista nível 1 de suporte, que pessoas com TEA podem passar por dificuldades que uma pessoa neurotípica nunca imaginaria.
              </p>

            </div>

          </article>

          <article className="desenvolvedora-card">

            <div className="desenvolvedora-info">

              <span>
                DESENVOLVEDORA
              </span>

              <h3>
                Silvia Miranda Oliveira
              </h3>

              <p>
                Aluna da ETEC de Campo Limpo Paulista, idealizou a realização do projeto por suas próprias vivências como estudante autista nível 1 de suporte.
              </p>

            </div>

          </article>

        </div>

      </section>

      {/* =========================
          CTA FINAL
      ========================= */}

      <section className="apresentacao-cta">

        <div>

          <span>
            CONHEÇA O SITEA
          </span>

          <h2>
            Vamos construir uma
            <br />
            experiência mais <span className="cta-highlight">inclusiva.</span>
          </h2>

          <p>
            Acesse a plataforma e conheça os recursos
            desenvolvidos para apoiar o trabalho docente.
          </p>

        </div>

        <button
          type="button"
          onClick={onCadastrar}
        >
          Criar minha conta
        </button>

      </section>

      {/* =========================
          RODAPÉ
      ========================= */}

      <footer className="apresentacao-footer">

        <div className="footer-logo">

          <div className="footer-logo-placeholder">
            <a href="#">
              <img
                src={logo1}
                alt="Logo SITEA"
              />
            </a>
          </div>

          <div>
            <strong>SITEA</strong>
            <span>
              Plataforma Web de Apoio ao TEA
            </span>
          </div>

        </div>

        <p>
          Projeto acadêmico desenvolvido para
          auxiliar práticas educacionais inclusivas.
        </p>

        <span className="footer-copy">
          © 2026 SITEA. Todos os direitos reservados.
        </span>

      </footer>

    </main>
  )
}

export default Apresentacao
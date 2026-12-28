
import { useEffect, useState } from 'react'
import api from './services/api'
import Login from './pages/Login'
import Chamados from './pages/Chamados'
import DetalhesChamado from './pages/DetalhesChamado'
import NovoChamado from './pages/NovoChamado'
import './App.css'

function App() {
  const token = localStorage.getItem('token')

  const [paginaAtual, setPaginaAtual] = useState('Visão geral')
  const [mensagemApi, setMensagemApi] = useState('Conectando...')

  const [chamadoSelecionado, setChamadoSelecionado] = useState<number | null>(null)

  const [chamados, setChamados] = useState<any[]>([])
  const [carregandoChamados, setCarregandoChamados] = useState(true)
  const [erroChamados, setErroChamados] = useState('')

  // Busca informações da API e dos chamados
  useEffect(() => {
    if (!token) return

    api.get('/')
      .then((response) => {
        setMensagemApi(response.data.mensagem)
      })
      .catch(() => {
        setMensagemApi('Erro ao conectar com a API')
      })

    api.get('/chamados')
      .then((response) => {
        setChamados(response.data.chamados)
        setErroChamados('')
      })
      .catch(() => {
        setErroChamados('Não foi possível carregar os chamados.')
      })
      .finally(() => {
        setCarregandoChamados(false)
      })
  }, [token])

  // Indicadores do dashboard
  const totalChamados = chamados.length

  const chamadosAbertos = chamados.filter(
    (chamado) => chamado.status === 'aberto'
  ).length

  const chamadosEmAndamento = chamados.filter(
    (chamado) => chamado.status === 'em_andamento'
  ).length

  const chamadosConcluidos = chamados.filter(
    (chamado) => chamado.status === 'concluido'
  ).length

  const paginas = [
    'Visão geral',
    'Chamados',
    'Novo chamado',
    'Usuários'
  ]

  // Abre os detalhes do chamado selecionado
  function abrirDetalhesChamado(id: number) {
    setChamadoSelecionado(id)
    setPaginaAtual('Detalhes do chamado')
  }

  // Volta para a listagem de chamados
  function voltarParaChamados() {
    setChamadoSelecionado(null)
    setPaginaAtual('Chamados')
  }

  if (!token) {
    return <Login />
  }

  return (
    <div className="app-layout">

      <aside className="sidebar">
        <div className="brand">
          <h2>Help Desk</h2>
          <span>Central de suporte</span>
        </div>

        <nav className="menu">
          <p>MENU PRINCIPAL</p>

          {paginas.map((pagina) => (
            <button
              key={pagina}
              type="button"
              className={paginaAtual === pagina ? 'active' : ''}
              onClick={() => {
                setPaginaAtual(pagina)
                setChamadoSelecionado(null)
              }}
            >
              {pagina}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          Sistema Help Desk
        </div>
      </aside>

      <main className="main-content">

        <header className="topbar">
          <div>
            <h1>{paginaAtual}</h1>
            <p>Bem-vindo ao sistema de suporte.</p>
            <p>{mensagemApi}</p>
          </div>

          <div className="user-info">
            <span>Administrador</span>
            <div className="avatar">A</div>
          </div>
        </header>

        <section className="dashboard">

          {paginaAtual === 'Visão geral' ? (
            <>
              <h2>Visão geral</h2>
              <p>Acompanhe os chamados do sistema.</p>

              <div className="stats">
                <div className="stat-card">
                  <span>Total de chamados</span>
                  <strong>{totalChamados}</strong>
                </div>

                <div className="stat-card">
                  <span>Abertos</span>
                  <strong>{chamadosAbertos}</strong>
                </div>

                <div className="stat-card">
                  <span>Em andamento</span>
                  <strong>{chamadosEmAndamento}</strong>
                </div>

                <div className="stat-card">
                  <span>Concluídos</span>
                  <strong>{chamadosConcluidos}</strong>
                </div>
              </div>

              <div className="recent-tickets">
                <h2>Chamados recentes</h2>

                {carregandoChamados ? (
                  <p>Carregando chamados...</p>
                ) : erroChamados ? (
                  <p>{erroChamados}</p>
                ) : chamados.length === 0 ? (
                  <p>Nenhum chamado cadastrado.</p>
                ) : (
                  <div className="ticket-list">
                    {chamados.slice(0, 5).map((chamado) => (
                      <div
                        className="ticket-item"
                        key={chamado.id}
                        onClick={() => abrirDetalhesChamado(chamado.id)}
                        style={{ cursor: 'pointer' }}
                      >
                        <div>
                          <strong>
                            #{chamado.id} - {chamado.titulo}
                          </strong>
                          <p>{chamado.categoria}</p>
                        </div>

                        <span className={`ticket-status ${chamado.status}`}>
                          {chamado.status.replace('_', ' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : paginaAtual === 'Chamados' ? (
            <Chamados aoSelecionarChamado={abrirDetalhesChamado} />
          ) : paginaAtual === 'Novo chamado' ? (
            <NovoChamado />
          ) : paginaAtual === 'Detalhes do chamado' && chamadoSelecionado !== null ? (
            <>
              <button
                type="button"
                onClick={voltarParaChamados}
                style={{ marginBottom: '20px', cursor: 'pointer' }}
              >
                ← Voltar para chamados
              </button>

              <DetalhesChamado chamadoId={chamadoSelecionado} />
            </>
          ) : (
            <h2>Página: {paginaAtual}</h2>
          )}

        </section>
      </main>
    </div>
  )
}

export default App

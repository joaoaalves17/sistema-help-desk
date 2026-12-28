
import { useEffect, useState } from 'react'
import api from '../services/api'

// Define a estrutura de um chamado
interface Chamado {
  id: number
  titulo: string
  descricao: string
  prioridade: string
  status: string
  categoria: string
  criado_em: string
}

// Define as propriedades recebidas pelo componente
interface ChamadosProps {
  aoSelecionarChamado: (id: number) => void
}

function Chamados({ aoSelecionarChamado }: ChamadosProps) {
  const [chamados, setChamados] = useState<Chamado[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  // Estados dos filtros
  const [filtroStatus, setFiltroStatus] = useState('todos')
  const [filtroPrioridade, setFiltroPrioridade] = useState('todas')
  const [pesquisa, setPesquisa] = useState('')

  // Busca os chamados no backend
  useEffect(() => {
    api.get('/chamados')
      .then((response) => {
        setChamados(response.data.chamados)
      })
      .catch(() => {
        setErro('Não foi possível carregar os chamados.')
      })
      .finally(() => {
        setCarregando(false)
      })
  }, [])

  // Aplica os filtros e a pesquisa
  const chamadosFiltrados = chamados.filter((chamado) => {
    const statusCorresponde =
      filtroStatus === 'todos' || chamado.status === filtroStatus

    const prioridadeCorresponde =
      filtroPrioridade === 'todas' || chamado.prioridade === filtroPrioridade

    const pesquisaCorresponde =
      chamado.titulo.toLowerCase().includes(pesquisa.toLowerCase()) ||
      chamado.id.toString().includes(pesquisa.trim())

    return statusCorresponde && prioridadeCorresponde && pesquisaCorresponde
  })

  return (
    <div className="tickets-page">

      <div className="tickets-header">
        <div>
          <h2>Todos os chamados</h2>
          <p>Gerencie e acompanhe os chamados do sistema.</p>
        </div>

        <button type="button">
          + Novo chamado
        </button>
      </div>

      <div className="tickets-content">

        {/* Barra de pesquisa */}
        <div className="tickets-search">
          <input
            type="text"
            placeholder="Pesquisar por título ou número do chamado..."
            value={pesquisa}
            onChange={(event) => setPesquisa(event.target.value)}
          />
        </div>

        {/* Filtros */}
        <div className="tickets-filters">

          <label htmlFor="filtro-status">
            Filtrar por status:
          </label>

          <select
            id="filtro-status"
            value={filtroStatus}
            onChange={(event) => setFiltroStatus(event.target.value)}
          >
            <option value="todos">Todos</option>
            <option value="aberto">Aberto</option>
            <option value="em_andamento">Em andamento</option>
            <option value="aguardando">Aguardando</option>
            <option value="concluido">Concluído</option>
            <option value="cancelado">Cancelado</option>
          </select>

          <label htmlFor="filtro-prioridade">
            Filtrar por prioridade:
          </label>

          <select
            id="filtro-prioridade"
            value={filtroPrioridade}
            onChange={(event) => setFiltroPrioridade(event.target.value)}
          >
            <option value="todas">Todas</option>
            <option value="baixa">Baixa</option>
            <option value="media">Média</option>
            <option value="alta">Alta</option>
            <option value="urgente">Urgente</option>
          </select>
        </div>

        {/* Resultado da busca */}
        {carregando ? (
          <p>Carregando chamados...</p>
        ) : erro ? (
          <p>{erro}</p>
        ) : chamados.length === 0 ? (
          <p>Nenhum chamado cadastrado.</p>
        ) : (
          <div>

            <p className="tickets-count">
              {chamadosFiltrados.length}{' '}
              {chamadosFiltrados.length === 1
                ? 'chamado encontrado'
                : 'chamados encontrados'}
            </p>

            {chamadosFiltrados.length === 0 ? (
              <p>Nenhum chamado encontrado com esses filtros.</p>
            ) : (

              <div className="tickets-table-container">
                <table className="tickets-table">
                  <thead>
                    <tr>
                      <th>Nº</th>
                      <th>Título</th>
                      <th>Categoria</th>
                      <th>Prioridade</th>
                      <th>Status</th>
                      <th>Data</th>
                    </tr>
                  </thead>

                  <tbody>
                    {chamadosFiltrados.map((chamado) => (
                      <tr
                        key={chamado.id}
                        onClick={() => aoSelecionarChamado(chamado.id)}
                        title="Clique para visualizar os detalhes"
                        style={{ cursor: 'pointer' }}
                      >
                        <td>#{chamado.id}</td>
                        <td>{chamado.titulo}</td>
                        <td>{chamado.categoria}</td>
                        <td>{chamado.prioridade}</td>

                        <td>
                          <span className={`ticket-status ${chamado.status}`}>
                            {chamado.status.replace('_', ' ')}
                          </span>
                        </td>

                        <td>
                          {new Date(chamado.criado_em).toLocaleDateString('pt-BR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default Chamados

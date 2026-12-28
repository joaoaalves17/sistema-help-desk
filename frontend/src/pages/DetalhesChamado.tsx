
import { useEffect, useState } from 'react'
import api from '../services/api'

// Define a estrutura dos dados do chamado
interface Chamado {
  id: number
  titulo: string
  descricao: string
  prioridade: string
  status: string
  categoria: string
  criado_em: string
  solicitante: string
  tecnico: string | null
}

// Define as propriedades recebidas pelo componente
interface DetalhesChamadoProps {
  chamadoId: number
}

function DetalhesChamado({ chamadoId }: DetalhesChamadoProps) {
  // Estados do componente
  const [chamado, setChamado] = useState<Chamado | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  // Busca os detalhes do chamado selecionado
  useEffect(() => {
    setCarregando(true)
    setErro('')

    api.get(`/chamados/${chamadoId}`)
      .then((response) => {
        setChamado(response.data.chamado)
      })
      .catch(() => {
        setErro('Não foi possível carregar os detalhes do chamado.')
        setChamado(null)
      })
      .finally(() => {
        setCarregando(false)
      })
  }, [chamadoId])

  // Exibe mensagem durante o carregamento
  if (carregando) {
    return <p>Carregando detalhes do chamado...</p>
  }

  // Exibe mensagem caso ocorra algum erro
  if (erro) {
    return <p>{erro}</p>
  }

  // Verifica se o chamado foi encontrado
  if (!chamado) {
    return <p>Chamado não encontrado.</p>
  }

  // Formata o status para exibição
  const statusFormatado = chamado.status.replace('_', ' ')

  // Formata a prioridade
  const prioridadeFormatada =
    chamado.prioridade.charAt(0).toUpperCase() +
    chamado.prioridade.slice(1)

  // Exibe os detalhes do chamado
  return (
    <div className="ticket-details">
      <h2>Chamado #{chamado.id}</h2>

      <div>
        <h3>{chamado.titulo}</h3>
        <p>{chamado.descricao}</p>
      </div>

      <div>
        <p>
          <strong>Categoria:</strong> {chamado.categoria}
        </p>

        <p>
          <strong>Prioridade:</strong> {prioridadeFormatada}
        </p>

        <p>
          <strong>Status:</strong> {statusFormatado}
        </p>

        <p>
          <strong>Data de abertura:</strong>{' '}
          {new Date(chamado.criado_em).toLocaleDateString('pt-BR')}
        </p>

        <p>
          <strong>Solicitante:</strong> {chamado.solicitante}
        </p>

        <p>
          <strong>Técnico responsável:</strong>{' '}
          {chamado.tecnico || 'Não atribuído'}
        </p>
      </div>
    </div>
  )
}

export default DetalhesChamado

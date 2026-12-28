
import { useState } from 'react'
import api from '../services/api'

function NovoChamado() {
  const [titulo, setTitulo] = useState('')
  const [descricao, setDescricao] = useState('')
  const [categoriaId, setCategoriaId] = useState('1')
  const [prioridade, setPrioridade] = useState('media')
  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function abrirChamado(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setMensagem('')
    setErro('')
    setCarregando(true)

    try {
      const response = await api.post('/chamados', {
        categoria_id: Number(categoriaId),
        titulo,
        descricao,
        prioridade
      })

      setMensagem(response.data.mensagem)
      setTitulo('')
      setDescricao('')
      setCategoriaId('1')
      setPrioridade('media')
    } catch (error: any) {
      setErro(
        error.response?.data?.mensagem ||
        'Não foi possível abrir o chamado.'
      )
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="tickets-page new-ticket-page">

      <div className="new-ticket-heading">
        <div>
          <span className="new-ticket-eyebrow">
            CENTRAL DE SUPORTE / SOLICITAÇÕES
          </span>
          <h2>Abrir novo chamado</h2>
          <p>
            Informe os detalhes do problema para iniciar um atendimento.
          </p>
        </div>

        <div className="new-ticket-icon">
          +
        </div>
      </div>

      <div className="new-ticket-content">

        <div className="new-ticket-section-heading">
          <div>
            <h3>Informações da solicitação</h3>
            <p>Preencha os campos abaixo.</p>
          </div>
          <span>FORMULÁRIO</span>
        </div>

        <form onSubmit={abrirChamado} className="new-ticket-form">

          <div className="form-group">
            <label htmlFor="titulo">Título da solicitação</label>
            <input
              id="titulo"
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex: Computador não liga"
              required
            />
          </div>

          <div className="new-ticket-row">

            <div className="form-group">
              <label htmlFor="categoria">Categoria</label>
              <select
                id="categoria"
                value={categoriaId}
                onChange={(e) => setCategoriaId(e.target.value)}
                required
              >
                <option value="1">Hardware</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="prioridade">Prioridade</label>
              <select
                id="prioridade"
                value={prioridade}
                onChange={(e) => setPrioridade(e.target.value)}
              >
                <option value="baixa">Baixa</option>
                <option value="media">Média</option>
                <option value="alta">Alta</option>
                <option value="urgente">Urgente</option>
              </select>
            </div>

          </div>

          <div className="form-group">
            <label htmlFor="descricao">Descrição do problema</label>
            <textarea
              id="descricao"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Descreva o problema com o máximo de detalhes possível..."
              rows={6}
              required
            />
          </div>

          {mensagem && (
            <div className="new-ticket-message success">
              {mensagem}
            </div>
          )}

          {erro && (
            <div className="new-ticket-message error">
              {erro}
            </div>
          )}

          <div className="new-ticket-footer">
            <span>Os campos são obrigatórios.</span>

            <button type="submit" disabled={carregando}>
              {carregando ? 'Enviando...' : 'Abrir solicitação →'}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}

export default NovoChamado

const pool = require('../config/database');


// Abrir chamado
async function abrirChamado(req, res) {
    let conexao;
    let transacaoIniciada = false;

    try {
        conexao = await pool.connect();

        const {
            categoria_id,
            titulo,
            descricao,
            prioridade
        } = req.body;

        // Validar campos obrigatórios
        if (!categoria_id || !titulo || !descricao) {
            return res.status(400).json({
                mensagem: 'Categoria, título e descrição são obrigatórios.'
            });
        }

        // Validar ID da categoria
        if (
            !Number.isInteger(Number(categoria_id)) ||
            Number(categoria_id) <= 0
        ) {
            return res.status(400).json({
                mensagem: 'O ID da categoria deve ser um número inteiro positivo.'
            });
        }

        // Validar título
        if (
            typeof titulo !== 'string' ||
            !titulo.trim()
        ) {
            return res.status(400).json({
                mensagem: 'O título não pode estar vazio.'
            });
        }

        // Validar descrição
        if (
            typeof descricao !== 'string' ||
            !descricao.trim()
        ) {
            return res.status(400).json({
                mensagem: 'A descrição não pode estar vazia.'
            });
        }

        // Validar prioridade
        const prioridadesPermitidas = [
            'baixa',
            'media',
            'alta',
            'urgente'
        ];

        const prioridadeFinal = prioridade || 'media';

        if (!prioridadesPermitidas.includes(prioridadeFinal)) {
            return res.status(400).json({
                mensagem: 'Prioridade inválida. Utilize: baixa, media, alta ou urgente.'
            });
        }

        // Verificar se a categoria existe
        const categoria = await conexao.query(
            'SELECT id FROM categorias WHERE id = $1',
            [Number(categoria_id)]
        );

        if (categoria.rows.length === 0) {
            return res.status(404).json({
                mensagem: 'Categoria não encontrada.'
            });
        }

        // Iniciar transação
        await conexao.query('BEGIN');
        transacaoIniciada = true;

        // Inserir chamado no banco
        const resultado = await conexao.query(
            `INSERT INTO chamados
                (usuario_id, categoria_id, titulo, descricao, prioridade)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [
                req.usuario.id,
                Number(categoria_id),
                titulo.trim(),
                descricao.trim(),
                prioridadeFinal
            ]
        );

        const chamadoCriado = resultado.rows[0];

        // Registrar abertura no histórico
        await conexao.query(
            `INSERT INTO historico_chamados
                (chamado_id, usuario_id, mensagem)
             VALUES ($1, $2, $3)`,
            [
                chamadoCriado.id,
                req.usuario.id,
                'Chamado criado.'
            ]
        );

        // Confirmar transação
        await conexao.query('COMMIT');
        transacaoIniciada = false;

        return res.status(201).json({
            mensagem: 'Chamado aberto com sucesso!',
            chamado: chamadoCriado
        });

    } catch (erro) {
        if (conexao && transacaoIniciada) {
            await conexao.query('ROLLBACK');
        }

        console.error(erro);

        return res.status(500).json({
            mensagem: 'Erro ao abrir chamado.'
        });

    } finally {
        if (conexao) {
            conexao.release();
        }
    }
}


// Listar chamados conforme o perfil do usuário autenticado
async function listarChamados(req, res) {
    try {
        let consulta;
        let parametros = [];

        if (req.usuario.perfil === 'solicitante') {
            consulta = `
                SELECT
                    chamados.id,
                    chamados.titulo,
                    chamados.descricao,
                    chamados.prioridade,
                    chamados.status,
                    chamados.criado_em,
                    categorias.nome AS categoria
                FROM chamados
                INNER JOIN categorias
                    ON chamados.categoria_id = categorias.id
                WHERE chamados.usuario_id = $1
                ORDER BY chamados.criado_em DESC
            `;

            parametros = [req.usuario.id];

        } else if (req.usuario.perfil === 'tecnico') {
            consulta = `
                SELECT
                    chamados.id,
                    chamados.titulo,
                    chamados.descricao,
                    chamados.prioridade,
                    chamados.status,
                    chamados.criado_em,
                    categorias.nome AS categoria
                FROM chamados
                INNER JOIN categorias
                    ON chamados.categoria_id = categorias.id
                WHERE chamados.tecnico_id = $1
                ORDER BY chamados.criado_em DESC
            `;

            parametros = [req.usuario.id];

        } else if (req.usuario.perfil === 'admin') {
            consulta = `
                SELECT
                    chamados.id,
                    chamados.titulo,
                    chamados.descricao,
                    chamados.prioridade,
                    chamados.status,
                    chamados.criado_em,
                    categorias.nome AS categoria
                FROM chamados
                INNER JOIN categorias
                    ON chamados.categoria_id = categorias.id
                ORDER BY chamados.criado_em DESC
            `;

        } else {
            return res.status(403).json({
                mensagem: 'Perfil sem permissão para listar chamados.'
            });
        }

        const resultado = await pool.query(consulta, parametros);

        return res.status(200).json({
            chamados: resultado.rows
        });

    } catch (erro) {
        console.error(erro);

        return res.status(500).json({
            mensagem: 'Erro ao listar chamados.'
        });
    }
}


// Buscar chamado por ID
async function buscarChamadoPorId(req, res) {
    try {
        const { id } = req.params;

        let consulta = `
            SELECT
                chamados.id,
                chamados.usuario_id,
                chamados.tecnico_id,
                solicitante.nome AS solicitante,
                tecnico.nome AS tecnico,
                chamados.titulo,
                chamados.descricao,
                chamados.prioridade,
                chamados.status,
                chamados.criado_em,
                chamados.atualizado_em,
                categorias.nome AS categoria
            FROM chamados

            INNER JOIN categorias
                ON chamados.categoria_id = categorias.id

            INNER JOIN usuarios AS solicitante
                ON chamados.usuario_id = solicitante.id

            LEFT JOIN usuarios AS tecnico
                ON chamados.tecnico_id = tecnico.id

            WHERE chamados.id = $1
        `;

        const parametros = [id];

        if (req.usuario.perfil === 'solicitante') {
            consulta += ' AND chamados.usuario_id = $2';
            parametros.push(req.usuario.id);

        } else if (req.usuario.perfil === 'tecnico') {
            consulta += ' AND chamados.tecnico_id = $2';
            parametros.push(req.usuario.id);

        } else if (req.usuario.perfil !== 'admin') {
            return res.status(403).json({
                mensagem: 'Você não tem permissão para consultar chamados.'
            });
        }

        const resultado = await pool.query(consulta, parametros);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensagem: 'Chamado não encontrado.'
            });
        }

        return res.status(200).json({
            chamado: resultado.rows[0]
        });

    } catch (erro) {
        console.error(erro);

        return res.status(500).json({
            mensagem: 'Erro ao buscar chamado.'
        });
    }
}


// Atualizar status e registrar histórico
async function atualizarStatusChamado(req, res) {
    let conexao;

    try {
        const { id } = req.params;
        const { status } = req.body;

        // Validar ID do chamado
        if (
            !Number.isInteger(Number(id)) ||
            Number(id) <= 0
        ) {
            return res.status(400).json({
                mensagem: 'ID do chamado inválido.'
            });
        }

        // Validar status
        const statusPermitidos = [
            'aberto',
            'em_andamento',
            'aguardando',
            'concluido',
            'cancelado'
        ];

        if (
            typeof status !== 'string' ||
            !statusPermitidos.includes(status)
        ) {
            return res.status(400).json({
                mensagem: 'Status inválido.'
            });
        }

        conexao = await pool.connect();

        await conexao.query('BEGIN');

        // Buscar chamado e verificar permissão conforme o perfil
        let chamadoAtual;

        if (req.usuario.perfil === 'solicitante') {
            chamadoAtual = await conexao.query(
                `SELECT status
                 FROM chamados
                 WHERE id = $1 AND usuario_id = $2
                 FOR UPDATE`,
                [Number(id), req.usuario.id]
            );

        } else if (req.usuario.perfil === 'tecnico') {
            chamadoAtual = await conexao.query(
                `SELECT status
                 FROM chamados
                 WHERE id = $1 AND tecnico_id = $2
                 FOR UPDATE`,
                [Number(id), req.usuario.id]
            );

        } else if (req.usuario.perfil === 'admin') {
            chamadoAtual = await conexao.query(
                `SELECT status
                 FROM chamados
                 WHERE id = $1
                 FOR UPDATE`,
                [Number(id)]
            );

        } else {
            await conexao.query('ROLLBACK');

            return res.status(403).json({
                mensagem: 'Perfil sem permissão para atualizar chamados.'
            });
        }

        // Verificar se o chamado existe e pertence ao usuário
        if (chamadoAtual.rows.length === 0) {
            await conexao.query('ROLLBACK');

            return res.status(404).json({
                mensagem: 'Chamado não encontrado.'
            });
        }

        const statusAnterior = chamadoAtual.rows[0].status;

        // Impedir alterações em chamados finalizados por não administradores
        const statusFinalizados = ['concluido', 'cancelado'];

        if (
            statusFinalizados.includes(statusAnterior) &&
            req.usuario.perfil !== 'admin'
        ) {
            await conexao.query('ROLLBACK');

            return res.status(403).json({
                mensagem: 'Somente administradores podem alterar chamados finalizados.'
            });
        }

        // Impedir atualização para o mesmo status
        if (statusAnterior === status) {
            await conexao.query('ROLLBACK');

            return res.status(400).json({
                mensagem: 'O chamado já possui esse status.'
            });
        }

        // Atualizar status
        const resultado = await conexao.query(
            `UPDATE chamados
             SET status = $1,
                 atualizado_em = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING *`,
            [status, Number(id)]
        );

        // Registrar alteração no histórico
        await conexao.query(
            `INSERT INTO historico_chamados
                (chamado_id, usuario_id, mensagem, status_anterior, status_novo)
             VALUES ($1, $2, $3, $4, $5)`,
            [
                Number(id),
                req.usuario.id,
                `Status alterado de ${statusAnterior} para ${status}.`,
                statusAnterior,
                status
            ]
        );

        await conexao.query('COMMIT');

        return res.status(200).json({
            mensagem: 'Status atualizado e histórico registrado!',
            chamado: resultado.rows[0]
        });

    } catch (erro) {
        if (conexao) {
            await conexao.query('ROLLBACK');
        }

        console.error(erro);

        return res.status(500).json({
            mensagem: 'Erro ao atualizar status do chamado.'
        });

    } finally {
        if (conexao) {
            conexao.release();
        }
    }
}


// Listar histórico de um chamado
async function listarHistoricoChamado(req, res) {
    try {
        const { id } = req.params;

        let consultaChamado = `
            SELECT id
            FROM chamados
            WHERE id = $1
        `;

        const parametros = [id];

        if (req.usuario.perfil === 'solicitante') {
            consultaChamado += ' AND usuario_id = $2';
            parametros.push(req.usuario.id);

        } else if (req.usuario.perfil === 'tecnico') {
            consultaChamado += ' AND tecnico_id = $2';
            parametros.push(req.usuario.id);

        } else if (req.usuario.perfil !== 'admin') {
            return res.status(403).json({
                mensagem: 'Você não tem permissão para consultar este histórico.'
            });
        }

        const chamado = await pool.query(
            consultaChamado,
            parametros
        );

        if (chamado.rows.length === 0) {
            return res.status(404).json({
                mensagem: 'Chamado não encontrado.'
            });
        }

        // Buscar histórico com o nome do usuário responsável
        const resultado = await pool.query(
            `SELECT
                historico_chamados.id,
                historico_chamados.chamado_id,
                historico_chamados.usuario_id,
                usuarios.nome AS usuario,
                historico_chamados.mensagem,
                historico_chamados.status_anterior,
                historico_chamados.status_novo,
                historico_chamados.criado_em
             FROM historico_chamados
             INNER JOIN usuarios
                ON historico_chamados.usuario_id = usuarios.id
             WHERE historico_chamados.chamado_id = $1
             ORDER BY historico_chamados.criado_em ASC`,
            [id]
        );

        return res.status(200).json({
            historico: resultado.rows
        });

    } catch (erro) {
        console.error(erro);

        return res.status(500).json({
            mensagem: 'Erro ao consultar histórico do chamado.'
        });
    }
}


// Atribuir chamado a um técnico
async function atribuirChamado(req, res) {
    let conexao;

    try {
        const { id } = req.params;
        const { tecnico_id } = req.body;

        if (
            !Number.isInteger(Number(tecnico_id)) ||
            Number(tecnico_id) <= 0
        ) {
            return res.status(400).json({
                mensagem: 'ID do técnico inválido.'
            });
        }

        conexao = await pool.connect();

        await conexao.query('BEGIN');

        // Verificar se o usuário existe e possui perfil técnico
        const tecnico = await conexao.query(
            `SELECT id FROM usuarios
             WHERE id = $1 AND perfil = 'tecnico'`,
            [tecnico_id]
        );

        if (tecnico.rows.length === 0) {
            await conexao.query('ROLLBACK');

            return res.status(404).json({
                mensagem: 'Técnico não encontrado.'
            });
        }

        // Verificar se o chamado existe
        const chamado = await conexao.query(
            'SELECT id FROM chamados WHERE id = $1',
            [id]
        );

        if (chamado.rows.length === 0) {
            await conexao.query('ROLLBACK');

            return res.status(404).json({
                mensagem: 'Chamado não encontrado.'
            });
        }

        // Atribuir técnico
        const resultado = await conexao.query(
            `UPDATE chamados
             SET tecnico_id = $1,
                 atualizado_em = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING *`,
            [tecnico_id, id]
        );

        // Registrar atribuição no histórico
        await conexao.query(
            `INSERT INTO historico_chamados
                (chamado_id, usuario_id, mensagem)
             VALUES ($1, $2, $3)`,
            [
                id,
                req.usuario.id,
                `Chamado atribuído ao técnico de ID ${tecnico_id}.`
            ]
        );

        await conexao.query('COMMIT');

        return res.status(200).json({
            mensagem: 'Chamado atribuído com sucesso!',
            chamado: resultado.rows[0]
        });

    } catch (erro) {
        if (conexao) {
            await conexao.query('ROLLBACK');
        }

        console.error(erro);

        return res.status(500).json({
            mensagem: 'Erro ao atribuir chamado.'
        });

    } finally {
        if (conexao) {
            conexao.release();
        }
    }
}


module.exports = {
    abrirChamado,
    listarChamados,
    buscarChamadoPorId,
    atualizarStatusChamado,
    listarHistoricoChamado,
    atribuirChamado
};

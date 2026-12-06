const express = require('express');
const router = express.Router();

const autenticarUsuario = require('../middlewares/authMiddleware');

const verificarPerfil = require('../middlewares/verificarPerfil');

const {
    abrirChamado,
    listarChamados,
    buscarChamadoPorId,
    atualizarStatusChamado,
    listarHistoricoChamado,
    atribuirChamado
} = require('../controllers/chamadosController');

// Abrir chamado (rota protegida)
router.post('/', autenticarUsuario, abrirChamado);

// Listar chamados do usuário autenticado
router.get('/', autenticarUsuario, listarChamados);

// Buscar chamado por ID
router.get('/:id', autenticarUsuario, buscarChamadoPorId);

// Atualizar status do chamado
router.patch('/:id/status', autenticarUsuario, atualizarStatusChamado);

// Consultar histórico de um chamado
router.get('/:id/historico', autenticarUsuario, listarHistoricoChamado);

// Atribuir chamado a um técnico (somente administrador)
router.patch(
    '/:id/atribuir',
    autenticarUsuario,
    verificarPerfil('admin'),
    atribuirChamado
);

module.exports = router;
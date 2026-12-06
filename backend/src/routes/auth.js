const express = require('express');
const router = express.Router();

const {
    cadastrarUsuario,
    loginUsuario
} = require('../controllers/authController');

// Cadastro
router.post('/cadastro', cadastrarUsuario);

// Login
router.post('/login', loginUsuario);

module.exports = router;
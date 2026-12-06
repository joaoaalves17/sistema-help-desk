const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const pool = require('./config/database');
const authRoutes = require('./routes/auth');
const chamadosRoutes = require('./routes/chamados');

// Middlewares globais
app.use(cors());
app.use(express.json());

// Rotas de autenticação
app.use('/auth', authRoutes);
app.use('/chamados', chamadosRoutes);

// Rota inicial
app.get('/', (req, res) => {
    res.json({
        mensagem: 'API do Sistema Help Desk funcionando!'
    });
});

app.get('/teste-banco', async (req, res) => {
    try {
        const resultado = await pool.query('SELECT NOW()');

        res.json({
            mensagem: 'Conexão com PostgreSQL realizada com sucesso!',
            horario: resultado.rows[0].now
        });
    } catch (erro) {
        console.error('Erro ao conectar ao banco:', erro);

        res.status(500).json({
            mensagem: 'Erro ao conectar ao banco de dados.'
        });
    }
});

const PORT = process.env.PORT || 3000;

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Servidor rodando na porta ${PORT}`);
    });
}



module.exports = app;

const request = require('supertest');
const app = require('../src/server');

describe('Testes básicos da API', () => {

    test('Deve retornar mensagem ao acessar a rota principal', async () => {
        const resposta = await request(app).get('/');

        expect(resposta.status).toBe(200);

        expect(resposta.body.mensagem).toBe(
            'API do Sistema Help Desk funcionando!'
        );
    });

    test('Deve confirmar conexão com o banco de dados', async () => {
        const resposta = await request(app).get('/teste-banco');

        expect(resposta.status).toBe(200);

        expect(resposta.body.mensagem).toBe(
            'Conexão com PostgreSQL realizada com sucesso!'
        );
    });

    test('Deve cadastrar um novo usuário com sucesso', async () => {
        const usuario = {
            nome: 'Usuario Teste Jest',
            email: `teste${Date.now()}@email.com`,
            senha: '123456'
        };

        const resposta = await request(app)
            .post('/auth/cadastro')
            .send(usuario);

        expect(resposta.status).toBe(201);

        expect(resposta.body.mensagem).toBe(
            'Usuário cadastrado com sucesso!'
        );

        expect(resposta.body.usuario).toHaveProperty('id');
        expect(resposta.body.usuario.nome).toBe(usuario.nome);
        expect(resposta.body.usuario.email).toBe(usuario.email);
        expect(resposta.body.usuario.perfil).toBe('solicitante');

        expect(resposta.body.usuario).not.toHaveProperty('senha_hash');
    });

    test('Não deve cadastrar usuário sem campos obrigatórios', async () => {
        const resposta = await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Usuario Incompleto'
            });

        expect(resposta.status).toBe(400);

        expect(resposta.body.mensagem).toBe(
            'Nome, email e senha são obrigatórios.'
        );
    });

    test('Não deve permitir cadastro com email duplicado', async () => {
        const email = `duplicado${Date.now()}@email.com`;

        const usuario = {
            nome: 'Primeiro Usuario',
            email,
            senha: '123456'
        };

        const primeiroCadastro = await request(app)
            .post('/auth/cadastro')
            .send(usuario);

        const segundoCadastro = await request(app)
            .post('/auth/cadastro')
            .send(usuario);

        expect(primeiroCadastro.status).toBe(201);
        expect(segundoCadastro.status).toBe(409);

        expect(segundoCadastro.body.mensagem).toBe(
            'Este email já está cadastrado.'
        );
    });

    test('Deve realizar login com sucesso', async () => {
        const email = `login${Date.now()}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Usuario Login',
                email,
                senha: '123456'
            });

        const resposta = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: '123456'
            });

        expect(resposta.status).toBe(200);

        expect(resposta.body.mensagem).toBe(
            'Login realizado com sucesso!'
        );

        expect(resposta.body.token).toBeDefined();

        expect(resposta.body.usuario.email).toBe(email);
        expect(resposta.body.usuario.perfil).toBe('solicitante');

        expect(resposta.body.usuario).not.toHaveProperty('senha_hash');
    });

    test('Não deve realizar login com senha incorreta', async () => {
        const email = `senhaerrada${Date.now()}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Usuario Senha Errada',
                email,
                senha: '123456'
            });

        const resposta = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: 'senha-incorreta'
            });

        expect(resposta.status).toBe(401);

        expect(resposta.body.mensagem).toBe(
            'Email ou senha incorretos.'
        );

        expect(resposta.body.token).toBeUndefined();
    });

    test('Não deve realizar login com email inexistente', async () => {
        const resposta = await request(app)
            .post('/auth/login')
            .send({
                email: `inexistente${Date.now()}@email.com`,
                senha: '123456'
            });

        expect(resposta.status).toBe(401);

        expect(resposta.body.mensagem).toBe(
            'Email ou senha incorretos.'
        );

        expect(resposta.body.token).toBeUndefined();
    });

    test('Não deve realizar login sem campos obrigatórios', async () => {
        const resposta = await request(app)
            .post('/auth/login')
            .send({
                email: ''
            });

        expect(resposta.status).toBe(400);

        expect(resposta.body.mensagem).toBe(
            'Email e senha são obrigatórios.'
        );

        expect(resposta.body.token).toBeUndefined();
    });

    test('Não deve permitir listar chamados sem token', async () => {
        const resposta = await request(app)
            .get('/chamados');

        expect(resposta.status).toBe(401);

        expect(resposta.body.mensagem).toBe(
            'Token não informado.'
        );
    });

    test('Não deve permitir listar chamados com token inválido', async () => {
        const resposta = await request(app)
            .get('/chamados')
            .set('Authorization', 'Bearer token_invalido');

        expect(resposta.status).toBe(401);

        expect(resposta.body.mensagem).toBe(
            'Token inválido ou expirado.'
        );
    });

    test('Não deve permitir acesso com formato de token inválido', async () => {
        const resposta = await request(app)
            .get('/chamados')
            .set('Authorization', 'Token qualquer_valor');

        expect(resposta.status).toBe(401);

        expect(resposta.body.mensagem).toBe(
            'Formato do token inválido.'
        );
    });

    test('Deve permitir listar chamados com token válido', async () => {
        const email = `listagem${Date.now()}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Usuario Listagem',
                email,
                senha: '123456'
            });

        const login = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: '123456'
            });

        const resposta = await request(app)
            .get('/chamados')
            .set('Authorization', `Bearer ${login.body.token}`);

        expect(resposta.status).toBe(200);
        expect(resposta.body).toHaveProperty('chamados');
        expect(Array.isArray(resposta.body.chamados)).toBe(true);
    });

    test('Deve armazenar a senha criptografada no banco', async () => {
        const email = `hash${Date.now()}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Usuario Hash',
                email,
                senha: '123456'
            });

        const resultado = await require('../src/config/database').query(
            'SELECT senha_hash FROM usuarios WHERE email = $1',
            [email]
        );

        expect(resultado.rows.length).toBe(1);
        expect(resultado.rows[0].senha_hash).not.toBe('123456');
        expect(resultado.rows[0].senha_hash).toMatch(/^\$2[aby]\$/);
    });

    test('Não deve permitir definir perfil de administrador no cadastro', async () => {
        const resposta = await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Usuario Teste Perfil',
                email: `perfil${Date.now()}@email.com`,
                senha: '123456',
                perfil: 'admin'
            });

        expect(resposta.status).toBe(201);
        expect(resposta.body.usuario.perfil).toBe('solicitante');
    });

    test('Solicitante não deve visualizar chamado de outro usuário', async () => {
        const sufixo = Date.now();

        const emailA = `usuarioA${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Usuario A',
                email: emailA,
                senha: '123456'
            });

        const loginA = await request(app)
            .post('/auth/login')
            .send({
                email: emailA,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${loginA.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Chamado de teste automatizado',
                descricao: 'Teste de permissão entre usuários.',
                prioridade: 'media'
            });

        expect(chamado.status).toBe(201);

        const emailB = `usuarioB${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Usuario B',
                email: emailB,
                senha: '123456'
            });

        const loginB = await request(app)
            .post('/auth/login')
            .send({
                email: emailB,
                senha: '123456'
            });

        const resposta = await request(app)
            .get(`/chamados/${chamado.body.chamado.id}`)
            .set('Authorization', `Bearer ${loginB.body.token}`);

        expect(resposta.status).toBe(404);

        expect(resposta.body.mensagem).toBe(
            'Chamado não encontrado.'
        );
    });

    test('Solicitante não deve visualizar histórico de chamado de outro usuário', async () => {
        const sufixo = Date.now();

        const emailA = `historicoA${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Usuario Historico A',
                email: emailA,
                senha: '123456'
            });

        const loginA = await request(app)
            .post('/auth/login')
            .send({
                email: emailA,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${loginA.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Teste de histórico',
                descricao: 'Chamado para testar permissão de histórico.',
                prioridade: 'media'
            });

        const emailB = `historicoB${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Usuario Historico B',
                email: emailB,
                senha: '123456'
            });

        const loginB = await request(app)
            .post('/auth/login')
            .send({
                email: emailB,
                senha: '123456'
            });

        const resposta = await request(app)
            .get(`/chamados/${chamado.body.chamado.id}/historico`)
            .set('Authorization', `Bearer ${loginB.body.token}`);

        expect(resposta.status).toBe(404);

        expect(resposta.body.mensagem).toBe(
            'Chamado não encontrado.'
        );
    });

    test('Técnico não deve visualizar chamado não atribuído a ele', async () => {
        const sufixo = Date.now();

        const emailSolicitante = `solicitante${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Solicitante Teste',
                email: emailSolicitante,
                senha: '123456'
            });

        const loginSolicitante = await request(app)
            .post('/auth/login')
            .send({
                email: emailSolicitante,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${loginSolicitante.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Chamado sem técnico',
                descricao: 'Teste de permissão para técnicos.',
                prioridade: 'media'
            });

        expect(chamado.status).toBe(201);

        const emailTecnico = `tecnico${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Tecnico Teste',
                email: emailTecnico,
                senha: '123456'
            });

        const pool = require('../src/config/database');

        await pool.query(
            'UPDATE usuarios SET perfil = $1 WHERE email = $2',
            ['tecnico', emailTecnico]
        );

        const loginTecnico = await request(app)
            .post('/auth/login')
            .send({
                email: emailTecnico,
                senha: '123456'
            });

        const resposta = await request(app)
            .get(`/chamados/${chamado.body.chamado.id}`)
            .set('Authorization', `Bearer ${loginTecnico.body.token}`);

        expect(resposta.status).toBe(404);

        expect(resposta.body.mensagem).toBe(
            'Chamado não encontrado.'
        );
    });

    test('Técnico não deve visualizar histórico de chamado não atribuído a ele', async () => {
        const sufixo = Date.now();

        const emailSolicitante = `solHistorico${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Solicitante Historico',
                email: emailSolicitante,
                senha: '123456'
            });

        const loginSolicitante = await request(app)
            .post('/auth/login')
            .send({
                email: emailSolicitante,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${loginSolicitante.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Teste histórico técnico',
                descricao: 'Chamado para validar acesso ao histórico.',
                prioridade: 'media'
            });

        const emailTecnico = `tecHistorico${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Tecnico Historico',
                email: emailTecnico,
                senha: '123456'
            });

        const pool = require('../src/config/database');

        await pool.query(
            'UPDATE usuarios SET perfil = $1 WHERE email = $2',
            ['tecnico', emailTecnico]
        );

        const loginTecnico = await request(app)
            .post('/auth/login')
            .send({
                email: emailTecnico,
                senha: '123456'
            });

        const resposta = await request(app)
            .get(`/chamados/${chamado.body.chamado.id}/historico`)
            .set('Authorization', `Bearer ${loginTecnico.body.token}`);

        expect(resposta.status).toBe(404);

        expect(resposta.body.mensagem).toBe(
            'Chamado não encontrado.'
        );
    });

    test('Administrador deve conseguir visualizar chamado de qualquer usuário', async () => {
        const sufixo = Date.now();

        const emailSolicitante = `solAdmin${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Solicitante Admin Teste',
                email: emailSolicitante,
                senha: '123456'
            });

        const loginSolicitante = await request(app)
            .post('/auth/login')
            .send({
                email: emailSolicitante,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${loginSolicitante.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Chamado para teste administrativo',
                descricao: 'Teste de acesso do administrador.',
                prioridade: 'media'
            });

        expect(chamado.status).toBe(201);

        const emailAdmin = `admin${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Administrador Teste',
                email: emailAdmin,
                senha: '123456'
            });

        const pool = require('../src/config/database');

        await pool.query(
            'UPDATE usuarios SET perfil = $1 WHERE email = $2',
            ['admin', emailAdmin]
        );

        const loginAdmin = await request(app)
            .post('/auth/login')
            .send({
                email: emailAdmin,
                senha: '123456'
            });

        const resposta = await request(app)
            .get(`/chamados/${chamado.body.chamado.id}`)
            .set('Authorization', `Bearer ${loginAdmin.body.token}`);

        expect(resposta.status).toBe(200);

        expect(resposta.body.chamado.id).toBe(
            chamado.body.chamado.id
        );
    });

    test('Administrador deve conseguir visualizar histórico de qualquer chamado', async () => {
        const sufixo = Date.now();

        const emailSolicitante = `solHistAdmin${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Solicitante Historico Admin',
                email: emailSolicitante,
                senha: '123456'
            });

        const loginSolicitante = await request(app)
            .post('/auth/login')
            .send({
                email: emailSolicitante,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${loginSolicitante.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Histórico administrativo',
                descricao: 'Teste de acesso administrativo ao histórico.',
                prioridade: 'media'
            });

        expect(chamado.status).toBe(201);

        const emailAdmin = `adminHist${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Admin Historico',
                email: emailAdmin,
                senha: '123456'
            });

        const pool = require('../src/config/database');

        await pool.query(
            'UPDATE usuarios SET perfil = $1 WHERE email = $2',
            ['admin', emailAdmin]
        );

        const loginAdmin = await request(app)
            .post('/auth/login')
            .send({
                email: emailAdmin,
                senha: '123456'
            });

        const resposta = await request(app)
            .get(`/chamados/${chamado.body.chamado.id}/historico`)
            .set('Authorization', `Bearer ${loginAdmin.body.token}`);

        expect(resposta.status).toBe(200);
        expect(resposta.body.historico).toBeDefined();
        expect(Array.isArray(resposta.body.historico)).toBe(true);
    });

    test('Solicitante deve conseguir atualizar status do próprio chamado', async () => {
        const sufixo = Date.now();
        const email = `statusSol${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Solicitante Status',
                email,
                senha: '123456'
            });

        const login = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Teste de atualização de status',
                descricao: 'Chamado para testar atualização.',
                prioridade: 'media'
            });

        const resposta = await request(app)
            .patch(`/chamados/${chamado.body.chamado.id}/status`)
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                status: 'cancelado'
            });

        expect(resposta.status).toBe(200);
        expect(resposta.body.chamado.status).toBe('cancelado');
    });

    test('Solicitante não deve atualizar status de chamado de outro usuário', async () => {
        const sufixo = Date.now();

        const emailA = `statusA${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Solicitante A',
                email: emailA,
                senha: '123456'
            });

        const loginA = await request(app)
            .post('/auth/login')
            .send({
                email: emailA,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${loginA.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Chamado de outro usuário',
                descricao: 'Teste de proteção na atualização.',
                prioridade: 'media'
            });

        const emailB = `statusB${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Solicitante B',
                email: emailB,
                senha: '123456'
            });

        const loginB = await request(app)
            .post('/auth/login')
            .send({
                email: emailB,
                senha: '123456'
            });

        const resposta = await request(app)
            .patch(`/chamados/${chamado.body.chamado.id}/status`)
            .set('Authorization', `Bearer ${loginB.body.token}`)
            .send({
                status: 'cancelado'
            });

        expect(resposta.status).toBe(404);

        expect(resposta.body.mensagem).toBe(
            'Chamado não encontrado.'
        );
    });

    test('Técnico deve conseguir atualizar status de chamado atribuído a ele', async () => {
        const sufixo = Date.now();

        const emailSolicitante = `solTecStatus${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Solicitante Tecnico Status',
                email: emailSolicitante,
                senha: '123456'
            });

        const loginSolicitante = await request(app)
            .post('/auth/login')
            .send({
                email: emailSolicitante,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${loginSolicitante.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Chamado para técnico',
                descricao: 'Teste de atualização pelo técnico.',
                prioridade: 'media'
            });

        const emailTecnico = `tecStatus${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Tecnico Status',
                email: emailTecnico,
                senha: '123456'
            });

        const pool = require('../src/config/database');

        await pool.query(
            'UPDATE usuarios SET perfil = $1 WHERE email = $2',
            ['tecnico', emailTecnico]
        );

        const loginTecnico = await request(app)
            .post('/auth/login')
            .send({
                email: emailTecnico,
                senha: '123456'
            });

        const emailAdmin = `adminStatus${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Admin Status',
                email: emailAdmin,
                senha: '123456'
            });

        await pool.query(
            'UPDATE usuarios SET perfil = $1 WHERE email = $2',
            ['admin', emailAdmin]
        );

        const loginAdmin = await request(app)
            .post('/auth/login')
            .send({
                email: emailAdmin,
                senha: '123456'
            });

        await request(app)
            .patch(`/chamados/${chamado.body.chamado.id}/atribuir`)
            .set('Authorization', `Bearer ${loginAdmin.body.token}`)
            .send({
                tecnico_id: loginTecnico.body.usuario.id
            });

        const resposta = await request(app)
            .patch(`/chamados/${chamado.body.chamado.id}/status`)
            .set('Authorization', `Bearer ${loginTecnico.body.token}`)
            .send({
                status: 'em_andamento'
            });

        expect(resposta.status).toBe(200);
        expect(resposta.body.chamado.status).toBe('em_andamento');
    });

    test('Técnico não deve atualizar chamado atribuído a outro técnico', async () => {
        const sufixo = Date.now();
        const pool = require('../src/config/database');

        const emailSolicitante = `solOutroTec${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Solicitante Teste',
                email: emailSolicitante,
                senha: '123456'
            });

        const loginSolicitante = await request(app)
            .post('/auth/login')
            .send({
                email: emailSolicitante,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${loginSolicitante.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Chamado de outro técnico',
                descricao: 'Teste de permissão entre técnicos.',
                prioridade: 'media'
            });

        const emailTecnicoA = `tecA${sufixo}@email.com`;
        const emailTecnicoB = `tecB${sufixo}@email.com`;

        for (const email of [emailTecnicoA, emailTecnicoB]) {
            await request(app)
                .post('/auth/cadastro')
                .send({
                    nome: 'Tecnico Teste',
                    email,
                    senha: '123456'
                });

            await pool.query(
                'UPDATE usuarios SET perfil = $1 WHERE email = $2',
                ['tecnico', email]
            );
        }

        const loginA = await request(app)
            .post('/auth/login')
            .send({
                email: emailTecnicoA,
                senha: '123456'
            });

        const loginB = await request(app)
            .post('/auth/login')
            .send({
                email: emailTecnicoB,
                senha: '123456'
            });

        const emailAdmin = `adminOutroTec${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Admin Teste',
                email: emailAdmin,
                senha: '123456'
            });

        await pool.query(
            'UPDATE usuarios SET perfil = $1 WHERE email = $2',
            ['admin', emailAdmin]
        );

        const loginAdmin = await request(app)
            .post('/auth/login')
            .send({
                email: emailAdmin,
                senha: '123456'
            });

        await request(app)
            .patch(`/chamados/${chamado.body.chamado.id}/atribuir`)
            .set('Authorization', `Bearer ${loginAdmin.body.token}`)
            .send({
                tecnico_id: loginA.body.usuario.id
            });

        const resposta = await request(app)
            .patch(`/chamados/${chamado.body.chamado.id}/status`)
            .set('Authorization', `Bearer ${loginB.body.token}`)
            .send({
                status: 'em_andamento'
            });

        expect(resposta.status).toBe(404);

        expect(resposta.body.mensagem).toBe(
            'Chamado não encontrado.'
        );
    });

    test('Administrador deve conseguir atualizar status de qualquer chamado', async () => {
        const sufixo = Date.now();
        const pool = require('../src/config/database');

        const emailSolicitante = `solAdminStatus${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Solicitante Admin Status',
                email: emailSolicitante,
                senha: '123456'
            });

        const loginSolicitante = await request(app)
            .post('/auth/login')
            .send({
                email: emailSolicitante,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${loginSolicitante.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Chamado para administrador',
                descricao: 'Teste de atualização administrativa.',
                prioridade: 'media'
            });

        const emailAdmin = `adminAtualiza${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Administrador Atualiza',
                email: emailAdmin,
                senha: '123456'
            });

        await pool.query(
            'UPDATE usuarios SET perfil = $1 WHERE email = $2',
            ['admin', emailAdmin]
        );

        const loginAdmin = await request(app)
            .post('/auth/login')
            .send({
                email: emailAdmin,
                senha: '123456'
            });

        const resposta = await request(app)
            .patch(`/chamados/${chamado.body.chamado.id}/status`)
            .set('Authorization', `Bearer ${loginAdmin.body.token}`)
            .send({
                status: 'em_andamento'
            });

        expect(resposta.status).toBe(200);
        expect(resposta.body.chamado.status).toBe('em_andamento');
    });

    test('Não deve atualizar chamado sem informar status', async () => {
        const sufixo = Date.now();
        const email = `semStatus${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Teste Sem Status',
                email,
                senha: '123456'
            });

        const login = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Teste de status obrigatório',
                descricao: 'Chamado para testar validação.',
                prioridade: 'media'
            });

        const resposta = await request(app)
            .patch(`/chamados/${chamado.body.chamado.id}/status`)
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({});

        expect(resposta.status).toBe(400);
    });

    test('Não deve atualizar chamado com status inválido', async () => {
        const sufixo = Date.now();
        const email = `statusInvalido${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Teste Status Inválido',
                email,
                senha: '123456'
            });

        const login = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Teste de status inválido',
                descricao: 'Validação de status.',
                prioridade: 'media'
            });

        const resposta = await request(app)
            .patch(`/chamados/${chamado.body.chamado.id}/status`)
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                status: 'em_analise'
            });

        expect(resposta.status).toBe(400);
    });

    test('Solicitante não deve alterar chamado já concluído', async () => {
        const sufixo = Date.now();
        const email = `concluido${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Teste Chamado Concluído',
                email,
                senha: '123456'
            });

        const login = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Chamado concluído',
                descricao: 'Teste de bloqueio após conclusão.',
                prioridade: 'media'
            });

        const idChamado = chamado.body.chamado.id;

        await require('../src/config/database').query(
            'UPDATE chamados SET status = $1 WHERE id = $2',
            ['concluido', idChamado]
        );

        const resposta = await request(app)
            .patch(`/chamados/${idChamado}/status`)
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                status: 'aberto'
            });

        expect(resposta.status).toBe(403);
    });

    test('Solicitante não deve alterar chamado já cancelado', async () => {
        const sufixo = Date.now();
        const email = `cancelado${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Teste Chamado Cancelado',
                email,
                senha: '123456'
            });

        const login = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Chamado cancelado',
                descricao: 'Teste de bloqueio após cancelamento.',
                prioridade: 'media'
            });

        const idChamado = chamado.body.chamado.id;

        await require('../src/config/database').query(
            'UPDATE chamados SET status = $1 WHERE id = $2',
            ['cancelado', idChamado]
        );

        const resposta = await request(app)
            .patch(`/chamados/${idChamado}/status`)
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                status: 'aberto'
            });

        expect(resposta.status).toBe(403);
    });

    test('Técnico não deve alterar chamado já concluído', async () => {
        const sufixo = Date.now();
        const pool = require('../src/config/database');

        const emailSolicitante = `solTecnicoConcluido${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Solicitante Teste',
                email: emailSolicitante,
                senha: '123456'
            });

        const loginSolicitante = await request(app)
            .post('/auth/login')
            .send({
                email: emailSolicitante,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${loginSolicitante.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Chamado concluído para técnico',
                descricao: 'Teste de bloqueio para técnico.',
                prioridade: 'media'
            });

        const idChamado = chamado.body.chamado.id;

        const emailTecnico = `tecnicoConcluido${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Técnico Teste',
                email: emailTecnico,
                senha: '123456'
            });

        await pool.query(
            'UPDATE usuarios SET perfil = $1 WHERE email = $2',
            ['tecnico', emailTecnico]
        );

        const loginTecnico = await request(app)
            .post('/auth/login')
            .send({
                email: emailTecnico,
                senha: '123456'
            });

        await pool.query(
            'UPDATE chamados SET tecnico_id = (SELECT id FROM usuarios WHERE email = $1) WHERE id = $2',
            [emailTecnico, idChamado]
        );

        await pool.query(
            'UPDATE chamados SET status = $1 WHERE id = $2',
            ['concluido', idChamado]
        );

        const resposta = await request(app)
            .patch(`/chamados/${idChamado}/status`)
            .set('Authorization', `Bearer ${loginTecnico.body.token}`)
            .send({
                status: 'aberto'
            });

        expect(resposta.status).toBe(403);
    });

    test('Técnico não deve alterar chamado já cancelado', async () => {
        const sufixo = Date.now();
        const pool = require('../src/config/database');

        const emailSolicitante = `solTecnicoCancelado${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Solicitante Teste',
                email: emailSolicitante,
                senha: '123456'
            });

        const loginSolicitante = await request(app)
            .post('/auth/login')
            .send({
                email: emailSolicitante,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${loginSolicitante.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Chamado cancelado para técnico',
                descricao: 'Teste de bloqueio para técnico.',
                prioridade: 'media'
            });

        const idChamado = chamado.body.chamado.id;

        const emailTecnico = `tecnicoCancelado${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Técnico Teste',
                email: emailTecnico,
                senha: '123456'
            });

        await pool.query(
            'UPDATE usuarios SET perfil = $1 WHERE email = $2',
            ['tecnico', emailTecnico]
        );

        const loginTecnico = await request(app)
            .post('/auth/login')
            .send({
                email: emailTecnico,
                senha: '123456'
            });

        await pool.query(
            'UPDATE chamados SET tecnico_id = (SELECT id FROM usuarios WHERE email = $1) WHERE id = $2',
            [emailTecnico, idChamado]
        );

        await pool.query(
            'UPDATE chamados SET status = $1 WHERE id = $2',
            ['cancelado', idChamado]
        );

        const resposta = await request(app)
            .patch(`/chamados/${idChamado}/status`)
            .set('Authorization', `Bearer ${loginTecnico.body.token}`)
            .send({
                status: 'aberto'
            });

        expect(resposta.status).toBe(403);
    });

    test('Administrador deve conseguir reabrir chamado concluído', async () => {
        const sufixo = Date.now();
        const pool = require('../src/config/database');

        const emailSolicitante = `solReabrir${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Solicitante Reabrir',
                email: emailSolicitante,
                senha: '123456'
            });

        const loginSolicitante = await request(app)
            .post('/auth/login')
            .send({
                email: emailSolicitante,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${loginSolicitante.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Chamado para reabertura',
                descricao: 'Teste de reabertura administrativa.',
                prioridade: 'media'
            });

        const idChamado = chamado.body.chamado.id;

        await pool.query(
            'UPDATE chamados SET status = $1 WHERE id = $2',
            ['concluido', idChamado]
        );

        const emailAdmin = `adminReabrir${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Administrador Reabrir',
                email: emailAdmin,
                senha: '123456'
            });

        await pool.query(
            'UPDATE usuarios SET perfil = $1 WHERE email = $2',
            ['admin', emailAdmin]
        );

        const loginAdmin = await request(app)
            .post('/auth/login')
            .send({
                email: emailAdmin,
                senha: '123456'
            });

        const resposta = await request(app)
            .patch(`/chamados/${idChamado}/status`)
            .set('Authorization', `Bearer ${loginAdmin.body.token}`)
            .send({
                status: 'aberto'
            });

        expect(resposta.status).toBe(200);
        expect(resposta.body.chamado.status).toBe('aberto');
    });

    test('Administrador deve conseguir reabrir chamado cancelado', async () => {
        const sufixo = Date.now();
        const pool = require('../src/config/database');

        const emailSolicitante = `solReabrirCancelado${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Solicitante Reabrir',
                email: emailSolicitante,
                senha: '123456'
            });

        const loginSolicitante = await request(app)
            .post('/auth/login')
            .send({
                email: emailSolicitante,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${loginSolicitante.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Chamado cancelado para reabertura',
                descricao: 'Teste de reabertura administrativa.',
                prioridade: 'media'
            });

        const idChamado = chamado.body.chamado.id;

        await pool.query(
            'UPDATE chamados SET status = $1 WHERE id = $2',
            ['cancelado', idChamado]
        );

        const emailAdmin = `adminReabrirCancelado${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Administrador Reabrir',
                email: emailAdmin,
                senha: '123456'
            });

        await pool.query(
            'UPDATE usuarios SET perfil = $1 WHERE email = $2',
            ['admin', emailAdmin]
        );

        const loginAdmin = await request(app)
            .post('/auth/login')
            .send({
                email: emailAdmin,
                senha: '123456'
            });

        const resposta = await request(app)
            .patch(`/chamados/${idChamado}/status`)
            .set('Authorization', `Bearer ${loginAdmin.body.token}`)
            .send({
                status: 'aberto'
            });

        expect(resposta.status).toBe(200);
        expect(resposta.body.chamado.status).toBe('aberto');
    });

    test('Deve registrar alteração de status no histórico', async () => {
        const sufixo = Date.now();
        const email = `historicoStatus${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Teste Histórico',
                email,
                senha: '123456'
            });

        const login = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Teste de histórico',
                descricao: 'Verificar registro de alteração.',
                prioridade: 'media'
            });

        const idChamado = chamado.body.chamado.id;

        const atualizacao = await request(app)
            .patch(`/chamados/${idChamado}/status`)
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                status: 'em_andamento'
            });

        expect(atualizacao.status).toBe(200);

        const historico = await request(app)
            .get(`/chamados/${idChamado}/historico`)
            .set('Authorization', `Bearer ${login.body.token}`);

        expect(historico.status).toBe(200);
        expect(historico.body.historico).toHaveLength(2);

        expect(historico.body.historico[0].mensagem)
            .toBe('Chamado criado.');

        expect(historico.body.historico[1].status_anterior)
            .toBe('aberto');

        expect(historico.body.historico[1].status_novo)
            .toBe('em_andamento');
    });

    test('Histórico deve identificar o usuário que alterou o status', async () => {
        const sufixo = Date.now();
        const email = `autorHistorico${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Teste Autor Histórico',
                email,
                senha: '123456'
            });

        const login = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Teste identificação do autor',
                descricao: 'Verificar usuário responsável pelo histórico.',
                prioridade: 'media'
            });

        const idChamado = chamado.body.chamado.id;

        await request(app)
            .patch(`/chamados/${idChamado}/status`)
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                status: 'em_andamento'
            });

        const historico = await request(app)
            .get(`/chamados/${idChamado}/historico`)
            .set('Authorization', `Bearer ${login.body.token}`);

        expect(historico.status).toBe(200);

        const registroStatus = historico.body.historico.find(
            item => item.status_novo === 'em_andamento'
        );

        expect(registroStatus.usuario_id).toBe(login.body.usuario.id);
    });

    test('Histórico deve registrar mensagem da alteração de status', async () => {
        const sufixo = Date.now();
        const email = `mensagemHistorico${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Teste Mensagem Histórico',
                email,
                senha: '123456'
            });

        const login = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Teste mensagem histórico',
                descricao: 'Verificar mensagem registrada.',
                prioridade: 'media'
            });

        const idChamado = chamado.body.chamado.id;

        await request(app)
            .patch(`/chamados/${idChamado}/status`)
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                status: 'em_andamento'
            });

        const historico = await request(app)
            .get(`/chamados/${idChamado}/historico`)
            .set('Authorization', `Bearer ${login.body.token}`);

        expect(historico.status).toBe(200);
        expect(historico.body.historico).toHaveLength(2);

        expect(historico.body.historico[1].mensagem)
            .toBe('Status alterado de aberto para em_andamento.');
    });

    test('Histórico deve registrar a data da alteração', async () => {
        const sufixo = Date.now();
        const email = `dataHistorico${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Teste Data Histórico',
                email,
                senha: '123456'
            });

        const login = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Teste data histórico',
                descricao: 'Verificar data registrada.',
                prioridade: 'media'
            });

        const idChamado = chamado.body.chamado.id;

        await request(app)
            .patch(`/chamados/${idChamado}/status`)
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                status: 'em_andamento'
            });

        const historico = await request(app)
            .get(`/chamados/${idChamado}/historico`)
            .set('Authorization', `Bearer ${login.body.token}`);

        expect(historico.status).toBe(200);

        const registroStatus = historico.body.historico.find(
            item => item.status_novo === 'em_andamento'
        );

        expect(registroStatus.criado_em).toBeDefined();

        expect(
            new Date(registroStatus.criado_em).getTime()
        ).not.toBeNaN();
    });

    test('Histórico deve apresentar alterações em ordem cronológica', async () => {
        const sufixo = Date.now();
        const email = `ordemHistorico${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Teste Ordem Histórico',
                email,
                senha: '123456'
            });

        const login = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Teste ordem cronológica',
                descricao: 'Verificar ordem dos registros.',
                prioridade: 'media'
            });

        const idChamado = chamado.body.chamado.id;

        await request(app)
            .patch(`/chamados/${idChamado}/status`)
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({ status: 'em_andamento' });

        await request(app)
            .patch(`/chamados/${idChamado}/status`)
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({ status: 'aguardando' });

        const historico = await request(app)
            .get(`/chamados/${idChamado}/historico`)
            .set('Authorization', `Bearer ${login.body.token}`);

        expect(historico.status).toBe(200);
        expect(historico.body.historico).toHaveLength(3);

        const primeiro = historico.body.historico[0];
        const segundo = historico.body.historico[1];
        const terceiro = historico.body.historico[2];

        expect(primeiro.mensagem).toBe('Chamado criado.');

        expect(segundo.status_anterior).toBe('aberto');
        expect(segundo.status_novo).toBe('em_andamento');

        expect(terceiro.status_anterior).toBe('em_andamento');
        expect(terceiro.status_novo).toBe('aguardando');

        expect(
            new Date(primeiro.criado_em).getTime()
        ).toBeLessThanOrEqual(
            new Date(segundo.criado_em).getTime()
        );

        expect(
            new Date(segundo.criado_em).getTime()
        ).toBeLessThanOrEqual(
            new Date(terceiro.criado_em).getTime()
        );
    });

    test('Chamado novo deve possuir histórico de abertura', async () => {
        const sufixo = Date.now();
        const email = `historicoVazio${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Teste Histórico Vazio',
                email,
                senha: '123456'
            });

        const login = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Chamado com histórico',
                descricao: 'Teste de histórico de abertura.',
                prioridade: 'media'
            });

        const idChamado = chamado.body.chamado.id;

        const historico = await request(app)
            .get(`/chamados/${idChamado}/historico`)
            .set('Authorization', `Bearer ${login.body.token}`);

        expect(historico.status).toBe(200);
        expect(historico.body.historico).toHaveLength(1);

        expect(historico.body.historico[0].mensagem)
            .toBe('Chamado criado.');

        expect(historico.body.historico[0].usuario_id)
            .toBe(login.body.usuario.id);

        expect(historico.body.historico[0].status_anterior)
            .toBeNull();

        expect(historico.body.historico[0].status_novo)
            .toBeNull();
    });

    test('Histórico deve manter todas as alterações de status do chamado', async () => {
        const sufixo = Date.now();
        const email = `historicoCompleto${sufixo}@email.com`;

        await request(app)
            .post('/auth/cadastro')
            .send({
                nome: 'Teste Histórico Completo',
                email,
                senha: '123456'
            });

        const login = await request(app)
            .post('/auth/login')
            .send({
                email,
                senha: '123456'
            });

        const chamado = await request(app)
            .post('/chamados')
            .set('Authorization', `Bearer ${login.body.token}`)
            .send({
                categoria_id: 1,
                titulo: 'Teste histórico completo',
                descricao: 'Verificar todas as alterações de status.',
                prioridade: 'media'
            });

        const idChamado = chamado.body.chamado.id;

        const status = ['em_andamento', 'aguardando', 'concluido'];

        for (const novoStatus of status) {
            const resposta = await request(app)
                .patch(`/chamados/${idChamado}/status`)
                .set('Authorization', `Bearer ${login.body.token}`)
                .send({ status: novoStatus });

            expect(resposta.status).toBe(200);
        }

        const historico = await request(app)
            .get(`/chamados/${idChamado}/historico`)
            .set('Authorization', `Bearer ${login.body.token}`);

        expect(historico.status).toBe(200);
        expect(historico.body.historico).toHaveLength(4);

        expect(
            historico.body.historico.map(item => item.mensagem)
        ).toEqual([
            'Chamado criado.',
            'Status alterado de aberto para em_andamento.',
            'Status alterado de em_andamento para aguardando.',
            'Status alterado de aguardando para concluido.'
        ]);

        expect(
            historico.body.historico.map(item => item.status_novo)
        ).toEqual([
            null,
            'em_andamento',
            'aguardando',
            'concluido'
        ]);
    });

    afterAll(async () => {
        await require('../src/config/database').end();
    });

});

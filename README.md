# Sistema Help Desk

Sistema de Help Desk desenvolvido como projeto de portfólio, com o objetivo de facilitar o gerenciamento de chamados de suporte técnico.

A aplicação possui uma API REST desenvolvida com Node.js, Express e PostgreSQL, com autenticação de usuários, controle de permissões por perfil e gerenciamento de chamados.

# Sistema Help Desk

Sistema de Help Desk desenvolvido como projeto de portfólio, com o objetivo de facilitar o gerenciamento de chamados de suporte técnico.

A aplicação possui uma API REST desenvolvida com Node.js, Express e PostgreSQL, com autenticação de usuários, controle de permissões por perfil e gerenciamento de chamados.

## Tecnologias utilizadas

- **Node.js** — ambiente de execução JavaScript.
- **Express** — criação e gerenciamento das rotas da API.
- **PostgreSQL** — banco de dados relacional.
- **bcrypt** — criptografia de senhas.
- **JWT (JSON Web Token)** — autenticação de usuários.
- **Jest** — execução de testes automatizados.
- **Supertest** — testes das rotas HTTP.

## Funcionalidades

- Cadastro de usuários.
- Login com autenticação JWT.
- Criptografia de senhas com bcrypt.
- Controle de acesso por perfil:
  - Solicitante.
  - Técnico.
  - Administrador.
- Abertura de chamados de suporte.
- Listagem e consulta de chamados.
- Atribuição de chamados aos técnicos.
- Atualização do status dos chamados.
- Registro de histórico das alterações.
- Controle de permissões para acesso aos chamados.
- Validação de dados e tratamento de erros.
- Testes automatizados das rotas e funcionalidades.

## Testes automatizados

O projeto possui testes automatizados desenvolvidos com Jest e Supertest.

Atualmente, são **41 testes automatizados aprovados**, cobrindo:

- Cadastro e autenticação de usuários.
- Validação de dados.
- Segurança e permissões por perfil.
- Abertura e consulta de chamados.
- Atualização de status.
- Atribuição de chamados.
- Registro e consulta do histórico.
- Tratamento de erros e respostas HTTP.

## Instalação e execução

### Pré-requisitos

- Node.js instalado.
- PostgreSQL instalado e configurado.
- Git instalado.

### 1. Clonar o repositório

```bash
git clone https://github.com/joaoaalves17/sistema-help-desk.git
```

### 2. Entrar na pasta do backend

```bash
cd sistema-help-desk/backend
```

### 3. Instalar as dependências

```bash
npm install
```

### 4. Configurar as variáveis de ambiente

Crie um arquivo `.env` com base no `.env.example` e configure as credenciais do PostgreSQL e a chave secreta JWT.

### 5. Configurar o banco de dados

Crie o banco de dados `help_desk` no PostgreSQL e execute o script `database.sql`.

### 6. Iniciar o servidor

```bash
npm run dev
```

O backend será iniciado na porta 3000.

## Endpoints da API

### Autenticação

| Método | Rota | Descrição |
|---|---|---|
| POST | `/auth/cadastro` | Cadastrar usuário |
| POST | `/auth/login` | Realizar login |

### Chamados

| Método | Rota | Descrição |
|---|---|---|
| POST | `/chamados` | Abrir chamado |
| GET | `/chamados` | Listar chamados |
| GET | `/chamados/:id` | Consultar chamado específico |
| PATCH | `/chamados/:id/status` | Atualizar status |
| GET | `/chamados/:id/historico` | Consultar histórico |
| PATCH | `/chamados/:id/atribuir` | Atribuir chamado a um técnico (admin) |

### Outras rotas

| Método | Rota | Descrição |
|---|---|---|
| GET | `/` | Verificar se a API está funcionando |
| GET | `/teste-banco` | Verificar conexão com o banco de dados |

**Observação:** as rotas de chamados exigem autenticação por token JWT. O acesso também depende do perfil do usuário.
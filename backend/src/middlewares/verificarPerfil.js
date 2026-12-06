function verificarPerfil(...perfisPermitidos) {
    return (req, res, next) => {
        if (!req.usuario || !perfisPermitidos.includes(req.usuario.perfil)) {
            return res.status(403).json({
                mensagem: 'Você não tem permissão para realizar esta operação.'
            });
        }

        return next();
    };
}

module.exports = verificarPerfil;
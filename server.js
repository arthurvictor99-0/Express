const express = require('express');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const app = express();

// Permite que o Express entenda JSON no corpo das requisições
app.use(express.json());

// ==========================================
// ROTA POST: CRIAR USUÁRIO E PERFIL (Nested Insert)
// ==========================================
app.post('/usuarios', async (req, res) => {
    try {
        const { nome, email, senha, perfil_nome } = req.body;

        // Regra: Não permitir email duplicado
        const emailExiste = await prisma.usuario.findUnique({ where: { email } });
        if (emailExiste) {
            return res.status(400).json({ erro: "Email já cadastrado" });
        }

        // Regra: Criar o perfil junto com o usuário na mesma requisição
        const novoUsuario = await prisma.usuario.create({
            data: {
                nome,
                email,
                senha,
                perfil: {
                    create: {
                        perfil_nome: perfil_nome // Cria o perfil automaticamente
                    }
                }
            },
            include: {
                perfil: true // Já devolve a resposta com os dados do perfil!
            }
        });

        res.status(201).json(novoUsuario);
    } catch (error) {
        res.status(500).json({ erro: error.message });
    }
});

// ==========================================
// ROTA GET: LISTAR USUÁRIOS
// ==========================================
app.get('/usuarios', async (req, res) => {
    try {
        // Regra: Listar os usuários trazendo os dados do perfil junto
        const usuarios = await prisma.usuario.findMany({
            include: {
                perfil: true
            }
        });
        res.json(usuarios);
    } catch (error) {
        res.status(500).json({ erro: error.message });
    }
});

// ==========================================
// ROTA PUT: ATUALIZAR USUÁRIO
// ==========================================
app.put('/usuarios/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { nome, email, senha } = req.body;

        // Verifica se o usuário existe
        const usuarioExiste = await prisma.usuario.findUnique({ where: { id: Number(id) } });
        if (!usuarioExiste) {
            return res.status(404).json({ erro: "Usuário não encontrado" });
        }

        // Se ele estiver tentando mudar o email, verifica se o novo já está em uso
        if (email && email !== usuarioExiste.email) {
            const emailUsado = await prisma.usuario.findUnique({ where: { email } });
            if (emailUsado) return res.status(400).json({ erro: "Email já cadastrado" });
        }

        const usuarioAtualizado = await prisma.usuario.update({
            where: { id: Number(id) },
            data: { nome, email, senha },
            include: { perfil: true }
        });

        res.json(usuarioAtualizado);
    } catch (error) {
        res.status(500).json({ erro: error.message });
    }
});

// ==========================================
// ROTA DELETE: EXCLUIR USUÁRIO E PERFIL
// ==========================================
app.delete('/usuarios/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const usuarioExiste = await prisma.usuario.findUnique({ where: { id: Number(id) } });
        if (!usuarioExiste) {
            return res.status(404).json({ erro: "Usuário não encontrado" });
        }

        // Deleta o usuário e, em seguida, o perfil associado a ele para limpar o banco
        await prisma.usuario.delete({ where: { id: Number(id) } });
        await prisma.perfil.delete({ where: { id: usuarioExiste.perfilId } });

        res.status(204).send(); // 204 significa "Deu certo e não tem texto para retornar"
    } catch (error) {
        res.status(500).json({ erro: error.message });
    }
});

// Ligar o servidor na porta 3000
app.listen(3000, () => {
    console.log('🚀 Servidor rodando em http://localhost:3000');
});
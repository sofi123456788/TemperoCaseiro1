//--------------- Configuração do BD e funcionalidade de upload -----------------
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
const multer = require("multer");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());

const fs = require("fs");

//Configuração dos trem do Docs
const PASTA_DOCUMENTOS = path.join(__dirname, "..", "Docs");
const PASTA_DENUNCIA = path.join(__dirname, "..", "arquivos_teste/anexos");

if (!fs.existsSync(PASTA_DOCUMENTOS)) {
    fs.mkdirSync(PASTA_DOCUMENTOS, { recursive: true });
}

if (!fs.existsSync(PASTA_DENUNCIA)) {
    fs.mkdirSync(PASTA_DENUNCIA, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, PASTA_DOCUMENTOS);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage });


//Infos. do BD 1 
const pool = new Pool({
    user: "neondb_owner",
    host: "ep-late-art-acgy0zej.sa-east-1.aws.neon.tech",
    database: "neondb",
    password: "npg_xiIfpA96WRqu",
    port: 5432,
    ssl: {
    rejectUnauthorized: false
    }
});


const poolIA = new Pool({
    user: "neondb_owner",
    host: "ep-late-art-acgy0zej.sa-east-1.aws.neon.tech",
    database: "aurora_db",
    password: "npg_xiIfpA96WRqu",
    port: 5432,
    ssl: {
    rejectUnauthorized: false
    }
});


//Confirma se deu certinho
pool.connect()
    .then(() => {
        console.log("Banco conectado!");
    })
    .catch((error) => {
        console.error("Erro ao conectar no banco:");
        console.error(error);
    });

poolIA.connect()
    .then(() => {
        console.log("Banco IA conectado!");
    })
    .catch((error) => {
        console.error("Erro ao conectar no banco IA:");
        console.error(error);
    });    


//Fala se ta funcionando Top
app.listen(3000, () => {
    console.log("Servidor rodando!");
});


//-------------------- Verificação de Usuário ---------------------
//Rota para guardar o docs na pagina
app.post("/Docs", upload.single("documento"), (req, res) => {

    if (!req.file) {
        return res.status(400).json({
            erro: "Arquivo não enviado"
        });
    }

    res.json({
        filename: req.file.filename
    });

});

//Rota para pegar o arquivo
app.get("/Docs/:nomeArquivo", (req, res) => {
    const nomeArquivo = req.params.nomeArquivo;

    // Impede acessar arquivos fora da pasta Docs (ex: ../../server.js)
    if (nomeArquivo.includes("..") || nomeArquivo.includes("/") || nomeArquivo.includes("\\")) {
        return res.status(400).json({ mensagem: "Nome de arquivo inválido." });
    }

    const caminhoArquivo = path.join(PASTA_DOCUMENTOS, nomeArquivo);

    res.sendFile(caminhoArquivo, (erro) => {
        if (erro) {
            console.error("Erro ao enviar documento:", erro);
            res.status(404).json({ mensagem: "Documento não encontrado." });
        }
    });
});

//Pegar os nomes das contas
app.get("/Adm/solicitacoes", async (req, res) => {
    try {
        //Pega as infos no bd
        const resultado = await pool.query(`SELECT id, nome_completo FROM verificarcontas`);
        
        //Guarda as infos no array list
        const users = resultado.rows;
        res.json(users)
    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});


//Rota para pegar as infos do usuário 
app.get("/Adm/solicitacoes/:idUser", async (req, res) => {
    try {
        const id = req.params.idUser;
        //Pega as infos no bd
        const resultado = await pool.query("SELECT * FROM verificarcontas WHERE id = $1", [id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                erro: "Restaurante não encontrado"
            });
        }

        //Guarda as infos no array list
        const userEscolhido = resultado.rows[0];

        return res.json(userEscolhido);

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Rota para atualizar as tabelas
app.post("/Adm/solicitacoes", async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const {nome_completo, telefone, email, cpf, senha, area_profissional, documento, verificacao, idadm} = req.body;

        // Procura uma conta negada (verificacao = false) com esse CPF
        const existente = await client.query(
            "SELECT id FROM profissionais WHERE cpf = $1 AND verificacao = false",
            [cpf]
        );

        if (existente.rows.length > 0) {
            // Já existia como conta negada: só aprova
            await client.query(
                "UPDATE profissionais SET verificacao = true WHERE id = $1",
                [existente.rows[0].id]
            );
        } else {
            // Não existia: cadastra
            await client.query(
                `INSERT INTO profissionais(nome_completo, telefone, email, cpf, senha, area_profissional, documento, verificacao, idadm)
                 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
                [nome_completo, telefone, email, cpf, senha, area_profissional, documento, verificacao, idadm]
            );
        }

        // Tira da lista de solicitações
        await client.query("DELETE FROM verificarcontas WHERE email = $1", [email]);

        await client.query("COMMIT");

        return res.json({ mensagem: "Conta realocada!" });

    } catch (error) {
        await client.query("ROLLBACK");
        console.error(error);
        return res.status(500).json({ mensagem: "Erro no servidor" });
    } finally {
        client.release();   // devolve a conexão ao pool
    }
});


//-------------------- Verificação de Receita ---------------------
//Pegar os nomes das receitas
app.get("/Adm/avaliarReceitas", async (req, res) => {
    try {
        //Pega as infos no bd
        const resultado = await pool.query(`SELECT id, titulo, aprovada FROM receita`);
        
        //Guarda as infos no array list
        const users = resultado.rows;
        res.json(users)
    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Rota para pegar as infos da receita 
app.get("/Adm/avaliarReceitas/:idReceitaSelecionado", async (req, res) => {
    try {
        const id = req.params.idReceitaSelecionado;
        //Pega as infos no bd
        const resultado = await pool.query("SELECT * FROM receita WHERE id = $1", [id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                erro: "Receita não encontrado"
            });
        }

        //Guarda as infos no array list
        const receitaEscolhida = resultado.rows[0];

        return res.json(receitaEscolhida);

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Rota para atualizar as tabelas reprovada
app.post("/Adm/avaliarReceitas/:idReceitaSelecionado", async (req, res) => {
    try {
        const id = req.params.idReceitaSelecionado;
        await pool.query("BEGIN");
        console.log("REQUISIÇÃO RECEBIDA");//As infos foram pegas bonitinhas
        console.log(req.body);

        const {titulo, categoria, ingredientes, modo_preparo, tempo_preparo, rendimento, idAdcionador, aprovada, idDesaprovapor} = req.body;

        //Mandando para o banco de dados
        await pool.query(
            `INSERT INTO receitasnaoaprovada(titulo, categoria, ingredientes, modo_preparo, tempo_preparo, rendimento, idAdcionador, aprovada, idDesaprovapor) 
            VALUES($1,$2,$3,$4,$5,$6, $7, $8, $9)`,
            [titulo, categoria, ingredientes, modo_preparo, tempo_preparo, rendimento, idAdcionador, aprovada, idDesaprovapor] 
        );

        console.log("Receita realocada");
        res.json({
            mensagem: "Receita realocada!"
        });

        await pool.query(
            "DELETE FROM receita WHERE id = $1",
            [id]
        );

        await pool.query("COMMIT");

        
    } catch (error) {
        console.error(error);
        res.status(500).json({
            mensagem: "Erro no servidor"
        });
    }
    
});

//Rota para atualizar as tabelas aprovada
app.put("/Adm/avaliarReceitas/:idReceitaSelecionado", async (req, res) => {
    try {
        const id = req.params.idReceitaSelecionado;
        console.log("REQUISIÇÃO RECEBIDA");//As infos foram pegas bonitinhas
        console.log(req.body);

        const {verificacao, idAprovador} = req.body;

        //Mandando para o banco de dados
        await pool.query(
            `UPDATE receita SET aprovada = $1, idaprovador = $2 WHERE id = $3;`,
            [verificacao, idAprovador, id] 
        );

        console.log("Receita realocada");

        res.json({ mensagem: "Receita aprovada!" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensagem: "Erro no servidor" });
    }
    
});


//-------------------- Vizualização das denúncias ---------------------
//Pegar os tipos das denúncias
app.get("/PsiAdv/denuncia", async (req, res) => {
    try {
        //Pega as infos no bd
        const resultado = await pool.query(`SELECT id, usuario_id, tipo_violencia FROM denuncias`);
        
        //Guarda as infos no array list
        const users = resultado.rows;
        res.json(users)

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Rota para pegar as infos da denúncia 
app.get("/PsiAdv/denuncia/:idDenuncia", async (req, res) => {
    try {
        const id = req.params.idDenuncia;
        //Pega as infos no bd
        const resultado = await pool.query("SELECT * FROM denuncias WHERE id = $1", [id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                erro: "Denúncia não encontrado"
            });
        }

        //Guarda as infos no array list
        const denunciaEscolhida = resultado.rows[0];

        return res.json(denunciaEscolhida);

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Rota para pegar as infos da vítima 
app.get("/PsiAdv/usuario/:idVitima", async (req, res) => {
    try {
        const id = req.params.idVitima;
        //Pega as infos no bd
        const resultado = await pool.query("SELECT * FROM usuarios WHERE id = $1", [id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                erro: "Usuário não encontrado"
            });
        }

        //Guarda as infos no array list
        const usuarioEscolhida = resultado.rows[0];

        return res.json(usuarioEscolhida);

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Rota para pegar as infos da vítima 
app.get("/PsiAdv/usuario", async (req, res) => {
    try {
        //Pega as infos no bd
        const resultado = await pool.query("SELECT * FROM usuarios");

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                erro: "Usuário não encontrado"
            });
        }

        //Guarda as infos no array list
        const viti = resultado.rows;
        res.json(viti)

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Rota para pegar o nome do arquivo
app.get("/PsiAdv/anexos_denuncia/:idDenunciaSelecionado", async (req, res) => {
    try {
        const id = req.params.idDenunciaSelecionado;
        const resultado = await pool.query("SELECT * FROM anexos_denuncia WHERE denuncia_id = $1", [id]);

        if (resultado.rows.length === 0) {
            return res.json({ nome_arquivo: null });   // denúncia sem mídia
        }

        return res.json(resultado.rows[0]);

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Rota para pegar o arquivo
app.get("/arquivos_teste/anexos/:documentoSelecionado", (req, res) => {
    const nomeArquivo = req.params.documentoSelecionado;

    // Impede acessar arquivos fora da pasta Docs (ex: ../../server.js)
    if (nomeArquivo.includes("..") || nomeArquivo.includes("/") || nomeArquivo.includes("\\")) {
        return res.status(400).json({ mensagem: "Nome de arquivo inválido." });
    }

    const caminhoArquivo = path.join(PASTA_DENUNCIA, nomeArquivo);

    res.sendFile(caminhoArquivo, (erro) => {
        if (erro) {
            console.error("Erro ao enviar documento:", erro);
            res.status(404).json({ mensagem: "Documento não encontrado." });
        }
    });
});


//-------------------- Login Cadastro e Perfil ---------------------
//Rota para o login
app.post("/Cadastros/login", async (req, res) => {
    try {
         const { email, senha } = req.body;

        // consulta no banco
        const resultado = await pool.query(
        "SELECT * FROM profissionais WHERE email = $1",
        [email]);

        //Guarda as infos
        const usuario = resultado.rows[0];//O 0 é por conta haver apenas 1 usuário com aquele email

        //Faz a verificação
        if (usuario.email !== email) {
            return res.status(401).send("Usuário não encontrado");
        }else if (usuario.senha !== senha) {
            return res.status(401).send("Senha incorreta");
        }

        res.json({
            id: usuario.id,
            nome: usuario.nome_completo,
            area: usuario.area_profissional,
            verifi: usuario.verificacao
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            mensagem: "Erro no servidor"
        });
    }

});

//Rota para o Cadastro
app.post("/Cadastros/cadastro", async (req, res) => {
    try {

        console.log("REQUISIÇÃO RECEBIDA");//As infos foram pegas bonitinhas
        console.log(req.body);

        const {nome_completo, telefone, email, cpf, senha, area_profissional, documento} = req.body;

        //Mandando para o banco de dados
        await pool.query(
            `INSERT INTO verificarContas(nome_completo, telefone, email, cpf, senha, area_profissional, documento) 
            VALUES($1,$2,$3,$4,$5,$6, $7)`,
            [nome_completo, telefone, email, cpf, senha, area_profissional, documento]
        );

        console.log("Cadastro Feito");
        res.json({
            mensagem: "Conta enviada para a verificação!"
        });
        console.log("enviou a mensagem");
    } catch (error) {
        console.error(error);
        res.status(500).json({
            mensagem: "Erro no servidor"
        });
    }

});

//Pega todas as infos do usuário para a página do perfil
app.get("/perfil/:email", async (req, res) => {
    try {
        const email = req.params.email;
        const resultado = await pool.query("SELECT * FROM profissionais WHERE email = $1",[email]);

        //Guarda as infos "pessoais"
        const usuario = resultado.rows[0];//O 0 é por conta haver apenas 1 usuário com aquele email

        //Faz a verificação
        if (usuario.email !== email) {
            return res.status(401).send("Usuário não encontrado");
        }

        res.json(resultado.rows[0]);

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});


//--------------------- Edição Canal ----------------------
//Pega só o nome
app.get("/PsiAdv/editarCanal/:email", async (req, res) => {
    try {
        const email = req.params.email;
        //Pega as infos no bd
        const resultado = await pool.query(`SELECT id, nome FROM canalApoio WHERE dono = $1`, [email]);
        //Guarda as infos no array list
        const nomeC = resultado.rows;
        res.json(nomeC)
    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Rota para pegar as infos dos canais 
app.get("/editarCanal/:idCanal/:nomeCanal", async (req, res) => {
    try {
        const id = req.params.idCanal;
        const nome = req.params.nomeCanal;
        //Pega as infos no bd
        const resultado = await pool.query("SELECT * FROM canalApoio WHERE id = $1 AND nome = $2", [id, nome]);

        //Guarda as infos no array list
        const canalEscolhido = resultado.rows[0];

        res.json(canalEscolhido);

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Rota para atualizar o Canal
app.put("/editarCanal/:idC", async (req, res) =>{
    try {
        const id = req.params.idC;

        const {nomeNovo, telefoneNovo,emailNovo,ruaNovo,logradouroNovo,
            bairroNovo,cidadeNovo,estadoNovo,horaaNovo,horafNovo,modoNovo} = req.body;
    
        const resposta = await pool.query(
            `UPDATE canalApoio SET 
            nome = $1, telefone = $2, email = $3, rua = $4, logradouro = $5,
            bairro = $6, cidade = $7, estado = $8, horario_abertura = $9,
            horario_fechamento = $10, modo = $11 WHERE id = $12`, 
            [nomeNovo, telefoneNovo,emailNovo,ruaNovo,logradouroNovo,
            bairroNovo,cidadeNovo,estadoNovo,horaaNovo,horafNovo,modoNovo,id]);

        res.json(resposta);
    } catch (error) {
        console.erro("Erro:", erro);   
    }
});


//--------------------- Edição Centro ----------------------
//Pega só o nome
app.get("/editarCentroApoio", async (req, res) => {
    try {
        //Pega as infos no bd
        const resultado = await pool.query(`SELECT id, nome FROM centroApoio`);
        
        //Guarda as infos no array list
        const nomeCentro = resultado.rows;
        res.json(nomeCentro)
    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Rota para pegar as infos dos centros 
app.get("/editarCentroApoio/:idCentro/:nomeCentro", async (req, res) => {
    try {
        const id = req.params.idCentro;
        const nome = req.params.nomeCentro;
        //Pega as infos no bd
        const resultado = await pool.query("SELECT * FROM centroApoio WHERE id = $1 AND nome = $2", [id, nome]);

        //Guarda as infos no array list
        const centroEscolhido = resultado.rows[0];

        res.json(centroEscolhido);

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Rota para atualizar o Centro
app.put("/editarCentroApoio/:idCentro", async (req, res) =>{
    try {
        const id = req.params.idCentro;

        const {nomeNovo, telefoneNovo,emailNovo,ruaNovo,logradouroNovo,
            bairroNovo,cidadeNovo,estadoNovo,horaaNovo,horafNovo,tipoNovo} = req.body;
    
        const resposta = await pool.query(
            `UPDATE centroApoio SET 
            nome = $1, telefone = $2, email = $3, rua = $4, logradouro = $5,
            bairro = $6, cidade = $7, estado = $8, horario_abertura = $9,
            horario_fechamento = $10, tipo = $11 WHERE id = $12`, 
            [nomeNovo, telefoneNovo,emailNovo,ruaNovo,logradouroNovo,
            bairroNovo,cidadeNovo,estadoNovo,horaaNovo,horafNovo,tipoNovo,id]);

        res.json(resposta);
    } catch (error) {
        console.erro("Erro:", erro);   
    }
});


//--------------------- Edição Restaurante ----------------------
//Pega só o nome
app.get("/Adm/editarRestaurante", async (req, res) => {
    try {
        //Pega as infos no bd
        const resultado = await pool.query(`SELECT id, nome FROM restaurantes`);
        
        //Guarda as infos no array list
        const nomeRestaurante = resultado.rows;
        res.json(nomeRestaurante)
    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Rota para pegar as infos dos Restaurantes 
app.get("/Adm/editarRestaurante/:idRestaurante", async (req, res) => {
    try {
        const id = req.params.idRestaurante;
        //Pega as infos no bd
        const resultado = await pool.query("SELECT * FROM restaurantes WHERE id = $1", [id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                erro: "Restaurante não encontrado"
            });
        }

        //Guarda as infos no array list
        const restauranteEscolhido = resultado.rows[0];

        return res.json(restauranteEscolhido);

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Rota para atualizar o Restaurante
app.put("/Adm/editarRestaurante/:idRestaurante", async (req, res) =>{
    try {
        const id = req.params.idRestaurante;

        const {nomeNovo, telefoneNovo,cepNovo,ruaNovo,logradouroNovo,
            bairroNovo,cidadeNovo,estadoNovo,horaaNovo,horafNovo} = req.body;
    
        const resposta = await pool.query(
            `UPDATE restaurantes SET 
            nome = $1, telefone = $2, cep = $3, rua = $4, logradouro = $5,
            bairro = $6, cidade = $7, estado = $8, horario_abertura = $9,
            horario_fechamento = $10 WHERE id = $11`, 
            [nomeNovo, telefoneNovo,cepNovo,ruaNovo,logradouroNovo,
            bairroNovo,cidadeNovo,estadoNovo,horaaNovo,horafNovo, id]);

        res.json(resposta);
    } catch (error) {
        console.error("Erro:", error);   
    }
});


//--------------------- Edição Perfil ----------------------
//Pega as infos do user
app.get("/editarPerfil/pegainfos/:idPerfil", async (req, res) => {
    try {
        const id = req.params.idPerfil;
        const resultado = await pool.query("SELECT * FROM profissionais WHERE id = $1",[id]);

        //Guarda as infos "pessoais"
        const usuario = resultado.rows[0];//O 0 é por conta haver apenas 1 usuário com aquele id

        //Faz a verificação
        if (resultado.rows.length === 0) {
            return res.status(404).json({ erro: "Usuário não encontrado" });
        }

        res.json(resultado.rows[0]);

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

//Envia as novas infos para o BD
app.put("/editarPerfil/:idPerfil", async (req, res) =>{
    try {
        const id = req.params.idPerfil;

        const {nomeNovo, telefoneNovo,emailNovo} = req.body;
    
        const resposta = await pool.query(
            `UPDATE profissionais SET 
            nome_completo = $1, telefone = $2, email = $3 WHERE id = $4`, 
            [nomeNovo, telefoneNovo,emailNovo, id]);

        res.json(resposta);
    } catch (error) {
        console.error("Erro:", error);   
    }
});


//--------------------- Deletar infos ----------------------
//Rota para Deletar Conta
app.delete("/excluirConta/:id", async (req, res) => {

    const idpp = req.params.id;

    try {
        await pool.query("BEGIN");

        // Salva na tabela de excluídos
        await pool.query(
            "INSERT INTO exclusoes_cp (profissionaisId, excluido_em, motivo) VALUES ($1, NOW(), 'Conta removida pelo usuário')",
            [idpp]
        );

        // Remove da tabela profissionais
        await pool.query(
            "DELETE FROM profissionais WHERE id = $1",
            [idpp]
        );

        await pool.query("COMMIT");

        res.send("Conta excluída com sucesso!");

    } catch (erro) {
        await pool.query("ROLLBACK");
        console.error(erro);
        res.status(500).send("Erro ao excluir conta.");
    }
});

//Rota para deletar Canal de apoio
app.delete("/PsiAdv/excluirCanal/:idCanal", async (req, res) => {

    const idDeletar = req.params.idCanal;
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Salva na tabela de excluídos
        /*await pool.query(
            "INSERT INTO exclusoes_cp (profissionaisId, excluido_em, motivo) VALUES ($1, NOW(), 'Conta removida pelo usuário')",
            [idpp]
        );
        */
        // Remove da tabela profissionais
        await client.query("DELETE FROM canalApoio WHERE id = $1",[idDeletar]);

        await client.query("COMMIT");

        res.send("Canal excluído com sucesso!");

    } catch (erro) {
        await pool.query("ROLLBACK");
        console.error(erro);
        res.status(500).send("Erro ao excluir Canal.");
    }
});

//Rota para deletar Centro de apoio
app.delete("/excluirCentro/:idCentro", async (req, res) => {

    const idDeletar = req.params.idCentro;
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Salva na tabela de excluídos
        /*await pool.query(
            "INSERT INTO exclusoes_cp (profissionaisId, excluido_em, motivo) VALUES ($1, NOW(), 'Conta removida pelo usuário')",
            [idpp]
        );
        */
        // Remove da tabela profissionais
        await client.query("DELETE FROM centroApoio WHERE id = $1",[idDeletar]);

        await client.query("COMMIT");

        res.send("Centro excluído com sucesso!");

    } catch (erro) {
        await pool.query("ROLLBACK");
        console.error(erro);
        res.status(500).send("Erro ao excluir centro.");
    }
});

//Rota para deletar Restaurantes
app.delete("/Adm/excluirRestaurante/:idRestaurante", async (req, res) => {

    const idDeletar = req.params.idRestaurante;
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Salva na tabela de excluídos
        /*await pool.query(
            "INSERT INTO exclusoes_cp (profissionaisId, excluido_em, motivo) VALUES ($1, NOW(), 'Conta removida pelo usuário')",
            [idpp]
        );
        */
        // Remove da tabela profissionais
        await client.query(
            "DELETE FROM restaurantes WHERE id = $1",
            [idDeletar]
        );

        await client.query("COMMIT");

        res.send("Restaurante excluído com sucesso!");

    } catch (erro) {
        await pool.query("ROLLBACK");
        console.error(erro);
        res.status(500).send("Erro ao excluir restaurante.");
    }
});


//--------------------- Adicionar infos ----------------------
//Rota para Adicionar Restaurante
app.post("/Adm/addRestaurante", async (req, res) => {
    try {
        console.log("REQUISIÇÃO RECEBIDA");//As infos foram pegas bonitinhas
        console.log(req.body);

        const {nome, telefone, cep, rua, logradouro, bairro, cidade, estado, horaA, horaF} = req.body;

        //Mandando para o banco de dados
        await pool.query(
            `INSERT INTO restaurantes(nome, telefone, cep, rua, logradouro, bairro, cidade, estado, horario_abertura, horario_fechamento) 
            VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
            [nome, telefone, cep, rua, logradouro, bairro, cidade, estado, horaA, horaF]
        );

        //Avisa para o usuário que funcionou
        console.log("Restaurante Adicionado!");
        res.send("Restaurante Adcionado!");
        res.json({
            mensagem: "Restaurante Adcionado!"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            mensagem: "Erro no servidor"
        });
    }

});


//Rota para Adicionar Centro de Apoio
app.post("/addCentroApoio", async (req, res) => {
    try {
        console.log("REQUISIÇÃO RECEBIDA");//As infos foram pegas bonitinhas
        console.log(req.body);

        const {nome, telefone, email, rua, logradouro, bairro, cidade, estado, horaA, horaF, tipo} = req.body;

        //Mandando para o banco de dados
        await pool.query(
            `INSERT INTO centroApoio(nome, telefone, email, rua, logradouro, bairro, cidade, estado, horario_abertura, horario_fechamento, tipo) 
            VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, $11)`,
            [nome, telefone, email, rua, logradouro, bairro, cidade, estado, horaA, horaF, tipo]
        );

        //Avisa para o usuário que funcionou
        console.log("Centro Adicionado!");
        res.send("Centro Adicionado!");
        res.json({
            mensagem: "Centro Adcionado!"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            mensagem: "Erro no servidor"
        });
    }

});


//Rota para Adicionar Canal de Apoio
app.post("/PsiAdv/addCanal/:email", async (req, res) => {
    try {
        const email = req.params.email;
        console.log("REQUISIÇÃO RECEBIDA");//As infos foram pegas bonitinhas
        console.log(req.body);

        const {nome, telefone, emailC, rua, logradouro, bairro, cidade, estado, horaA, horaF, modo} = req.body;

        //Mandando para o banco de dados
        await pool.query(
            `INSERT INTO canalApoio(nome, telefone, email, rua, logradouro, bairro, cidade, estado, horario_abertura, horario_fechamento, modo, dono) 
            VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, $11, $12)`,
            [nome, telefone, emailC, rua, logradouro, bairro, cidade, estado, horaA, horaF, modo, email]
        );

        //Avisa para o usuário que funcionou
        console.log("Canal Adicionado!");
        res.send("Canal Adicionado!");
        res.json({
            mensagem: "Canal Adcionado!"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            mensagem: "Erro no servidor"
        });
    }

});


//Rota para Registrar Atendimentos
app.post("/PsiAdv/registrarAtend", async (req, res) => {
    try {
        console.log("REQUISIÇÃO RECEBIDA");//As infos foram pegas bonitinhas
        console.log(req.body);

        const {nome, data, tempo, consideracoes, modo} = req.body;

        // Converte textos como "1h 30 min", "2h" ou "45 min" em minutos
        function textoParaMinutos(texto) {
            const h = /(\d+)\s*h/i.exec(texto || "");
            const m = /(\d+)\s*min/i.exec(texto || "");
            return (h ? parseInt(h[1]) : 0) * 60 + (m ? parseInt(m[1]) : 0);
        }

        const duracaoMinutos = textoParaMinutos(req.body.duracao);

        //Mandando para o banco de dados
        await pool.query(
            `INSERT INTO atendimento(nomepaciente, dataatendimento, duracao, consideracoes, modo, duracao_minutos) 
            VALUES($1, $2, $3, $4, $5, $6)`,
            [nome, data, tempo, consideracoes, modo, duracaoMinutos]
        );

        //Avisa para o usuário que funcionou
        console.log("Atendimento Registrado!");
        res.send("Atendimento Registrado!");
        res.json({
            mensagem: "Atendimento Registrado!"
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            mensagem: "Erro no servidor"
        });
    }

});

//----------------- Gráficos ----------------
// Rota para pegar as infos dos relatórios (cards e gráficos)
app.get("/PsiAdv/relatorios", async (req, res) => {
    try {
        // Período -> desde quando filtrar e como agrupar o gráfico de linha.
        // Esses valores vêm desta lista fixa (nunca direto do usuário), por isso é seguro usar na query.
        const periodos = {
            mes:       { inicio: "date_trunc('month', CURRENT_DATE)",  agrupar: "day"   },
            trimestre: { inicio: "CURRENT_DATE - INTERVAL '3 months'", agrupar: "week"  },
            ano:       { inicio: "date_trunc('year', CURRENT_DATE)",   agrupar: "month" }
        };

        const periodo = periodos[req.query.periodo] ? req.query.periodo : "mes";
        const { inicio, agrupar } = periodos[periodo];

        const filtro = `dataatendimento >= ${inicio}`;

        //Pega as infos no bd
        const [resumo, modos, serie] = await Promise.all([
            pool.query(`
                SELECT
                    COUNT(*)::int                                  AS total,
                    COALESCE(ROUND(AVG(duracao_minutos)), 0)::int  AS tempo_medio_min,
                    COUNT(DISTINCT nomepaciente)::int              AS pacientes
                FROM atendimento
                WHERE ${filtro}`),
            pool.query(`
                SELECT COALESCE(modo, 'Não informado') AS categoria, COUNT(*)::int AS total
                FROM atendimento
                WHERE ${filtro}
                GROUP BY categoria
                ORDER BY total DESC`),
            pool.query(`
                SELECT to_char(date_trunc('${agrupar}', dataatendimento), 'YYYY-MM-DD') AS ponto,
                       COUNT(*)::int AS total
                FROM atendimento
                WHERE ${filtro}
                GROUP BY ponto
                ORDER BY ponto`)
        ]);

        return res.json({
            periodo: periodo,
            agrupamento: agrupar,
            total: resumo.rows[0].total,
            tempoMedioMin: resumo.rows[0].tempo_medio_min,
            pacientes: resumo.rows[0].pacientes,
            porCategoria: modos.rows,
            serie: serie.rows
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

// Rota para pegar as infos dos relatórios IA (cards e gráficos)
app.get("/IA/relatorios", async (req, res) => {
    try {
        // Período -> desde quando filtrar e como agrupar o gráfico de linha.
        // Esses valores vêm desta lista fixa (nunca direto do usuário), por isso é seguro usar na query.
        const periodos = {
            mes:       { inicio: "date_trunc('month', CURRENT_DATE)",  agrupar: "day"   },
            trimestre: { inicio: "CURRENT_DATE - INTERVAL '3 months'", agrupar: "week"  },
            ano:       { inicio: "date_trunc('year', CURRENT_DATE)",   agrupar: "month" }
        };

        const periodo = periodos[req.query.periodo] ? req.query.periodo : "mes";
        const { inicio, agrupar } = periodos[periodo];

        const filtro = `data_analise >= ${inicio}`;

        //Pega as infos no bd
        const [nivel] = await Promise.all([
            poolIA.query(`
                SELECT COALESCE(nivel_risco, 'Não informado') AS categoria, COUNT(*)::int AS total
                FROM analises_violencia
                WHERE ${filtro}
                GROUP BY categoria
                ORDER BY total DESC`),
            ]);

        return res.json({
            periodo: periodo,
            agrupamento: agrupar,
            porCategoria: nivel.rows
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

app.get("/Adm/relatorios", async (req, res) => {
    try {
        // Período -> desde quando filtrar e como agrupar o gráfico de linha.
        // Esses valores vêm desta lista fixa (nunca direto do usuário), por isso é seguro usar na query.
        const periodos = {
            mes:       { inicio: "date_trunc('month', CURRENT_DATE)",  agrupar: "day"   },
            trimestre: { inicio: "CURRENT_DATE - INTERVAL '3 months'", agrupar: "week"  },
            ano:       { inicio: "date_trunc('year', CURRENT_DATE)",   agrupar: "month" }
        };

        const periodo = periodos[req.query.periodo] ? req.query.periodo : "mes";
        const { inicio, agrupar } = periodos[periodo];

        const filtroDenuncias = `data_denuncia >= ${inicio}`;
        const filtroUsuarios  = `criado_em >= ${inicio}`;

        //Pega as infos no bd
        const [restaurantes, profissionais, usuarios, tiposDenuncia, serie] = await Promise.all([
            pool.query(`
                SELECT COUNT(*)::int AS total FROM restaurantes`),
            pool.query(`
                SELECT COUNT(*)::int AS total FROM profissionais WHERE verificacao = true`),
            pool.query(`
                SELECT COUNT(*)::int AS total FROM usuarios`),
            pool.query(`
                SELECT COALESCE(tipo_violencia, 'Não informado') AS categoria, COUNT(*)::int AS total
                FROM denuncias
                WHERE ${filtroDenuncias}
                GROUP BY categoria
                ORDER BY total DESC`),
            pool.query(`
                SELECT to_char(date_trunc('${agrupar}', criado_em), 'YYYY-MM-DD') AS ponto,
                       COUNT(*)::int AS total
                FROM usuarios
                WHERE ${filtroUsuarios}
                GROUP BY ponto
                ORDER BY ponto`)
        ]);

        return res.json({
            periodo: periodo,
            agrupamento: agrupar,
            restaurantes: restaurantes.rows[0].total,
            profissionais: profissionais.rows[0].total,
            usuarios: usuarios.rows[0].total,
            porCategoria: tiposDenuncia.rows,
            serie: serie.rows
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});


//------------------ Infos Tela Inicial ---------------- 
app.get("/Adm/telainicial", async (req, res) => {
    try {
        //Pega as infos no bd
        const [restaurantes, solicitacao, cidades] = await Promise.all([
            pool.query(`
                SELECT COUNT(nome)::int AS total FROM restaurantes;`),
            pool.query(`
                SELECT COUNT(nome_completo)::int AS total FROM verificarcontas`),
            pool.query(`
                SELECT COUNT(DISTINCT LOWER(TRIM(cidade)))::int AS total FROM restaurantes`),
        ]);

        return res.json({
            restaurantes: restaurantes.rows[0].total,
            solicitacao: solicitacao.rows[0].total,
            cidades: cidades.rows[0].total,
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).send("Erro no servidor");
    }
});

app.get("/PsiAdv/inicio", async (req, res) => {
    try {
        const [denuncias, atendimentos, risco] = await Promise.all([
            pool.query(`
                SELECT COUNT(*)::int AS total FROM denuncias
                WHERE status = 'pendente'`),
            pool.query(`
                SELECT COUNT(*)::int AS total FROM atendimento
                WHERE dataatendimento >= date_trunc('week', CURRENT_DATE)`),
            poolIA.query(`
                SELECT COUNT(*)::int AS total FROM analises_violencia
                WHERE nivel_risco = 'Roxo'
                  AND data_analise >= date_trunc('month', CURRENT_DATE)`)
        ]);

        return res.json({
            denuncias: denuncias.rows[0].total,
            atendimentos: atendimentos.rows[0].total,
            risco: risco.rows[0].total
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).json({ mensagem: "Erro no servidor" });
    }
});
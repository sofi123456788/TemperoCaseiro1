let idDenunciaSelecionado = null;
let documentoSelecionado = null;

async function pegaDenuncia() {
    const listaDenuncia = document.getElementById("listaDenuncias");
    try {
        //Manda para o server o email do usuário para pegar as demais infos
        const resposta = await fetch(`http://localhost:3000/PsiAdv/denuncia`);
        const rests = await resposta.json();

        const resposta2 = await fetch(`http://localhost:3000/PsiAdv/usuario`);


        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const vit = await resposta2.json();

        // Limpa a lista antes de renderizar (evita duplicados se a função rodar de novo)
        listaDenuncia.innerHTML = '';

        for (let i = 0; i < rests.length; i++) {
            const denuncia = rests[i];
            for(let i = 0; i < vit.length; i++){
                if(denuncia.usuario_id === vit[i].id){
                    const vitima = vit[i];
                    const itemLI = document.createElement('li');
                    itemLI.dataset.id = denuncia.id;
                    itemLI.dataset.nome = denuncia.tipo_violencia;
                    itemLI.textContent = `${vitima.nome_completo}`;
                    listaDenuncia.appendChild(itemLI);
                }
            } 
        }
    } catch (error) {
        alert("Não foi possível encontrar as denúncia.");
    }
}

async function pegarInfosDenuncia(event) {
    try {
        const idDenuncia = event.target.dataset.id;
        idDenunciaSelecionado = idDenuncia;

        //Manda para o banco para pegar as infos da denuncia 
        const resposta = await fetch(`http://localhost:3000/PsiAdv/denuncia/${idDenuncia}`);

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        //Expõe as infos
        const vitima = await resposta.json();
        const idVitima = vitima.id;


        //Manda para o banco para pegar as infos da vítima 
        const resposta2 = await fetch(`http://localhost:3000/PsiAdv/usuario/${idVitima}`);

        if (!resposta2.ok) {
            throw new Error(`Erro HTTP: ${resposta2.status}`);
        }

        const vitimaNome = await resposta2.json();

        document.getElementById("nome").textContent = vitimaNome.nome_completo;
        document.getElementById("email").textContent = vitimaNome.email;
        document.getElementById("tipo_violencia").textContent = vitima.tipo_violencia;
        document.getElementById("relato").textContent = vitima.relato;
        document.getElementById("data_denuncia").textContent = vitima.data_denuncia;
        document.getElementById("status").textContent = vitima.status;

        //Manda para o banco para pegar as infos da vítima 
        const resposta3 = await fetch(`http://localhost:3000/PsiAdv/anexos_denuncia/${idDenunciaSelecionado}`);
        const dados = await resposta3.json();

        documentoSelecionado = dados.nome_arquivo || null;

    } catch (error) {
        alert("Erro ao recolher informações da denúncia!")
    }
    
}

// Abre o documento (PDF ou imagem) numa nova aba
function abrirMidia() {
    // Nenhuma denúncia selecionada
    if (!idDenunciaSelecionado) {
        alert("Selecione uma conta antes de visualizar o documento.");
        return;
    }

    // Selecionou, mas a denúncia não tem mídia
    if (!documentoSelecionado) {
        alert("Essa denúncia não possui uma mídia.");
        return;
    }

    window.open(`http://localhost:3000/arquivos_teste/anexos/${documentoSelecionado}`, "_blank");
}

//Roda a função automáticamente
document.addEventListener("DOMContentLoaded", pegaDenuncia);
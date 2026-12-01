const nomeP = localStorage.getItem("nomeP");
document.getElementById("nomeP").textContent = nomeP;

//Funcionalidade dos Botões
//Adicionar Restaurenate
document.getElementById("addR").addEventListener("click", ()=>{
    window.location.href = "addRestaurante.html";
});

//Editar Restaurante
document.getElementById("edtR").addEventListener("click", ()=>{
    window.location.href = "editarRestaurante.html";
});

//Adicionar Centro
document.getElementById("addC").addEventListener("click", ()=>{
    window.location.href = "addCentroApoioA.html";
});

//Editar Centro
document.getElementById("editarCentro").addEventListener("click", ()=>{
    window.location.href = "editarCentroApoioA.html";
});

//Avaliar Receitas
document.getElementById("avaliarReceita").addEventListener("click", ()=>{
    window.location.href = "avaliarReceitas.html";
});

async function carregaDados() {
    try {
        const resposta = await fetch(`http://localhost:3000/Adm/telainicial`);

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const dados = await resposta.json();

        document.getElementById("nRestau").textContent = dados.restaurantes;
        document.getElementById("parcerias").textContent = dados.solicitacao;
        document.getElementById("nCidades").textContent = dados.cidades;

    } catch (error) {
        console.error(error);
        alert("Erro ao carregar os dados!");
    }
    
}

document.addEventListener("DOMContentLoaded", carregaDados);
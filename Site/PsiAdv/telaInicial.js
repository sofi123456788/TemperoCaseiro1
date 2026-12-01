const nomeP = localStorage.getItem("nomeP");
document.getElementById("nomeP").textContent = nomeP;

//Funcionalidade dos Botões
//Adicionar canal de apoio
document.getElementById("addCanal").addEventListener("click", ()=>{
    window.location.href = "addCanal.html";
});

//Editar canal de apoio
document.getElementById("editarCanal").addEventListener("click", ()=>{
    window.location.href = "editarCanal.html";
});

//Adicionar centro de apoio
document.getElementById("addC").addEventListener("click", ()=>{
    window.location.href = "addCentroApoioPA.html";
});

//Editar centro de apoio
document.getElementById("editarCentro").addEventListener("click", ()=>{
    window.location.href = "editarCentroApoioPA.html";
});


//Registrar Atendimento
document.getElementById("resgisA").addEventListener("click", ()=>{
    window.location.href = "registrarAtend.html";
});

//Registrar Atendimento
document.getElementById("denuncia").addEventListener("click", ()=>{
    window.location.href = "denuncia.html";
});
/*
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

document.addEventListener("DOMContentLoaded", carregaDados);*/
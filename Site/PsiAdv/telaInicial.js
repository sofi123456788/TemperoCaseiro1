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
async function carregaDados() {
    try {
        const resposta = await fetch("http://localhost:3000/PsiAdv/inicio");
        if (!resposta.ok) throw new Error(`Erro HTTP: ${resposta.status}`);

        const dados = await resposta.json();
        document.getElementById("cardDenuncias").textContent = dados.denuncias;
        document.getElementById("cardRisco").textContent = dados.risco;
        document.getElementById("cardAtendimentos").textContent = dados.atendimentos;
        
    } catch (erro) {
        console.error(erro);
        alert("Não foi possível carregar os dados da tela inicial.");
    }
    
}

document.addEventListener("DOMContentLoaded", carregaDados);
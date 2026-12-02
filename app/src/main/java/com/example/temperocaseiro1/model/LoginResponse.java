
package com.example.temperocaseiro1.model;

public class LoginResponse {

    private String mensagem;
    private String token;
    private String nomeCompleto;
    private String genero;

    public String getGenero() { return genero; }
    public void setGenero(String genero) { this.genero = genero; }

    public LoginResponse() {
    }

    public String getMensagem() {
        return mensagem;
    }

    public void setMensagem(String mensagem) {
        this.mensagem = mensagem;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getNomeCompleto() {
        return nomeCompleto;
    }

    public void setNomeCompleto(String nomeCompleto) {
        this.nomeCompleto = nomeCompleto;
    }
}

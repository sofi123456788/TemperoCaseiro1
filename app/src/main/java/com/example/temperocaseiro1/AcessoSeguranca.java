package com.example.temperocaseiro1;

import android.app.Activity;

import com.example.temperocaseiro1.model.SessaoUsuario;

/**
 * Controle discreto de navegação da central de apoio.
 * Não substitui autorização no servidor.
 */
public final class AcessoSeguranca {
    private AcessoSeguranca() { }

    public static boolean permitir(Activity origem) {
        if (SessaoUsuario.acessoSegurancaPermitido()) return true;
        // Para entradas diretas na tela protegida: fechar silenciosamente.
        // Na tela principal, o acesso é verificado antes de navegar.
        origem.finish();
        return false;
    }
}

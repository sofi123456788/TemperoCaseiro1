package com.example.temperocaseiro1;

import android.app.Activity;
import android.widget.Toast;

import com.example.temperocaseiro1.model.SessaoUsuario;

/**
 * Restrição de navegação da central de apoio conforme o perfil autenticado.
 * Não substitui autorização do servidor.
 */
public final class AcessoSeguranca {
    private AcessoSeguranca() { }

    public static boolean permitir(Activity origem) {
        if (SessaoUsuario.acessoSegurancaPermitido()) return true;
        Toast.makeText(origem,
                "Esta área não está disponível para o perfil cadastrado.",
                Toast.LENGTH_LONG).show();
        origem.finish();
        return false;
    }
}

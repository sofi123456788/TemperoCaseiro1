package com.example.temperocaseiro1;

import android.content.Context;

import com.example.temperocaseiro1.model.SessaoUsuario;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Locale;

/** Guarda apenas no aparelho se cada conta já concluiu a apresentação. */
public final class ApresentacaoSeguranca {
    private static final String PREFS = "boas_vindas";
    private ApresentacaoSeguranca() { }

    private static String chaveDaConta() {
        String email = SessaoUsuario.getEmail();
        if (email == null || email.trim().isEmpty()) return null;
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(email.trim().toLowerCase(Locale.ROOT)
                            .getBytes(StandardCharsets.UTF_8));
            StringBuilder chave = new StringBuilder("concluida_");
            for (byte b : digest) {
                chave.append(Character.forDigit((b >>> 4) & 0x0f, 16));
                chave.append(Character.forDigit(b & 0x0f, 16));
            }
            return chave.toString();
        } catch (NoSuchAlgorithmException ex) {
            return null;
        }
    }

    public static boolean concluida(Context context) {
        String chave = chaveDaConta();
        return chave != null && context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getBoolean(chave, false);
    }

    public static void marcarConcluida(Context context) {
        String chave = chaveDaConta();
        if (chave != null) {
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                    .edit().putBoolean(chave, true).apply();
        }
    }
}

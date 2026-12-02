package com.example.temperocaseiro1;

import android.content.Intent;
import android.os.Bundle;
import androidx.appcompat.app.AppCompatActivity;

/** Apresentação exibida uma única vez; preferências locais não são enviadas à API. */
public class BoasVindasActivity extends AppCompatActivity {

    private void abrir(Class<?> destino) {
        startActivity(new Intent(this, destino));
    }

    @Override protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        if (!AcessoSeguranca.permitir(this)) return;

        if (ApresentacaoSeguranca.concluida(this)) {
            abrir(tela_ajuda.class);
            finish();
            return;
        }

        setContentView(R.layout.activity_boas_vindas);
        findViewById(R.id.btnChat).setOnClickListener(v -> abrir(ChatAnonimoActivity.class));
        findViewById(R.id.btnIA).setOnClickListener(v -> abrir(AtendimentoIAActivity.class));
        findViewById(R.id.btnCentros).setOnClickListener(v -> abrir(CentrosApoioActivity.class));
        findViewById(R.id.btnEmergencia).setOnClickListener(v -> abrir(FerramentasSegurancaActivity.class));

        findViewById(R.id.btnEntendi).setOnClickListener(v -> {
            ApresentacaoSeguranca.marcarConcluida(this);
            // Retorna à tela de receitas. A central continua oculta no atalho de 4s.
            finish();
        });
    }
}

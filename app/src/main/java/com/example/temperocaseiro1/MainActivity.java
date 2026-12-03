package com.example.temperocaseiro1;

import android.os.Bundle;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.view.MotionEvent;
import android.widget.ImageView;
import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import android.widget.LinearLayout;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import android.view.View;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.view.MotionEvent;
import android.widget.TextView;

import com.example.temperocaseiro1.model.tela_perfil;
import com.example.temperocaseiro1.model.SessaoUsuario;

public class MainActivity extends AppCompatActivity {
    private TextView txtSaudacao;
    private LinearLayout menuPerfil;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        com.example.temperocaseiro1.BarrasSistema.aplicar(this);
        txtSaudacao = findViewById(R.id.txtSaudacao);


        String nomeCompleto = getIntent().getStringExtra("nomeUsuario");
        String email = getIntent().getStringExtra("emailUsuario");
        SessaoUsuario.atualizarDadosSePresentes(nomeCompleto, email);
        nomeCompleto = SessaoUsuario.getNomeCompleto();
        email = SessaoUsuario.getEmail();

        // A explicação aparece uma vez por conta após o primeiro login elegível.
        if (savedInstanceState == null
                && getIntent().getBooleanExtra("verificarApresentacao", false)
                && SessaoUsuario.acessoSegurancaPermitido()
                && !ApresentacaoSeguranca.concluida(this)) {
            getWindow().getDecorView().post(() -> {
                if (!isFinishing() && !isDestroyed()) {
                    startActivity(new Intent(this, BoasVindasActivity.class));
                }
            });
        }

        if (nomeCompleto != null && !nomeCompleto.trim().isEmpty()) {
            String primeiroNome = nomeCompleto.trim().split("\\s+")[0];
            txtSaudacao.setText("Olá, " + primeiroNome + "!");
        }
        else { txtSaudacao.setText("Olá!"); }
        ImageView imgBolo = findViewById(R.id.imgBoloCenoura);
        ImageView imgBrigadeiro = findViewById(R.id.imgBrigadeiro);
        ImageView imgPaoDeQueijo = findViewById(R.id.imgPaoDeQueijo);
        imgBolo.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, ReceitaBoloCenouraActivity.class);
            startActivity(intent);
        });

        imgBrigadeiro.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, ReceitaBrigadeiroActivity.class);
            startActivity(intent);
        });

        imgPaoDeQueijo.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, ReceitaPaoDeQueijoActivity.class);
            startActivity(intent);
        });

        // Bloco do menu Adicionar Receita
        LinearLayout menuAdicionar = findViewById(R.id.menuAdicionar);
        menuAdicionar.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, AdicionarReceita.class);
            startActivity(intent);
        });

        // Categoria Bolos
        LinearLayout layoutBolos = findViewById(R.id.layoutBolos);
        layoutBolos.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, BolosActivity.class);
            startActivity(intent);
        });

        // Categoria Veganos
        LinearLayout layoutVeganos = findViewById(R.id.layoutVeganos);
        layoutVeganos.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, VeganosActivity.class);
            startActivity(intent);
        });

        // Categoria Salgados
        LinearLayout layoutSalgados = findViewById(R.id.layoutSalgados);
        layoutSalgados.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, SalgadosActivity.class);
            startActivity(intent);
        });

        // Categoria Rápidas
        LinearLayout layoutRapidas = findViewById(R.id.layoutRapidas);
        layoutRapidas.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, RapidasActivity.class);
            startActivity(intent);
        });

        // Categoria Doces
        LinearLayout layoutDoces = findViewById(R.id.layoutDoces);
        layoutDoces.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, DocesActivity.class);
            startActivity(intent);
        });

        // Botão "Receitas" do rodapé
        LinearLayout menuReceitas = findViewById(R.id.menuReceitas);

        // Botão "Favoritos" do rodapé
        LinearLayout menuFavoritos = findViewById(R.id.menuFavoritos);
        // Botão "Perfil" do rodapé
        LinearLayout menuPerfil = findViewById(R.id.menuPerfil);

        // Ação do botão "Favoritos" para a troca de telas após precionar o botão por 4 segundos
        Handler handler = new Handler(Looper.getMainLooper()); // Permite agendar uma ação para que ocorra daqui a um tempo
        Runnable abrirTela = () -> { // acesso discreto à central de apoio
            if (!SessaoUsuario.acessoSegurancaPermitido()) return;
            boolean vista = ApresentacaoSeguranca.concluida(this);
            Intent intent = new Intent(MainActivity.this,
                    vista ? tela_ajuda.class : BoasVindasActivity.class);
            startActivity(intent);
        };
        menuFavoritos.setOnTouchListener((v, event) -> {
            switch (event.getAction()) {

                case MotionEvent.ACTION_DOWN:
                    handler.postDelayed(abrirTela, 4000);
                    return true;

                case MotionEvent.ACTION_UP:
                case MotionEvent.ACTION_CANCEL:
                    handler.removeCallbacks(abrirTela);
                    return true;
            }

            return false;
        });


// Ao clicar, abre a tela com todas as receitas do banco
        menuReceitas.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {

                Intent intent = new Intent(MainActivity.this, ReceitasBD.class);
                startActivity(intent);

            }
        });



        final String nomePerfil = nomeCompleto;
        final String emailPerfil = email;
        menuPerfil.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, tela_perfil.class);

            // Passa o nome e o e-mail para a tela de perfil
            intent.putExtra("nomeUsuario", nomePerfil);
            intent.putExtra("emailUsuario", emailPerfil);

            startActivity(intent);
        });



        // ===============================
// RESTAURANTES PRÓXIMOS
// ===============================

// Card do restaurante Trem Mineiro
        LinearLayout cardRestaurante1 = findViewById(R.id.cardRestaurante1);

        cardRestaurante1.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, MapaActivity.class);

            // Informa que queremos mostrar o Trem Mineiro
            intent.putExtra("restaurante", "trem");

            startActivity(intent);
        });


// Card do restaurante Toca Gril
        LinearLayout cardRestaurante2 = findViewById(R.id.cardRestaurante2);

        cardRestaurante2.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, MapaActivity.class);

            // Informa que queremos mostrar o Toca Gril
            intent.putExtra("restaurante", "toca");

            startActivity(intent);
        });


// Botão "Ver no mapa"
        TextView txtVerMapa = findViewById(R.id.txtVerMapa);

        txtVerMapa.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, MapaActivity.class);

            // Informa que queremos mostrar os dois restaurantes
            intent.putExtra("restaurante", "todos");

            startActivity(intent);
        });



    }
    @Override
    protected void onResume() {
        super.onResume();
        String nome = SessaoUsuario.getNomeCompleto();
        if (nome != null && !nome.trim().isEmpty()) {
            txtSaudacao.setText("Olá, " + nome.trim().split("\\s+")[0] + "!");
        } else {
            txtSaudacao.setText("Olá!");
        }
    }
}

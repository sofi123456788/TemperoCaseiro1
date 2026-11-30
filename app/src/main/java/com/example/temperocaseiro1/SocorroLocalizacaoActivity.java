package com.example.temperocaseiro1;

import android.Manifest;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;

import java.util.Locale;

/**
 * Busca opcional de ajuda baseada na localização atual.
 *
 * Não há rastreamento em segundo plano, envio automático ao backend,
 * compartilhamento automático, SMS ou chamadas sem ação da usuária.
 *
 * As sugestões são consultas ao aplicativo de mapas; NÃO existe cadastro
 * verificado de delegacias nem garantia de ordem por distância nesta tela.
 */
public class SocorroLocalizacaoActivity extends AppCompatActivity {

    private static final int PEDIDO_LOCALIZACAO = 413;
    private static final long INTERVALO_MINIMO_MS = 5000L;
    private static final float DISTANCIA_MINIMA_METROS = 10f;

    private LocationManager gerenciador;
    private TextView situacao;
    private Location localAtual;
    private boolean acompanhamentoAtivo = false;
    private boolean localizacaoSolicitada = false;

    private final LocationListener ouvinte = new LocationListener() {
        @Override
        public void onLocationChanged(@NonNull Location local) {
            // Manter somente a localização mais recente em memória durante a tela.
            localAtual = local;
            situacao.setText(String.format(Locale.forLanguageTag("pt-BR"),
                    "Localização obtida. Precisão aproximada: %.0f m. " +
                    "Toque em uma categoria para procurar serviços no mapa.",
                    local.hasAccuracy() ? local.getAccuracy() : 0f));
        }

        @Override
        public void onProviderDisabled(@NonNull String provider) {
            situacao.setText("O serviço de localização está desligado. " +
                    "Ative a localização do celular para atualizar sua posição.");
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_socorro_localizacao);
        BarrasSistema.aplicar(this);

        gerenciador = (LocationManager) getSystemService(LOCATION_SERVICE);
        situacao = findViewById(R.id.txtSituacaoLocalizacao);

        findViewById(R.id.btnVoltarLocalizacao).setOnClickListener(v -> finish());
        findViewById(R.id.btnAtualizarLocalizacao).setOnClickListener(v -> permitirLocalizacao());

        findViewById(R.id.btnDelegaciasPerto).setOnClickListener(v ->
                procurarNoMapa("delegacia de polícia"));
        findViewById(R.id.btnDelegaciaMulher).setOnClickListener(v ->
                procurarNoMapa("delegacia especializada de atendimento à mulher"));
        findViewById(R.id.btnApoioPerto).setOnClickListener(v ->
                procurarNoMapa("CREAS centro de referência atendimento à mulher"));
        findViewById(R.id.btnSaudePerto).setOnClickListener(v ->
                procurarNoMapa("hospital pronto atendimento"));

        findViewById(R.id.btnDiscar190Socorro).setOnClickListener(v -> abrirDiscador("190"));
        findViewById(R.id.btnDiscar180Socorro).setOnClickListener(v -> abrirDiscador("180"));
    }

    private boolean temPermissao() {
        return ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION)
                == PackageManager.PERMISSION_GRANTED
                || ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION)
                == PackageManager.PERMISSION_GRANTED;
    }

    private void permitirLocalizacao() {
        localizacaoSolicitada = true;
        if (!temPermissao()) {
            requestPermissions(new String[]{
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION
            }, PEDIDO_LOCALIZACAO);
            return;
        }
        iniciarAcompanhamento();
    }

    private void iniciarAcompanhamento() {
        if (!temPermissao()) return;
        if (gerenciador == null) {
            situacao.setText("Localização não disponível neste aparelho.");
            return;
        }

        boolean gps = gerenciador.isProviderEnabled(LocationManager.GPS_PROVIDER);
        boolean rede = gerenciador.isProviderEnabled(LocationManager.NETWORK_PROVIDER);
        if (!gps && !rede) {
            new AlertDialog.Builder(this)
                    .setTitle("Ativar localização")
                    .setMessage("Ative a localização do celular para procurar serviços perto de você.")
                    .setNegativeButton("Agora não", null)
                    .setPositiveButton("Abrir configurações", (d, w) ->
                            startActivity(new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)))
                    .show();
            return;
        }

        pararAcompanhamento();
        situacao.setText("Obtendo sua localização atual...");
        try {
            if (gps) {
                gerenciador.requestLocationUpdates(LocationManager.GPS_PROVIDER,
                        INTERVALO_MINIMO_MS, DISTANCIA_MINIMA_METROS, ouvinte);
            }
            if (rede) {
                gerenciador.requestLocationUpdates(LocationManager.NETWORK_PROVIDER,
                        INTERVALO_MINIMO_MS, DISTANCIA_MINIMA_METROS, ouvinte);
            }
            acompanhamentoAtivo = true;
        } catch (SecurityException | IllegalArgumentException ex) {
            situacao.setText("Não foi possível acessar a localização. Verifique as permissões.");
        }
    }

    private void pararAcompanhamento() {
        if (gerenciador != null && acompanhamentoAtivo) {
            gerenciador.removeUpdates(ouvinte);
        }
        acompanhamentoAtivo = false;
    }

    private void procurarNoMapa(String termo) {
        // geo:latitude,longitude dá contexto espacial à busca de estabelecimentos.
        // Com localização não autorizada, a busca ainda é possível pelo aplicativo de mapas.
        String ponto = localAtual == null ? "0,0"
                : String.format(Locale.US, "%.6f,%.6f",
                        localAtual.getLatitude(), localAtual.getLongitude());
        Uri uri = Uri.parse("geo:" + ponto + "?q=" + Uri.encode(termo));
        Intent mapa = new Intent(Intent.ACTION_VIEW, uri);
        try {
            startActivity(mapa);
        } catch (ActivityNotFoundException ex) {
            // Alternativa para aparelho sem aplicativo que aceite geo:.
            Uri web = Uri.parse("https://www.google.com/maps/search/?api=1&query="
                    + Uri.encode(termo));
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, web));
            } catch (ActivityNotFoundException ex2) {
                Toast.makeText(this, "Nenhum aplicativo de mapas disponível.",
                        Toast.LENGTH_LONG).show();
            }
        }
    }

    private void abrirDiscador(String numero) {
        try {
            startActivity(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + numero)));
        } catch (ActivityNotFoundException ex) {
            Toast.makeText(this, "Discador não disponível neste aparelho.",
                    Toast.LENGTH_LONG).show();
        }
    }

    @Override
    public void onRequestPermissionsResult(int codigo, @NonNull String[] permissoes,
                                           @NonNull int[] resultados) {
        super.onRequestPermissionsResult(codigo, permissoes, resultados);
        if (codigo != PEDIDO_LOCALIZACAO) return;
        if (temPermissao()) {
            iniciarAcompanhamento();
        } else {
            situacao.setText("Permissão não concedida. Você ainda pode abrir os mapas " +
                    "e pesquisar manualmente por serviços de apoio.");
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (localizacaoSolicitada && temPermissao() && !acompanhamentoAtivo) {
            iniciarAcompanhamento();
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        pararAcompanhamento();
    }

    @Override
    protected void onDestroy() {
        pararAcompanhamento();
        localAtual = null;
        super.onDestroy();
    }
}

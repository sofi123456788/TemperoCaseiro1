
package com.example.temperocaseiro1;

import android.Manifest;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Address;
import android.location.Geocoder;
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

import java.io.IOException;
import java.util.List;
import java.util.Locale;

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
            localAtual = local;

            situacao.setText(String.format(
                    Locale.forLanguageTag("pt-BR"),
                    "Localização obtida. Precisão aproximada: %.0f m. "
                            + "Toque em uma categoria para procurar serviços no mapa.",
                    local.hasAccuracy() ? local.getAccuracy() : 0f
            ));
        }

        @Override
        public void onProviderDisabled(@NonNull String provider) {
            situacao.setText(
                    "O serviço de localização está desligado. "
                            + "Ative a localização para atualizar sua posição."
            );
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        setContentView(R.layout.activity_socorro_localizacao);
        BarrasSistema.aplicar(this);

        gerenciador =
                (LocationManager) getSystemService(LOCATION_SERVICE);

        situacao = findViewById(R.id.txtSituacaoLocalizacao);

        findViewById(R.id.btnVoltarLocalizacao)
                .setOnClickListener(v -> finish());

        findViewById(R.id.btnAtualizarLocalizacao)
                .setOnClickListener(v -> permitirLocalizacao());

        findViewById(R.id.btnDelegaciasPerto)
                .setOnClickListener(v ->
                        procurarNoMapa("delegacia de polícia"));

        findViewById(R.id.btnDelegaciaMulher)
                .setOnClickListener(v ->
                        procurarNoMapa(
                                "delegacia especializada de atendimento à mulher"
                        ));

        findViewById(R.id.btnApoioPerto)
                .setOnClickListener(v ->
                        procurarNoMapa(
                                "CRAS CREAS centro de apoio à mulher"
                        ));

        findViewById(R.id.btnSaudePerto)
                .setOnClickListener(v ->
                        procurarNoMapa(
                                "hospital pronto atendimento emergência"
                        ));

        findViewById(R.id.btnDiscar190Socorro)
                .setOnClickListener(v -> abrirDiscador("190"));

        findViewById(R.id.btnDiscar180Socorro)
                .setOnClickListener(v -> abrirDiscador("180"));
    }

    private boolean temPermissao() {
        return ContextCompat.checkSelfPermission(
                this, Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
                || ContextCompat.checkSelfPermission(
                this, Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED;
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
            situacao.setText(
                    "Localização não disponível neste aparelho."
            );
            return;
        }

        boolean gps = gerenciador.isProviderEnabled(
                LocationManager.GPS_PROVIDER
        );

        boolean rede = gerenciador.isProviderEnabled(
                LocationManager.NETWORK_PROVIDER
        );

        if (!gps && !rede) {
            new AlertDialog.Builder(this)
                    .setTitle("Ativar localização")
                    .setMessage(
                            "Ative a localização para procurar serviços perto de você."
                    )
                    .setNegativeButton("Agora não", null)
                    .setPositiveButton(
                            "Abrir configurações",
                            (d, w) -> startActivity(
                                    new Intent(
                                            Settings.ACTION_LOCATION_SOURCE_SETTINGS
                                    )
                            )
                    )
                    .show();
            return;
        }

        pararAcompanhamento();
        localAtual = null;
        situacao.setText("Obtendo sua localização atual...");

        try {
            if (gps) {
                gerenciador.requestLocationUpdates(
                        LocationManager.GPS_PROVIDER,
                        INTERVALO_MINIMO_MS,
                        DISTANCIA_MINIMA_METROS,
                        ouvinte
                );
            }

            if (rede) {
                gerenciador.requestLocationUpdates(
                        LocationManager.NETWORK_PROVIDER,
                        INTERVALO_MINIMO_MS,
                        DISTANCIA_MINIMA_METROS,
                        ouvinte
                );
            }

            acompanhamentoAtivo = true;

        } catch (SecurityException | IllegalArgumentException ex) {
            situacao.setText(
                    "Não foi possível acessar a localização. "
                            + "Verifique as permissões."
            );
        }
    }

    private void pararAcompanhamento() {
        if (gerenciador != null && acompanhamentoAtivo) {
            gerenciador.removeUpdates(ouvinte);
        }
        acompanhamentoAtivo = false;
    }

    private void procurarNoMapa(String termo) {

        if (localAtual == null) {
            new AlertDialog.Builder(this)
                    .setTitle("Localização necessária")
                    .setMessage(
                            "Para procurar serviços na sua região, "
                                    + "toque em Usar minha localização "
                                    + "e aguarde a confirmação do GPS."
                    )
                    .setNegativeButton("Cancelar", null)
                    .setPositiveButton(
                            "Usar localização",
                            (d, w) -> permitirLocalizacao()
                    )
                    .show();
            return;
        }

        final Location pontoAtual = new Location(localAtual);

        situacao.setText(
                "Identificando sua região para procurar serviços..."
        );

        // A identificação da cidade ocorre fora da thread principal.
        new Thread(() -> {

            String cidade = null;
            String estado = null;

            try {
                if (Geocoder.isPresent()) {
                    Geocoder geocoder = new Geocoder(
                            getApplicationContext(),
                            new Locale("pt", "BR")
                    );

                    List<Address> enderecos =
                            geocoder.getFromLocation(
                                    pontoAtual.getLatitude(),
                                    pontoAtual.getLongitude(),
                                    1
                            );

                    if (enderecos != null && !enderecos.isEmpty()) {
                        Address endereco = enderecos.get(0);

                        cidade = endereco.getLocality();

                        if (cidade == null || cidade.trim().isEmpty()) {
                            cidade = endereco.getSubAdminArea();
                        }

                        estado = endereco.getAdminArea();
                    }
                }

            } catch (IOException | IllegalArgumentException ex) {
                // O GPS continua disponível mesmo se a
                // identificação da cidade falhar.
            }

            String regiao = "";

            if (cidade != null && !cidade.trim().isEmpty()) {
                regiao = cidade.trim();
            }

            if (estado != null && !estado.trim().isEmpty()) {
                if (!regiao.isEmpty()) {
                    regiao += ", ";
                }
                regiao += estado.trim();
            }

            final String consulta;

            if (!regiao.isEmpty()) {
                consulta = termo + " em " + regiao;
            } else {
                consulta = termo + " perto de mim";
            }

            final String regiaoEncontrada = regiao;

            runOnUiThread(() -> {

                if (isFinishing() || isDestroyed()) return;

                if (!regiaoEncontrada.isEmpty()) {
                    situacao.setText(
                            "Região identificada: "
                                    + regiaoEncontrada
                                    + ". Abrindo serviços no mapa."
                    );
                } else {
                    situacao.setText(
                            "Não foi possível identificar a cidade. "
                                    + "A pesquisa utilizará a posição GPS."
                    );
                }

                abrirPesquisaNoMapa(consulta, pontoAtual);
            });

        }).start();
    }

    private void abrirPesquisaNoMapa(
            String consulta,
            Location local
    ) {

        String coordenadas = String.format(
                Locale.US,
                "%.6f,%.6f",
                local.getLatitude(),
                local.getLongitude()
        );

        Uri uri = Uri.parse(
                "geo:" + coordenadas
                        + "?q=" + Uri.encode(consulta)
        );

        Intent mapa = new Intent(Intent.ACTION_VIEW, uri);

        try {
            startActivity(mapa);

        } catch (ActivityNotFoundException ex) {

            Uri web = Uri.parse(
                    "https://www.google.com/maps/search/?api=1&query="
                            + Uri.encode(consulta)
            );

            try {
                startActivity(new Intent(Intent.ACTION_VIEW, web));

            } catch (ActivityNotFoundException ex2) {
                Toast.makeText(
                        this,
                        "Nenhum aplicativo de mapas disponível.",
                        Toast.LENGTH_LONG
                ).show();
            }
        }
    }

    private void abrirDiscador(String numero) {
        try {
            startActivity(
                    new Intent(
                            Intent.ACTION_DIAL,
                            Uri.parse("tel:" + numero)
                    )
            );

        } catch (ActivityNotFoundException ex) {
            Toast.makeText(
                    this,
                    "Discador não disponível neste aparelho.",
                    Toast.LENGTH_LONG
            ).show();
        }
    }

    @Override
    public void onRequestPermissionsResult(
            int codigo,
            @NonNull String[] permissoes,
            @NonNull int[] resultados
    ) {
        super.onRequestPermissionsResult(
                codigo, permissoes, resultados
        );

        if (codigo != PEDIDO_LOCALIZACAO) return;

        if (temPermissao()) {
            iniciarAcompanhamento();
        } else {
            situacao.setText(
                    "Permissão não concedida. "
                            + "Ative a localização para procurar serviços próximos."
            );
        }
    }

    @Override
    protected void onResume() {
        super.onResume();

        if (localizacaoSolicitada
                && temPermissao()
                && !acompanhamentoAtivo) {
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

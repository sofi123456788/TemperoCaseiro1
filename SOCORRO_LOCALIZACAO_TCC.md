# GRITE! (SOCORRO) — funcionalidade de localização

## O que foi implementado
- O botão `btnSocorro` em `activity_ajuda.xml` abre `SocorroLocalizacaoActivity`.
- Nova tela `activity_socorro_localizacao.xml` com layout consistente com o app.
- Ao tocar em **Usar minha localização**, o Android solicita permissão de localização aproximada/precisa.
- A Activity recebe atualizações de GPS/rede enquanto está em primeiro plano e mostra precisão estimada.
- As quatro categorias abrem uma **busca no aplicativo de mapas do aparelho**: delegacias, delegacias da mulher, CREAS/apoio, hospitais.
- A busca usa coordenadas como contexto espacial; o provedor de mapas decide os resultados e sua ordem.
- Atalhos `180` e `190` usam `ACTION_DIAL`, nunca realizam uma chamada sem confirmação.
- Não envia coordenadas ao backend nem a contatos, não tem rastreamento em segundo plano e para atualizações ao sair da tela.

## Limites importantes

**Esta primeira versão não contém uma lista interna de estabelecimentos calculada por distância**, não garante resultados mais próximos, horários ou disponibilidade e não implementa mapa interativo dentro do app. A verificação de proximidade acontece no app de mapas externo. A API Java possui `CentroApoio`, mas seu modelo atual não dispõe de latitude/longitude; não se deve inventar coordenadas nem afirmar que esses registros são os mais próximos.

O texto GRITE! não dispara áudio, notificação à polícia ou pedido de socorro automático. A localização é opcional, mediante consentimento. Ao abrir mapas externos, o provedor pode receber os dados da busca.

## Testes necessários no dispositivo

1. Atualizar branch `tcc/correcao-feedback-celular` e recompilar Android.
2. Abrir Ajuda > GRITE! (SOCORRO).
3. Conceder permissão aproximada ou precisa; confirmar a atualização do status em local aberto com GPS.
4. Testar cada categoria; conferir que o mapa abre com resultados úteis na região.
5. Desligar localização/permissão e confirmar mensagem de orientação.
6. Conferir 180/190: deve abrir o discador, **sem realizar chamada automática**.
7. Voltar para Ajuda. Confirmar que não há atualização de localização em segundo plano.

Não requer API Anthropic nem execução das APIs Java/Python para abrir a localização ou buscar categorias no mapa. Requer serviços de localização, aplicativo de mapas e acesso à internet para resultados de estabelecimentos.

## Futuro (se solicitado)
Se for necessária uma lista de centros ordenados por distância na própria tela, integrar uma fonte de pontos georreferenciados e atualizados (por exemplo, API de lugares, com revisão de privacidade e custos) ou adicionar latitude/longitude verificadas aos registros oficiais. Validar os resultados antes de apresentar recomendações em contexto de risco.

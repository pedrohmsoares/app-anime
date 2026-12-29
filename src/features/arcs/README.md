Código da feature "arcs" (telas usam daqui; rotas ficam em src/app).

- model.ts: tipos e cálculos puros (linha do tempo, filler, arco atual, validação). Episódio fora de qualquer faixa = filler.
- server.ts: banco (só nas rotas +api.ts). Rotas: /api/arcs/[mediaId] (GET, PUT mapa inteiro, DELETE) e /api/arc-scores (PUT).
- api.ts / useArcMap.ts: chamadas do app e do AniList (episódios lançados e progresso).
- components/ArcsSection: aba Arcos da página do anime. components/ArcEditorScreen: rota /arcs/[mediaId].
- Resenha de arco e saga: vem da feature de resenhas (tabela reviews, target_type saga|arc).

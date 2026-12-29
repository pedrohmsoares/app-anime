# Gear Tracker

Tracker pessoal de animes (web e Android), com AniList como fonte de listas e
sagas/arcos com nota própria. Plano completo: https://claude.ai/artifact/P5g6TriFMry64ofdLKELFN

## Stack

- Expo SDK 58 + Expo Router + TypeScript (web e Android com o mesmo código)
- Neon (Postgres) com Drizzle ORM
- Vercel para o site e a API (rotas `+api.ts` do Expo Router)
- EAS Build para gerar o APK do Android

## Rodar no computador

```powershell
npm install
npx expo start
```

- Aperte `w` para abrir no navegador.
- No Android, instale o app **Expo Go** (Play Store) e leia o QR code que aparece no terminal.
  O celular e o computador precisam estar na mesma rede Wi-Fi.

Teste da API: abra http://localhost:8081/api/health

## Estrutura

```
src/
  app/            telas e rotas (cada arquivo é uma tela; *+api.ts é rota de API)
    api/          rotas de API (rodam no servidor / Vercel)
  features/       código de cada feature: auth, lists, search, arcs
  components/     componentes de interface reaproveitáveis
  lib/anilist/    cliente GraphQL do AniList
  db/             esquema e cliente do banco (Drizzle + Neon), só no servidor
  theme/          tokens de tema (cores, espaçamento, fontes)
api/index.ts      entrada do servidor na Vercel
vercel.json       configuração de deploy da Vercel
drizzle.config.ts configuração das migrações do banco
```

## Variáveis de ambiente

Copie `.env.example` para `.env` e preencha. O `.env` nunca vai para o GitHub.
Na Vercel, as mesmas variáveis vão em Project Settings > Environment Variables.

## Scripts

- `npm run typecheck`: confere os tipos do TypeScript
- `npm run db:generate` / `npm run db:migrate`: gera e aplica migrações no Neon

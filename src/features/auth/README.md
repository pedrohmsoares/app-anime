# Login com AniList

Fluxo: Implicit Grant do AniList (sem Client Secret).

- `config.ts`: Client IDs (web 62237, Android 62238) e URLs de retorno.
- `oauth.ts`: monta a URL de login e lê o token do retorno.
- `storage.ts`: guarda o token (SecureStore no celular, localStorage na web).
- `session.tsx`: `SessionProvider` e `useSession()` (token, usuário, entrar, sair).
- `components/LoginScreen.tsx`: tela de login no visual Híbrido.

Rotas: `src/app/sign-in.tsx`, `src/app/auth/callback.tsx`, `src/app/api/me+api.ts`.

Testar no celular exige um development build (o Expo Go usa `exp://`, que não bate com
a URL `animeapp://auth/callback` cadastrada no AniList).

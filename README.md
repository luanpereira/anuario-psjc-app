# Anuário Assembleia Paroquial — PSJC

Site e gestão do anuário da **Paróquia São João Calábria** (São Luís – MA).

Fase atual: **Fundação** — schema, seed das 8 comunidades + segmentos, edição 2026 em rascunho, home pública e painel admin com Google Auth (e modo demonstração).

## Stack

- Next.js (App Router) + TypeScript
- Postgres (publicado) / PGlite (preview local sem `DATABASE_URL`)
- Auth.js (NextAuth) com Google + credencial de demonstração

## Desenvolvimento local

```bash
npm install
env -u DATABASE_URL npm run dev
```

Abra [http://localhost:3000](http://localhost:3000). A home é pública. Gestão em `/admin` (login em `/admin/login`).

Sem `DATABASE_URL` (PGlite local), use **Entrar em modo demonstração (amostra)** (`admin-demo@psjc.local`). Com Postgres hospedado, o modo demonstração fica desligado.

## Segredos (app publicado no Cursor)

Declare e preencha no Cursor (Secrets / bind do app):

| Variável | Uso |
| --- | --- |
| `AUTH_SECRET` | Segredo de sessão do Auth.js (obrigatório em produção) |
| `AUTH_GOOGLE_ID` ou `GOOGLE_CLIENT_ID` | Client ID OAuth Google |
| `AUTH_GOOGLE_SECRET` ou `GOOGLE_CLIENT_SECRET` | Client Secret OAuth Google |
| `ADMIN_EMAILS` | Lista separada por vírgula de e-mails gestores |

`DATABASE_URL` é injetado pela plataforma quando o app declara Postgres (`cursor-app.json`). Não crie nem commite esse valor.

### Google Cloud Console

1. Crie um cliente OAuth 2.0 (tipo Web).
2. Authorized redirect URI: `https://<seu-slug>.cursor.app/api/auth/callback/google` (e `http://localhost:3000/api/auth/callback/google` para local).
3. Cole ID/secret nos segredos do app e republiche.

### ADMIN_EMAILS

Exemplo: `padre@exemplo.com,secretaria@exemplo.com`

- **Com** `ADMIN_EMAILS`: só esses e-mails entram via Google.
- **Sem** `ADMIN_EMAILS`: login Google permanece bloqueado. Em preview local (sem `DATABASE_URL`), só o modo demonstração entra.

## Banco e migrações

- `migrations/*.sql` — schema + seed
- `scripts/migrate.mjs` — aplicado no `npm run build` quando `DATABASE_URL` existe
- Localmente, PGlite aplica as migrações na primeira query

## Publicação (Cursor)

Slug sugerido: `anuario-psjc`. Na primeira publicação, escolha visibilidade **pública** para a paróquia consultar sem login Cursor; a gestão continua via Google.

## Fora desta fase

Importação do PDF, geração de PDF, resolução de conflitos, editores por comunidade.

# Anuário Assembleia Paroquial — PSJC

Site e gestão do anuário da **Paróquia São João Calábria** (São Luís – MA).

Fase atual: **Conteúdo da edição** — schema/seed, home pública, painel admin com Google Auth e CRUD de diretório, grades, eventos e páginas.

## Stack

- Next.js (App Router) + TypeScript
- Postgres (publicado) / PGlite (preview local sem `DATABASE_URL`)
- Auth.js (NextAuth) com Google OAuth

## Desenvolvimento local

```bash
npm install
env -u DATABASE_URL npm run dev
```

Abra [http://localhost:3000](http://localhost:3000). A home é pública. Gestão em `/admin` (login em `/admin/login` via Google; exige os segredos abaixo).

## Segredos (app publicado no Cursor)

Declare e preencha no Cursor (Secrets / bind do app):

| Variável | Uso |
| --- | --- |
| `AUTH_SECRET` | Segredo de sessão do Auth.js (obrigatório em produção) |
| `AUTH_URL` | Origem pública do app (ex.: `https://anuario-psjc.apps.grok.bot`) |
| `AUTH_GOOGLE_ID` ou `GOOGLE_CLIENT_ID` | Client ID OAuth Google |
| `AUTH_GOOGLE_SECRET` ou `GOOGLE_CLIENT_SECRET` | Client Secret OAuth Google |
| `ADMIN_EMAILS` | Lista separada por vírgula de e-mails gestores |

`DATABASE_URL` é injetado pela plataforma quando o app declara Postgres (`cursor-app.json`). Não crie nem commite esse valor.

### Google Cloud Console

1. Crie um cliente OAuth 2.0 (tipo Web).
2. Authorized redirect URI (obrigatório o host público do app):
   - `https://anuario-psjc.apps.grok.bot/api/auth/callback/google`
   - `http://localhost:3000/api/auth/callback/google` (local)
3. Cole ID/secret nos segredos do app (Cursor: `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET` e/ou `GOOGLE_CLIENT_*`) e no `.env.local`.
4. Para rotacionar o secret: Console → Credenciais → cliente OAuth → **Adicionar secret** → atualize Cursor Secrets e `.env.local` → reinicie o `npm run dev` (republicar só é necessário se o código mudou; secret novo no Cursor redeploya sozinho).

### ADMIN_EMAILS

Exemplo: `padre@exemplo.com,secretaria@exemplo.com`

- **Com** `ADMIN_EMAILS`: só esses e-mails entram via Google.
- **Sem** `ADMIN_EMAILS`: login Google permanece bloqueado.

## Banco e migrações

- `migrations/*.sql` — schema + seed
- `scripts/migrate.mjs` — aplicado no `npm run build` quando `DATABASE_URL` existe
- Localmente, PGlite em `.data/pglite` aplica as migrações na primeira query (compartilhado entre rotas do Next)
- Dump local → produção: `npx tsx scripts/export-local-dump.mts` e `npx tsx scripts/import-dump.mts <arquivo.json>` (exige `DATABASE_URL`)
- No primeiro `migrate` com banco vazio, `data/bootstrap-dump.json` é carregado automaticamente

## Assets do Anuário 2026 (`data/`)

| Arquivo | Uso |
| --- | --- |
| `data/anuario-2026.pdf` | PDF canônico do anuário 2026 (auditoria / re-extração) |
| `data/anuario-2026-extract.txt` | Texto usado pelo botão de import no admin |
| `data/bootstrap-dump.json` | Snapshot do conteúdo local para bootstrap em produção |

O reimport no painel lê o **extract**; o PDF fica versionado no repo para referência.

## Publicação (Cursor)

Slug sugerido: `anuario-psjc`. Na primeira publicação, escolha visibilidade **pública** para a paróquia consultar sem login Cursor; a gestão continua via Google.

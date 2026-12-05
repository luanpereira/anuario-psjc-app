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
| `AUTH_URL` | Origem pública do app **sem** path de callback (ex.: `https://anuario-psjc.apps.grok.bot`). Não use a URI completa `/api/auth/callback/google`. |
| `AUTH_GOOGLE_ID` ou `GOOGLE_CLIENT_ID` | Client ID OAuth Google |
| `AUTH_GOOGLE_SECRET` ou `GOOGLE_CLIENT_SECRET` | Client Secret OAuth Google |
| `ADMIN_EMAILS` | Lista separada por vírgula de e-mails gestores |

`DATABASE_URL` é injetado pela plataforma quando o app declara Postgres (`cursor-app.json`). Não crie nem commite esse valor.

### Google Cloud Console

1. Crie um cliente OAuth 2.0 (tipo Web).
2. Authorized redirect URI (obrigatório o host público do app):
   - `https://anuario-psjc.apps.grok.bot/api/auth/callback/google`
   - `http://localhost:3000/api/auth/callback/google` (local)
3. Authorized JavaScript origins (recomendado):
   - `https://anuario-psjc.apps.grok.bot`
   - `http://localhost:3000` (local)
4. Cole ID/secret nos segredos do app (Cursor: `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET` e/ou `GOOGLE_CLIENT_*`) e no `.env.local`. Prefira um par só (`AUTH_GOOGLE_*` **ou** `GOOGLE_CLIENT_*`) para não misturar ID/secret de clientes diferentes.
5. Para rotacionar o secret: Console → Credenciais → cliente OAuth → **Adicionar secret** → atualize Cursor Secrets e `.env.local` → reinicie o `npm run dev` (republicar só é necessário se o código mudou; secret novo no Cursor redeploya sozinho).

### Login no Next.js 16

O botão “Entrar com Google” faz **POST** em `/api/auth/signin/google` (com CSRF). Não use `signIn()` de Server Action — no Next.js 16 essa rota sintética falha (500 / Configuration) enquanto o handler HTTP continua ok.

### ADMIN_EMAILS

Exemplo: `padre@exemplo.com,secretaria@exemplo.com`

- **Com** `ADMIN_EMAILS`: só esses e-mails entram via Google.
- **Sem** `ADMIN_EMAILS`: login Google permanece bloqueado.

## Banco e migrações

- `migrations/*.sql` — schema + seed
- `scripts/migrate.mjs` — aplicado no `npm run build` quando `DATABASE_URL` existe
- Localmente, PGlite em `.data/pglite` aplica as migrações na primeira query (compartilhado entre rotas do Next)
- Dump local → produção: `npx tsx scripts/export-local-dump.mts` e `npx tsx scripts/import-dump.mts <arquivo.json>` (exige `DATABASE_URL`)
- Bootstrap no `migrate` (publicado): secrets `BOOTSTRAP_DUMP` (JSON) ou `BOOTSTRAP_DUMP_URL` (https), com `BOOTSTRAP_FORCE=1` para forçar. O arquivo local `data/bootstrap-dump.json` é **gitignored** e não entra no bundle. `/data/*` continua 404 via `src/proxy.ts`.

## Assets do Anuário (`data/` — só local)

Arquivos com conteúdo paroquial completo ficam **fora do Git e do bundle publicado** (ver `.gitignore`):

| Arquivo | Uso |
| --- | --- |
| `data/bootstrap-dump.json` | Snapshot local opcional para `migrate` / dev (gitignored) |
| `data/anuario-2026.pdf` | PDF canônico (auditoria / re-extração) |
| `data/anuario-2026-extract.txt` | Texto usado pelo botão de import no admin |

Gere/atualize o dump com `npx tsx scripts/refresh-bootstrap-dump.mts` (PGlite local). Para produção, coloque o JSON em `BOOTSTRAP_DUMP` ou publique-o em URL https privada e use `BOOTSTRAP_DUMP_URL`.

## Publicação (Cursor)

Slug sugerido: `anuario-psjc`. Na primeira publicação, escolha visibilidade **pública** para a paróquia consultar sem login Cursor; a gestão continua via Google. Secrets úteis: `BOOTSTRAP_FORCE=1`, `BOOTSTRAP_DUMP` ou `BOOTSTRAP_DUMP_URL`, e `AUTH_URL` apontando para a URL publicada.

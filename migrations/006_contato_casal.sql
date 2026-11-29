-- Contato do diretório pode representar um casal (segundo nome e telefone)

ALTER TABLE contato_diretorio ADD COLUMN IF NOT EXISTS nome2 TEXT NOT NULL DEFAULT '';
ALTER TABLE contato_diretorio ADD COLUMN IF NOT EXISTS telefone2 TEXT;

-- Revisão tipo MR: confirmação por registro + quem revisou
-- (uma coluna por ALTER — compatível com mais motores Postgres/PGlite)

ALTER TABLE contato_diretorio ADD COLUMN IF NOT EXISTS revisado_em TIMESTAMPTZ;
ALTER TABLE contato_diretorio ADD COLUMN IF NOT EXISTS revisado_por TEXT;

ALTER TABLE grade_recorrente ADD COLUMN IF NOT EXISTS revisado_em TIMESTAMPTZ;
ALTER TABLE grade_recorrente ADD COLUMN IF NOT EXISTS revisado_por TEXT;

ALTER TABLE evento ADD COLUMN IF NOT EXISTS revisado_em TIMESTAMPTZ;
ALTER TABLE evento ADD COLUMN IF NOT EXISTS revisado_por TEXT;

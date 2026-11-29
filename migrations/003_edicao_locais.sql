-- Edições: descrição + status aberto/homologado; locais sugeridos; seed 2027

ALTER TABLE edicao ADD COLUMN IF NOT EXISTS descricao TEXT NOT NULL DEFAULT '';

-- Remove qualquer CHECK ligado a status (nome pode variar entre PG/PGlite)
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'edicao'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE edicao DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE edicao ALTER COLUMN status SET DEFAULT 'aberto';

UPDATE edicao SET status = 'aberto'
WHERE status IN ('rascunho', 'aberto') OR status IS NULL OR btrim(status) = '';
UPDATE edicao SET status = 'homologado'
WHERE status IN ('publicado', 'homologado');
-- Qualquer valor residual inválido vira aberto antes do novo CHECK
UPDATE edicao SET status = 'aberto'
WHERE status NOT IN ('aberto', 'homologado');

ALTER TABLE edicao DROP CONSTRAINT IF EXISTS edicao_status_check;
ALTER TABLE edicao ADD CONSTRAINT edicao_status_check
  CHECK (status IN ('aberto', 'homologado'));

CREATE TABLE IF NOT EXISTS local_sugerido (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  paroquia_id UUID NOT NULL REFERENCES paroquia (id),
  nome TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (paroquia_id, nome)
);

INSERT INTO edicao (id, paroquia_id, ano, titulo, descricao, status)
VALUES (
  'd0000000-0000-4000-8000-000000000002',
  'a0000000-0000-4000-8000-000000000001',
  2027,
  'Anuário Paróquia São João Calábria 2027',
  'Edição em elaboração a partir do anuário 2026.',
  'aberto'
)
ON CONFLICT (paroquia_id, ano) DO NOTHING;

-- 2026 permanece como referência homologada (PDF já publicado)
UPDATE edicao
SET status = 'homologado',
    descricao = CASE WHEN descricao = '' THEN 'Anuário impresso 2026 (referência).' ELSE descricao END
WHERE ano = 2026;

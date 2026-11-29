-- Garante status aberto/homologado mesmo se 003 já tinha sido aplicada com CHECK antigo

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
WHERE status IN ('rascunho') OR status IS NULL OR btrim(status) = '';
UPDATE edicao SET status = 'homologado'
WHERE status IN ('publicado');
UPDATE edicao SET status = 'aberto'
WHERE status NOT IN ('aberto', 'homologado');

ALTER TABLE edicao DROP CONSTRAINT IF EXISTS edicao_status_check;
ALTER TABLE edicao ADD CONSTRAINT edicao_status_check
  CHECK (status IN ('aberto', 'homologado'));

UPDATE edicao
SET status = 'homologado',
    descricao = CASE
      WHEN coalesce(descricao, '') = '' THEN 'Anuário impresso 2026 (referência).'
      ELSE descricao
    END
WHERE ano = 2026;

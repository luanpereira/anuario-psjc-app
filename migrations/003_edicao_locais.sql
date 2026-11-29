-- Edições: descrição + status aberto/homologado; locais sugeridos; seed 2027

ALTER TABLE edicao ADD COLUMN IF NOT EXISTS descricao TEXT NOT NULL DEFAULT '';

ALTER TABLE edicao DROP CONSTRAINT IF EXISTS edicao_status_check;
UPDATE edicao SET status = 'aberto' WHERE status = 'rascunho';
UPDATE edicao SET status = 'homologado' WHERE status = 'publicado';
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

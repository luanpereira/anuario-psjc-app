-- Paróquia: UF e cidade para cálculo de feriados estaduais/municipais

ALTER TABLE paroquia ADD COLUMN IF NOT EXISTS uf TEXT NOT NULL DEFAULT '';
ALTER TABLE paroquia ADD COLUMN IF NOT EXISTS cidade TEXT NOT NULL DEFAULT '';

UPDATE paroquia
SET uf = CASE WHEN uf = '' THEN 'MA' ELSE uf END,
    cidade = CASE WHEN cidade = '' THEN 'São Luís' ELSE cidade END
WHERE slug = 'psjc';

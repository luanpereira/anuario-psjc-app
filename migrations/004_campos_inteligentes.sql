-- Campos alinhados ao anuário 2026: tipos de grade, horário fim, locais frequentes

ALTER TABLE grade_recorrente DROP CONSTRAINT IF EXISTS grade_recorrente_tipo_check;
ALTER TABLE grade_recorrente ADD CONSTRAINT grade_recorrente_tipo_check
  CHECK (tipo IN ('missa', 'celebracao', 'reuniao', 'adoracao', 'encontro'));

ALTER TABLE grade_recorrente ADD COLUMN IF NOT EXISTS horario_fim TEXT NOT NULL DEFAULT '';
ALTER TABLE evento ADD COLUMN IF NOT EXISTS horario_fim TEXT NOT NULL DEFAULT '';

INSERT INTO local_sugerido (paroquia_id, nome)
SELECT 'a0000000-0000-4000-8000-000000000001', nome
FROM (VALUES
  ('Igreja da Comunidade'),
  ('Igreja Matriz'),
  ('Salão Paroquial da Matriz'),
  ('Casa paroquial'),
  ('Casa dos membros'),
  ('Centro de Pastoral da Matriz'),
  ('Sala 1 do Centro de Pastoral da Matriz'),
  ('Sala 2 do Centro de Pastoral da Matriz'),
  ('Sala 3 do Centro de Pastoral da Matriz'),
  ('Sala 6 do Centro de Pastoral da Matriz'),
  ('Sala 7 do Centro de Pastoral da Matriz'),
  ('Sala de Atendimento dos Padres'),
  ('Capela do Santíssimo (Matriz)'),
  ('Sala do Canto (fundo da Matriz)'),
  ('Rotativo nas Comunidades'),
  ('Socorrão II'),
  ('Recanto dos Pássaros')
) AS v(nome)
ON CONFLICT (paroquia_id, nome) DO NOTHING;

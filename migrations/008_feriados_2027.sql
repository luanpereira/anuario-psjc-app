-- Carga de feriados 2027 na edição aberta (nacionais + MA + São Luís)

WITH alvo AS (
  SELECT e.id AS edicao_id
  FROM edicao e
  JOIN paroquia p ON p.id = e.paroquia_id
  WHERE p.slug = 'psjc' AND e.ano = 2027
  ORDER BY CASE WHEN e.status = 'aberto' THEN 0 ELSE 1 END
  LIMIT 1
),
feriados(data, titulo, descricao, ordem) AS (
  VALUES
    ('2027-01-01'::date, 'Feriado nacional — Confraternização Universal',
     'Nacional · carregado automaticamente ao criar o anuário.', 0),
    ('2027-02-08'::date, 'Feriado nacional — Carnaval (segunda-feira)',
     'Nacional · carregado automaticamente ao criar o anuário.', 1),
    ('2027-02-09'::date, 'Feriado nacional — Carnaval (terça-feira)',
     'Nacional · carregado automaticamente ao criar o anuário.', 2),
    ('2027-03-26'::date, 'Feriado nacional — Sexta-feira Santa',
     'Nacional · carregado automaticamente ao criar o anuário.', 3),
    ('2027-04-21'::date, 'Feriado nacional — Tiradentes',
     'Nacional · carregado automaticamente ao criar o anuário.', 4),
    ('2027-05-01'::date, 'Feriado nacional — Dia do Trabalho',
     'Nacional · carregado automaticamente ao criar o anuário.', 5),
    ('2027-05-27'::date, 'Feriado nacional — Corpus Christi',
     'Nacional · carregado automaticamente ao criar o anuário.', 6),
    ('2027-07-28'::date, 'Feriado estadual — Adesão do Maranhão à Independência do Brasil',
     'Estadual · carregado automaticamente ao criar o anuário.', 7),
    ('2027-09-07'::date, 'Feriado nacional — Independência do Brasil',
     'Nacional · carregado automaticamente ao criar o anuário.', 8),
    ('2027-09-08'::date, 'Feriado municipal — Padroeira de São Luís — Nossa Senhora da Vitória',
     'Municipal · carregado automaticamente ao criar o anuário.', 9),
    ('2027-10-12'::date, 'Feriado nacional — Nossa Senhora Aparecida',
     'Nacional · carregado automaticamente ao criar o anuário.', 10),
    ('2027-11-02'::date, 'Feriado nacional — Finados',
     'Nacional · carregado automaticamente ao criar o anuário.', 11),
    ('2027-11-15'::date, 'Feriado nacional — Proclamação da República',
     'Nacional · carregado automaticamente ao criar o anuário.', 12),
    ('2027-11-20'::date, 'Feriado nacional — Dia Nacional de Zumbi e da Consciência Negra',
     'Nacional · carregado automaticamente ao criar o anuário.', 13),
    ('2027-12-25'::date, 'Feriado nacional — Natal',
     'Nacional · carregado automaticamente ao criar o anuário.', 14)
)
INSERT INTO evento (
  edicao_id, titulo, descricao, data_inicio, data_fim,
  horario, horario_fim, local, comunidade_id, segmento_id, ordem
)
SELECT
  a.edicao_id,
  f.titulo,
  f.descricao,
  f.data,
  NULL,
  '',
  '',
  NULL,
  NULL,
  NULL,
  f.ordem
FROM alvo a
CROSS JOIN feriados f
WHERE NOT EXISTS (
  SELECT 1
  FROM evento e
  WHERE e.edicao_id = a.edicao_id
    AND e.data_inicio = f.data
    AND e.titulo = f.titulo
);

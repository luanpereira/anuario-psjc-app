-- Seed: Paróquia São João Calábria + 8 comunidades + taxonomia de segmentos + edição 2026

INSERT INTO paroquia (id, nome, slug)
VALUES (
  'a0000000-0000-4000-8000-000000000001',
  'Paróquia São João Calábria',
  'psjc'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO comunidade (id, paroquia_id, nome, slug, ordem) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Nossa Senhora das Graças', 'nossa-senhora-das-gracas', 1),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'Nossa Senhora de Fátima', 'nossa-senhora-de-fatima', 2),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'Nossa Senhora do Rosário', 'nossa-senhora-do-rosario', 3),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'Santa Efigênia', 'santa-efigenia', 4),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001', 'Santa Luzia', 'santa-luzia', 5),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000001', 'São Francisco de Assis', 'sao-francisco-de-assis', 6),
  ('b0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000001', 'São João Calábria (Matriz)', 'sao-joao-calabria-matriz', 7),
  ('b0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000001', 'São José da Sagrada Família', 'sao-jose-da-sagrada-familia', 8)
ON CONFLICT (paroquia_id, slug) DO NOTHING;

-- Taxonomia de segmentos (exemplos do anuário 2026)
INSERT INTO segmento (id, paroquia_id, tipo, nome, slug, ordem, somente_matriz) VALUES
  -- Conselhos
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'conselho', 'CAEP — Conselho de Assuntos Econômicos Paroquiais', 'caep', 1, false),
  ('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'conselho', 'CPP — Conselho Paroquial de Pastoral', 'cpp', 2, false),
  -- Pastorais
  ('c0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000001', 'pastoral', 'Pastoral da Acolhida', 'pastoral-acolhida', 10, false),
  ('c0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000001', 'pastoral', 'Pastoral do Batismo', 'pastoral-batismo', 11, false),
  ('c0000000-0000-4000-8000-000000000012', 'a0000000-0000-4000-8000-000000000001', 'pastoral', 'Pastoral da Catequese', 'pastoral-catequese', 12, false),
  ('c0000000-0000-4000-8000-000000000013', 'a0000000-0000-4000-8000-000000000001', 'pastoral', 'Pastoral da Comunicação', 'pastoral-comunicacao', 13, false),
  ('c0000000-0000-4000-8000-000000000014', 'a0000000-0000-4000-8000-000000000001', 'pastoral', 'Pastoral do Dízimo', 'pastoral-dizimo', 14, false),
  ('c0000000-0000-4000-8000-000000000015', 'a0000000-0000-4000-8000-000000000001', 'pastoral', 'Pastoral Familiar', 'pastoral-familiar', 15, false),
  ('c0000000-0000-4000-8000-000000000016', 'a0000000-0000-4000-8000-000000000001', 'pastoral', 'Pastoral da Juventude', 'pastoral-juventude', 16, false),
  ('c0000000-0000-4000-8000-000000000017', 'a0000000-0000-4000-8000-000000000001', 'pastoral', 'Pastoral da Liturgia', 'pastoral-liturgia', 17, false),
  ('c0000000-0000-4000-8000-000000000018', 'a0000000-0000-4000-8000-000000000001', 'pastoral', 'Pastoral da Pessoa Idosa', 'pastoral-pessoa-idosa', 18, true),
  -- Ministérios
  ('c0000000-0000-4000-8000-000000000020', 'a0000000-0000-4000-8000-000000000001', 'ministerio', 'Ministério dos Acólitos (CAC)', 'ministerio-acolitos', 20, false),
  ('c0000000-0000-4000-8000-000000000021', 'a0000000-0000-4000-8000-000000000001', 'ministerio', 'Mestres de Cerimônia', 'mestres-de-cerimonia', 21, true),
  ('c0000000-0000-4000-8000-000000000022', 'a0000000-0000-4000-8000-000000000001', 'ministerio', 'MCP — Ministros da Comunhão', 'mcp', 22, false),
  ('c0000000-0000-4000-8000-000000000023', 'a0000000-0000-4000-8000-000000000001', 'ministerio', 'MESCE', 'mesce', 23, false),
  ('c0000000-0000-4000-8000-000000000024', 'a0000000-0000-4000-8000-000000000001', 'ministerio', 'Ministério da Música', 'ministerio-musica', 24, false),
  -- Movimentos
  ('c0000000-0000-4000-8000-000000000030', 'a0000000-0000-4000-8000-000000000001', 'movimento', 'A Voz do Pai', 'a-voz-do-pai', 30, false),
  ('c0000000-0000-4000-8000-000000000031', 'a0000000-0000-4000-8000-000000000001', 'movimento', 'Apostolado da Oração', 'apostolado-da-oracao', 31, false),
  ('c0000000-0000-4000-8000-000000000032', 'a0000000-0000-4000-8000-000000000001', 'movimento', 'Neo Catecumenato', 'neo-catecumenato', 32, false),
  ('c0000000-0000-4000-8000-000000000033', 'a0000000-0000-4000-8000-000000000001', 'movimento', 'Legião de Maria', 'legiao-de-maria', 33, false),
  ('c0000000-0000-4000-8000-000000000034', 'a0000000-0000-4000-8000-000000000001', 'movimento', 'Mães que Oram', 'maes-que-oram', 34, false),
  ('c0000000-0000-4000-8000-000000000035', 'a0000000-0000-4000-8000-000000000001', 'movimento', 'MEJ', 'mej', 35, false),
  ('c0000000-0000-4000-8000-000000000036', 'a0000000-0000-4000-8000-000000000001', 'movimento', 'OFS', 'ofs', 36, false),
  ('c0000000-0000-4000-8000-000000000037', 'a0000000-0000-4000-8000-000000000001', 'movimento', 'RCC', 'rcc', 37, false),
  ('c0000000-0000-4000-8000-000000000038', 'a0000000-0000-4000-8000-000000000001', 'movimento', 'SSVP', 'ssvp', 38, false),
  ('c0000000-0000-4000-8000-000000000039', 'a0000000-0000-4000-8000-000000000001', 'movimento', 'Terço dos Homens', 'terco-dos-homens', 39, false),
  -- Obra pontifícia
  ('c0000000-0000-4000-8000-000000000040', 'a0000000-0000-4000-8000-000000000001', 'obra', 'IAM — Infância e Adolescência Missionária', 'iam', 40, false),
  -- Serviços / escolas
  ('c0000000-0000-4000-8000-000000000050', 'a0000000-0000-4000-8000-000000000001', 'servico', 'ECC', 'ecc', 50, false),
  ('c0000000-0000-4000-8000-000000000051', 'a0000000-0000-4000-8000-000000000001', 'servico', 'EJC', 'ejc', 51, false)
ON CONFLICT (paroquia_id, slug) DO NOTHING;

INSERT INTO edicao (id, paroquia_id, ano, titulo, status)
VALUES (
  'd0000000-0000-4000-8000-000000000001',
  'a0000000-0000-4000-8000-000000000001',
  2026,
  'Anuário Paróquia São João Calábria 2026',
  'rascunho'
)
ON CONFLICT (paroquia_id, ano) DO NOTHING;

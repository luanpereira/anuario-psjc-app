-- Fundação: schema do Anuário Assembleia Paroquial (PSJC)

CREATE TABLE IF NOT EXISTS paroquia (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS usuario (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  nome TEXT,
  google_subject TEXT UNIQUE,
  papel TEXT NOT NULL DEFAULT 'admin' CHECK (papel IN ('admin')),
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS comunidade (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  paroquia_id UUID NOT NULL REFERENCES paroquia (id),
  nome TEXT NOT NULL,
  slug TEXT NOT NULL,
  ordem INT NOT NULL DEFAULT 0,
  ativa BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (paroquia_id, slug)
);

CREATE TABLE IF NOT EXISTS segmento (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  paroquia_id UUID NOT NULL REFERENCES paroquia (id),
  tipo TEXT NOT NULL CHECK (
    tipo IN (
      'pastoral',
      'ministerio',
      'movimento',
      'obra',
      'servico',
      'conselho'
    )
  ),
  nome TEXT NOT NULL,
  slug TEXT NOT NULL,
  ordem INT NOT NULL DEFAULT 0,
  ativo BOOLEAN NOT NULL DEFAULT true,
  somente_matriz BOOLEAN NOT NULL DEFAULT false,
  UNIQUE (paroquia_id, slug)
);

CREATE TABLE IF NOT EXISTS segmento_comunidade (
  segmento_id UUID NOT NULL REFERENCES segmento (id),
  comunidade_id UUID NOT NULL REFERENCES comunidade (id),
  PRIMARY KEY (segmento_id, comunidade_id)
);

CREATE TABLE IF NOT EXISTS edicao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  paroquia_id UUID NOT NULL REFERENCES paroquia (id),
  ano INT NOT NULL,
  titulo TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho', 'publicado')),
  publicada_em TIMESTAMPTZ,
  pdf_url TEXT,
  UNIQUE (paroquia_id, ano)
);

-- Stub: páginas editoriais da edição
CREATE TABLE IF NOT EXISTS pagina_conteudo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  edicao_id UUID NOT NULL REFERENCES edicao (id),
  titulo TEXT NOT NULL,
  corpo TEXT NOT NULL DEFAULT '',
  ordem INT NOT NULL DEFAULT 0,
  visivel BOOLEAN NOT NULL DEFAULT true
);

-- Stub: diretório de contatos / coordenações
CREATE TABLE IF NOT EXISTS contato_diretorio (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  edicao_id UUID REFERENCES edicao (id),
  nome TEXT NOT NULL,
  papel TEXT,
  telefone TEXT,
  comunidade_id UUID REFERENCES comunidade (id),
  segmento_id UUID REFERENCES segmento (id),
  ordem INT NOT NULL DEFAULT 0
);

-- Stub: grades recorrentes (missas / reuniões)
CREATE TABLE IF NOT EXISTS grade_recorrente (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  edicao_id UUID NOT NULL REFERENCES edicao (id),
  tipo TEXT NOT NULL CHECK (tipo IN ('missa', 'reuniao')),
  titulo TEXT NOT NULL,
  regra TEXT NOT NULL DEFAULT '',
  horario TEXT NOT NULL DEFAULT '',
  local TEXT,
  comunidade_id UUID REFERENCES comunidade (id),
  segmento_id UUID REFERENCES segmento (id),
  celebrante TEXT,
  observacoes TEXT,
  ordem INT NOT NULL DEFAULT 0
);

-- Stub: eventos datados (horario obrigatório na regra de negócio da v1)
CREATE TABLE IF NOT EXISTS evento (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  edicao_id UUID NOT NULL REFERENCES edicao (id),
  titulo TEXT NOT NULL,
  descricao TEXT,
  data_inicio DATE NOT NULL,
  data_fim DATE,
  horario TEXT NOT NULL DEFAULT '',
  local TEXT,
  comunidade_id UUID REFERENCES comunidade (id),
  segmento_id UUID REFERENCES segmento (id),
  ordem INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_comunidade_paroquia ON comunidade (paroquia_id);
CREATE INDEX IF NOT EXISTS idx_segmento_paroquia ON segmento (paroquia_id);
CREATE INDEX IF NOT EXISTS idx_edicao_paroquia ON edicao (paroquia_id);
CREATE INDEX IF NOT EXISTS idx_pagina_edicao ON pagina_conteudo (edicao_id);
CREATE INDEX IF NOT EXISTS idx_evento_edicao ON evento (edicao_id);
CREATE INDEX IF NOT EXISTS idx_grade_edicao ON grade_recorrente (edicao_id);

-- Exclusão lógica: nada é apagado; arquivado_em marca o registro inativo.

ALTER TABLE contato_diretorio
  ADD COLUMN IF NOT EXISTS arquivado_em TIMESTAMPTZ;

ALTER TABLE grade_recorrente
  ADD COLUMN IF NOT EXISTS arquivado_em TIMESTAMPTZ;

ALTER TABLE evento
  ADD COLUMN IF NOT EXISTS arquivado_em TIMESTAMPTZ;

ALTER TABLE pagina_conteudo
  ADD COLUMN IF NOT EXISTS arquivado_em TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_contato_diretorio_ativos
  ON contato_diretorio (edicao_id)
  WHERE arquivado_em IS NULL;

CREATE INDEX IF NOT EXISTS idx_grade_recorrente_ativos
  ON grade_recorrente (edicao_id)
  WHERE arquivado_em IS NULL;

CREATE INDEX IF NOT EXISTS idx_evento_ativos
  ON evento (edicao_id)
  WHERE arquivado_em IS NULL;

CREATE INDEX IF NOT EXISTS idx_pagina_conteudo_ativos
  ON pagina_conteudo (edicao_id)
  WHERE arquivado_em IS NULL;

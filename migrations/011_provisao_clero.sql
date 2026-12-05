-- Provisão do clero: início/fim do mandato no diretório

ALTER TABLE contato_diretorio ADD COLUMN IF NOT EXISTS provisao_inicio DATE;
ALTER TABLE contato_diretorio ADD COLUMN IF NOT EXISTS provisao_fim DATE;

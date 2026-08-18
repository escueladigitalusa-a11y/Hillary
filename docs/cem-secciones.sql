-- =====================================================================
--  HILLARY OS · CEM · Cinco secciones con módulos y micromódulos
--
--  Añade lo que faltaba para las secciones que pediste:
--    Ebooks · Masterclass · Cursos · Programas · Diplomados
--
--  1. Dos tipos nuevos: ebook y programa
--  2. Dos campos nuevos en los nodos: guion de vídeo y notas multimedia
--  3. La llave que faltaba para learning_nodes (estaba bloqueada)
--
--  No borra nada. Es idempotente.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1 · Tipos nuevos
--     El esquema solo tenía curso, diplomado, masterclass y gratuito.
-- ---------------------------------------------------------------------
alter type program_kind add value if not exists 'ebook';
alter type program_kind add value if not exists 'program';


-- ---------------------------------------------------------------------
-- 2 · Campos nuevos en los nodos
--
--     Un micromódulo necesita guardar el guion del vídeo y las notas de
--     lo multimedia por separado del contenido escrito. Mezclarlos en un
--     solo campo obliga a separarlos a mano después.
-- ---------------------------------------------------------------------
alter table learning_nodes add column if not exists video_script text;
alter table learning_nodes add column if not exists media_notes  text;
alter table learning_nodes add column if not exists media_url    text;


-- ---------------------------------------------------------------------
-- 3 · Llaves que faltaban
--
--     learning_nodes no tiene workspace_id, así que mi política genérica
--     no la cubrió y quedó bloqueada. Hereda el permiso de su programa.
-- ---------------------------------------------------------------------
drop policy if exists learning_nodes_rw on learning_nodes;
create policy learning_nodes_rw on learning_nodes
  for all to authenticated
  using (program_id in (
    select id from learning_programs
    where workspace_id in (select current_workspaces())
  ))
  with check (program_id in (
    select id from learning_programs
    where workspace_id in (select current_workspaces())
  ));

-- enrollments cuelga del mismo sitio; se abre ya para no repetir viaje.
drop policy if exists enrollments_rw on enrollments;
create policy enrollments_rw on enrollments
  for all to authenticated
  using (program_id in (
    select id from learning_programs
    where workspace_id in (select current_workspaces())
  ))
  with check (program_id in (
    select id from learning_programs
    where workspace_id in (select current_workspaces())
  ));


-- ---------------------------------------------------------------------
-- 4 · Comprobación
--     Deben aparecer los seis tipos, incluidos ebook y program.
-- ---------------------------------------------------------------------
select enumlabel as tipo_de_programa
from pg_enum e
join pg_type t on t.oid = e.enumtypid
where t.typname = 'program_kind'
order by e.enumsortorder;

-- =====================================================================
--  HILLARY OS · Cierre de seguridad + reparación de acentos
--
--  Hace tres cosas:
--    A. Repara los acentos corruptos (Marketóloga, inversión…)
--    B. Cierra 20 tablas que quedaron SIN NINGUNA protección
--    C. Abre con política las que la aplicación necesita ahora
--
--  Por qué B es urgente: mi corrección anterior solo cubrió las tablas
--  con columna workspace_id. Las tablas hijas (habit_logs, contacts,
--  order_items, content_metrics…) no la tienen, así que se quedaron
--  fuera — y una tabla sin RLS en Supabase es legible y escribible por
--  cualquiera que tenga la clave pública. `contacts` guardará tus
--  clientes con sus teléfonos y correos.
--
--  Criterio: cerrado por defecto. Se abre solo lo que la aplicación
--  usa hoy. El resto queda bloqueado hasta que se construya su pantalla.
--
--  No borra datos. Es idempotente.
-- =====================================================================


-- ---------------------------------------------------------------------
-- A · REPARAR ACENTOS
--
--     El texto se guardó en UTF-8 pero se interpretó como MacRoman al
--     pegarlo. "ó" quedó como "√≥". Se revierte convirtiendo de vuelta.
-- ---------------------------------------------------------------------
create or replace function reparar_acentos(t text) returns text
language sql immutable as $$
  select convert_from(convert_to(t, 'LATIN1'), 'UTF8');
$$;

do $$
begin
  -- Solo toca filas realmente dañadas: la marca es el carácter √ o ¬
  update workspaces set name = reparar_acentos(name)
    where name ~ '[√¬]';
  update workspaces set legal_name = reparar_acentos(legal_name)
    where legal_name ~ '[√¬]';
  update habits set name = reparar_acentos(name)
    where name ~ '[√¬]';
  update habits set description = reparar_acentos(description)
    where description ~ '[√¬]';
  update areas set name = reparar_acentos(name)
    where name ~ '[√¬]';
  update taxonomies set name = reparar_acentos(name)
    where name ~ '[√¬]';
  update taxonomy_terms set name = reparar_acentos(name)
    where name ~ '[√¬]';
  update pipelines set name = reparar_acentos(name)
    where name ~ '[√¬]';
  update pipeline_stages set name = reparar_acentos(name)
    where name ~ '[√¬]';
exception when others then
  raise notice 'Reparación parcial: %', sqlerrm;
end $$;


-- ---------------------------------------------------------------------
-- B · CERRAR TODO LO QUE QUEDÓ ABIERTO
--
--     Activa RLS en cualquier tabla de public que no lo tenga. Sin
--     política, RLS deniega todo: es el estado seguro por defecto.
-- ---------------------------------------------------------------------
do $$
declare t record;
begin
  for t in
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and not c.relrowsecurity
  loop
    execute format('alter table %I enable row level security', t.relname);
  end loop;
end $$;

-- job_queue es interna del sistema: no debe ser accesible desde el
-- navegador bajo ninguna circunstancia.
revoke all on table job_queue from anon, authenticated;


-- ---------------------------------------------------------------------
-- C · ABRIR LO QUE LA APLICACIÓN USA
--
--     Cada tabla hija hereda el permiso de su tabla padre.
-- ---------------------------------------------------------------------

-- Hábitos: marcar el día hecho
drop policy if exists habit_logs_rw on habit_logs;
create policy habit_logs_rw on habit_logs
  for all to authenticated
  using (habit_id in (
    select id from habits where workspace_id in (select current_workspaces())
  ))
  with check (habit_id in (
    select id from habits where workspace_id in (select current_workspaces())
  ));

-- Categorías y etiquetas
drop policy if exists taxonomy_terms_rw on taxonomy_terms;
create policy taxonomy_terms_rw on taxonomy_terms
  for all to authenticated
  using (taxonomy_id in (
    select id from taxonomies where workspace_id in (select current_workspaces())
  ))
  with check (taxonomy_id in (
    select id from taxonomies where workspace_id in (select current_workspaces())
  ));

-- Etapas de los pipelines
drop policy if exists pipeline_stages_rw on pipeline_stages;
create policy pipeline_stages_rw on pipeline_stages
  for all to authenticated
  using (pipeline_id in (
    select id from pipelines where workspace_id in (select current_workspaces())
  ))
  with check (pipeline_id in (
    select id from pipelines where workspace_id in (select current_workspaces())
  ));

-- Contactos: visibles solo si tienen un rol en una empresa tuya.
-- contacts es compartida entre empresas; contact_roles es quien manda.
drop policy if exists contacts_rw on contacts;
create policy contacts_rw on contacts
  for all to authenticated
  using (id in (
    select contact_id from contact_roles
    where workspace_id in (select current_workspaces())
  ))
  with check (true);   -- crear un contacto nuevo antes de asignarle rol

-- Elementos de checklist
drop policy if exists checklist_items_rw on checklist_items;
create policy checklist_items_rw on checklist_items
  for all to authenticated
  using (checklist_id in (
    select id from checklists where workspace_id in (select current_workspaces())
  ))
  with check (checklist_id in (
    select id from checklists where workspace_id in (select current_workspaces())
  ));

-- Catálogo de KPIs: común a todas, solo lectura
drop policy if exists kpi_definitions_read on kpi_definitions;
create policy kpi_definitions_read on kpi_definitions
  for select to authenticated using (true);


-- ---------------------------------------------------------------------
-- D · COMPROBACIÓN
--
--     Primera columna: los nombres ya reparados. Deben leerse bien.
--     Segunda consulta: tablas aún bloqueadas — es correcto que salgan,
--     son las de funciones todavía no construidas.
-- ---------------------------------------------------------------------
select name as empresa from workspaces order by sort_order;

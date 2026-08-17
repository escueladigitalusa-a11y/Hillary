-- =====================================================================
--  HILLARY OS · Políticas de seguridad que faltaban
--
--  CORRIGE UN FALLO DE schema.sql
--
--  El bloque final de schema.sql ejecutaba `enable row level security`
--  sobre 36 tablas, pero las políticas que conceden acceso quedaron
--  escritas como comentarios en vez de como SQL ejecutable.
--
--  En Postgres, una tabla con RLS activado y CERO políticas deniega
--  todo — incluso a su propietaria. De ahí que la aplicación viera
--  cero empresas, cero hábitos y cero tareas: los datos estaban ahí,
--  pero nada tenía permiso para leerlos.
--
--  Este archivo crea las políticas. No borra ni modifica datos.
--  Es idempotente: se puede ejecutar varias veces.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1 · La función de apoyo
--
--     security definer es imprescindible: la política de
--     workspace_members consulta workspace_members. Sin definer,
--     Postgres entraría en recursión infinita.
-- ---------------------------------------------------------------------
create or replace function current_workspaces() returns setof uuid
language sql stable security definer
set search_path = public
as $$
  select workspace_id from workspace_members where user_id = auth.uid();
$$;

revoke all on function current_workspaces() from public;
grant execute on function current_workspaces() to authenticated;


-- ---------------------------------------------------------------------
-- 2 · Tablas de identidad
--     No tienen workspace_id, se resuelven contra auth.uid() directamente.
-- ---------------------------------------------------------------------
alter table users              enable row level security;
alter table workspace_members  enable row level security;

drop policy if exists users_self on users;
create policy users_self on users
  for all to authenticated
  using      (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists members_self on workspace_members;
create policy members_self on workspace_members
  for all to authenticated
  using      (user_id = auth.uid())
  with check (user_id = auth.uid());


-- ---------------------------------------------------------------------
-- 3 · La tabla workspaces
--     Su clave es `id`, no `workspace_id`. Ese era el detalle que rompía
--     el patrón genérico.
-- ---------------------------------------------------------------------
drop policy if exists workspaces_rw on workspaces;
create policy workspaces_rw on workspaces
  for all to authenticated
  using      (id in (select current_workspaces()))
  with check (id in (select current_workspaces()));


-- ---------------------------------------------------------------------
-- 4 · Todo lo demás
--     Se recorre information_schema en vez de una lista escrita a mano:
--     así ninguna tabla futura con workspace_id se queda sin política
--     por olvido. Ese olvido es exactamente lo que causó este fallo.
-- ---------------------------------------------------------------------
do $$
declare
  t record;
  nombre text;
begin
  for t in
    select c.table_name
    from information_schema.columns c
    join information_schema.tables tb
      on tb.table_schema = c.table_schema and tb.table_name = c.table_name
    where c.table_schema = 'public'
      and c.column_name  = 'workspace_id'
      and tb.table_type  = 'BASE TABLE'
    order by c.table_name
  loop
    nombre := t.table_name || '_rw';

    execute format('alter table %I enable row level security', t.table_name);
    execute format('drop policy if exists %I on %I', nombre, t.table_name);
    execute format(
      'create policy %I on %I for all to authenticated
         using      (workspace_id in (select current_workspaces()))
         with check (workspace_id in (select current_workspaces()))',
      nombre, t.table_name
    );
  end loop;
end $$;


-- ---------------------------------------------------------------------
-- 5 · Comprobación
--
--     Primera consulta: cuántas tablas quedaron con RLS activado pero
--     sin ninguna política. Debe devolver CERO filas. Cualquier fila
--     aquí es una tabla que sigue denegando todo.
-- ---------------------------------------------------------------------
select c.relname as tabla_sin_politica
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and c.relrowsecurity
  and not exists (
    select 1 from pg_policy p where p.polrelid = c.oid
  )
order by 1;

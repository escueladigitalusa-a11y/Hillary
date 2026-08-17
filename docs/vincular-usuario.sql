-- =====================================================================
--  HILLARY OS · Vincular tu usuario a las siete empresas
--
--  Ejecutar UNA sola vez, después de crear el usuario en
--  Authentication → Add user.
--
--  Sin esto, al iniciar sesión no verías ningún dato: las reglas de
--  seguridad (RLS) solo dejan ver las empresas donde el usuario es
--  miembro, y ahora mismo no es miembro de ninguna.
--
--  Es idempotente: ejecutarlo dos veces no rompe nada.
-- =====================================================================

-- 1 · Crear el perfil en la tabla de la aplicación.
--     auth.users es de Supabase; users es nuestra, y se enlazan por id.
insert into users (id, email, full_name, tz, locale)
select u.id,
       u.email,
       coalesce(u.raw_user_meta_data->>'full_name', 'Hillary'),
       'America/New_York',
       'es'
from auth.users u
where u.email = 'escueladigitalusa@gmail.com'
on conflict (id) do update
  set email = excluded.email,
      tz    = 'America/New_York';

-- 2 · Darte acceso de propietaria a las siete empresas.
insert into workspace_members (workspace_id, user_id, role)
select w.id, u.id, 'owner'::member_role
from workspaces w
cross join auth.users u
where u.email = 'escueladigitalusa@gmail.com'
on conflict (workspace_id, user_id) do update
  set role = 'owner'::member_role;

-- 3 · Comprobación. Debe devolver UNA fila con empresas = 7.
select u.email,
       count(m.workspace_id) as empresas,
       string_agg(w.name, ', ' order by w.sort_order) as cuales
from auth.users u
join workspace_members m on m.user_id = u.id
join workspaces w        on w.id = m.workspace_id
where u.email = 'escueladigitalusa@gmail.com'
group by u.email;

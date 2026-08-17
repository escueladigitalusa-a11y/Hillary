-- =====================================================================
--  HILLARY OS · Esquema de base de datos v1.0
--  Postgres 16 / Supabase · 58 tablas en 10 dominios
--  Entregable 05 de la propuesta de arquitectura.
--  Estado: PROPUESTA — no ejecutar hasta aprobación.
-- =====================================================================

create extension if not exists "pgcrypto";
create extension if not exists "ltree";
create extension if not exists "pg_trgm";
create extension if not exists "vector";      -- preparado para V6, sin uso en V1

-- ---------------------------------------------------------------------
-- Enums estructurales. SOLO estos. Toda lista de negocio va en taxonomies.
-- ---------------------------------------------------------------------
create type member_role     as enum ('owner','admin','member','guest');
create type task_status      as enum ('inbox','pending','in_progress','waiting','review','done','cancelled');
create type contact_role     as enum ('lead','client','supplier','employee','student','prospect');
create type txn_direction    as enum ('in','out');
create type txn_status       as enum ('draft','pending','paid','partial','void');
create type catalog_kind     as enum ('product','service');
create type program_kind     as enum ('course','diploma','masterclass','free');
create type node_type        as enum ('module','micromodule','lesson','resource');
create type review_kind      as enum ('weekly','monthly','quarterly','annual');
create type entity_type      as enum ('task','project','contact','deal','order','transaction',
                                      'content_item','learning_node','learning_program',
                                      'catalog_item','habit','goal','engagement','media_asset');

-- ---------------------------------------------------------------------
-- Columnas comunes (patrón aplicado a toda tabla de negocio):
--   id uuid pk · workspace_id · created_at · updated_at · archived_at · deleted_at
-- ---------------------------------------------------------------------


-- =====================================================================
-- DOMINIO 1 · IDENTIDAD Y MULTI-EMPRESA
-- =====================================================================

create table users (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text not null unique,
  full_name    text,
  avatar_url   text,
  locale       text not null default 'es',
  tz           text not null default 'America/Guayaquil',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table workspaces (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  name         text not null,
  legal_name   text,
  brand_theme  text not null default 'hillary',   -- clave del token set
  logo_url     text,
  currency     char(3) not null default 'USD',
  tz           text not null default 'America/Guayaquil',
  sort_order   int  not null default 0,
  is_active    boolean not null default true,
  settings     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  archived_at  timestamptz,
  deleted_at   timestamptz
);

create table workspace_members (
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id      uuid not null references users(id) on delete cascade,
  role         member_role not null default 'member',
  permissions  jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table areas (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name         text not null,
  color        text,
  icon         text,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now(),
  archived_at  timestamptz
);
create index on areas (workspace_id);

create table activity_log (
  id           bigserial primary key,
  workspace_id uuid references workspaces(id) on delete cascade,
  actor_id     uuid references users(id),
  entity_type  entity_type not null,
  entity_id    uuid not null,
  action       text not null,                -- created · updated · deleted · stage_changed
  diff         jsonb,
  created_at   timestamptz not null default now()
);
create index on activity_log (entity_type, entity_id, created_at desc);
create index on activity_log (workspace_id, created_at desc);


-- =====================================================================
-- DOMINIO 2 · NÚCLEO COMPARTIDO
-- =====================================================================

-- Toda lista de negocio configurable vive aquí. Requisito 53 del brief.
create table taxonomies (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid references workspaces(id) on delete cascade,  -- null = global
  key          text not null,               -- expense_category · content_pillar · lead_source …
  name         text not null,
  applies_to   entity_type[] not null default '{}',
  is_system    boolean not null default false,
  created_at   timestamptz not null default now(),
  unique (workspace_id, key)
);

create table taxonomy_terms (
  id           uuid primary key default gen_random_uuid(),
  taxonomy_id  uuid not null references taxonomies(id) on delete cascade,
  parent_id    uuid references taxonomy_terms(id) on delete cascade,
  name         text not null,
  color        text,
  icon         text,
  sort_order   int not null default 0,
  meta         jsonb not null default '{}'::jsonb,
  archived_at  timestamptz
);
create index on taxonomy_terms (taxonomy_id, sort_order);

-- EL MOTOR DE 9 FLUJOS: CRM, pedidos, contenido, prospección, producción…
create table pipelines (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  key          text not null,
  name         text not null,
  entity_type  entity_type not null,
  is_default   boolean not null default false,
  created_at   timestamptz not null default now(),
  unique (workspace_id, key)
);

create table pipeline_stages (
  id           uuid primary key default gen_random_uuid(),
  pipeline_id  uuid not null references pipelines(id) on delete cascade,
  name         text not null,
  sort_order   int not null default 0,
  color        text,
  is_won       boolean not null default false,
  is_lost      boolean not null default false,
  wip_limit    int,
  sla_days     int
);
create index on pipeline_stages (pipeline_id, sort_order);

create table tags (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid references workspaces(id) on delete cascade,
  name         text not null,
  color        text,
  unique (workspace_id, name)
);

create table taggables (
  tag_id       uuid not null references tags(id) on delete cascade,
  entity_type  entity_type not null,
  entity_id    uuid not null,
  primary key (tag_id, entity_type, entity_id)
);
create index on taggables (entity_type, entity_id);

create table comments (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid references workspaces(id) on delete cascade,
  entity_type  entity_type not null,
  entity_id    uuid not null,
  parent_id    uuid references comments(id) on delete cascade,
  author_id    uuid references users(id),
  body         text not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz
);
create index on comments (entity_type, entity_id, created_at);

create table attachments (
  id           uuid primary key default gen_random_uuid(),
  entity_type  entity_type not null,
  entity_id    uuid not null,
  media_id     uuid,                        -- FK a media_assets, definida más abajo
  created_at   timestamptz not null default now()
);
create index on attachments (entity_type, entity_id);

create table custom_field_defs (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  entity_type  entity_type not null,
  key          text not null,
  label        text not null,
  field_type   text not null,               -- text · number · date · select · multiselect · money · url
  options      jsonb not null default '[]'::jsonb,
  sort_order   int not null default 0,
  unique (workspace_id, entity_type, key)
);

create table custom_field_values (
  def_id       uuid not null references custom_field_defs(id) on delete cascade,
  entity_type  entity_type not null,
  entity_id    uuid not null,
  value        jsonb,
  primary key (def_id, entity_id)
);
create index on custom_field_values (entity_type, entity_id);

create table saved_views (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid references workspaces(id) on delete cascade,
  user_id      uuid not null references users(id) on delete cascade,
  entity_type  entity_type not null,
  name         text not null,
  layout       text not null default 'table',   -- table · board · calendar · timeline · matrix
  filters      jsonb not null default '{}'::jsonb,
  sort         jsonb not null default '[]'::jsonb,
  columns      jsonb not null default '[]'::jsonb,
  is_pinned    boolean not null default false,
  created_at   timestamptz not null default now()
);

create table templates (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid references workspaces(id) on delete cascade,
  kind         text not null,               -- task · checklist · project · content · client · course · campaign
  name         text not null,
  description  text,
  payload      jsonb not null,              -- estructura completa a instanciar
  created_at   timestamptz not null default now(),
  archived_at  timestamptz
);

create table notifications (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid references workspaces(id) on delete cascade,
  user_id      uuid not null references users(id) on delete cascade,
  kind         text not null,               -- deadline · overdue · payable · receivable · publish · follow_up …
  title        text not null,
  body         text,
  entity_type  entity_type,
  entity_id    uuid,
  scheduled_for timestamptz,
  sent_at      timestamptz,
  read_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index on notifications (user_id, read_at, scheduled_for);

create table automation_rules (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name         text not null,
  trigger      jsonb not null,              -- { event: 'task.overdue' }
  conditions   jsonb not null default '[]'::jsonb,
  actions      jsonb not null,              -- [ { type: 'notify', ... } ]
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);

create table automation_runs (
  id           bigserial primary key,
  rule_id      uuid not null references automation_rules(id) on delete cascade,
  entity_type  entity_type,
  entity_id    uuid,
  fired_at     timestamptz not null default now(),
  status       text not null,               -- ok · skipped · error
  result       jsonb
);
create index on automation_runs (rule_id, fired_at desc);

create table job_queue (
  id           bigserial primary key,
  kind         text not null,
  payload      jsonb not null default '{}'::jsonb,
  run_at       timestamptz not null default now(),
  attempts     int not null default 0,
  status       text not null default 'pending',   -- pending · running · done · failed
  last_error   text,
  created_at   timestamptz not null default now()
);
create index on job_queue (status, run_at);


-- =====================================================================
-- DOMINIO 3 · TRABAJO
-- =====================================================================

create table inbox_items (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid references workspaces(id) on delete cascade,
  user_id          uuid not null references users(id) on delete cascade,
  raw_text         text not null,
  parsed           jsonb not null default '{}'::jsonb,   -- salida del parser NL
  source           text not null default 'quick_add',    -- quick_add · mobile · email · share
  converted_to_type entity_type,
  converted_to_id  uuid,
  created_at       timestamptz not null default now(),
  processed_at     timestamptz
);
create index on inbox_items (user_id, processed_at, created_at desc);

create table projects (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  area_id      uuid references areas(id) on delete set null,
  contact_id   uuid,                        -- cliente, FK definida tras contacts
  name         text not null,
  description  text,
  status       text not null default 'active',
  health       text,                        -- on_track · at_risk · delayed
  start_date   date,
  due_date     date,
  owner_id     uuid references users(id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  archived_at  timestamptz,
  deleted_at   timestamptz
);
create index on projects (workspace_id, status);

create table recurrence_rules (
  id           uuid primary key default gen_random_uuid(),
  rrule        text not null,               -- RFC 5545 · nunca formato propio
  dtstart      timestamptz not null,
  until        timestamptz,
  tz           text not null,
  next_run_at  timestamptz,
  created_at   timestamptz not null default now()
);
create index on recurrence_rules (next_run_at);

create table tasks (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references workspaces(id) on delete cascade,
  project_id     uuid references projects(id) on delete set null,
  parent_task_id uuid references tasks(id) on delete cascade,   -- subtareas sin tabla extra
  area_id        uuid references areas(id) on delete set null,
  contact_id     uuid,                      -- cliente relacionado
  pipeline_id    uuid references pipelines(id) on delete set null,
  stage_id       uuid references pipeline_stages(id) on delete set null,
  title          text not null,
  description    text,
  status         task_status not null default 'pending',
  category_term_id uuid references taxonomy_terms(id),
  assignee_id    uuid references users(id),
  priority       smallint not null default 5 check (priority between 1 and 10),
  importance     smallint not null default 5 check (importance between 1 and 10),
  impact         smallint not null default 5 check (impact between 1 and 10),
  effort         smallint not null default 5 check (effort between 1 and 10),
  due_at         timestamptz,
  started_at     timestamptz,
  done_at        timestamptz,
  estimate_min   int,
  actual_min     int,
  recurrence_id  uuid references recurrence_rules(id) on delete set null,
  recurrence_parent_id uuid references tasks(id) on delete cascade,
  notes          text,
  sort_order     double precision not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  archived_at    timestamptz,
  deleted_at     timestamptz,

  -- Peso e índices de priorización: calculados por Postgres, nunca por el cliente
  weight numeric(6,3) generated always as
    ((impact * 0.45) + (importance * 0.35) + (priority * 0.20)) stored
);
create index on tasks (workspace_id, status, due_at);
create index on tasks (assignee_id, status);
create index on tasks (parent_task_id);
create index on tasks (project_id);
create index on tasks using gin (to_tsvector('spanish', title || ' ' || coalesce(description,'')));

-- urgencia y priority_score dependen de now(): función inmutable no es posible
-- como columna generada. Se exponen como vista.
create or replace function task_urgency(due timestamptz) returns numeric
language sql stable as $$
  select case
    when due is null                      then 1
    when due <  now()                     then 10
    when due <  now() + interval '1 day'  then 9
    when due <  now() + interval '3 days' then 7
    when due <  now() + interval '7 days' then 5
    when due <  now() + interval '30 days'then 3
    else 2 end;
$$;

create or replace view v_tasks_scored as
select t.*,
  task_urgency(t.due_at) as urgency,
  (t.impact*0.35 + t.importance*0.30 + task_urgency(t.due_at)*0.25) - (t.effort*0.10)
    as priority_score,
  case
    when t.importance >= 7 and task_urgency(t.due_at) >= 7 then 'hacer'
    when t.importance >= 7                                 then 'agendar'
    when task_urgency(t.due_at) >= 7                       then 'delegar'
    else 'eliminar'
  end as eisenhower
from tasks t
where t.deleted_at is null;

create table task_dependencies (
  task_id       uuid not null references tasks(id) on delete cascade,
  depends_on_id uuid not null references tasks(id) on delete cascade,
  type          text not null default 'blocks',
  primary key (task_id, depends_on_id),
  check (task_id <> depends_on_id)
);

create table checklists (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid references workspaces(id) on delete cascade,
  entity_type  entity_type not null,
  entity_id    uuid not null,
  name         text,
  sort_order   int not null default 0
);
create index on checklists (entity_type, entity_id);

create table checklist_items (
  id           uuid primary key default gen_random_uuid(),
  checklist_id uuid not null references checklists(id) on delete cascade,
  label        text not null,
  is_done      boolean not null default false,
  done_at      timestamptz,
  assignee_id  uuid references users(id),
  sort_order   int not null default 0
);

create table time_entries (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id      uuid not null references users(id),
  task_id      uuid references tasks(id) on delete set null,
  contact_id   uuid,                        -- cliente
  engagement_id uuid,                       -- retainer, FK más abajo
  description  text,
  started_at   timestamptz not null,
  ended_at     timestamptz,
  minutes      int,
  is_billable  boolean not null default true,
  created_at   timestamptz not null default now()
);
create index on time_entries (workspace_id, started_at);
create index on time_entries (user_id, started_at);


-- =====================================================================
-- DOMINIO 4 · HÁBITOS Y METAS
-- =====================================================================

create table habits (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references workspaces(id) on delete cascade,
  name             text not null,
  description      text,
  cadence          jsonb not null default '{}'::jsonb,   -- RRULE + días objetivo
  target_per_period int not null default 1,
  period           text not null default 'day',          -- day · week · month
  color            text,
  icon             text,
  is_active        boolean not null default true,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  archived_at      timestamptz
);
create index on habits (workspace_id, is_active);

create table habit_logs (
  habit_id     uuid not null references habits(id) on delete cascade,
  log_date     date not null,
  value        numeric(10,2) not null default 1,
  note         text,
  created_at   timestamptz not null default now(),
  primary key (habit_id, log_date)          -- garantiza el grafo de constancia
);

create table goals (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid references workspaces(id) on delete cascade,   -- null = meta global
  parent_goal_id uuid references goals(id) on delete cascade,
  name           text not null,
  description    text,
  period_type    text not null,             -- annual · quarterly · monthly · weekly
  period_start   date not null,
  period_end     date not null,
  target_value   numeric(14,2),
  current_value  numeric(14,2),
  unit           text,
  status         text not null default 'active',
  created_at     timestamptz not null default now(),
  archived_at    timestamptz
);
create index on goals (workspace_id, period_start, period_end);

-- Vincula la meta con un KPI real: el avance deja de capturarse a mano
create table goal_metrics (
  goal_id      uuid not null references goals(id) on delete cascade,
  kpi_key      text not null,
  weight       numeric(4,2) not null default 1,
  primary key (goal_id, kpi_key)
);


-- =====================================================================
-- DOMINIO 5 · PERSONAS Y COMERCIAL
-- =====================================================================

-- Directorio GLOBAL. Una persona, muchos roles, muchas empresas.
create table contacts (
  id           uuid primary key default gen_random_uuid(),
  full_name    text not null,
  company_name text,
  position     text,
  email        text,
  phone        text,
  whatsapp     text,
  instagram    text,
  tiktok       text,
  linkedin     text,
  website      text,
  source_term_id uuid references taxonomy_terms(id),
  interest     text,
  notes        text,
  avatar_url   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  archived_at  timestamptz,
  deleted_at   timestamptz
);
create index on contacts using gin (to_tsvector('spanish',
  full_name || ' ' || coalesce(company_name,'') || ' ' || coalesce(email,'')));

create table contact_roles (
  id           uuid primary key default gen_random_uuid(),
  contact_id   uuid not null references contacts(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  role         contact_role not null,
  status       text not null default 'active',
  since        date not null default current_date,
  until        date,
  unique (contact_id, workspace_id, role)
);
create index on contact_roles (workspace_id, role, status);

alter table projects     add constraint projects_contact_fk
  foreign key (contact_id) references contacts(id) on delete set null;
alter table tasks        add constraint tasks_contact_fk
  foreign key (contact_id) references contacts(id) on delete set null;
alter table time_entries add constraint time_entries_contact_fk
  foreign key (contact_id) references contacts(id) on delete set null;

create table deals (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references workspaces(id) on delete cascade,
  contact_id     uuid not null references contacts(id) on delete cascade,
  pipeline_id    uuid not null references pipelines(id),
  stage_id       uuid not null references pipeline_stages(id),
  title          text not null,
  value          numeric(14,2),
  currency       char(3),
  probability    smallint check (probability between 0 and 100),
  expected_close date,
  won_at         timestamptz,
  lost_at        timestamptz,
  lost_reason    text,
  last_contact_at timestamptz,
  next_follow_up  date,
  owner_id       uuid references users(id),
  notes          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz
);
create index on deals (workspace_id, stage_id);
create index on deals (next_follow_up) where lost_at is null and won_at is null;

create table engagements (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  contact_id    uuid not null references contacts(id) on delete cascade,
  service_id    uuid,                       -- FK a catalog_items
  name          text not null,
  monthly_fee   numeric(14,2),
  currency      char(3),
  budgeted_hours numeric(8,2),
  start_date    date not null,
  renewal_date  date,
  end_date      date,
  owner_id      uuid references users(id),
  status        text not null default 'active',
  created_at    timestamptz not null default now()
);
create index on engagements (workspace_id, status);

alter table time_entries add constraint time_entries_engagement_fk
  foreign key (engagement_id) references engagements(id) on delete set null;

create table employments (
  id               uuid primary key default gen_random_uuid(),
  contact_id       uuid not null references contacts(id) on delete cascade,
  workspace_id     uuid not null references workspaces(id) on delete cascade,
  user_id          uuid references users(id),
  role_title       text,
  comp_type        text not null default 'salary',   -- salary · fee · hourly
  comp_amount      numeric(14,2),
  currency         char(3),
  cost_per_hour    numeric(10,2),                    -- base del cálculo de rentabilidad
  weekly_capacity_h numeric(5,2) not null default 40,
  start_date       date,
  end_date         date,
  is_active        boolean not null default true
);
create index on employments (workspace_id, is_active);

create table client_assignments (
  engagement_id  uuid not null references engagements(id) on delete cascade,
  contact_id     uuid not null references contacts(id) on delete cascade,
  allocation_pct numeric(5,2) not null default 100,
  primary key (engagement_id, contact_id)
);


-- =====================================================================
-- DOMINIO 6 · CATÁLOGO Y OPERACIONES
-- =====================================================================

create table catalog_items (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references workspaces(id) on delete cascade,
  kind             catalog_kind not null,
  name             text not null,
  sku              text,
  description      text,
  category_term_id uuid references taxonomy_terms(id),
  price            numeric(14,2),
  cost             numeric(14,2),
  currency         char(3),
  production_hours numeric(8,2),
  supplier_id      uuid references contacts(id) on delete set null,
  is_active        boolean not null default true,
  meta             jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  archived_at      timestamptz,
  unique (workspace_id, sku)
);
create index on catalog_items (workspace_id, kind, is_active);

alter table engagements add constraint engagements_service_fk
  foreign key (service_id) references catalog_items(id) on delete set null;

create table orders (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  contact_id   uuid references contacts(id) on delete set null,
  pipeline_id  uuid not null references pipelines(id),
  stage_id     uuid not null references pipeline_stages(id),
  order_no     text not null,
  subtotal     numeric(14,2) not null default 0,
  discount     numeric(14,2) not null default 0,
  total        numeric(14,2) not null default 0,
  paid         numeric(14,2) not null default 0,
  currency     char(3),
  promised_at  date,
  delivered_at timestamptz,
  installed_at timestamptz,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz,
  balance      numeric(14,2) generated always as (total - paid) stored,
  unique (workspace_id, order_no)
);
create index on orders (workspace_id, stage_id);

create table order_items (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references orders(id) on delete cascade,
  catalog_item_id uuid references catalog_items(id) on delete set null,
  description     text,
  qty             numeric(10,2) not null default 1,
  unit_price      numeric(14,2) not null default 0,
  unit_cost       numeric(14,2) not null default 0,
  spec            jsonb not null default '{}'::jsonb,   -- medidas, personalización
  sort_order      int not null default 0
);
create index on order_items (order_id);

create table production_jobs (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  order_item_id uuid not null references order_items(id) on delete cascade,
  stage_id      uuid references pipeline_stages(id),
  assigned_to   uuid references contacts(id) on delete set null,
  started_at    timestamptz,
  finished_at   timestamptz,
  notes         text
);
create index on production_jobs (workspace_id, stage_id);


-- =====================================================================
-- DOMINIO 7 · FINANZAS
-- =====================================================================

create table accounts (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references workspaces(id) on delete cascade,
  name            text not null,
  type            text not null default 'bank',   -- cash · bank · gateway · card
  currency        char(3) not null,
  opening_balance numeric(14,2) not null default 0,
  is_active       boolean not null default true
);

-- UNA sola tabla. Cobros y pagos pendientes son consultas, no tablas.
create table transactions (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references workspaces(id) on delete cascade,
  account_id       uuid references accounts(id) on delete set null,
  direction        txn_direction not null,
  status           txn_status not null default 'pending',
  category_term_id uuid references taxonomy_terms(id),
  description      text not null,
  contact_id       uuid references contacts(id) on delete set null,
  amount           numeric(14,2) not null check (amount >= 0),
  currency         char(3) not null,
  fx_rate          numeric(14,6) not null default 1,     -- para consolidar multi-moneda
  method           text,
  issued_at        date not null default current_date,
  due_at           date,                                  -- define cobros y pagos pendientes
  paid_at          date,
  receipt_media_id uuid,
  order_id         uuid references orders(id) on delete set null,
  engagement_id    uuid references engagements(id) on delete set null,
  content_id       uuid,                                  -- atribución de contenido
  program_id       uuid,                                  -- ingreso por programa CEM
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  deleted_at       timestamptz,
  amount_base      numeric(16,4) generated always as (amount * fx_rate) stored
);
create index on transactions (workspace_id, direction, status, issued_at);
create index on transactions (due_at) where status <> 'paid';
create index on transactions (contact_id);

create table budgets (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references workspaces(id) on delete cascade,
  category_term_id uuid references taxonomy_terms(id),
  period_start     date not null,
  period_end       date not null,
  amount           numeric(14,2) not null
);

create or replace view v_receivables as
  select * from transactions
  where direction = 'in' and status <> 'paid' and deleted_at is null;

create or replace view v_payables as
  select * from transactions
  where direction = 'out' and status <> 'paid' and deleted_at is null;


-- =====================================================================
-- DOMINIO 8 · CONTENT OS
-- =====================================================================

create table media_assets (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references workspaces(id) on delete cascade,
  storage_path     text not null,
  file_name        text,
  mime             text,
  size_bytes       bigint,
  kind             text,                    -- photo · video · broll · logo · design · mockup · document
  category_term_id uuid references taxonomy_terms(id),
  campaign         text,
  usage_status     text not null default 'available',  -- available · used · reusable · archived
  shot_at          date,
  width            int,
  height           int,
  duration_sec     int,
  meta             jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  archived_at      timestamptz
);
create index on media_assets (workspace_id, kind, usage_status);

alter table attachments  add constraint attachments_media_fk
  foreign key (media_id) references media_assets(id) on delete cascade;
alter table transactions add constraint transactions_receipt_fk
  foreign key (receipt_media_id) references media_assets(id) on delete set null;

create table content_strategies (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name         text not null,
  objective    text,
  hypothesis   text,
  pillars      uuid[] not null default '{}',    -- taxonomy_terms
  formats      text[] not null default '{}',
  cta          text,
  offer        text,
  kpis         jsonb not null default '{}'::jsonb,
  starts_on    date not null,
  ends_on      date not null,                    -- ciclos de 30 días
  created_at   timestamptz not null default now()
);

create table content_items (
  id                uuid primary key default gen_random_uuid(),
  workspace_id      uuid not null references workspaces(id) on delete cascade,
  strategy_id       uuid references content_strategies(id) on delete set null,
  pipeline_id       uuid not null references pipelines(id),
  stage_id          uuid not null references pipeline_stages(id),
  parent_content_id uuid references content_items(id) on delete set null,  -- clips derivados
  platform_term_id  uuid references taxonomy_terms(id),
  pillar_term_id    uuid references taxonomy_terms(id),
  category_term_id  uuid references taxonomy_terms(id),
  format            text,                    -- reel · carousel · post · story · video · podcast · short
  title             text not null,
  hook              text,
  idea              text,
  script            text,
  cta               text,
  reference_url     text,
  rationale         text,                    -- por qué funciona / justificación
  record_date       date,
  publish_date      timestamptz,
  published_url     text,
  owner_id          uuid references users(id),
  thumbnail_media_id uuid references media_assets(id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz
);
create index on content_items (workspace_id, stage_id);
create index on content_items (workspace_id, publish_date);
create index on content_items (parent_content_id);

alter table transactions add constraint transactions_content_fk
  foreign key (content_id) references content_items(id) on delete set null;

-- Timeline de YouTube, bloques de podcast y guiones por bloques: una sola tabla
create table production_blocks (
  id           uuid primary key default gen_random_uuid(),
  content_id   uuid not null references content_items(id) on delete cascade,
  sort_order   int not null default 0,
  t_start      int,                          -- segundos
  t_end        int,
  spoken       text,                         -- qué digo
  on_screen    text,                         -- qué aparece
  b_roll       text,
  graphic      text,
  image_media_id uuid references media_assets(id) on delete set null,
  cta          text,
  note         text
);
create index on production_blocks (content_id, sort_order);

-- Serie temporal: permite ver evolución, no solo el último valor
create table content_metrics (
  id              uuid primary key default gen_random_uuid(),
  content_id      uuid not null references content_items(id) on delete cascade,
  captured_at     timestamptz not null default now(),
  views           bigint,
  reach           bigint,
  likes           bigint,
  comments        bigint,
  shares          bigint,
  saves           bigint,
  followers_gained int,
  leads           int,
  sales           int,
  revenue         numeric(14,2),
  ad_spend        numeric(14,2),
  unique (content_id, captured_at)
);

create table swipe_files (
  id                  uuid primary key default gen_random_uuid(),
  workspace_id        uuid references workspaces(id) on delete cascade,
  url                 text not null,
  platform            text,
  creator             text,
  screenshot_media_id uuid references media_assets(id) on delete set null,
  idea                text,
  hook                text,
  what_to_recreate    text,
  why_it_works        text,
  how_to_adapt        text,
  format              text,
  created_at          timestamptz not null default now(),
  archived_at         timestamptz
);


-- =====================================================================
-- DOMINIO 9 · EDUCATION OS
-- =====================================================================

create table learning_programs (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  kind          program_kind not null,
  title         text not null,
  slug          text,
  description   text,
  price         numeric(14,2),
  currency      char(3),
  status        text not null default 'planning',   -- planning · in_production · ready · published
  instructor_id uuid references contacts(id) on delete set null,
  planned_hours numeric(8,2),
  launch_date   date,
  cover_media_id uuid references media_assets(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  archived_at   timestamptz
);
create index on learning_programs (workspace_id, kind, status);

-- EL ÁRBOL RECURSIVO. Resuelve masterclass, curso y diplomado con una tabla.
create table learning_nodes (
  id                 uuid primary key default gen_random_uuid(),
  program_id         uuid not null references learning_programs(id) on delete cascade,
  parent_id          uuid references learning_nodes(id) on delete cascade,
  node_type          node_type not null,
  title              text not null,
  description        text,
  content            text,
  sort_order         int not null default 0,
  path               ltree not null,          -- 1.2.3 → consultas de subárbol en un query
  instructor_id      uuid references contacts(id) on delete set null,
  duration_min       int,
  pipeline_id        uuid references pipelines(id),
  production_stage_id uuid references pipeline_stages(id),
  content_ready      boolean not null default false,
  video_media_id     uuid references media_assets(id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index on learning_nodes using gist (path);
create index on learning_nodes (program_id, parent_id, sort_order);
create index on learning_nodes (production_stage_id);

create table enrollments (
  id           uuid primary key default gen_random_uuid(),
  program_id   uuid not null references learning_programs(id) on delete cascade,
  contact_id   uuid not null references contacts(id) on delete cascade,
  cohort       text,
  enrolled_at  timestamptz not null default now(),
  progress_pct numeric(5,2) not null default 0,
  completed_at timestamptz,
  order_id     uuid references orders(id) on delete set null,
  unique (program_id, contact_id, cohort)
);

alter table transactions add constraint transactions_program_fk
  foreign key (program_id) references learning_programs(id) on delete set null;

-- % de producción por programa, calculado sobre el árbol
create or replace view v_program_production as
select p.id as program_id, p.workspace_id, p.title,
       count(n.id) filter (where n.node_type = 'lesson')                            as lessons_total,
       count(n.id) filter (where n.node_type = 'lesson' and n.content_ready)        as lessons_ready,
       round(100.0 * count(n.id) filter (where n.node_type='lesson' and n.content_ready)
             / nullif(count(n.id) filter (where n.node_type='lesson'), 0), 1)       as production_pct,
       sum(n.duration_min) filter (where n.content_ready)                           as minutes_ready
from learning_programs p
left join learning_nodes n on n.program_id = p.id
group by p.id;


-- =====================================================================
-- DOMINIO 10 · ANALÍTICA Y REVISIONES
-- =====================================================================

-- Los KPIs son datos, no queries incrustados en el código
create table kpi_definitions (
  key          text primary key,
  name         text not null,
  domain       text not null,               -- executive · productivity · crm · content · education · agency · ops
  formula_sql  text not null,
  unit         text,                        -- currency · percent · count · hours · score
  grain        text not null,               -- day · week · month · period
  direction    text not null default 'up',  -- up = más es mejor
  target       numeric(14,2),
  is_active    boolean not null default true
);

create table kpi_snapshots (
  kpi_key      text not null references kpi_definitions(key) on delete cascade,
  workspace_id uuid references workspaces(id) on delete cascade,
  period_start date not null,
  period_end   date not null,
  value        numeric(16,4),
  captured_at  timestamptz not null default now(),
  primary key (kpi_key, workspace_id, period_start, period_end)
);

create table reviews (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid references workspaces(id) on delete cascade,   -- null = revisión global
  user_id        uuid not null references users(id) on delete cascade,
  kind           review_kind not null,
  period_start   date not null,
  period_end     date not null,
  metrics        jsonb not null default '{}'::jsonb,   -- bloque automático congelado
  answers        jsonb not null default '{}'::jsonb,   -- qué funcionó, qué no, qué delego…
  top_priorities jsonb not null default '[]'::jsonb,
  signed_at      timestamptz,
  created_at     timestamptz not null default now(),
  unique (user_id, kind, period_start)
);

create table embeddings (                    -- preparado para V6; vacío hasta entonces
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid references workspaces(id) on delete cascade,
  entity_type  entity_type not null,
  entity_id    uuid not null,
  content      text not null,
  embedding    vector(1536),
  created_at   timestamptz not null default now()
);
create index on embeddings using hnsw (embedding vector_cosine_ops);


-- =====================================================================
-- VISTAS MATERIALIZADAS · refrescadas por pg_cron
-- =====================================================================

create materialized view mv_task_daily as
select t.workspace_id,
       date_trunc('day', coalesce(t.done_at, t.due_at))::date as day,
       count(*) filter (where t.status = 'done')                              as completed,
       count(*) filter (where t.status <> 'done' and t.due_at < now())        as overdue,
       sum(t.weight) filter (where t.status = 'done')                         as weight_completed,
       sum(t.weight) filter (where t.due_at is not null)                      as weight_due,
       count(*) filter (where t.status='done' and t.done_at <= t.due_at)      as on_time,
       sum(t.actual_min)                                                      as actual_min,
       sum(t.estimate_min)                                                    as estimate_min
from tasks t
where t.deleted_at is null
group by 1, 2;
create unique index on mv_task_daily (workspace_id, day);

create materialized view mv_finance_daily as
select workspace_id,
       issued_at as day,
       sum(amount_base) filter (where direction='in'  and status='paid') as income,
       sum(amount_base) filter (where direction='out' and status='paid') as expense,
       sum(amount_base) filter (where direction='in'  and status='paid')
     - sum(amount_base) filter (where direction='out' and status='paid') as profit
from transactions
where deleted_at is null
group by 1, 2;
create unique index on mv_finance_daily (workspace_id, day);

create materialized view mv_content_performance as
select c.id as content_id, c.workspace_id, c.publish_date, c.pillar_term_id, c.format,
       m.reach, m.views, m.leads, m.sales, m.revenue,
       round((coalesce(m.likes,0)+coalesce(m.comments,0)+coalesce(m.shares,0)
             +coalesce(m.saves,0))::numeric / nullif(m.reach,0), 4)  as engagement_rate,
       round(m.leads::numeric   / nullif(m.reach,0), 4)              as lead_rate,
       round(m.sales::numeric   / nullif(m.leads,0), 4)              as conversion_rate,
       m.revenue                                                     as revenue_per_content
from content_items c
join lateral (
  select * from content_metrics cm
  where cm.content_id = c.id order by cm.captured_at desc limit 1
) m on true
where c.deleted_at is null;
create unique index on mv_content_performance (content_id);

create materialized view mv_client_profitability as
select e.id as engagement_id, e.workspace_id, e.contact_id,
       date_trunc('month', now())::date as month,
       e.monthly_fee                                                   as fee,
       coalesce(sum(te.minutes)/60.0 * max(em.cost_per_hour), 0)       as labor_cost,
       coalesce((select sum(amount_base) from transactions t
                 where t.engagement_id = e.id and t.direction='out'), 0) as direct_cost,
       e.monthly_fee
         - coalesce(sum(te.minutes)/60.0 * max(em.cost_per_hour), 0)
         - coalesce((select sum(amount_base) from transactions t
                     where t.engagement_id = e.id and t.direction='out'), 0) as profit
from engagements e
left join time_entries te on te.engagement_id = e.id
     and te.started_at >= date_trunc('month', now())
left join employments em on em.user_id = te.user_id and em.workspace_id = e.workspace_id
where e.status = 'active'
group by e.id;
create unique index on mv_client_profitability (engagement_id);


-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================

create or replace function current_workspaces() returns setof uuid
language sql stable security definer as $$
  select workspace_id from workspace_members where user_id = auth.uid();
$$;

-- Patrón aplicado a TODA tabla con workspace_id:
--
--   alter table <t> enable row level security;
--   create policy <t>_rw on <t>
--     using      (workspace_id in (select current_workspaces()))
--     with check (workspace_id in (select current_workspaces()));
--
-- Tablas financieras y de personal añaden restricción por rol:
--
--   create policy transactions_finance on transactions
--     using (workspace_id in (
--       select workspace_id from workspace_members
--       where user_id = auth.uid() and role in ('owner','admin')));

do $$
declare t text;
begin
  foreach t in array array[
    'workspaces','areas','activity_log','taxonomies','pipelines','tags','comments',
    'custom_field_defs','saved_views','templates','notifications','automation_rules',
    'inbox_items','projects','tasks','checklists','time_entries','habits','goals',
    'contact_roles','deals','engagements','employments','catalog_items','orders',
    'production_jobs','accounts','transactions','budgets','media_assets',
    'content_strategies','content_items','swipe_files','learning_programs',
    'kpi_snapshots','reviews','embeddings'
  ] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

-- =====================================================================
-- SEMILLA MÍNIMA · pipelines por defecto al crear un workspace
-- =====================================================================
--  crm_default        Lead · Contactar · Contactado · Respondió · Reunión ·
--                     Propuesta · Negociación · Ganado · Perdido
--  orders_default     Solicitud · Cotización · Anticipo · Diseño · Aprobación ·
--                     Producción · Listo · Entrega · Instalación · Finalizado
--  content_default    Idea · Investigación · Guion · Producción · Edición ·
--                     Revisión · Programado · Publicado · Analizado · Reciclar
--  prospect_default   Descubierto · Investigar · Contactar · Contactado ·
--                     Respondió · Reunión · Propuesta · Negociación · Cliente
--  course_prod        Planificado · Guion · Grabación · Edición · Revisión · Publicado
-- =====================================================================

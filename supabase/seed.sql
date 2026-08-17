-- =====================================================================
--  HILLARY OS · Semilla inicial v1.0
--  Las 7 empresas con sus pipelines, taxonomías y áreas por defecto.
--
--  Esta es la prueba de la decisión 1 + decisión 2: encender siete
--  empresas es un INSERT. Ningún archivo de código cambia al agregar
--  la octava — se copia un bloque de este archivo.
--
--  Ejecutar DESPUÉS de schema.sql. Idempotente: se puede correr dos veces.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1 · LAS SIETE EMPRESAS
--     Decisiones confirmadas el 17 ago 2026:
--       · zona horaria America/New_York y moneda USD para las siete
--       · Escuela Digital, Soy Oscar y Manuel heredan el tema núcleo
--         (brand_theme = 'hillary'), sin identidad visual propia
--       · un cliente deja de estar activo a los 90 días sin actividad
-- ---------------------------------------------------------------------
insert into workspaces (slug, name, brand_theme, currency, tz, sort_order, settings) values
  ('happy-art',       'Happy Art',        'happy-art',   'USD', 'America/New_York', 1, '{"client_active_days":90}'),
  ('marketologa',     'Marketóloga',      'marketologa', 'USD', 'America/New_York', 2, '{"client_active_days":90}'),
  ('cem',             'CEM',              'cem',         'USD', 'America/New_York', 3, '{"client_active_days":90}'),
  ('impulso',         'Impulso Digital',  'impulso',     'USD', 'America/New_York', 4, '{"client_active_days":90}'),
  ('escuela-digital', 'Escuela Digital',  'hillary',     'USD', 'America/New_York', 5, '{"client_active_days":90}'),
  ('soy-oscar',       'Soy Oscar',        'hillary',     'USD', 'America/New_York', 6, '{"client_active_days":90}'),
  ('manuel',          'Manuel',           'hillary',     'USD', 'America/New_York', 7, '{"client_active_days":90}')
on conflict (slug) do nothing;

-- CEM lleva su nombre completo en documentos
update workspaces set legal_name = 'CEM · Centro de Estudios de Marketing'
where slug = 'cem' and legal_name is null;

-- Cliente activo: 90 días. Un solo lugar de verdad para los seis KPIs
-- que dependen de este umbral (clientes activos, sin actividad, riesgo
-- de renovación, concentración, ingreso por cliente, empresa que
-- requiere atención). Cambiarlo es un UPDATE, no un despliegue.
create or replace function workspace_active_days(p_ws uuid) returns int
language sql stable as $$
  select coalesce((settings->>'client_active_days')::int, 90)
  from workspaces where id = p_ws;
$$;

create or replace view v_active_clients as
select cr.workspace_id, cr.contact_id, c.full_name,
       max(greatest(
         coalesce(t.issued_at, '1900-01-01'::date),
         coalesce(o.created_at::date, '1900-01-01'::date)
       )) as last_activity
from contact_roles cr
join contacts c on c.id = cr.contact_id
left join transactions t on t.contact_id = cr.contact_id
     and t.workspace_id = cr.workspace_id and t.deleted_at is null
left join orders o on o.contact_id = cr.contact_id
     and o.workspace_id = cr.workspace_id and o.deleted_at is null
where cr.role = 'client' and cr.status = 'active'
group by cr.workspace_id, cr.contact_id, c.full_name
having max(greatest(
         coalesce(t.issued_at, '1900-01-01'::date),
         coalesce(o.created_at::date, '1900-01-01'::date)
       )) > current_date - workspace_active_days(cr.workspace_id);


-- ---------------------------------------------------------------------
-- 2 · FUNCIONES DE SEMILLA
--     Crean pipelines y taxonomías sin repetir SQL siete veces.
-- ---------------------------------------------------------------------

create or replace function seed_pipeline(
  p_slug   text,
  p_key    text,
  p_name   text,
  p_entity entity_type,
  p_stages text[],
  p_won    text default null,
  p_lost   text default null
) returns uuid
language plpgsql as $$
declare
  v_ws uuid;
  v_pipeline uuid;
  v_stage text;
  i int := 0;
begin
  select id into v_ws from workspaces where slug = p_slug;
  if v_ws is null then return null; end if;

  insert into pipelines (workspace_id, key, name, entity_type, is_default)
  values (v_ws, p_key, p_name, p_entity, true)
  on conflict (workspace_id, key) do update set name = excluded.name
  returning id into v_pipeline;

  delete from pipeline_stages where pipeline_id = v_pipeline;

  foreach v_stage in array p_stages loop
    insert into pipeline_stages (pipeline_id, name, sort_order, is_won, is_lost)
    values (v_pipeline, v_stage, i,
            v_stage is not distinct from p_won,
            v_stage is not distinct from p_lost);
    i := i + 1;
  end loop;

  return v_pipeline;
end $$;

create or replace function seed_taxonomy(
  p_slug    text,
  p_key     text,
  p_name    text,
  p_applies entity_type[],
  p_terms   text[]
) returns uuid
language plpgsql as $$
declare
  v_ws uuid;
  v_tax uuid;
  v_term text;
  i int := 0;
begin
  select id into v_ws from workspaces where slug = p_slug;
  if v_ws is null then return null; end if;

  insert into taxonomies (workspace_id, key, name, applies_to)
  values (v_ws, p_key, p_name, p_applies)
  on conflict (workspace_id, key) do update set name = excluded.name
  returning id into v_tax;

  foreach v_term in array p_terms loop
    insert into taxonomy_terms (taxonomy_id, name, sort_order)
    select v_tax, v_term, i
    where not exists (
      select 1 from taxonomy_terms t where t.taxonomy_id = v_tax and t.name = v_term
    );
    i := i + 1;
  end loop;

  return v_tax;
end $$;

create or replace function seed_areas(p_slug text, p_areas text[])
returns void
language plpgsql as $$
declare
  v_ws uuid;
  v_area text;
  i int := 0;
begin
  select id into v_ws from workspaces where slug = p_slug;
  if v_ws is null then return; end if;

  foreach v_area in array p_areas loop
    insert into areas (workspace_id, name, sort_order)
    select v_ws, v_area, i
    where not exists (
      select 1 from areas a where a.workspace_id = v_ws and a.name = v_area
    );
    i := i + 1;
  end loop;
end $$;


-- ---------------------------------------------------------------------
-- 3 · PIPELINES Y TAXONOMÍAS COMUNES A LAS SIETE
--     Un bucle. Siete empresas configuradas en 20 líneas.
-- ---------------------------------------------------------------------
do $$
declare s text;
begin
  foreach s in array array['happy-art','marketologa','cem','impulso',
                           'escuela-digital','soy-oscar','manuel'] loop

    -- CRM: el pipeline del punto 9 del brief
    perform seed_pipeline(s, 'crm_default', 'Pipeline comercial', 'deal',
      array['Lead','Contactar','Contactado','Respondió','Reunión',
            'Propuesta','Negociación','Ganado','Perdido'],
      'Ganado', 'Perdido');

    -- Contenido: el pipeline del punto 12 del brief
    perform seed_pipeline(s, 'content_default', 'Pipeline de contenido', 'content_item',
      array['Idea','Investigación','Guion','Producción','Edición',
            'Revisión','Programado','Publicado','Analizado','Reciclar']);

    -- Taxonomías transversales
    perform seed_taxonomy(s, 'expense_category', 'Categorías de egreso',
      array['transaction']::entity_type[],
      array['Nómina','Proveedores','Publicidad','Software','Materiales',
            'Gastos operativos','Impuestos','Otros']);

    perform seed_taxonomy(s, 'income_category', 'Categorías de ingreso',
      array['transaction']::entity_type[],
      array['Ventas','Servicios','Recurrente','Otros']);

    perform seed_taxonomy(s, 'lead_source', 'Fuentes de lead',
      array['contact','deal']::entity_type[],
      array['Instagram','TikTok','WhatsApp','Referido','Web',
            'Publicidad','Evento','Otro']);

    perform seed_taxonomy(s, 'content_platform', 'Plataformas',
      array['content_item']::entity_type[],
      array['Instagram','TikTok','YouTube','LinkedIn','Podcast',
            'Email','Blog','WhatsApp']);

    perform seed_taxonomy(s, 'task_category', 'Categorías de tarea',
      array['task']::entity_type[],
      array['Estrategia','Creación','Producción','Comercial',
            'Administración','Reunión','Seguimiento']);

  end loop;
end $$;


-- ---------------------------------------------------------------------
-- 4 · CONFIGURACIÓN ESPECÍFICA POR EMPRESA
--     Lo que sí es distinto en cada negocio. Sigue siendo solo datos.
-- ---------------------------------------------------------------------

-- ····· HAPPY ART · puntos 21-24 del brief ·····························
select seed_areas('happy-art', array[
  'Productos','Servicios','Pedidos','Producción','Instalaciones',
  'Contenido','Publicidad','Finanzas','Proveedores','Equipo']);

select seed_pipeline('happy-art', 'orders_default', 'Pipeline de pedidos', 'order',
  array['Solicitud','Cotización','Anticipo','Diseño','Aprobación',
        'Producción','Listo','Entrega','Instalación','Finalizado'],
  'Finalizado');

select seed_taxonomy('happy-art', 'product_category', 'Categorías de producto',
  array['catalog_item']::entity_type[],
  array['Cuadros','Esculturas','Personalizaciones','Fotomontajes',
        'Instalaciones','Merchandising']);

select seed_taxonomy('happy-art', 'content_pillar', 'Pilares de contenido',
  array['content_item']::entity_type[],
  array['Proceso creativo','Obra terminada','Instalación','Testimonios',
        'Detrás de cámaras','Promociones']);

-- Hábitos del punto 24: historias diarias, posts día sí/día no,
-- reels los días sin post, escalado publicitario semanal.
insert into habits (workspace_id, name, cadence, target_per_period, period, sort_order)
select w.id, h.name, h.cadence::jsonb, h.target, h.period, h.ord
from workspaces w,
  (values
    ('Publicar historias',      '{"rrule":"FREQ=DAILY"}',                            1, 'day',  1),
    ('Publicar post',           '{"rrule":"FREQ=DAILY;INTERVAL=2"}',                 1, 'day',  2),
    ('Publicar reel',           '{"rrule":"FREQ=DAILY;INTERVAL=2","offset":1}',      1, 'day',  3),
    ('Incrementar inversión publicitaria', '{"rrule":"FREQ=WEEKLY;BYDAY=MO"}',       1, 'week', 4)
  ) as h(name, cadence, target, period, ord)
where w.slug = 'happy-art'
  and not exists (select 1 from habits x where x.workspace_id = w.id and x.name = h.name);


-- ····· MARKETÓLOGA · puntos 15-20 del brief ···························
select seed_areas('marketologa', array[
  'Estrategia','Contenido','TikTok','Podcast','YouTube','Fotos',
  'Servicios','Clientes','Prospectos','Marcas','Finanzas']);

select seed_pipeline('marketologa', 'prospect_default', 'Prospección de marcas', 'deal',
  array['Descubierto','Investigar','Contactar','Contactado','Respondió',
        'Reunión','Propuesta','Negociación','Cliente'],
  'Cliente');

select seed_taxonomy('marketologa', 'tiktok_category', 'Categorías TikTok',
  array['content_item']::entity_type[],
  array['Personal','Negocios','Marketing','IA','Historias empresariales',
        'Errores','Aprendizajes','Opiniones','Behind the scenes']);

select seed_taxonomy('marketologa', 'content_pillar', 'Pilares de contenido',
  array['content_item']::entity_type[],
  array['Educativo','Storytime','Opinión','Caso de éxito',
        'Herramientas','Detrás de cámaras']);

insert into habits (workspace_id, name, cadence, target_per_period, period, sort_order)
select w.id, h.name, h.cadence::jsonb, 1, 'day', h.ord
from workspaces w,
  (values
    ('Publicar historias',    '{"rrule":"FREQ=DAILY"}',  1),
    ('Publicar contenido feed','{"rrule":"FREQ=DAILY"}', 2)
  ) as h(name, cadence, ord)
where w.slug = 'marketologa'
  and not exists (select 1 from habits x where x.workspace_id = w.id and x.name = h.name);


-- ····· CEM · puntos 25-31 del brief ···································
select seed_areas('cem', array[
  'Producción académica','Cursos','Diplomados','Masterclasses',
  'Contenido gratuito','Redes sociales','Estudiantes','Ventas','Finanzas']);

-- El pipeline que posiciona learning_nodes: producción de material
select seed_pipeline('cem', 'course_production', 'Producción académica', 'learning_node',
  array['Planificado','Guion','Grabación','Edición','Revisión','Publicado'],
  'Publicado');

select seed_taxonomy('cem', 'program_area', 'Áreas de conocimiento',
  array['learning_program']::entity_type[],
  array['Marketing','Negocios','IA y tecnología','Diseño',
        'Ventas','Finanzas','Desarrollo personal']);

select seed_taxonomy('cem', 'free_content_type', 'Tipos de contenido gratuito',
  array['learning_program']::entity_type[],
  array['Guías','PDF','Plantillas','Masterclasses gratuitas',
        'Recursos','Videos','Mini cursos']);


-- ····· IMPULSO DIGITAL · puntos 32-36 del brief ·······················
select seed_areas('impulso', array[
  'Estrategia','Copy','Diseño','Video','Community Management',
  'Ads','Reuniones','Reportes','Finanzas','Equipo']);

select seed_pipeline('impulso', 'project_delivery', 'Entrega de proyectos', 'project',
  array['Briefing','En progreso','Revisión interna','Revisión cliente',
        'Aprobado','Entregado'],
  'Entregado');

select seed_taxonomy('impulso', 'service_category', 'Categorías de servicio',
  array['catalog_item']::entity_type[],
  array['Redes sociales','Publicidad','Branding','Web',
        'Contenido','Consultoría','Producción audiovisual']);

-- Plantilla del punto 55: un cliente nuevo genera su checklist de onboarding
insert into templates (workspace_id, kind, name, description, payload)
select w.id, 'checklist', 'Onboarding cliente de redes sociales',
  'Checklist que se crea automáticamente al registrar un cliente nuevo',
  '{"items":[
     "Contrato firmado","Anticipo recibido","Accesos a redes sociales",
     "Accesos a Business Manager","Reunión de kickoff agendada",
     "Brief de marca completado","Auditoría de cuentas","Buyer persona definido",
     "Pilares de contenido acordados","Calendario del primer mes",
     "Aprobación de línea gráfica","Grupo de WhatsApp creado",
     "Fecha de reporte mensual acordada"
   ]}'::jsonb
from workspaces w
where w.slug = 'impulso'
  and not exists (select 1 from templates t
                  where t.workspace_id = w.id
                    and t.name = 'Onboarding cliente de redes sociales');


-- ····· ESCUELA DIGITAL · SOY OSCAR · MANUEL ···························
-- Arrancan solo con el núcleo. Áreas mínimas, ampliables desde la interfaz.
select seed_areas('escuela-digital', array[
  'Cursos','Contenido','Estudiantes','Ventas','Finanzas']);

select seed_areas('soy-oscar', array[
  'Contenido','Marca personal','Colaboraciones','Finanzas']);

select seed_areas('manuel', array[
  'Contenido','Proyectos','Colaboraciones','Finanzas']);


-- ---------------------------------------------------------------------
-- 5 · AUTOMATIZACIONES PRECARGADAS · punto 44 del brief
--     El motor existe en V1; el constructor visual llega en V6.
--     Estas seis reglas quedan activas desde el primer día.
-- ---------------------------------------------------------------------
insert into automation_rules (workspace_id, name, trigger, conditions, actions)
select w.id, r.name, r.trigger::jsonb, r.conditions::jsonb, r.actions::jsonb
from workspaces w,
  (values
    ('Tarea vencida de alta prioridad',
     '{"event":"task.overdue"}',
     '[{"field":"priority","op":">=","value":8}]',
     '[{"type":"notify","channel":"push"},{"type":"add_tag","tag":"requiere-atención"}]'),

    ('Cliente nuevo genera onboarding',
     '{"event":"contact_role.created"}',
     '[{"field":"role","op":"=","value":"client"}]',
     '[{"type":"apply_template","kind":"checklist","match":"onboarding"}]'),

    ('Contenido publicado pide métricas',
     '{"event":"content_item.stage_changed"}',
     '[{"field":"stage.name","op":"=","value":"Publicado"}]',
     '[{"type":"create_task","title":"Registrar métricas","due_in_days":7,"priority":6}]'),

    ('Cobro que vence hoy',
     '{"event":"transaction.due_today"}',
     '[{"field":"direction","op":"=","value":"in"},{"field":"status","op":"!=","value":"paid"}]',
     '[{"type":"notify","channel":"push"}]'),

    ('Hábito sin registrar al final del día',
     '{"event":"habit.pending","at":"20:00"}',
     '[]',
     '[{"type":"notify","channel":"push"}]'),

    ('Proyecto sin actividad',
     '{"event":"project.stale","days":14}',
     '[{"field":"status","op":"=","value":"active"}]',
     '[{"type":"set_field","field":"health","value":"at_risk"},{"type":"notify","channel":"push"}]')
  ) as r(name, trigger, conditions, actions)
where not exists (
  select 1 from automation_rules a where a.workspace_id = w.id and a.name = r.name
);


-- ---------------------------------------------------------------------
-- 6 · DEFINICIONES DE KPI · sección 07 de la propuesta
--     Los dashboards leen esta tabla. Cambiar una fórmula es un UPDATE.
--     Se cargan las 13 ejecutivas; el resto se añade con cada fase.
-- ---------------------------------------------------------------------
insert into kpi_definitions (key, name, domain, formula_sql, unit, grain, direction) values
  ('income',            'Ingresos',             'executive',
   'select sum(amount_base) from transactions where direction=''in'' and status=''paid''',
   'currency','day','up'),
  ('expense',           'Egresos',              'executive',
   'select sum(amount_base) from transactions where direction=''out'' and status=''paid''',
   'currency','day','down'),
  ('profit',            'Utilidad',             'executive','income - expense','currency','day','up'),
  ('margin',            'Margen',               'executive','profit / nullif(income,0)','percent','period','up'),
  ('receivables',       'Cuentas por cobrar',   'executive',
   'select sum(amount_base) from v_receivables','currency','period','down'),
  ('payables',          'Cuentas por pagar',    'executive',
   'select sum(amount_base) from v_payables','currency','period','down'),
  ('avg_ticket',        'Ticket promedio',      'executive',
   'select avg(total) from orders where stage_is_won','currency','period','up'),
  ('tasks_completed',   'Tareas completadas',   'productivity',
   'select count(*) from tasks where status=''done''','count','day','up'),
  ('completion_rate',   'Tasa de cumplimiento', 'productivity',
   'completed / nullif(completed + overdue,0)','percent','period','up'),
  ('on_time_rate',      'Puntualidad',          'productivity',
   'on_time / nullif(completed,0)','percent','period','up'),
  ('habit_rate',        'Cumplimiento de hábitos','productivity',
   'logs / nullif(expected,0)','percent','week','up'),
  ('conversion_rate',   'Tasa de conversión',   'crm',
   'won / nullif(won + lost,0)','percent','period','up'),
  ('pipeline_value',    'Valor de pipeline',    'crm',
   'select sum(value * probability/100.0) from deals where won_at is null and lost_at is null',
   'currency','period','up')
on conflict (key) do update set
  name = excluded.name, formula_sql = excluded.formula_sql;

commit;

-- =====================================================================
-- TODO CONFIRMADO. Este archivo se puede ejecutar tal cual.
--
--   ✓ Zona horaria America/New_York y moneda USD en las siete empresas
--   ✓ Escuela Digital, Soy Oscar y Manuel heredan el tema núcleo
--   ✓ Cliente activo = 90 días, en workspaces.settings (editable sin código)
--   ✓ Áreas de las tres marcas personales sembradas con lo mínimo,
--     ampliables desde la interfaz
--
-- ORDEN DE EJECUCIÓN
--   1. schema.sql   — extensiones, tipos, 58 tablas, vistas, RLS
--   2. seed.sql     — este archivo
--
-- Ambos corren en el editor SQL de Supabase sin necesitar nada instalado
-- en local. Verificación rápida tras ejecutar:
--
--   select w.name, w.tz, w.currency, w.brand_theme,
--          count(distinct p.id) as pipelines,
--          count(distinct tx.id) as taxonomias,
--          count(distinct a.id) as areas
--   from workspaces w
--   left join pipelines p   on p.workspace_id = w.id
--   left join taxonomies tx on tx.workspace_id = w.id
--   left join areas a       on a.workspace_id = w.id
--   group by w.id order by w.sort_order;
--
--   Esperado: 7 filas · Happy Art y Marketóloga con 3 pipelines,
--   CEM e Impulso con 3, las tres personales con 2.
-- =====================================================================

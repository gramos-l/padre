-- Esquema inicial: categorías, reglas de categorización, movimientos,
-- lotes de importación, parámetros financieros y cobros extraordinarios.
-- Cada tabla tiene RLS activado y solo es visible para su propio dueño
-- (user_id = auth.uid()).

create extension if not exists "pgcrypto";

-- ---------- categories ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nombre text not null,
  grupo text not null check (
    grupo in ('hipoteca', 'fijo', 'coche_moto', 'ocio_variable', 'ingreso', 'sin_clasificar')
  ),
  importe_base numeric(12, 2) not null default 0,
  periodicidad text not null default 'mes' check (periodicidad in ('mes', 'año')),
  edad_fin integer,
  orden integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

create policy "categories: solo el dueño" on public.categories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- category_rules ----------
create table public.category_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  categoria_id uuid not null references public.categories (id) on delete cascade,
  patron text not null,
  tipo text not null default 'contains' check (tipo in ('contains')),
  prioridad integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.category_rules enable row level security;

create policy "category_rules: solo el dueño" on public.category_rules
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- import_batches ----------
create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nombre_archivo text not null,
  banco text,
  importado_en timestamptz not null default now(),
  filas integer not null default 0
);

alter table public.import_batches enable row level security;

create policy "import_batches: solo el dueño" on public.import_batches
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- transactions ----------
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  fecha date not null,
  importe numeric(12, 2) not null,
  concepto text not null default '',
  categoria_id uuid references public.categories (id) on delete set null,
  origen text not null default 'manual' check (origen in ('manual', 'importado')),
  import_batch_id uuid references public.import_batches (id) on delete set null,
  created_at timestamptz not null default now()
);

create index transactions_user_fecha_idx on public.transactions (user_id, fecha);

alter table public.transactions enable row level security;

create policy "transactions: solo el dueño" on public.transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- financial_params (una fila por usuario) ----------
create table public.financial_params (
  user_id uuid primary key references auth.users (id) on delete cascade,

  fecha_nacimiento date,
  fecha_jubilacion date,
  simular_hasta_edad integer not null default 90,
  mes_inicio_simulacion date not null default date_trunc('month', now()),

  ingreso_transicion_importe numeric(12, 2) not null default 0,
  ingreso_transicion_ultimo_mes date,
  pension_neta_mensual numeric(12, 2) not null default 0,
  pension_revalorizacion_anual numeric(6, 4) not null default 0,
  indemnizacion_neta numeric(12, 2) not null default 0,
  indemnizacion_mes date,
  indemnizacion_impuestos numeric(6, 4) not null default 0,
  plan_ahorro_bbva_importe numeric(12, 2) not null default 0,
  plan_ahorro_bbva_impuestos numeric(6, 4) not null default 0,

  coche_moto_baja_desde_edad integer,
  coche_moto_reduccion numeric(6, 4),
  ocio_cambia_desde_edad integer,
  ocio_importe_nuevo numeric(12, 2),

  hipoteca_capital_pendiente numeric(12, 2) not null default 0,
  hipoteca_tipo_fijo numeric(6, 4) not null default 0,
  hipoteca_tipo_fijo_hasta date,
  hipoteca_tipo_variable numeric(6, 4) not null default 0,
  hipoteca_cancelar_en date,
  hipoteca_comision_cancelacion numeric(6, 4) not null default 0,

  dinero_disponible_inicio numeric(12, 2) not null default 0,
  rentabilidad_anual numeric(6, 4) not null default 0,
  inflacion_anual numeric(6, 4) not null default 0,
  margen_aviso numeric(6, 4) not null default 0.1,

  modo_gasto text not null default 'categorias'
    check (modo_gasto in ('categorias', 'fijo_4500', 'fijo_5000', 'fijo_a_medida')),
  gasto_fijo_a_medida_importe numeric(12, 2),
  gasto_fijo_a_medida_desde date,
  gasto_fijo_a_medida_subida_anual numeric(6, 4) not null default 0,

  updated_at timestamptz not null default now()
);

alter table public.financial_params enable row level security;

create policy "financial_params: solo el dueño" on public.financial_params
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- extra_income (cobros adicionales: indemnizaciones, herencias…) ----------
create table public.extra_income (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  concepto text not null,
  importe numeric(12, 2) not null,
  mes date not null,
  impuestos numeric(6, 4) not null default 0
);

alter table public.extra_income enable row level security;

create policy "extra_income: solo el dueño" on public.extra_income
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- semilla automática al crear una cuenta ----------
-- Se ejecuta con los privilegios del propietario de la función (security
-- definer), no con la service_role key de la API: así no hace falta exponer
-- esa clave en la app para poblar los datos por defecto de un usuario nuevo.
create function public.seed_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.categories (user_id, nombre, grupo, periodicidad, orden)
  values
    (new.id, 'Hipoteca (cuota)', 'hipoteca', 'mes', 1),
    (new.id, 'Compra', 'fijo', 'mes', 2),
    (new.id, 'Alimentos', 'fijo', 'mes', 3),
    (new.id, 'Renting Peugeot', 'coche_moto', 'mes', 4),
    (new.id, 'Comunidad', 'fijo', 'mes', 5),
    (new.id, 'Gasoil', 'coche_moto', 'mes', 6),
    (new.id, 'Telefonía', 'fijo', 'mes', 7),
    (new.id, 'Gas', 'fijo', 'mes', 8),
    (new.id, 'Seguro médico', 'fijo', 'mes', 9),
    (new.id, 'Arrabalde', 'fijo', 'mes', 10),
    (new.id, 'Luz', 'fijo', 'mes', 11),
    (new.id, 'IBI', 'fijo', 'mes', 12),
    (new.id, 'Seguro casa', 'fijo', 'mes', 13),
    (new.id, 'Agua', 'fijo', 'mes', 14),
    (new.id, 'Seguro coche', 'coche_moto', 'mes', 15),
    (new.id, 'Seguro moto', 'coche_moto', 'mes', 16),
    (new.id, 'Netflix', 'fijo', 'mes', 17),
    (new.id, 'Gastos variables (ocio)', 'ocio_variable', 'mes', 18),
    (new.id, 'Real Madrid', 'fijo', 'año', 19),
    (new.id, 'Gonzalo', 'fijo', 'mes', 20),
    (new.id, 'Sin clasificar', 'sin_clasificar', 'mes', 999);

  insert into public.financial_params (user_id) values (new.id);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.seed_new_user();

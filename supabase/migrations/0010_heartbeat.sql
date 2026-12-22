-- Tabla de latido para el cron que evita que Supabase pause el proyecto.
--
-- El plan gratuito pausa un proyecto tras 7 días sin peticiones a la base de
-- datos. El cron necesita algo que consultar, pero la ejecución programada no
-- lleva sesión de usuario: va como rol `anon`.
--
-- Se crea esta tabla en vez de dar permiso de lectura a `anon` sobre
-- `categories` u otra tabla real. Aunque RLS filtraría las filas, conceder
-- acceso anónimo a una tabla con datos financieros deja la seguridad
-- dependiendo de una sola capa; aquí no hay nada personal que proteger.

create table if not exists public.heartbeat (
  id smallint primary key,
  nota text not null default 'keep-alive',
  constraint heartbeat_una_sola_fila check (id = 1)
);

insert into public.heartbeat (id) values (1) on conflict (id) do nothing;

alter table public.heartbeat enable row level security;

drop policy if exists "heartbeat lectura publica" on public.heartbeat;
create policy "heartbeat lectura publica"
  on public.heartbeat
  for select
  to anon, authenticated
  using (true);

-- Ojo: con RLS no basta, las tablas creadas por SQL no conceden permisos de
-- tabla automáticamente (mismo motivo que la migración 0003).
grant select on public.heartbeat to anon, authenticated;

-- Guarda en `heartbeat` cuándo se ejecutó el cron por última vez.
--
-- Motivo: los registros de ejecución de Vercel vienen vacíos en este plan, así
-- que si el cron fallase no habría forma cómoda de verlo. Con esta marca basta
-- con leer la tabla para saber cuándo funcionó por última vez.
--
-- Se hace con una función `security definer` en lugar de conceder UPDATE sobre
-- la tabla al rol anónimo: así `anon` no puede escribir en ninguna tabla, solo
-- invocar esta función, que únicamente toca esa fila y ese campo.

alter table public.heartbeat
  add column if not exists ultima_ejecucion timestamptz;

create or replace function public.registrar_latido()
returns timestamptz
language sql
security definer
-- Fijar el search_path es obligatorio en funciones `security definer`: sin
-- esto, quien la invoque podría anteponer un esquema propio y hacer que
-- `heartbeat` apunte a otra tabla.
set search_path = public
as $$
  update public.heartbeat
     set ultima_ejecucion = now()
   where id = 1
  returning ultima_ejecucion;
$$;

grant execute on function public.registrar_latido() to anon, authenticated;

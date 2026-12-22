-- Limpieza puntual: el backfill manual de 0002 se ejecutó sobre un usuario
-- para el que el trigger ya había sembrado categorías, duplicándolas
-- (21 + 21 = 42). Esto deja solo la fila más antigua por (user_id, nombre).

delete from public.categories c
using public.categories newer
where c.user_id = newer.user_id
  and c.nombre = newer.nombre
  and (c.created_at, c.id) > (newer.created_at, newer.id);

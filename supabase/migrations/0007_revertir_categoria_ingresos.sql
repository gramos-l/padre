-- Revierte 0006: los ingresos no tienen su propia categoría, restan
-- directamente del gasto de la categoría a la que se asignen.

delete from public.categories where grupo = 'ingreso';

create or replace function public.seed_new_user()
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

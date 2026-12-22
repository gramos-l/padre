-- Siembra manual, una sola vez, para la cuenta creada antes de que el
-- trigger on_auth_user_created quedara bien instalado (0001_init.sql).
-- Cualquier cuenta nueva a partir de ahora se siembra sola.

insert into public.categories (user_id, nombre, grupo, periodicidad, orden)
values
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Hipoteca (cuota)', 'hipoteca', 'mes', 1),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Compra', 'fijo', 'mes', 2),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Alimentos', 'fijo', 'mes', 3),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Renting Peugeot', 'coche_moto', 'mes', 4),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Comunidad', 'fijo', 'mes', 5),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Gasoil', 'coche_moto', 'mes', 6),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Telefonía', 'fijo', 'mes', 7),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Gas', 'fijo', 'mes', 8),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Seguro médico', 'fijo', 'mes', 9),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Arrabalde', 'fijo', 'mes', 10),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Luz', 'fijo', 'mes', 11),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'IBI', 'fijo', 'mes', 12),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Seguro casa', 'fijo', 'mes', 13),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Agua', 'fijo', 'mes', 14),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Seguro coche', 'coche_moto', 'mes', 15),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Seguro moto', 'coche_moto', 'mes', 16),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Netflix', 'fijo', 'mes', 17),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Gastos variables (ocio)', 'ocio_variable', 'mes', 18),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Real Madrid', 'fijo', 'año', 19),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Gonzalo', 'fijo', 'mes', 20),
  ('4248d91d-fe03-4cee-a040-dd427b56ca56', 'Sin clasificar', 'sin_clasificar', 'mes', 999);

insert into public.financial_params (user_id)
values ('4248d91d-fe03-4cee-a040-dd427b56ca56')
on conflict (user_id) do nothing;

-- Crear tablas por SQL directo activa RLS pero no concede privilegios de
-- tabla al rol `authenticated`; sin este GRANT, Postgres deniega el acceso
-- antes de llegar a evaluar las políticas RLS (error 42501).

grant usage on schema public to authenticated;

grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.category_rules to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
grant select, insert, update, delete on public.import_batches to authenticated;
grant select, insert, update, delete on public.financial_params to authenticated;
grant select, insert, update, delete on public.extra_income to authenticated;

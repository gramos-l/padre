-- La cuota de la hipoteca no se calcula por amortización (es la de la
-- categoría "Hipoteca"), así que este campo nunca hacía falta.

alter table public.financial_params
  drop column if exists hipoteca_meses_restantes;

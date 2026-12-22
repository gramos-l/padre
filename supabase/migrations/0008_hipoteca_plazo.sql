-- Falta el plazo restante de la hipoteca: sin él no se puede calcular la
-- cuota mensual con la fórmula de amortización francesa (capital, tipo e
-- importe no bastan, hace falta también el número de meses restantes).

alter table public.financial_params
  add column hipoteca_meses_restantes integer;

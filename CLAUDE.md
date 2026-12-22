# Proyecto: gestion_presupuestaria

Repo conectado como `origin` a `git@github-gramos-l:gramos-l/padre.git` (cuenta `gramos-l`).

## Regla crítica: datos personales

- El archivo Excel de presupuesto (`*.xlsx`) es **únicamente una referencia local** para
  entender la estructura del proyecto. Contiene datos financieros personales.
- **Nunca** se debe hacer `git add` ni commit de archivos `.xlsx`, `.xls`, `.csv` ni ningún
  otro archivo con datos personales o financieros reales. Están excluidos vía `.gitignore`.
- Si se necesitan datos de ejemplo para desarrollo o tests, usar datos ficticios/anonimizados,
  nunca los del Excel real.
- Antes de cualquier `git add -A`, `git add .` o commit, revisar `git status` para confirmar
  que ningún archivo con datos personales quedó sin ignorar.

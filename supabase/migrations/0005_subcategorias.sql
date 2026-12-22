-- Permite anidar una categoría bajo otra (categoría "madre") para poder
-- colapsarlas en el Resumen. Una categoría sin parent_id es de nivel
-- superior; con parent_id es una subcategoría de esa otra.

alter table public.categories
  add column parent_id uuid references public.categories (id) on delete set null;

create index categories_parent_id_idx on public.categories (parent_id);

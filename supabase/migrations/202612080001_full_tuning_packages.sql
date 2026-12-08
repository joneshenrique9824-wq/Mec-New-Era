begin;

-- Pacotes oficiais de Full Tuning da Underground Performance.
-- Sem blindagem: preço fixo de R$ 1.000.000.
-- Com blindagem: preço variável entre R$ 1.500.000 e R$ 2.500.000.
insert into public.products (organization_id, name, category, price_min, price_max, active)
select
  o.id,
  v.name,
  'Pacotes',
  v.price_min,
  v.price_max,
  true
from public.organizations o
cross join (
  values
    ('Full Tuning sem blindagem', 1000000::numeric, 1000000::numeric),
    ('Full Tuning com blindagem', 1500000::numeric, 2500000::numeric)
) as v(name, price_min, price_max)
where o.slug = 'new-era-city'
on conflict (organization_id, name)
do update set
  category = excluded.category,
  price_min = excluded.price_min,
  price_max = excluded.price_max,
  active = true;

commit;

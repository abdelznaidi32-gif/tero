create table if not exists public.race_results (
  id bigint generated always as identity primary key,
  player_name text not null default 'Piloto TERO',
  lap_ms integer not null check (lap_ms > 0),
  track text not null default 'Circuito Nacional',
  created_at timestamptz not null default now()
);

alter table public.race_results enable row level security;

drop policy if exists "Anyone can read race results" on public.race_results;
create policy "Anyone can read race results"
  on public.race_results for select to anon, authenticated using (true);

drop policy if exists "Anyone can submit a race result" on public.race_results;
create policy "Anyone can submit a race result"
  on public.race_results for insert to anon, authenticated
  with check (lap_ms > 0 and length(player_name) between 1 and 40 and length(track) between 1 and 80);

grant select, insert on public.race_results to anon, authenticated;
grant usage, select on sequence public.race_results_id_seq to anon, authenticated;
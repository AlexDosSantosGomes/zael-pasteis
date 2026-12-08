-- Keep at most one cash register session open at a time.
create unique index if not exists cash_sessions_one_open_idx
on public.cash_sessions ((closed_at is null))
where closed_at is null;

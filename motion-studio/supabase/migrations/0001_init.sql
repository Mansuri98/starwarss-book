-- One row per generated video. Browsers never touch this table: the server reads and
-- writes it with the secret key and filters by user, so row level security has no policies.
create table public.generations (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  mode text not null check (mode in ('image', 'text')),
  prompt text not null check (char_length(prompt) <= 2000),
  move text not null,
  aspect text not null,
  resolution text not null,
  duration int not null check (duration between 2 and 45),
  audio boolean not null,
  image_path text,
  status text not null default 'submitting'
    check (status in ('submitting', 'queued', 'rendering', 'saving', 'done', 'failed')),
  progress int,
  polling_url text,
  video_path text,
  provider_url text,
  provider_url_expires_at timestamptz,
  error text,
  estimate_usd numeric(10, 4) not null,
  cost_usd numeric(10, 4),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index generations_user_created on public.generations (user_id, created_at desc);

alter table public.generations enable row level security;
revoke all on public.generations from anon, authenticated;
grant select, insert, update, delete on public.generations to service_role;

-- Checks the limits and books the video in one step. The lock makes requests from the
-- same person wait in line. Returns ok, exists, busy or limit.
create function public.reserve_generation(
  p_id uuid, p_user uuid, p_mode text, p_prompt text, p_move text, p_aspect text,
  p_resolution text, p_duration int, p_audio boolean, p_image_path text,
  p_estimate numeric, p_daily_limit numeric, p_max_active int
) returns text
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));

  if exists (select 1 from public.generations where id = p_id) then
    return 'exists';
  end if;

  if (select count(*) from public.generations
      where user_id = p_user and status not in ('done', 'failed')
        and created_at > now() - interval '1 day') >= p_max_active then
    return 'busy';
  end if;

  if (select coalesce(sum(coalesce(cost_usd, estimate_usd)), 0) from public.generations
      where user_id = p_user
        and created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc')
      + p_estimate > p_daily_limit then
    return 'limit';
  end if;

  insert into public.generations
    (id, user_id, mode, prompt, move, aspect, resolution, duration, audio, image_path, estimate_usd)
  values
    (p_id, p_user, p_mode, p_prompt, p_move, p_aspect, p_resolution, p_duration, p_audio, p_image_path, p_estimate);
  return 'ok';
end;
$$;

revoke execute on function public.reserve_generation from public, anon, authenticated;
grant execute on function public.reserve_generation to service_role;

-- Private file storage. People upload start frames into a folder named after their user id.
-- Finished videos are written by the server and shown through links that expire.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('frames', 'frames', false, 10485760, array['image/jpeg']),
  ('videos', 'videos', false, null, array['video/mp4']);

create policy "Upload own start frames" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'frames' and (storage.foldername(name))[1] = (select auth.uid())::text);

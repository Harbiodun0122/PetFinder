-- Public bucket for pet photos. Only the server uploads to it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pet-images', 'pet-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

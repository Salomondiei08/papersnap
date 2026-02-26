-- Optional: only needed if you use Supabase Storage for 25MB uploads on Vercel.
-- Replace 'paper-pdfs' with your bucket name.

create policy "anon upload paper pdfs"
on storage.objects
for insert
to anon
with check (bucket_id = 'paper-pdfs');

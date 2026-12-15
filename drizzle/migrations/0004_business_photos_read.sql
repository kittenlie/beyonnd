create policy "Signed-in people view business photos" on storage.objects for select to authenticated
  using (bucket_id = 'business-photos');
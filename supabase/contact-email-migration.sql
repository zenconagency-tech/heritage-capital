-- Update the stored contact email shown across the public site.
update site_content
set email = 'support@heritagecapital.live',
    updated_at = now()
where id = 1
  and email = 'hello@heritagecapital.example';

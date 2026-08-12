import { notFound } from 'next/navigation';
import { getServerAuthClient } from '@/lib/supabase/server-auth';
import { getServerClient } from '@/lib/supabase/server';
import AdminPageClient from './admin-page-client';

export default async function AdminPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const authClient = await getServerAuthClient();
  const {
    data: { user },
  } = await authClient.auth.getUser();
  if (!user) notFound();

  const supabase = getServerClient();
  const { data: event } = await supabase
    .from('events')
    .select('name, status, photo_count, collage_url, owner_id')
    .eq('slug', slug)
    .single();

  if (!event) notFound();
  if (event.owner_id && event.owner_id !== user.id) notFound();

  return (
    <AdminPageClient
      slug={slug}
      initialEvent={{
        name: event.name,
        status: event.status,
        photo_count: event.photo_count,
        collage_url: event.collage_url,
      }}
    />
  );
}

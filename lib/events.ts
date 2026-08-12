import { generateSlug, generateAdminToken } from './slug';
import { getServerClient } from './supabase/server';

export async function createEvent(
  name: string,
  ownerId: string | null,
  closesInHours?: number,
) {
  const slug = generateSlug(name);
  const adminToken = generateAdminToken();
  const closesAt = closesInHours
    ? new Date(Date.now() + closesInHours * 3600_000).toISOString()
    : null;

  const supabase = getServerClient();
  const { error } = await supabase.from('events').insert({
    slug,
    name,
    admin_token: adminToken,
    closes_at: closesAt,
    owner_id: ownerId,
  });

  if (error) throw new Error(error.message);

  return { slug, adminToken };
}

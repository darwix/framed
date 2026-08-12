import { generateSlug, generateAdminToken } from '../lib/slug';
import { getServerClient } from '../lib/supabase/server';

async function main() {
  const name = process.argv[2];
  if (!name) {
    console.error(
      'Usage: npm run create-event -- "Event Name" [closesInHours]',
    );
    process.exit(1);
  }
  const closesInHours = process.argv[3] ? Number(process.argv[3]) : undefined;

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
  });

  if (error) {
    console.error('Failed to create event:', error.message);
    process.exit(1);
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  console.log(`Event created: ${name}`);
  console.log(`Upload:  ${siteUrl}/upload/${slug}`);
  console.log(`Display: ${siteUrl}/display/${slug}`);
  console.log(`Admin:   ${siteUrl}/admin/${slug}?token=${adminToken}`);
}

main();

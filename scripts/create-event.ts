import { createEvent } from '../lib/events';

async function main() {
  const name = process.argv[2];
  if (!name) {
    console.error(
      'Usage: npm run create-event -- "Event Name" [closesInHours]',
    );
    process.exit(1);
  }
  const closesInHours = process.argv[3] ? Number(process.argv[3]) : undefined;

  let slug: string;
  try {
    ({ slug } = await createEvent(name, null, closesInHours));
  } catch (error) {
    console.error('Failed to create event:', (error as Error).message);
    process.exit(1);
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  console.log(`Event created: ${name}`);
  console.log(`Upload:  ${siteUrl}/upload/${slug}`);
  console.log(`Display: ${siteUrl}/display/${slug}`);
  console.log(
    `Admin:   ${siteUrl}/admin/${slug} (sign in as the owning account, or any account since this event has no owner)`,
  );
}

main();

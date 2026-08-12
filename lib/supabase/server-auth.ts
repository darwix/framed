import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function getServerAuthClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {
          // Server Components can't set cookies; middleware handles session refresh.
        },
      },
    },
  );
}

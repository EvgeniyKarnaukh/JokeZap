import { cache } from "react";
export const modulesReady = cache(async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || !process.env.JOKEZAP_APP_SECRET) return false;
  try {
    const result = await fetch(
      `${url}/rest/v1/joke_site_settings?id=eq.true&select=schema_version`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!result.ok) return false;
    const data = await result.json();
    return data[0]?.schema_version >= 2;
  } catch {
    return false;
  }
});

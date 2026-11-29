import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export function getSupabaseConfigStatus() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";

  return {
    urlConfigured: Boolean(url),
    anonConfigured: Boolean(anonKey),
    serviceRoleConfigured: Boolean(serviceRoleKey),
    readyForDb: Boolean(url && (serviceRoleKey || anonKey)),
    readyForAuth: Boolean(url && anonKey),
    url,
    anonKey,
    serviceRoleKey,
  };
}

export async function createSupabaseServerAuthClient() {
  const cfg = getSupabaseConfigStatus();
  if (!cfg.readyForAuth) return null;

  const cookieStore = await cookies();
  return createServerClient(cfg.url, cfg.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component — middleware handles session refresh
        }
      },
    },
  });
}

export function createSupabaseAdminClient() {
  const cfg = getSupabaseConfigStatus();
  if (!cfg.readyForDb) return null;
  const key = cfg.serviceRoleKey || cfg.anonKey;
  return createClient(cfg.url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

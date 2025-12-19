import { supabaseAdmin } from "./supabaseAdmin";

export async function requireHost(eventId: string, hostToken: string) {
  const { data, error } = await supabaseAdmin
    .from("events")
    .select("id,title,starts_at,ends_at,host_token")
    .eq("id", eventId)
    .eq("host_token", hostToken)
    .single();

  if (error || !data) throw new Error("HOST_UNAUTHORIZED");
  return data;
}

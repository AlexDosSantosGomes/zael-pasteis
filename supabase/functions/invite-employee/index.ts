import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = (Deno.env.get("ZAEL_ALLOWED_ORIGINS") ?? "https://alexdossantosgomes.github.io,http://localhost:3000,http://127.0.0.1:5500")
  .split(",").map((value) => value.trim()).filter(Boolean);

function headers(origin: string | null) {
  const value: Record<string, string> = {
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json; charset=utf-8",
  };
  if (origin && allowedOrigins.includes(origin)) value["Access-Control-Allow-Origin"] = origin;
  return value;
}

function response(body: unknown, status: number, cors: Record<string, string>) {
  return new Response(JSON.stringify(body), { status, headers: cors });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const cors = headers(origin);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return response({ error: "Método não permitido." }, 405, cors);
  if (origin && !cors["Access-Control-Allow-Origin"]) return response({ error: "Origem não autorizada." }, 403, cors);

  try {
    const length = Number(req.headers.get("content-length") ?? "0");
    if (length > 8192) return response({ error: "Dados muito grandes." }, 413, cors);
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return response({ error: "Faça login como administrador." }, 401, cors);

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) return response({ error: "Serviço temporariamente indisponível." }, 503, cors);

    const caller = createClient(url, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await caller.auth.getUser();
    if (authError || !authData.user) return response({ error: "Sessão inválida." }, 401, cors);

    const { data: profile, error: profileError } = await caller.from("employees")
      .select("role,is_active").eq("user_id", authData.user.id).maybeSingle();
    if (profileError || !profile || profile.role !== "admin" || !profile.is_active) {
      return response({ error: "Somente o administrador pode cadastrar funcionários." }, 403, cors);
    }

    const payload = await req.json();
    const email = String(payload?.email ?? "").trim().toLowerCase();
    const fullName = String(payload?.full_name ?? "").trim();
    const phone = String(payload?.phone ?? "").trim();
    const role = String(payload?.role ?? "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        !fullName || fullName.length > 100 ||
        !["attendant", "courier", "manager"].includes(role)) {
      return response({ error: "Confira nome, e-mail e função do funcionário." }, 400, cors);
    }

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName },
    });
    if (inviteError || !invited.user) {
      return response({ error: inviteError?.message ?? "Não foi possível enviar o convite." }, 400, cors);
    }

    const { error: employeeError } = await admin.from("employees").insert({
      user_id: invited.user.id,
      full_name: fullName,
      phone: phone || null,
      role,
      is_active: true,
    });
    if (employeeError) {
      await admin.auth.admin.deleteUser(invited.user.id);
      return response({ error: "Não foi possível criar o perfil do funcionário." }, 500, cors);
    }

    return response({ success: true, message: "Convite enviado para " + email + "." }, 201, cors);
  } catch {
    return response({ error: "Não foi possível concluir o cadastro." }, 400, cors);
  }
});

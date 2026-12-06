import { createClient } from "npm:@supabase/supabase-js@2";

const defaultOrigins = [
  "https://alexdossantosgomes.github.io",
  "http://localhost:3000",
  "http://127.0.0.1:5500",
];

function corsHeaders(origin: string | null) {
  const configured = (Deno.env.get("ZAEL_ALLOWED_ORIGINS") ?? "")
    .split(",").map((value) => value.trim()).filter(Boolean);
  const allowed = configured.length ? configured : defaultOrigins;
  const headers: Record<string, string> = {
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
  if (origin && allowed.includes(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function json(body: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const headers = corsHeaders(origin);

  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405, headers);
  if (origin && !headers["Access-Control-Allow-Origin"]) {
    return json({ error: "Origem não autorizada." }, 403, headers);
  }

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (contentLength > 16_384) return json({ error: "Pedido muito grande." }, 413, headers);

  try {
    const rawBody = await req.text();
    if (rawBody.length > 16_384) return json({ error: "Pedido muito grande." }, 413, headers);
    const payload = JSON.parse(rawBody);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return json({ error: "Dados do pedido inválidos." }, 400, headers);
    }

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) {
      return json({ error: "Serviço temporariamente indisponível." }, 503, headers);
    }

    if (String(payload.website ?? "").trim()) return json({ error: "Pedido inválido." }, 400, headers);
    const phone = String(payload.customer_phone ?? "").trim();
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) return json({ error: "Informe um telefone válido." }, 400, headers);

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const recent = await admin.from("orders").select("id", { count: "exact", head: true })
      .eq("customer_phone", phone)
      .gte("created_at", new Date(Date.now() - 10 * 60 * 1000).toISOString())
      .neq("status", "cancelled");
    if (recent.error) return json({ error: "Não foi possível validar o pedido agora." }, 503, headers);
    if ((recent.count ?? 0) >= 3) return json({ error: "Muitos pedidos enviados deste telefone. Aguarde alguns minutos." }, 429, headers);

    const { data, error } = await admin.rpc("zael_create_delivery_order", {
      p_payload: payload,
    });

    if (error) {
      const message = error.message || "Não foi possível registrar o pedido.";
      const clientError = /loja está fechada|pedido mínimo|inválido|não está disponível|preencha corretamente|quantidade/i.test(message);
      return json({ error: message }, clientError ? 400 : 500, headers);
    }

    return json({ success: true, order: data }, 201, headers);
  } catch {
    return json({ error: "Não foi possível processar o pedido. Confira os dados e tente novamente." }, 400, headers);
  }
});

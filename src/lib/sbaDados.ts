import { createClient } from "@supabase/supabase-js";

// ============================================================================
// Cliente do banco do Tema 1130 (projeto Supabase `sba-dados`) — SÓ para a
// área administrativa (/admin). Este arquivo só é importado pelas páginas de
// src/admin/, que carregam sob demanda: o visitante do site nunca baixa isto.
//
// A chave abaixo é a chave PUBLICÁVEL (sb_publishable_…) — pública por
// desenho (D206). Ela sozinha não lê nada: as tabelas do Tema 1130 não estão
// expostas pela API, e as funções public.admin_*() conferem, no banco, se o
// e-mail de quem entrou está na lista de permitidos (tabela admin.permitido).
// A lista de quem entra é DADO no banco, nunca neste código (repo público).
//
// storageKey próprio: a sessão do admin não se mistura com o cliente do site
// (src/lib/supabase.ts, outro projeto).
// ============================================================================

const SBA_DADOS_URL =
  import.meta.env.VITE_SBA_DADOS_URL ?? "https://ehohvcdcatmcefywydum.supabase.co";

const SBA_DADOS_ANON_KEY =
  import.meta.env.VITE_SBA_DADOS_ANON_KEY ??
  "sb_publishable_grmSANYmmpIvgxfpYlzqEw_JVT_Tz8w";

/** Para onde o link do e-mail devolve. Precisa estar nas «Redirect URLs» do Auth do sba-dados. */
export const ADMIN_REDIRECT =
  import.meta.env.VITE_ADMIN_REDIRECT ?? "https://sbanegocios.com.br/admin";

/** Balde privado das peças (objeto = sha256 do arquivo). */
export const BALDE_PECAS = "t1130-pecas";

export const sbaDados = createClient(SBA_DADOS_URL, SBA_DADOS_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: "sba-admin-sessao",
  },
});

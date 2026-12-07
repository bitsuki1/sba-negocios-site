// ============================================================================
// /admin — Painel da SBA (fase 1 leitura; v3, 06/12: Hoje + CRM único que grava contato).
// Decisão do dono, 05/12/2026 (DECIDIDO-PELO-DONO.md §23, na unidade):
//   · dentro do próprio site; só o dono entra, pelo e-mail da SBA;
//   · menus e submenus por produto; o CRM é um menu comum a todos (fase 2).
// Segurança: login por link no e-mail (Supabase Auth do projeto `sba-dados`).
// Quem pode ver é decidido NO BANCO (tabela admin.permitido, conferida por
// cada função public.admin_*); este código não guarda lista nem dado.
// Nenhum menu público aponta para cá; a rota é noindex e o código só carrega
// quando alguém abre /admin.
// ============================================================================
import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { CalendarCheck, ChevronDown, FileStack, Handshake, Layers, Leaf, LogOut, Menu, Plus, Star, Target, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { sbaDados, ADMIN_REDIRECT } from "@/lib/sbaDados";
import logoSba from "@/assets/logo-sba-horizontal.png";
import { chamar, limparMemoria, mensagemDeErro } from "./dados";
import { Hoje } from "./hoje";
import { VisaoTema1130 } from "./visao";
import { ParceiroDetalhe, Parceiros } from "./parceiros";
import { Cidade } from "./cidade";
import { Cidades, Concorrentes, Decisores, Estudos } from "./paginas";
import { Consorcios, Municipios, ParceiroResiduos, ParceirosResiduos, VisaoResiduos } from "./residuos";
import { CrmCidades, Estabilizador, Funil, HomeBiogas, LinhaDoTempo, ProximosPassos, RegistrarProvider, useRegistrar } from "./crm";

// ── o menu: Hoje, o CRM único (Vendas) e um grupo por produto ────────────────
const MENU: { grupo: string; icone: ReactNode; itens: [string, string, boolean?][] }[] = [
  {
    grupo: "Vendas (CRM)",
    icone: <Target className="h-4 w-4" />,
    itens: [
      ["/admin/crm", "Próximos passos", true],
      ["/admin/crm/funil", "Funil"],
      ["/admin/crm/cidades", "Cidades"],
      ["/admin/crm/parceiros", "Parceiros"],
      ["/admin/crm/contatos", "Linha do tempo"],
    ],
  },
  {
    grupo: "Tema 1130",
    icone: <FileStack className="h-4 w-4" />,
    itens: [
      ["/admin/tema-1130", "Resumo", true],
      ["/admin/tema-1130/cidades", "Todas as cidades"],
      ["/admin/tema-1130/estudos", "Cidades com estudo"],
      ["/admin/tema-1130/concorrentes", "Concorrentes"],
      ["/admin/tema-1130/decisores", "Quem decide"],
    ],
  },
  {
    grupo: "Resíduos & Energia",
    icone: <Leaf className="h-4 w-4" />,
    itens: [
      ["/admin/residuos", "Resumo", true],
      ["/admin/residuos/consorcios", "Consórcios"],
      ["/admin/residuos/municipios", "Prefeituras dos consórcios"],
      ["/admin/residuos/parceiros", "Parceiros"],
      ["/admin/residuos/homebiogas", "HomeBiogás"],
    ],
  },
  {
    grupo: "Estabilizador de Solo",
    icone: <Layers className="h-4 w-4" />,
    itens: [["/admin/estabilizador", "Resumo", true]],
  },
];

/** Os endereços antigos de parceiro de um produto agora abrem a página única de parceiros (no CRM). */
function ParaParceiro() {
  const { slug = "" } = useParams();
  return <Navigate to={`/admin/crm/parceiros/${slug}`} replace />;
}

function useNoindex() {
  useEffect(() => {
    const anterior = document.title;
    document.title = "Painel — SBA Negócios";
    let meta = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const criada = !meta;
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "robots";
      document.head.appendChild(meta);
    }
    const conteudoAnterior = meta.content;
    meta.content = "noindex, nofollow";
    return () => {
      document.title = anterior;
      if (criada) meta?.remove();
      else if (meta) meta.content = conteudoAnterior;
    };
  }, []);
}

// ── tela de entrada ──────────────────────────────────────────────────────────
function Entrar() {
  const [email, setEmail] = useState("");
  const [estado, setEstado] = useState<"livre" | "enviando" | "enviado">("livre");
  const [erro, setErro] = useState<string | null>(null);
  const local = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setEstado("enviando");
    const { error } = await sbaDados.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: local ? `${window.location.origin}/admin` : ADMIN_REDIRECT },
    });
    if (error) {
      setErro(
        /rate limit|too many/i.test(error.message)
          ? "Muitos pedidos seguidos. Espere um minuto e tente de novo."
          : "Não consegui enviar o link. Confira o e-mail e tente de novo.",
      );
      setEstado("livre");
    } else {
      setEstado("enviado");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary px-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-sm">
        <img src={logoSba} alt="SBA Negócios" className="mx-auto h-10 w-auto" />
        <h1 className="mt-6 text-center text-xl font-bold text-primary-dark">Painel da SBA</h1>
        {estado === "enviado" ? (
          <div className="mt-4 space-y-3 text-center text-sm">
            <p>
              Enviamos o link para <strong>{email}</strong>. Se não chegar em 2 minutos, este e-mail não tem acesso.
            </p>
            <p className="text-muted-foreground">Abra o e-mail neste mesmo aparelho e clique no link.</p>
            <button type="button" onClick={() => setEstado("livre")} className="min-h-11 text-primary underline">
              usar outro e-mail
            </button>
          </div>
        ) : (
          <form onSubmit={enviar} className="mt-4 space-y-3">
            <label className="block text-sm">
              <span className="text-muted-foreground">Seu e-mail</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={estado === "enviando"}
              className="h-11 w-full rounded-md bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary-dark disabled:opacity-50"
            >
              {estado === "enviando" ? "Enviando…" : "Receber o link de entrada"}
            </button>
            {erro && (
              <p role="alert" className="text-sm text-red-700">
                {erro}
              </p>
            )}
            <p className="text-center text-[13px] text-muted-foreground">Aqui só entra quem a SBA autorizou. Você recebe um link no e-mail e entra sem senha.</p>
          </form>
        )}
      </div>
    </div>
  );
}

// ── moldura: menu lateral (notebook), menu de gaveta + barra de baixo (celular) ──
function BarraDeBaixo() {
  const registrar = useRegistrar();
  const item = (to: string, rotulo: string, icone: ReactNode, fim = false) => (
    <NavLink
      to={to}
      end={fim}
      className={({ isActive }) => cn("flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[13px]", isActive ? "font-semibold text-primary" : "text-muted-foreground")}
    >
      {icone}
      {rotulo}
    </NavLink>
  );
  return (
    <nav aria-label="Atalhos" className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      {item("/admin", "Hoje", <Star className="h-5 w-5" />, true)}
      {item("/admin/crm", "Próximos", <CalendarCheck className="h-5 w-5" />, true)}
      <button type="button" onClick={() => registrar()} className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[13px] font-semibold text-primary" aria-label="Registrar contato">
        <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
          <Plus className="h-6 w-6" />
        </span>
        Registrar
      </button>
      {item("/admin/tema-1130/cidades", "Cidades", <FileStack className="h-5 w-5" />)}
      {item("/admin/crm/parceiros", "Parceiros", <Handshake className="h-5 w-5" />)}
    </nav>
  );
}

function Moldura({ email, onSair, children }: { email: string; onSair: () => void; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const [fechados, setFechados] = useState<Record<string, boolean>>({});
  const { pathname } = useLocation();
  // Chaves: o efeito não pode devolver nada (devolver um valor quebra a troca de página — 07/12).
  useEffect(() => {
    setAberto(false);
  }, [pathname]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const menu = (
    <nav className="space-y-4 text-[15px]" aria-label="Menu do painel">
      <NavLink
        to="/admin"
        end
        className={({ isActive }) =>
          cn("flex min-h-11 items-center gap-2 rounded-lg px-3 py-3 font-semibold", isActive ? "bg-primary text-primary-foreground" : "text-primary-dark hover:bg-secondary")
        }
      >
        <Star className="h-4 w-4" /> Hoje
      </NavLink>
      {MENU.map((g) => {
        const fechado = fechados[g.grupo];
        return (
          <div key={g.grupo}>
            <button
              type="button"
              onClick={() => setFechados((f) => ({ ...f, [g.grupo]: !f[g.grupo] }))}
              className="flex min-h-11 w-full items-center gap-2 px-3 py-2.5 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
              aria-expanded={!fechado}
            >
              {g.icone}
              <span className="flex-1 text-left">{g.grupo}</span>
              <ChevronDown className={cn("h-4 w-4 transition-transform", fechado && "-rotate-90")} />
            </button>
            {!fechado && (
              <ul className="space-y-0.5">
                {g.itens.map(([to, rotulo, fim]) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={fim}
                      className={({ isActive }) =>
                        cn("flex min-h-11 items-center rounded-lg py-3 pl-9 pr-3", isActive ? "bg-secondary font-semibold text-primary" : "text-foreground hover:bg-secondary/70")
                      }
                    >
                      {rotulo}
                    </NavLink>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-secondary/40">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background px-2 sm:px-4">
        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-md hover:bg-secondary lg:hidden"
          onClick={() => setAberto((a) => !a)}
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          aria-expanded={aberto}
        >
          {aberto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <Link to="/admin" className="flex min-h-11 items-center gap-2">
          <img src={logoSba} alt="SBA Negócios" className="h-7 w-auto" />
          <span className="hidden text-sm font-semibold text-primary-dark sm:inline">· Painel</span>
        </Link>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden max-w-[16rem] truncate text-[13px] text-muted-foreground md:inline">{email}</span>
          <button type="button" onClick={onSair} className="inline-flex h-11 items-center gap-1.5 rounded-md border border-border px-3 text-sm hover:bg-secondary">
            <LogOut className="h-4 w-4" /> Sair
          </button>
        </div>
      </header>
      <div className="flex">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r border-border bg-background p-4 lg:block">{menu}</aside>
        {aberto && (
          <div className="fixed inset-0 top-14 z-40 lg:hidden">
            <button type="button" aria-label="Fechar menu" className="absolute inset-0 bg-black/30" onClick={() => setAberto(false)} />
            <aside className="relative h-full w-72 max-w-[85vw] overflow-y-auto border-r border-border bg-background p-4 pb-24">{menu}</aside>
          </div>
        )}
        <main className="min-w-0 flex-1 px-4 pb-28 pt-5 md:px-8 md:py-8 lg:px-10 lg:pb-10">{children}</main>
      </div>
      <BarraDeBaixo />
    </div>
  );
}

// ── a área ───────────────────────────────────────────────────────────────────
type Acesso = { estado: "conferindo" } | { estado: "ok"; nome?: string } | { estado: "negado"; motivo: string };

export default function AdminApp() {
  useNoindex();
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined);
  const [acesso, setAcesso] = useState<Acesso>({ estado: "conferindo" });
  const [erroLink, setErroLink] = useState<string | null>(null);

  useEffect(() => {
    // link vencido ou já usado volta com o erro no endereço
    const h = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const q = new URLSearchParams(window.location.search);
    const desc = h.get("error_description") ?? q.get("error_description");
    if (desc) {
      setErroLink(/expired|invalid/i.test(desc) ? "O link de entrada venceu ou já foi usado. Peça outro." : "O link de entrada não funcionou. Peça outro.");
      window.history.replaceState(null, "", window.location.pathname);
    }
    sbaDados.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data: sub } = sbaDados.auth.onAuthStateChange((_ev, s) => setSessao(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const email = sessao?.user?.email ?? "";
  useEffect(() => {
    if (!sessao) return;
    setAcesso({ estado: "conferindo" });
    chamar<{ nome?: string }>("admin_eu")
      .then((eu) => setAcesso({ estado: "ok", nome: eu?.nome ?? undefined }))
      .catch((e) => setAcesso({ estado: "negado", motivo: mensagemDeErro(e) }));
  }, [sessao?.user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const sair = async () => {
    limparMemoria();
    await sbaDados.auth.signOut();
    setSessao(null);
  };

  if (sessao === undefined || (sessao && acesso.estado === "conferindo")) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-secondary" aria-label="Carregando">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!sessao) {
    return (
      <>
        {erroLink && (
          <div role="alert" className="fixed inset-x-0 top-0 z-40 bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
            {erroLink}
          </div>
        )}
        <Entrar />
      </>
    );
  }

  if (acesso.estado === "negado") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-secondary px-4">
        <div className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6 text-center shadow-sm">
          <img src={logoSba} alt="SBA Negócios" className="mx-auto h-10 w-auto" />
          <p className="font-semibold text-primary-dark">Este e-mail não tem acesso ao painel</p>
          <p className="text-sm">{acesso.motivo}</p>
          <p className="text-[13px] text-muted-foreground">Você entrou como {email}.</p>
          <button type="button" onClick={sair} className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border px-4 py-2 text-sm hover:bg-secondary">
            <LogOut className="h-4 w-4" /> Sair
          </button>
        </div>
      </div>
    );
  }

  return (
    <RegistrarProvider>
      <Moldura email={email} onSair={sair}>
        <Routes>
          <Route index element={<Hoje nome={acesso.estado === "ok" ? acesso.nome : undefined} />} />
          <Route path="cidade/:chave" element={<Cidade />} />
          {/* Vendas (CRM) — único para todos os produtos */}
          <Route path="crm" element={<ProximosPassos />} />
          <Route path="crm/funil" element={<Funil />} />
          <Route path="crm/cidades" element={<CrmCidades />} />
          <Route path="crm/parceiros" element={<Parceiros />} />
          <Route path="crm/parceiros/:slug" element={<ParceiroDetalhe />} />
          <Route path="crm/contatos" element={<LinhaDoTempo />} />
          {/* Tema 1130 */}
          <Route path="tema-1130" element={<VisaoTema1130 />} />
          <Route path="tema-1130/cidades" element={<Cidades />} />
          <Route path="tema-1130/estudos" element={<Estudos />} />
          <Route path="tema-1130/concorrentes" element={<Concorrentes />} />
          <Route path="tema-1130/decisores" element={<Decisores />} />
          {/* Resíduos & Energia */}
          <Route path="residuos" element={<VisaoResiduos />} />
          <Route path="residuos/consorcios" element={<Consorcios />} />
          <Route path="residuos/municipios" element={<Municipios />} />
          <Route path="residuos/parceiros" element={<ParceirosResiduos />} />
          <Route path="residuos/parceiros/:slug" element={<ParceiroResiduos />} />
          <Route path="residuos/homebiogas" element={<HomeBiogas />} />
          {/* Estabilizador de Solo */}
          <Route path="estabilizador" element={<Estabilizador />} />
          {/* endereços antigos, para quem guardou o link */}
          <Route path="tema-1130/parceiros" element={<Navigate to="/admin/crm/parceiros" replace />} />
          <Route path="tema-1130/parceiros/:slug" element={<ParaParceiro />} />
          <Route path="tema-1130/controle" element={<Navigate to="/admin/tema-1130/cidades" replace />} />
          <Route path="tema-1130/funil" element={<Navigate to="/admin/crm/funil" replace />} />
          <Route path="residuos/consorcio-municipios" element={<Navigate to="/admin/residuos/municipios" replace />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </Moldura>
    </RegistrarProvider>
  );
}

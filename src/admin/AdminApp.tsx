// ============================================================================
// /admin — Área administrativa da SBA (fase 1: só leitura).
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
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { BarChart3, ChevronDown, FileStack, Leaf, LogOut, Menu, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { sbaDados, ADMIN_REDIRECT } from "@/lib/sbaDados";
import logoSba from "@/assets/logo-sba-horizontal.png";
import { chamar, limparMemoria, mensagemDeErro } from "./dados";
import {
  Concorrentes,
  ConsorcioMunicipios,
  Consorcios,
  Controle,
  Crm,
  Decisores,
  Estudos,
  Funil,
  Inicio,
} from "./paginas";

// ── o menu: produto → submenus ───────────────────────────────────────────────
const MENU: { produto: string; icone: ReactNode; itens: [string, string][] }[] = [
  {
    produto: "Tema 1130",
    icone: <FileStack className="h-4 w-4" />,
    itens: [
      ["/admin/tema-1130/estudos", "Estudos"],
      ["/admin/tema-1130/controle", "Controle por cidade"],
      ["/admin/tema-1130/concorrentes", "Concorrentes e contratos"],
      ["/admin/tema-1130/decisores", "Quem decide nas 30 maiores"],
      ["/admin/tema-1130/funil", "Funil"],
    ],
  },
  {
    produto: "Resíduos & Energia",
    icone: <Leaf className="h-4 w-4" />,
    itens: [
      ["/admin/residuos/consorcios", "Consórcios"],
      ["/admin/residuos/consorcio-municipios", "Consórcio × municípios"],
    ],
  },
  {
    produto: "CRM",
    icone: <Users className="h-4 w-4" />,
    itens: [["/admin/crm", "CRM (fase 2)"]],
  },
];

function useNoindex() {
  useEffect(() => {
    const anterior = document.title;
    document.title = "Área administrativa — SBA Negócios";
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
          : `Não foi possível enviar o link: ${error.message}`,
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
        <h1 className="mt-6 text-center text-xl font-bold text-primary-dark">Área administrativa</h1>
        {estado === "enviado" ? (
          <div className="mt-4 space-y-3 text-center text-sm">
            <p>
              Se este e-mail estiver autorizado, o link de entrada chega em instantes em <strong>{email}</strong>.
            </p>
            <p className="text-muted-foreground">Abra o e-mail neste mesmo aparelho e clique no link.</p>
            <button type="button" onClick={() => setEstado("livre")} className="text-primary underline">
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
            <p className="text-center text-xs text-muted-foreground">Sem senha: você entra pelo link enviado ao e-mail.</p>
          </form>
        )}
      </div>
    </div>
  );
}

// ── moldura com menu lateral ─────────────────────────────────────────────────
function Moldura({ email, onSair, children }: { email: string; onSair: () => void; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const [fechados, setFechados] = useState<Record<string, boolean>>({});
  const { pathname } = useLocation();
  useEffect(() => setAberto(false), [pathname]);

  const menu = (
    <nav className="space-y-4 text-sm" aria-label="Menu da área administrativa">
      <NavLink
        to="/admin"
        end
        className={({ isActive }) =>
          cn("flex items-center gap-2 rounded-md px-3 py-2 font-semibold", isActive ? "bg-primary text-primary-foreground" : "hover:bg-secondary")
        }
      >
        <BarChart3 className="h-4 w-4" /> Início
      </NavLink>
      {MENU.map((g) => {
        const fechado = fechados[g.produto];
        return (
          <div key={g.produto}>
            <button
              type="button"
              onClick={() => setFechados((f) => ({ ...f, [g.produto]: !f[g.produto] }))}
              className="flex w-full items-center gap-2 px-3 py-1 text-xs font-bold uppercase tracking-wide text-muted-foreground hover:text-foreground"
              aria-expanded={!fechado}
            >
              {g.icone}
              <span className="flex-1 text-left">{g.produto}</span>
              <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", fechado && "-rotate-90")} />
            </button>
            {!fechado && (
              <ul className="mt-1 space-y-0.5">
                {g.itens.map(([to, rotulo]) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      className={({ isActive }) =>
                        cn(
                          "block rounded-md py-1.5 pl-9 pr-3",
                          isActive ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-secondary",
                        )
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
    <div className="min-h-screen bg-muted/40">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background px-4">
        <button
          type="button"
          className="rounded-md p-2 hover:bg-secondary lg:hidden"
          onClick={() => setAberto((a) => !a)}
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          aria-expanded={aberto}
        >
          {aberto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <Link to="/admin" className="flex items-center gap-2">
          <img src={logoSba} alt="SBA Negócios" className="h-7 w-auto" />
          <span className="hidden text-sm font-semibold text-primary-dark sm:inline">· administração</span>
        </Link>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden max-w-[16rem] truncate text-xs text-muted-foreground md:inline">{email}</span>
          <button
            type="button"
            onClick={onSair}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-secondary"
          >
            <LogOut className="h-4 w-4" /> Sair
          </button>
        </div>
      </header>
      <div className="flex">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r border-border bg-background p-4 lg:block">
          {menu}
        </aside>
        {aberto && (
          <div className="fixed inset-0 top-14 z-20 lg:hidden">
            <button type="button" aria-label="Fechar menu" className="absolute inset-0 bg-black/30" onClick={() => setAberto(false)} />
            <aside className="relative h-full w-72 max-w-[85vw] overflow-y-auto border-r border-border bg-background p-4">{menu}</aside>
          </div>
        )}
        <main className="min-w-0 flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </div>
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
      setErroLink(/expired|invalid/i.test(desc) ? "O link de entrada venceu ou já foi usado. Peça outro." : desc);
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
          <p className="font-semibold text-primary-dark">Sem acesso</p>
          <p className="text-sm">{acesso.motivo}</p>
          <p className="text-xs text-muted-foreground">Você entrou como {email}.</p>
          <button type="button" onClick={sair} className="inline-flex items-center gap-1.5 rounded-md border border-border px-4 py-2 text-sm hover:bg-secondary">
            <LogOut className="h-4 w-4" /> Sair
          </button>
        </div>
      </div>
    );
  }

  return (
    <Moldura email={email} onSair={sair}>
      <Routes>
        <Route index element={<Inicio nome={acesso.estado === "ok" ? acesso.nome : undefined} />} />
        <Route path="tema-1130" element={<Navigate to="/admin/tema-1130/estudos" replace />} />
        <Route path="tema-1130/estudos" element={<Estudos />} />
        <Route path="tema-1130/controle" element={<Controle />} />
        <Route path="tema-1130/concorrentes" element={<Concorrentes />} />
        <Route path="tema-1130/decisores" element={<Decisores />} />
        <Route path="tema-1130/funil" element={<Funil />} />
        <Route path="residuos" element={<Navigate to="/admin/residuos/consorcios" replace />} />
        <Route path="residuos/consorcios" element={<Consorcios />} />
        <Route path="residuos/consorcio-municipios" element={<ConsorcioMunicipios />} />
        <Route path="crm" element={<Crm />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </Moldura>
  );
}

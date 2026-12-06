import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CalendarClock, Check, ExternalLink, Mail, MapPin, MessageCircle, Phone, Plus, Search, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Pagina, Tabela, type Coluna } from "./Tabela";
import {
  TEXTO_PREPARANDO,
  chamar,
  data,
  esquecerCrm,
  mensagemDeErro,
  numero,
  reais,
  reaisCurto,
  semAcento,
  texto,
  useDados,
  useVarios,
  type Linha,
} from "./dados";
import { ETAPAS, EM_NEGOCIACAO, Etiqueta, PERDIDA, etapaDaPlanilha, etapaDoCodigo } from "./rotulos";
import {
  ETAPAS_ATIVAS,
  PRODUTOS,
  diasAte,
  diasDesde,
  nomeProduto,
  quandoTexto,
  somarDias,
} from "./contas";
import { Bloco, caminhoCidade, corEtapa, s } from "./comum";

// ============================================================================
// O CRM ÚNICO (Vendas): um lugar só para anotar contato, etapa e próximo passo
// de qualquer produto. Lê e grava pelas funções do banco (migração
// 20261206000100 da unidade). Se elas ainda não existirem (antes da carga),
// cada tela diz «Esta parte do painel ainda está sendo preparada.» e o resto
// do painel segue funcionando.
// ============================================================================

export const CANAIS: { codigo: string; nome: string; icone: ReactNode }[] = [
  { codigo: "ligacao", nome: "Ligação", icone: <Phone className="h-5 w-5" /> },
  { codigo: "whatsapp", nome: "WhatsApp", icone: <MessageCircle className="h-5 w-5" /> },
  { codigo: "email", nome: "E-mail", icone: <Mail className="h-5 w-5" /> },
  { codigo: "reuniao", nome: "Reunião", icone: <Users className="h-5 w-5" /> },
  { codigo: "visita", nome: "Visita", icone: <MapPin className="h-5 w-5" /> },
];
const RESULTADOS = ["Avançou", "Sem resposta", "Objeção", "Perdeu"];
const nomeCanal = (c: unknown) => CANAIS.find((x) => x.codigo === c)?.nome ?? "";

/** Os alvos do CRM (todos os produtos). `ausente` = as funções ainda não existem no banco. */
export function useAlvos() {
  return useDados<Linha[]>("admin_crm_alvos", { p_produto: null });
}

export function Preparando({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-xl border border-dashed border-border bg-card p-5 text-[15px] text-muted-foreground", className)}>
      {TEXTO_PREPARANDO}
    </div>
  );
}

// ── registrar contato: uma folha que sobe de baixo, aberta de qualquer tela ──
type Abrir = (alvo?: Linha) => void;
const Contexto = createContext<Abrir>(() => {});
export const useRegistrar = () => useContext(Contexto);

export function RegistrarProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<{ aberto: boolean; alvo?: Linha }>({ aberto: false });
  const [aviso, setAviso] = useState<string | null>(null);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(t);
  }, [aviso]);
  return (
    <Contexto.Provider value={(alvo) => setEstado({ aberto: true, alvo })}>
      {children}
      {estado.aberto && (
        <FolhaRegistrar
          alvo={estado.alvo}
          aoFechar={() => setEstado({ aberto: false })}
          aoGravar={(nome) => {
            setEstado({ aberto: false });
            setAviso(`Contato com ${nome} registrado.`);
            esquecerCrm();
            window.dispatchEvent(new Event("crm-mudou"));
          }}
        />
      )}
      {aviso && (
        <div role="status" className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm rounded-xl bg-primary-dark px-4 py-3 text-center text-sm text-white shadow-lg lg:bottom-6">
          {aviso}
        </div>
      )}
    </Contexto.Provider>
  );
}

/** Recarrega a tela quando um contato é registrado em outra parte do painel. */
export function useAoMudarCrm(recarregar: () => void) {
  useEffect(() => {
    const f = () => recarregar();
    window.addEventListener("crm-mudou", f);
    return () => window.removeEventListener("crm-mudou", f);
  }, [recarregar]);
}

function Botao({ ativo, onClick, children, className }: { ativo?: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-medium",
        ativo ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-secondary",
        className,
      )}
    >
      {children}
    </button>
  );
}

function FolhaRegistrar({ alvo: inicial, aoFechar, aoGravar }: { alvo?: Linha; aoFechar: () => void; aoGravar: (nome: string) => void }) {
  const [alvo, setAlvo] = useState<Linha | undefined>(inicial);
  const [canal, setCanal] = useState<string | null>(null);
  const [comQuem, setComQuem] = useState("");
  const [oQue, setOQue] = useState("");
  const [resultado, setResultado] = useState<string | null>(null);
  const [novaEtapa, setNovaEtapa] = useState("");
  const [prox, setProx] = useState("");
  const [proxData, setProxData] = useState("");
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && aoFechar();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [aoFechar]);

  const gravar = async () => {
    if (!alvo) return;
    setErro(null);
    setGravando(true);
    try {
      await chamar("admin_registrar_contato", {
        p_alvo: Number(alvo.id),
        p_canal: canal,
        p_com_quem: comQuem || null,
        p_o_que: oQue || null,
        p_resultado: resultado,
        p_nova_etapa: novaEtapa || (resultado === "Perdeu" ? ETAPAS[8].codigo : null),
        p_prox_passo: prox || null,
        p_prox_data: proxData || null,
      });
      aoGravar(s(alvo, "nome"));
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setGravando(false);
    }
  };

  const pode = !!alvo && (!!oQue.trim() || !!resultado || !!novaEtapa);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Registrar contato">
      <button type="button" aria-label="Fechar" className="absolute inset-0 bg-black/40" onClick={aoFechar} />
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-background p-4 shadow-xl sm:rounded-2xl sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-primary-dark">Registrar contato</h2>
          <button type="button" onClick={aoFechar} className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-secondary" aria-label="Fechar">
            <X className="h-5 w-5" />
          </button>
        </div>
        {!alvo ? (
          <EscolherAlvo aoEscolher={setAlvo} />
        ) : (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2 rounded-xl bg-secondary px-3 py-2">
              <div className="min-w-0">
                <p className="font-semibold text-primary-dark">
                  {s(alvo, "nome")} <span className="font-normal text-muted-foreground">· {s(alvo, "uf")}</span>
                </p>
                <p className="text-[13px] text-muted-foreground">
                  {nomeProduto(alvo.produto)} · agora: {etapaDoCodigo(alvo.etapa).rotulo}
                </p>
              </div>
              {!inicial && (
                <button type="button" onClick={() => setAlvo(undefined)} className="min-h-11 text-sm text-primary">
                  trocar
                </button>
              )}
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-medium">Como foi?</legend>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {CANAIS.map((c) => (
                  <Botao key={c.codigo} ativo={canal === c.codigo} onClick={() => setCanal(canal === c.codigo ? null : c.codigo)} className="flex-col py-2 text-[13px]">
                    {c.icone}
                    {c.nome}
                  </Botao>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-sm font-medium">Resultado</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {RESULTADOS.map((r) => (
                  <Botao key={r} ativo={resultado === r} onClick={() => setResultado(resultado === r ? null : r)}>
                    {r}
                  </Botao>
                ))}
              </div>
            </fieldset>

            <label className="block text-sm">
              <span className="font-medium">O que aconteceu</span>
              <input value={oQue} onChange={(e) => setOQue(e.target.value)} placeholder="ex.: mandei a proposta ao secretário" className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3 text-[15px]" />
            </label>
            <label className="block text-sm">
              <span className="font-medium">Com quem</span> <span className="text-muted-foreground">(se quiser)</span>
              <input value={comQuem} onChange={(e) => setComQuem(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3 text-[15px]" />
            </label>
            <label className="block text-sm">
              <span className="font-medium">Nova etapa da venda</span>
              <select value={novaEtapa} onChange={(e) => setNovaEtapa(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-2 text-[15px]">
                <option value="">não mudou ({etapaDoCodigo(alvo.etapa).rotulo})</option>
                {ETAPAS.map((e) => (
                  <option key={e.codigo} value={e.codigo}>
                    {e.rotulo}
                  </option>
                ))}
              </select>
              {resultado === "Perdeu" && !novaEtapa && <span className="mt-1 block text-[13px] text-muted-foreground">«Perdeu» muda a etapa para Perdida.</span>}
            </label>

            <div className="rounded-xl border border-border p-3">
              <label className="block text-sm">
                <span className="font-medium">Próximo passo</span>
                <input value={prox} onChange={(e) => setProx(e.target.value)} placeholder="ex.: ligar para saber da resposta" className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3 text-[15px]" />
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {[
                  ["amanhã", 1],
                  ["em 1 semana", 7],
                  ["em 15 dias", 15],
                ].map(([r, d]) => (
                  <Botao key={r} ativo={proxData === somarDias(Number(d))} onClick={() => setProxData(somarDias(Number(d)))}>
                    {r}
                  </Botao>
                ))}
                <input type="date" value={proxData} onChange={(e) => setProxData(e.target.value)} aria-label="Escolher a data" className="h-11 rounded-xl border border-input bg-background px-2 text-sm" />
              </div>
              <p className="mt-2 text-[13px] text-muted-foreground">O passo anterior conta como feito. Deixe em branco se não houver próximo passo.</p>
            </div>

            {erro && (
              <p role="alert" className="text-sm text-red-700">
                {erro}
              </p>
            )}
            <button
              type="button"
              disabled={!pode || gravando}
              onClick={gravar}
              className="sticky bottom-0 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-base font-semibold text-primary-foreground hover:bg-primary-dark disabled:opacity-50"
            >
              <Check className="h-5 w-5" /> {gravando ? "Gravando…" : "Registrar"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function EscolherAlvo({ aoEscolher }: { aoEscolher: (a: Linha) => void }) {
  const { dados, ausente, carregando, erro } = useAlvos();
  const [busca, setBusca] = useState("");
  const lista = useMemo(() => {
    const t = semAcento(busca);
    return (dados ?? []).filter((a) => !t || semAcento(`${s(a, "nome")} ${s(a, "uf")} ${s(a, "parceiro")}`).includes(t)).slice(0, 30);
  }, [dados, busca]);
  if (ausente) return <Preparando />;
  if (erro) return <p className="text-sm text-red-700">{erro}</p>;
  return (
    <div className="space-y-3">
      <label className="relative block">
        <span className="mb-1 block text-sm font-medium">Com qual cidade?</span>
        <Search className="pointer-events-none absolute bottom-3.5 left-3 h-4 w-4 text-muted-foreground" />
        <input autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="nome da cidade ou do parceiro" className="h-11 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-[15px]" />
      </label>
      {carregando ? (
        <p className="text-sm text-muted-foreground">Buscando…</p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {lista.map((a) => (
            <li key={s(a, "id")}>
              <button type="button" onClick={() => aoEscolher(a)} className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-secondary">
                <span>
                  {s(a, "nome")} <span className="text-muted-foreground">· {s(a, "uf")}</span>
                </span>
                <span className="text-[13px] text-muted-foreground">{nomeProduto(a.produto)}</span>
              </button>
            </li>
          ))}
          {!lista.length && <li className="px-3 py-4 text-sm text-muted-foreground">Nenhuma cidade com esse nome no CRM.</li>}
        </ul>
      )}
    </div>
  );
}

// ── um próximo passo (cartão usado em «Hoje», «Próximos passos» e na cidade) ──
export function CartaoPasso({ a, valor, compacto }: { a: Linha; valor?: unknown; compacto?: boolean }) {
  const registrar = useRegistrar();
  const d = diasAte(a.prox_data);
  const vencido = d !== null && d < 0;
  const cidade =
    a.produto === "t1130" && a.chave_1130 ? (
      <Link to={caminhoCidade(s(a, "chave_1130"))} className="font-semibold text-primary-dark hover:underline">
        {s(a, "nome")}
      </Link>
    ) : (
      <Link to={`/admin/crm/contatos?alvo=${s(a, "id")}`} className="font-semibold text-primary-dark hover:underline">
        {s(a, "nome")}
      </Link>
    );
  return (
    <li className={cn("rounded-xl border bg-card p-3 shadow-sm sm:p-4", vencido ? "border-red-300" : "border-border")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px]">
            {cidade} <span className="text-muted-foreground">· {s(a, "uf")}</span>
          </p>
          <p className="text-[13px] text-muted-foreground">
            {nomeProduto(a.produto)}
            {a.parceiro ? ` · ${s(a, "parceiro")}` : ""}
            {valor !== undefined && valor !== null ? <span className="whitespace-nowrap"> · {reaisCurto(valor)}</span> : ""}
          </p>
        </div>
        <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-medium", vencido ? "bg-red-100 text-red-800" : d === 0 ? "bg-amber-100 text-amber-900" : "bg-secondary text-foreground")}>
          {a.prox_data ? quandoTexto(a.prox_data) : "sem data"}
        </span>
      </div>
      <p className="mt-2 text-[15px]">{texto(a.prox_passo) === "—" ? <span className="text-muted-foreground">Sem próximo passo anotado</span> : s(a, "prox_passo")}</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <Etiqueta r={etapaDoCodigo(a.etapa)} />
        {!compacto && (
          <button type="button" onClick={() => registrar(a)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-dark">
            <Plus className="h-4 w-4" /> Registrar contato
          </button>
        )}
      </div>
    </li>
  );
}

function FichasProduto({ produto, aoMudar }: { produto: string; aoMudar: (p: string) => void }) {
  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {[{ codigo: "", nome: "Todos" }, ...PRODUTOS].map((p) => (
        <Botao key={p.codigo} ativo={produto === p.codigo} onClick={() => aoMudar(p.codigo)} className="shrink-0 whitespace-nowrap">
          {p.nome}
        </Botao>
      ))}
    </div>
  );
}

function useProdutoNoEndereco(): [string, (p: string) => void] {
  const [params, setParams] = useSearchParams();
  const produto = params.get("produto") ?? "";
  return [
    produto,
    (p) => {
      const n = new URLSearchParams(params);
      if (p) n.set("produto", p);
      else n.delete("produto");
      setParams(n, { replace: true });
    },
  ];
}

const valoresPorChave = (controle?: Linha[]) => new Map((controle ?? []).map((c) => [s(c, "chave"), c.valor_conservador]));

// ── A · Próximos passos ──────────────────────────────────────────────────────
export function ProximosPassos() {
  const { dados, erro, ausente, carregando, recarregar, lidoEm } = useDados<Linha[]>("admin_proximos");
  const ctl = useVarios<{ admin_controle?: Linha[] }>(["admin_controle"]);
  const valores = useMemo(() => valoresPorChave(ctl.dados?.admin_controle), [ctl.dados]);
  const [produto, setProduto] = useProdutoNoEndereco();
  const [aba, setAba] = useState<"vencidos" | "hoje" | "semana" | "depois">("vencidos");
  useAoMudarCrm(recarregar);
  const registrar = useRegistrar();

  const grupos = useMemo(() => {
    const g = { vencidos: [] as Linha[], hoje: [] as Linha[], semana: [] as Linha[], depois: [] as Linha[] };
    for (const a of dados ?? []) {
      if (produto && a.produto !== produto) continue;
      const d = diasAte(a.prox_data);
      if (d === null) g.depois.push(a);
      else if (d < 0) g.vencidos.push(a);
      else if (d === 0) g.hoje.push(a);
      else if (d <= 7) g.semana.push(a);
      else g.depois.push(a);
    }
    return g;
  }, [dados, produto]);
  useEffect(() => {
    if (dados && !grupos.vencidos.length && grupos.hoje.length) setAba("hoje");
  }, [dados]); // eslint-disable-line react-hooks/exhaustive-deps

  const abas: [typeof aba, string][] = [
    ["vencidos", `Vencidos (${grupos.vencidos.length})`],
    ["hoje", `Hoje (${grupos.hoje.length})`],
    ["semana", `Próximos 7 dias (${grupos.semana.length})`],
    ["depois", `Mais tarde (${grupos.depois.length})`],
  ];
  const lista = grupos[aba];
  return (
    <Pagina
      sobretitulo="Vendas (CRM)"
      titulo="Próximos passos"
      descricao="O que está marcado para fazer, de todos os produtos. Os vencidos primeiro. Toque em «Registrar contato» quando fizer."
      carregando={carregando}
      erro={ausente ? null : erro}
      vazio={ausente}
      textoVazio={TEXTO_PREPARANDO}
      onRecarregar={recarregar}
      lidoEm={lidoEm}
      acoes={
        <button type="button" onClick={() => registrar()} className="hidden h-11 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary-dark sm:inline-flex">
          <Plus className="h-4 w-4" /> Registrar contato
        </button>
      }
    >
      <div className="space-y-4">
        <FichasProduto produto={produto} aoMudar={setProduto} />
        <div className="grid grid-cols-2 gap-2 sm:flex">
          {abas.map(([k, r]) => (
            <Botao key={k} ativo={aba === k} onClick={() => setAba(k)} className={cn(k === "vencidos" && grupos.vencidos.length && aba !== k && "border-red-300 text-red-800")}>
              {r}
            </Botao>
          ))}
        </div>
        {lista.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-card p-5 text-[15px] text-muted-foreground">
            {aba === "vencidos" ? "Nada vencido." : aba === "hoje" ? "Nada marcado para hoje." : "Nada marcado neste período."}
          </p>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {lista.map((a) => (
              <CartaoPasso key={s(a, "id")} a={a} valor={a.chave_1130 ? valores.get(s(a, "chave_1130")) : undefined} />
            ))}
          </ul>
        )}
      </div>
    </Pagina>
  );
}

// ── D · Funil por etapa (9 etapas), com filtro por produto ───────────────────
export function Funil() {
  const crm = useAlvos();
  const ctl = useVarios<{ admin_controle?: Linha[] }>(["admin_controle"]);
  const [produto, setProduto] = useProdutoNoEndereco();
  useAoMudarCrm(crm.recarregar);
  const controle = useMemo(() => ctl.dados?.admin_controle ?? [], [ctl.dados]);
  const valores = useMemo(() => valoresPorChave(controle), [controle]);

  // com o CRM: os alvos; sem ele (antes da carga): as cidades da sua planilha, com a etapa da planilha
  const itens = useMemo(() => {
    if (crm.dados)
      return crm.dados
        .filter((a) => !produto || a.produto === produto)
        .map((a) => ({ etapa: etapaDoCodigo(a.etapa).rotulo, valor: a.chave_1130 ? Number(valores.get(s(a, "chave_1130"))) || 0 : 0, desde: a.etapa_desde }));
    if (produto && produto !== "t1130") return [];
    return controle.filter((l) => l.no_cadastro !== false).map((l) => ({ etapa: etapaDaPlanilha(l).rotulo, valor: Number(l.valor_conservador) || 0, desde: null }));
  }, [crm.dados, controle, produto, valores]);

  const porEtapa = (e: string) => itens.filter((i) => i.etapa === e);
  const maior = Math.max(1, ...ETAPAS.map((e) => porEtapa(e.rotulo).length));
  const linha = (rotulo: string, barra: string) => {
    const l = porEtapa(rotulo);
    const v = l.reduce((a, x) => a + x.valor, 0);
    const paradas = l.filter((x) => (diasDesde(x.desde) ?? 0) > 21).length;
    const q = new URLSearchParams({ etapa: rotulo, ...(produto ? { produto } : {}) });
    return (
      <li key={rotulo}>
        <Link to={`/admin/crm/cidades?${q}`} className="-mx-2 block min-h-11 rounded-lg px-2 py-2 hover:bg-secondary/70">
          <div className="flex items-baseline justify-between gap-3 text-[15px]">
            <span className="font-medium">{rotulo}</span>
            <span className="whitespace-nowrap tabular-nums text-muted-foreground">
              <strong className="text-foreground">{numero(l.length)}</strong> · {reaisCurto(v)}
            </span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted">
            <div className={cn("h-full rounded-full", barra)} style={{ width: `${Math.max(l.length ? 2 : 0, (l.length / maior) * 100)}%` }} />
          </div>
          {paradas > 0 && <p className="mt-1 text-[13px] text-amber-800">{numero(paradas)} parada(s) há mais de 21 dias nesta etapa</p>}
        </Link>
      </li>
    );
  };
  const semCrm = !crm.dados && crm.ausente;
  return (
    <Pagina
      sobretitulo="Vendas (CRM)"
      titulo="Funil da venda"
      descricao="Quantas cidades há em cada uma das 9 etapas e quanto valem (valor mínimo do Tema 1130). Toque numa etapa para ver as cidades."
      carregando={(crm.carregando && !crm.ausente) || ctl.carregando}
      erro={ctl.erro || (crm.ausente ? null : crm.erro)}
      onRecarregar={() => {
        crm.recarregar();
        ctl.recarregar();
      }}
      lidoEm={crm.lidoEm ?? ctl.lidoEm}
    >
      <div className="space-y-4">
        {semCrm && (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
            {TEXTO_PREPARANDO} Até lá, as etapas abaixo são as da sua planilha (Cadastro), só do Tema 1130.
          </p>
        )}
        <FichasProduto produto={produto} aoMudar={setProduto} />
        <Bloco titulo="Funil ativo" subtitulo={`${numero(itens.filter((i) => i.etapa !== PERDIDA).length)} cidades · do mais longe ao mais perto do contrato`}>
          {itens.length === 0 ? (
            <p className="text-[15px] text-muted-foreground">Nenhuma cidade deste produto no CRM ainda.</p>
          ) : (
            <ul className="space-y-1">{ETAPAS_ATIVAS.map((e) => linha(e.rotulo, e.barra))}</ul>
          )}
        </Bloco>
        <Bloco titulo="Fora do funil">
          <ul className="space-y-1">
            {linha(PERDIDA, ETAPAS[8].barra)}
            {porEtapa("Etapa não anotada").length > 0 && linha("Etapa não anotada", corEtapa("Etapa não anotada"))}
          </ul>
        </Bloco>
        <p className="text-[13px] text-muted-foreground">
          «Em negociação» = só os retornos ({EM_NEGOCIACAO.join(", ")}). Soma dos valores mínimos medidos — não é receita nem previsão.
        </p>
      </div>
    </Pagina>
  );
}

// ── Cidades do CRM (todos os produtos) ───────────────────────────────────────
export function CrmCidades() {
  const crm = useAlvos();
  const ctl = useVarios<{ admin_controle?: Linha[] }>(["admin_controle"]);
  const navegar = useNavigate();
  const [params] = useSearchParams();
  const iniciais = useMemo(() => Object.fromEntries([...params.entries()]), [params]);
  useAoMudarCrm(crm.recarregar);
  const controle = useMemo(() => ctl.dados?.admin_controle ?? [], [ctl.dados]);
  const porChave = useMemo(() => new Map(controle.map((c) => [s(c, "chave"), c])), [controle]);
  const linhas = useMemo<Linha[]>(() => {
    if (crm.dados)
      return crm.dados.map((a) => {
        const c = a.chave_1130 ? porChave.get(s(a, "chave_1130")) : undefined;
        return { ...a, valor_conservador: c?.valor_conservador ?? null, pode_enviar: c?.pode_enviar ?? null };
      });
    // antes do CRM: as cidades da sua planilha, como alvos do Tema 1130
    return controle
      .filter((l) => l.no_cadastro !== false)
      .map((l) => ({ ...l, id: s(l, "chave"), produto: "t1130", chave_1130: l.chave, etapa: etapaDaPlanilha(l).rotulo }));
  }, [crm.dados, controle, porChave]);

  const colunas: Coluna[] = [
    {
      chave: "nome",
      titulo: "Cidade",
      render: (l) => (
        <span className="font-medium text-primary-dark">
          {s(l, "nome")} <span className="font-normal text-muted-foreground">· {s(l, "uf")}</span>
        </span>
      ),
      csv: (l) => s(l, "nome"),
    },
    { chave: "produto", titulo: "Produto", celular: "texto", render: (l) => nomeProduto(l.produto), csv: (l) => nomeProduto(l.produto) },
    { chave: "parceiro", titulo: "Parceiro", celular: "texto", render: (l) => texto(l.parceiro) },
    { chave: "etapa", titulo: "Etapa da venda", celular: "etiqueta", render: (l) => <Etiqueta r={etapaDoCodigo(l.etapa)} />, csv: (l) => etapaDoCodigo(l.etapa).rotulo },
    { chave: "prox_passo", titulo: "Próximo passo", larga: true, render: (l) => texto(l.prox_passo) },
    { chave: "prox_data", titulo: "Quando", render: (l) => (l.prox_data ? quandoTexto(l.prox_data) : "—"), ordenarPor: (l) => diasAte(l.prox_data) },
    { chave: "ultimo_contato", titulo: "Último contato", render: (l) => (l.ultimo_contato ? `há ${diasDesde(l.ultimo_contato)} dias` : "nenhum"), ordenarPor: (l) => diasDesde(l.ultimo_contato) },
    { chave: "valor_conservador", titulo: "Valor mínimo", direita: true, celular: "valor", render: (l) => reais(l.valor_conservador), ordenarPor: (l) => (l.valor_conservador == null ? null : Number(l.valor_conservador)), soma: "reais" },
    { chave: "responsavel", titulo: "Responsável na SBA", oculta: true, render: (l) => texto(l.responsavel) },
    { chave: "etapa_desde", titulo: "Nesta etapa desde", oculta: true, render: (l) => data(l.etapa_desde) },
  ];
  return (
    <Pagina
      sobretitulo="Vendas (CRM)"
      titulo="Cidades no CRM"
      descricao="Todas as cidades em venda, de todos os produtos, com a etapa e o próximo passo. Toque numa cidade para ver tudo dela."
      carregando={(crm.carregando && !crm.ausente) || ctl.carregando}
      erro={ctl.erro || (crm.ausente ? null : crm.erro)}
      onRecarregar={() => {
        crm.recarregar();
        ctl.recarregar();
      }}
      lidoEm={crm.lidoEm ?? ctl.lidoEm}
    >
      <div className="space-y-4">
        {!crm.dados && crm.ausente && (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
            {TEXTO_PREPARANDO} Até lá, a lista abaixo mostra as cidades da sua planilha (Cadastro), com a etapa da planilha.
          </p>
        )}
        <Tabela
          linhas={linhas}
          colunas={colunas}
          buscaEm={["nome", "uf", "parceiro", "prox_passo", "responsavel"]}
          filtros={[
            { chave: "produto", titulo: "Produto", valor: (l) => s(l, "produto"), ordem: PRODUTOS.map((p) => p.codigo) },
            { chave: "etapa", titulo: "Etapa da venda", valor: (l) => etapaDoCodigo(l.etapa).rotulo, ordem: ETAPAS.map((e) => e.rotulo) },
            { chave: "parceiro", titulo: "Parceiro", valor: (l) => s(l, "parceiro") || "sem parceiro" },
            { chave: "uf", titulo: "Estado" },
          ]}
          filtrosIniciais={iniciais}
          chaveDaLinha={(l) => `${s(l, "produto")}-${s(l, "id")}`}
          aoClicar={(l) => navegar(l.produto === "t1130" && l.chave_1130 ? caminhoCidade(s(l, "chave_1130")) : `/admin/crm/contatos?alvo=${s(l, "id")}`)}
          nomeCsv="vendas-cidades"
          unidade={["cidade", "cidades"]}
          ordemInicial={{ chave: "valor_conservador", asc: false }}
        />
      </div>
    </Pagina>
  );
}

// ── C · Linha do tempo (lista reaproveitada na página da cidade) ─────────────
export function ListaDoTempo({ contatos, historicoPlanilha }: { contatos: Linha[]; historicoPlanilha?: string }) {
  const daPlanilha = (historicoPlanilha ?? "")
    .split(/\n+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      const m = x.match(/^\[(\d{2}\/\d{2}\/\d{4})(?:\s+(\d{2}:\d{2}))?\]\s*(.*)$/);
      return m ? { quando: m[1], o_que: m[3] } : { quando: "", o_que: x };
    });
  const [limite, setLimite] = useState(30);
  if (!contatos.length && !daPlanilha.length) return <p className="text-[15px] text-muted-foreground">Nenhum contato registrado ainda.</p>;
  const faltam = contatos.length - limite;
  return (
    <div className="space-y-3">
    <ol className="relative space-y-4 border-l-2 border-border pl-5">
      {contatos.slice(0, limite).map((c) => {
        const planilha = c.origem === "importado-da-planilha";
        return (
          <li key={s(c, "id")} className="relative">
            <span className={cn("absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-card", planilha ? "bg-slate-300" : "bg-gold")} />
            <p className="text-[13px] text-muted-foreground">
              {new Date(String(c.quando)).toLocaleDateString("pt-BR")}
              {nomeCanal(c.canal) ? ` · ${nomeCanal(c.canal)}` : ""}
              {c.com_quem ? ` · com ${s(c, "com_quem")}` : ""}
              {c.produto && c.produto !== "t1130" ? ` · ${nomeProduto(c.produto)}` : ""}
            </p>
            {c.nome !== undefined && c.mostrarCidade ? <p className="text-sm font-medium">{s(c, "nome")} · {s(c, "uf")}</p> : null}
            <p className={cn("text-[15px]", planilha && "text-muted-foreground")}>{texto(c.o_que) === "—" ? texto(c.resultado) : s(c, "o_que")}</p>
            <div className="mt-1 flex flex-wrap gap-1.5 text-[13px]">
              {c.resultado && c.o_que ? <span className="rounded-full bg-secondary px-2 py-0.5">{s(c, "resultado")}</span> : null}
              {c.nova_etapa ? <Etiqueta r={etapaDoCodigo(c.nova_etapa)} /> : null}
              {c.prox_passo ? (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <CalendarClock className="h-3.5 w-3.5" /> {s(c, "prox_passo")}
                  {c.prox_data ? ` (${data(c.prox_data)})` : ""}
                </span>
              ) : null}
            </div>
            {!planilha && c.registrado_por ? <p className="text-[13px] text-muted-foreground">por {s(c, "registrado_por")}</p> : null}
          </li>
        );
      })}
      {daPlanilha.map((i, k) => (
        <li key={`p${k}`} className="relative">
          <span className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full bg-slate-300 ring-4 ring-card" />
          <p className="text-[13px] text-muted-foreground">{i.quando ? `${i.quando} · ` : ""}da sua planilha</p>
          <p className="text-[15px] text-muted-foreground">{i.o_que}</p>
        </li>
      ))}
    </ol>
    {faltam > 0 && (
      <button type="button" onClick={() => setLimite((x) => x + 30)} className="min-h-11 w-full rounded-xl border border-border bg-card px-4 text-sm font-medium text-primary hover:bg-secondary">
        Mostrar mais {Math.min(30, faltam)} (faltam {numero(faltam)})
      </button>
    )}
    </div>
  );
}

export function LinhaDoTempo() {
  const [params] = useSearchParams();
  const alvoId = params.get("alvo");
  const args = useMemo(() => ({ p_alvo: alvoId ? Number(alvoId) : null, p_chave: null, p_limite: 300 }), [alvoId]);
  const { dados, erro, ausente, carregando, recarregar, lidoEm } = useDados<Linha[]>("admin_linha_do_tempo", args);
  const alvos = useAlvos();
  useAoMudarCrm(recarregar);
  const registrar = useRegistrar();
  const alvo = alvoId ? (alvos.dados ?? []).find((a) => s(a, "id") === alvoId) : undefined;
  const lista = useMemo(() => (dados ?? []).map((c) => ({ ...c, mostrarCidade: !alvoId })), [dados, alvoId]);
  return (
    <Pagina
      sobretitulo={
        alvoId ? (
          <Link to="/admin/crm/contatos" className="hover:underline">
            ← Vendas (CRM) · Linha do tempo
          </Link>
        ) : (
          "Vendas (CRM)"
        )
      }
      titulo={alvo ? `${s(alvo, "nome")} · ${s(alvo, "uf")}` : "Linha do tempo"}
      descricao={alvo ? `${nomeProduto(alvo.produto)} · ${etapaDoCodigo(alvo.etapa).rotulo}${alvo.parceiro ? ` · ${s(alvo, "parceiro")}` : ""}` : "Os contatos registrados, de todos os produtos, do mais novo para o mais antigo."}
      carregando={carregando}
      erro={ausente ? null : erro}
      vazio={ausente}
      textoVazio={TEXTO_PREPARANDO}
      onRecarregar={recarregar}
      lidoEm={lidoEm}
      acoes={
        alvo ? (
          <button type="button" onClick={() => registrar(alvo)} className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary-dark">
            <Plus className="h-4 w-4" /> Registrar contato
          </button>
        ) : undefined
      }
    >
      <Bloco titulo={alvo ? "Contatos" : `Últimos ${numero(lista.length)} contatos`}>
        <ListaDoTempo contatos={lista} />
      </Bloco>
    </Pagina>
  );
}

// ── produtos novos (HomeBiogás, Estabilizador): a lista de alvos e «adicionar» ─
export function AlvosDoProduto({ produto, textoVazio }: { produto: string; textoVazio: string }) {
  const { dados, ausente, carregando, erro, recarregar } = useDados<Linha[]>("admin_crm_alvos", { p_produto: produto });
  useAoMudarCrm(recarregar);
  const [abrir, setAbrir] = useState(false);
  if (carregando) return <p className="text-sm text-muted-foreground">Buscando…</p>;
  if (ausente) return <Preparando />;
  if (erro) return <p className="text-sm text-red-700">{erro}</p>;
  const lista = dados ?? [];
  return (
    <div className="space-y-3">
      {lista.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-card p-5 text-[15px] text-muted-foreground">{textoVazio}</p>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {lista.map((a) => (
            <CartaoPasso key={s(a, "id")} a={a} />
          ))}
        </ul>
      )}
      {abrir ? (
        <NovoAlvo produto={produto} aoFechar={() => setAbrir(false)} aoCriar={() => { setAbrir(false); esquecerCrm(); recarregar(); }} />
      ) : (
        <button type="button" onClick={() => setAbrir(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-4 text-sm font-medium text-primary hover:bg-secondary">
          <Plus className="h-4 w-4" /> Adicionar prefeitura
        </button>
      )}
    </div>
  );
}

function NovoAlvo({ produto, aoFechar, aoCriar }: { produto: string; aoFechar: () => void; aoCriar: () => void }) {
  const [nome, setNome] = useState("");
  const [uf, setUf] = useState("");
  const [parceiro, setParceiro] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [gravando, setGravando] = useState(false);
  const criar = async () => {
    setErro(null);
    setGravando(true);
    try {
      await chamar("admin_criar_alvo", { p_produto: produto, p_nome: nome, p_uf: uf, p_parceiro: parceiro || null });
      aoCriar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setGravando(false);
    }
  };
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_6rem]">
        <label className="block text-sm">
          <span className="font-medium">Prefeitura (cidade)</span>
          <input value={nome} onChange={(e) => setNome(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3 text-[15px]" />
        </label>
        <label className="block text-sm">
          <span className="font-medium">Estado</span>
          <input value={uf} maxLength={2} onChange={(e) => setUf(e.target.value.toUpperCase())} placeholder="SP" className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3 text-[15px] uppercase" />
        </label>
      </div>
      <label className="block text-sm">
        <span className="font-medium">Parceiro</span> <span className="text-muted-foreground">(se houver)</span>
        <input value={parceiro} onChange={(e) => setParceiro(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3 text-[15px]" />
      </label>
      {erro && <p className="text-sm text-red-700">{erro}</p>}
      <div className="flex gap-2">
        <button type="button" disabled={!nome.trim() || gravando} onClick={criar} className="min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">
          {gravando ? "Gravando…" : "Adicionar"}
        </button>
        <button type="button" onClick={aoFechar} className="min-h-11 rounded-xl px-4 text-sm text-primary">
          cancelar
        </button>
      </div>
    </div>
  );
}

export function Estabilizador() {
  return (
    <Pagina
      sobretitulo="Estabilizador de Solo"
      titulo="Estabilizador de Solo"
      descricao="Tratamento químico do próprio terreno (ConAid CBR Plus) que deixa estradas de terra firmes o ano todo: menos lama, menos poeira e menos manutenção."
    >
      <div className="space-y-5">
        <a href="/estabilizador-de-solo" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium text-primary hover:underline">
          Ver a página do produto no site <ExternalLink className="h-4 w-4" />
        </a>
        <Bloco titulo="Prefeituras e contatos" subtitulo="Produto novo: ainda não há prefeituras em venda.">
          <AlvosDoProduto produto="estabilizador" textoVazio="Ainda não há nada do Estabilizador de Solo aqui. Quando começarmos, as prefeituras e contatos aparecem nesta tela." />
        </Bloco>
      </div>
    </Pagina>
  );
}

export function HomeBiogas() {
  return (
    <Pagina sobretitulo="Resíduos & Energia" titulo="HomeBiogás" descricao="As prefeituras e contatos de HomeBiogás, no mesmo CRM dos outros produtos.">
      <AlvosDoProduto produto="homebiogas" textoVazio="Ainda não há nada de HomeBiogás aqui. Quando começarmos, as prefeituras e contatos aparecem nesta aba." />
    </Pagina>
  );
}

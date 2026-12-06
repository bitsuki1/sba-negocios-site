import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Columns3, Download, RefreshCw, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { baixarCsv, numero, reais, semAcento, texto, type Linha } from "./dados";

// ============================================================================
// Tabela da área administrativa: busca, filtros (listas suspensas), ordenar
// clicando no título, seletor de colunas (mostrar/esconder), totais no rodapé,
// exportar em CSV o que está na tela e linha que abre a página da cidade (ou
// um detalhe embaixo). No celular a tabela rola de lado dentro da caixa.
// ============================================================================

export interface Coluna {
  chave: string;
  titulo: string;
  render?: (l: Linha) => ReactNode;
  /** valor usado para ordenar (padrão: o próprio campo) */
  ordenarPor?: (l: Linha) => string | number | null;
  /** texto que vai para o CSV (padrão: o campo como texto) */
  csv?: (l: Linha) => string;
  direita?: boolean;
  larga?: boolean;
  /** começa escondida (o seletor «Colunas» mostra) */
  oculta?: boolean;
  /** soma no rodapé: em reais, em número, ou uma conta própria */
  soma?: "reais" | "numero" | ((visiveis: Linha[]) => ReactNode);
}

export interface Filtro {
  chave: string;
  titulo: string;
  /** valor da linha para o filtro (padrão: o próprio campo) */
  valor?: (l: Linha) => string;
  /** ordem fixa das opções (as que não estiverem aqui vão no fim) */
  ordem?: string[];
}

interface Props {
  linhas: Linha[];
  colunas: Coluna[];
  /** campos em que a busca procura (padrão: todas as colunas) */
  buscaEm?: string[];
  filtros?: Filtro[];
  /** filtros já escolhidos ao abrir (ex.: vindos do clique num número da visão geral) */
  filtrosIniciais?: Record<string, string>;
  detalhe?: (l: Linha) => ReactNode;
  /** clicar na linha leva a outra página (a da cidade, a do parceiro) */
  aoClicar?: (l: Linha) => void;
  chaveDaLinha: (l: Linha, i: number) => string;
  /** nome do arquivo CSV (sem extensão) */
  nomeCsv: string;
  /** como chamar cada linha no rodapé («cidades», «contratos») */
  unidade?: [string, string];
  /** ordem ao abrir */
  ordemInicial?: { chave: string; asc: boolean };
}

const PASSO = 50;

function valorFiltro(f: Filtro, l: Linha): string {
  if (f.valor) return f.valor(l);
  const v = l[f.chave];
  if (v === null || v === undefined || v === "") return "(vazio)";
  if (typeof v === "boolean") return v ? "sim" : "não";
  return String(v);
}

function textoDaCelula(c: Coluna, l: Linha): string {
  if (c.csv) return c.csv(l);
  const v = l[c.chave];
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return String(v).replace(".", ",");
  return texto(v) === "—" ? "" : texto(v);
}

export function Tabela({
  linhas,
  colunas,
  buscaEm,
  filtros = [],
  filtrosIniciais,
  detalhe,
  aoClicar,
  chaveDaLinha,
  nomeCsv,
  unidade = ["linha", "linhas"],
  ordemInicial,
}: Props) {
  // «busca» no endereço preenche a caixa de procurar; o resto são os filtros
  const separar = (f?: Record<string, string>) => {
    const { busca: b = "", ...resto } = f ?? {};
    return { b, resto };
  };
  const [busca, setBusca] = useState(separar(filtrosIniciais).b);
  const [escolhas, setEscolhas] = useState<Record<string, string>>(separar(filtrosIniciais).resto);
  const [ordem, setOrdem] = useState<{ chave: string; asc: boolean } | null>(ordemInicial ?? null);
  const [aberta, setAberta] = useState<string | null>(null);
  const [limite, setLimite] = useState(PASSO);
  const [mostrar, setMostrar] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(colunas.map((c) => [c.chave, !c.oculta])),
  );
  const [seletor, setSeletor] = useState(false);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const caixaSeletor = useRef<HTMLDivElement>(null);

  // os filtros que chegam pelo endereço mudam quando se clica noutro número da visão geral
  const chaveIniciais = JSON.stringify(filtrosIniciais ?? {});
  useEffect(() => {
    const { b, resto } = separar(filtrosIniciais);
    setEscolhas(resto);
    setBusca(b);
    setLimite(PASSO);
  }, [chaveIniciais]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!seletor) return;
    const fora = (e: MouseEvent) => {
      if (caixaSeletor.current && !caixaSeletor.current.contains(e.target as Node)) setSeletor(false);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [seletor]);

  const visiveisCols = colunas.filter((c) => mostrar[c.chave]);

  const opcoes = useMemo(() => {
    const o: Record<string, string[]> = {};
    for (const f of filtros) {
      const vals = [...new Set(linhas.map((l) => valorFiltro(f, l)))];
      vals.sort((a, b) => {
        if (f.ordem) {
          const ia = f.ordem.indexOf(a);
          const ib = f.ordem.indexOf(b);
          if (ia !== ib) return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
        }
        return a.localeCompare(b, "pt-BR");
      });
      // um filtro vindo do endereço que não existe nestas linhas continua visível (para poder limpar)
      const e = escolhas[f.chave];
      if (e && !vals.includes(e)) vals.unshift(e);
      o[f.chave] = vals;
    }
    return o;
  }, [linhas, filtros, escolhas]);

  const visiveis = useMemo(() => {
    const termo = semAcento(busca);
    const campos = buscaEm ?? colunas.map((c) => c.chave);
    let r = linhas.filter((l) => {
      for (const f of filtros) {
        const e = escolhas[f.chave];
        if (e && valorFiltro(f, l) !== e) return false;
      }
      if (!termo) return true;
      return campos.some((c) => {
        const v = l[c];
        return v !== null && v !== undefined && semAcento(Array.isArray(v) ? v.join(" ") : String(v)).includes(termo);
      });
    });
    if (ordem) {
      const col = colunas.find((c) => c.chave === ordem.chave);
      const val = (l: Linha) => (col?.ordenarPor ? col.ordenarPor(l) : (l[ordem.chave] as string | number | null));
      r = [...r].sort((a, b) => {
        const x = val(a);
        const y = val(b);
        const vx = x === null || x === undefined || x === "" || (typeof x === "number" && !Number.isFinite(x));
        const vy = y === null || y === undefined || y === "" || (typeof y === "number" && !Number.isFinite(y));
        if (vx && vy) return 0;
        if (vx) return 1;
        if (vy) return -1;
        const cmp =
          typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "pt-BR");
        return ordem.asc ? cmp : -cmp;
      });
    }
    return r;
  }, [linhas, busca, escolhas, ordem, colunas, filtros, buscaEm]);

  const clicarTitulo = (c: Coluna) =>
    setOrdem((o) =>
      o?.chave === c.chave ? (o.asc === !c.direita ? { chave: c.chave, asc: !o.asc } : null) : { chave: c.chave, asc: !c.direita },
    );

  const temFiltro = !!busca || Object.values(escolhas).some(Boolean);
  const limpar = () => {
    setBusca("");
    setEscolhas({});
    setLimite(PASSO);
  };

  const exportar = () => {
    baixarCsv(
      `${nomeCsv}.csv`,
      visiveisCols.map((c) => c.titulo),
      visiveis.map((l) => visiveisCols.map((c) => textoDaCelula(c, l))),
    );
  };

  const nCols = visiveisCols.length + (detalhe ? 1 : 0);

  return (
    <div className="space-y-4">
      {/* barra de busca e filtros */}
      <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end">
          <label className="relative block flex-1 lg:min-w-[16rem] lg:max-w-sm">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Procurar</span>
            <Search className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setLimite(PASSO);
              }}
              placeholder="nome, parceiro, UF…"
              className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          {filtros.length > 0 && (
            <button
              type="button"
              onClick={() => setFiltrosAbertos((v) => !v)}
              aria-expanded={filtrosAbertos}
              className="inline-flex h-10 items-center justify-between rounded-lg border border-border px-3 text-sm sm:hidden"
            >
              <span>
                Filtros
                {Object.values(escolhas).filter(Boolean).length ? ` (${Object.values(escolhas).filter(Boolean).length} escolhido)` : ""}
              </span>
              <ChevronDown className={cn("h-4 w-4 transition-transform", filtrosAbertos && "rotate-180")} />
            </button>
          )}
          <div className={cn("grid-cols-2 gap-3 sm:flex sm:flex-wrap", filtrosAbertos ? "grid" : "hidden")}>
            {filtros.map((f) => (
              <label key={f.chave} className="block min-w-0 text-sm">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">{f.titulo}</span>
                <select
                  value={escolhas[f.chave] ?? ""}
                  onChange={(e) => {
                    setEscolhas((s) => ({ ...s, [f.chave]: e.target.value }));
                    setLimite(PASSO);
                  }}
                  className={cn(
                    "h-10 w-full rounded-lg border bg-background px-2 text-sm sm:w-auto sm:max-w-[13rem]",
                    escolhas[f.chave] ? "border-primary ring-1 ring-primary" : "border-input",
                  )}
                >
                  <option value="">todos</option>
                  {opcoes[f.chave]?.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            {temFiltro && (
              <button
                type="button"
                onClick={limpar}
                className="inline-flex h-10 items-center gap-1 rounded-lg px-3 text-sm text-primary hover:bg-secondary"
              >
                <X className="h-4 w-4" /> limpar filtros
              </button>
            )}
            <div className="relative" ref={caixaSeletor}>
              <button
                type="button"
                onClick={() => setSeletor((v) => !v)}
                aria-expanded={seletor}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-secondary"
              >
                <Columns3 className="h-4 w-4" /> Colunas
                <span className="text-xs text-muted-foreground">
                  {visiveisCols.length}/{colunas.length}
                </span>
              </button>
              {seletor && (
                <div className="absolute right-0 z-20 mt-2 max-h-[60vh] w-64 overflow-y-auto rounded-xl border border-border bg-card p-2 shadow-lg">
                  <p className="px-2 pb-1 pt-1 text-xs font-medium text-muted-foreground">Mostrar na tabela</p>
                  {colunas.map((c) => (
                    <label key={c.chave} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-secondary">
                      <input
                        type="checkbox"
                        checked={!!mostrar[c.chave]}
                        onChange={() => setMostrar((m) => ({ ...m, [c.chave]: !m[c.chave] }))}
                        className="h-4 w-4 accent-[hsl(var(--primary))]"
                      />
                      {c.titulo}
                    </label>
                  ))}
                  <div className="mt-1 flex justify-between border-t border-border px-2 pt-2 text-xs">
                    <button type="button" className="text-primary hover:underline" onClick={() => setMostrar(Object.fromEntries(colunas.map((c) => [c.chave, true])))}>
                      todas
                    </button>
                    <button type="button" className="text-primary hover:underline" onClick={() => setMostrar(Object.fromEntries(colunas.map((c) => [c.chave, !c.oculta])))}>
                      voltar ao padrão
                    </button>
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={exportar}
              disabled={!visiveis.length}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-sm hover:bg-secondary disabled:opacity-40"
              title="Baixa em CSV as linhas e colunas que estão na tela"
            >
              <Download className="h-4 w-4" /> Exportar CSV
            </button>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Mostrando <strong className="text-foreground">{numero(visiveis.length)}</strong> de {numero(linhas.length)}{" "}
          {linhas.length === 1 ? unidade[0] : unidade[1]}
          {temFiltro ? " (com filtro)" : ""}.
        </p>
      </div>

      {/* no celular: um cartão por linha, com as colunas visíveis como «rótulo: valor» */}
      <ul className="space-y-3 md:hidden">
        {visiveis.length === 0 && (
          <li className="rounded-xl border border-border bg-card px-4 py-10 text-center text-muted-foreground">
            {linhas.length ? "Nada com estes filtros. Tente limpar a busca." : "Ainda não há nada aqui."}
          </li>
        )}
        {visiveis.slice(0, limite).map((l, i) => {
          const k = chaveDaLinha(l, i);
          const [primeira, ...resto] = visiveisCols;
          const estaAberta = aberta === k;
          return (
            <li
              key={k}
              className={cn("rounded-xl border border-border bg-card p-4 shadow-sm", (aoClicar || detalhe) && "cursor-pointer active:bg-secondary/60")}
              onClick={aoClicar ? () => aoClicar(l) : detalhe ? () => setAberta(estaAberta ? null : k) : undefined}
            >
              {primeira && <div className="text-base">{primeira.render ? primeira.render(l) : texto(l[primeira.chave])}</div>}
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
                {resto.map((c) => (
                  <div key={c.chave} className="min-w-0">
                    <dt className="text-xs text-muted-foreground">{c.titulo}</dt>
                    <dd className={cn("break-words", c.direita && "tabular-nums")}>{c.render ? c.render(l) : texto(l[c.chave])}</dd>
                  </div>
                ))}
              </dl>
              {detalhe && estaAberta && (
                <div className="mt-4 border-t border-border pt-4" onClick={(e) => e.stopPropagation()}>
                  {detalhe(l)}
                </div>
              )}
            </li>
          );
        })}
        {visiveis.length > 0 && visiveisCols.some((c) => c.soma) && (
          <li className="rounded-xl border-2 border-border bg-secondary/50 p-4 text-sm">
            <p className="font-semibold">
              Total · {numero(visiveis.length)} {visiveis.length === 1 ? unidade[0] : unidade[1]}
            </p>
            <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2">
              {visiveisCols
                .filter((c) => c.soma)
                .map((c) => (
                  <div key={c.chave}>
                    <dt className="text-xs text-muted-foreground">{c.titulo}</dt>
                    <dd className="font-semibold tabular-nums">
                      {c.soma === "reais"
                        ? reais(visiveis.reduce((a, l) => a + (Number(l[c.chave]) || 0), 0))
                        : c.soma === "numero"
                          ? numero(visiveis.reduce((a, l) => a + (Number(l[c.chave]) || 0), 0))
                          : typeof c.soma === "function"
                            ? c.soma(visiveis)
                            : null}
                    </dd>
                  </div>
                ))}
            </dl>
          </li>
        )}
      </ul>

      <div className="hidden overflow-x-auto rounded-xl border border-border bg-card shadow-sm md:block">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <thead className="border-b border-border bg-secondary/70 text-secondary-foreground">
            <tr>
              {detalhe && <th className="w-8 px-2 py-3" aria-label="Abrir detalhes" />}
              {visiveisCols.map((c) => (
                <th key={c.chave} className={cn("whitespace-nowrap px-4 py-3 text-xs font-semibold", c.direita && "text-right")}>
                  <button
                    type="button"
                    onClick={() => clicarTitulo(c)}
                    className={cn("inline-flex items-center gap-1 hover:text-primary", c.direita && "flex-row-reverse")}
                    title="Ordenar por esta coluna"
                  >
                    {c.titulo}
                    {ordem?.chave === c.chave ? (
                      ordem.asc ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />
                    ) : null}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visiveis.length === 0 && (
              <tr>
                <td colSpan={nCols} className="px-4 py-12 text-center text-muted-foreground">
                  {linhas.length ? "Nada com estes filtros. Tente limpar a busca." : "Ainda não há nada aqui."}
                </td>
              </tr>
            )}
            {visiveis.slice(0, limite).map((l, i) => {
              const k = chaveDaLinha(l, i);
              const estaAberta = aberta === k;
              const clicavel = !!(detalhe || aoClicar);
              return (
                <Fragment key={k}>
                  <tr
                    className={cn(
                      "border-t border-border/70 align-middle",
                      clicavel && "cursor-pointer hover:bg-secondary/60",
                      estaAberta && "bg-secondary/60",
                    )}
                    onClick={
                      aoClicar ? () => aoClicar(l) : detalhe ? () => setAberta(estaAberta ? null : k) : undefined
                    }
                  >
                    {detalhe && (
                      <td className="px-2 py-3 text-muted-foreground">
                        {estaAberta ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </td>
                    )}
                    {visiveisCols.map((c, idx) => (
                      <td
                        key={c.chave}
                        className={cn(
                          "px-4 py-3",
                          idx === 0 && "min-w-[11rem]",
                          c.direita && "whitespace-nowrap text-right tabular-nums",
                          c.larga && "min-w-[18rem]",
                        )}
                      >
                        {c.render ? c.render(l) : ((l[c.chave] as ReactNode) ?? "—")}
                      </td>
                    ))}
                  </tr>
                  {detalhe && estaAberta && (
                    <tr className="border-t border-border bg-muted/40">
                      <td colSpan={nCols} className="px-4 py-5" onClick={(e) => e.stopPropagation()}>
                        {detalhe(l)}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
          {visiveis.length > 0 && (
            <tfoot className="border-t-2 border-border bg-secondary/50 font-semibold">
              <tr>
                {detalhe && <td />}
                {visiveisCols.map((c, idx) => (
                  <td key={c.chave} className={cn("px-4 py-3", c.direita && "whitespace-nowrap text-right tabular-nums")}>
                    {c.soma === "reais"
                      ? reais(visiveis.reduce((a, l) => a + (Number(l[c.chave]) || 0), 0))
                      : c.soma === "numero"
                        ? numero(visiveis.reduce((a, l) => a + (Number(l[c.chave]) || 0), 0))
                        : typeof c.soma === "function"
                          ? c.soma(visiveis)
                          : idx === 0
                            ? `Total · ${numero(visiveis.length)} ${visiveis.length === 1 ? unidade[0] : unidade[1]}`
                            : null}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {visiveis.length > limite && (
        <button
          type="button"
          onClick={() => setLimite((x) => x + PASSO)}
          className="rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-primary hover:bg-secondary"
        >
          Mostrar mais {Math.min(PASSO, visiveis.length - limite)} (faltam {numero(visiveis.length - limite)})
        </button>
      )}
    </div>
  );
}

/** Moldura comum das páginas: título em frase, «o que é isto», carregando / erro / vazio com texto de gente. */
export function Pagina({
  titulo,
  sobretitulo,
  descricao,
  carregando,
  erro,
  vazio,
  textoVazio,
  onRecarregar,
  acoes,
  children,
}: {
  titulo: ReactNode;
  sobretitulo?: ReactNode;
  descricao?: ReactNode;
  carregando?: boolean;
  erro?: string | null;
  vazio?: boolean;
  textoVazio?: string;
  onRecarregar?: () => void;
  acoes?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          {sobretitulo && <div className="text-sm font-medium text-primary">{sobretitulo}</div>}
          <h1 className="font-display text-2xl font-semibold text-primary-dark sm:text-3xl">{titulo}</h1>
          <div className="rule-gold" />
          {descricao && <div className="max-w-3xl pt-1 text-[15px] leading-relaxed text-muted-foreground">{descricao}</div>}
        </div>
        <div className="flex items-center gap-2">
          {acoes}
          {onRecarregar && (
            <button
              type="button"
              onClick={onRecarregar}
              disabled={carregando}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm hover:bg-secondary disabled:opacity-50"
              title="Ler o banco de novo"
            >
              <RefreshCw className={cn("h-4 w-4", carregando && "animate-spin")} /> Atualizar
            </button>
          )}
        </div>
      </header>
      {carregando ? (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-8 text-[15px] text-muted-foreground">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          Buscando as informações… leva só alguns segundos.
        </div>
      ) : erro ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-[15px] text-red-900">
          <p className="font-semibold">Não consegui buscar as informações agora.</p>
          <p className="mt-1">{erro}</p>
          {onRecarregar && (
            <button type="button" onClick={onRecarregar} className="mt-3 font-medium underline underline-offset-2">
              Tentar de novo
            </button>
          )}
        </div>
      ) : vazio ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-8 text-[15px] text-muted-foreground">
          {textoVazio ?? "Ainda não há nada aqui: esta parte do banco ainda não recebeu a primeira carga."}
        </div>
      ) : (
        children
      )}
    </section>
  );
}

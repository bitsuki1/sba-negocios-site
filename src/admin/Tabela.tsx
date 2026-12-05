import { Fragment, useMemo, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight, ChevronsUpDown, RefreshCw, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Linha } from "./dados";

// ============================================================================
// Tabela genérica da área administrativa: busca por texto, filtros por coluna
// (lista suspensa), ordenação ao clicar no título, linha que abre detalhes
// (peças, contratos, municípios) e «mostrar mais» de 100 em 100.
// No celular a tabela rola de lado dentro da própria caixa.
// ============================================================================

export interface Coluna {
  chave: string;
  titulo: string;
  render?: (l: Linha) => ReactNode;
  /** valor usado para ordenar (padrão: o próprio campo) */
  ordenarPor?: (l: Linha) => string | number | null;
  direita?: boolean;
  larga?: boolean;
}

export interface Filtro {
  chave: string;
  titulo: string;
  /** valor da linha para o filtro (padrão: o próprio campo) */
  valor?: (l: Linha) => string;
}

interface Props {
  linhas: Linha[];
  colunas: Coluna[];
  /** campos em que a busca procura (padrão: todas as colunas) */
  buscaEm?: string[];
  filtros?: Filtro[];
  detalhe?: (l: Linha) => ReactNode;
  chaveDaLinha: (l: Linha, i: number) => string;
  rodape?: (visiveis: Linha[]) => ReactNode;
}

const PASSO = 100;

function semAcento(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function valorFiltro(f: Filtro, l: Linha): string {
  if (f.valor) return f.valor(l);
  const v = l[f.chave];
  if (v === null || v === undefined || v === "") return "(vazio)";
  if (typeof v === "boolean") return v ? "sim" : "não";
  return String(v);
}

export function Tabela({ linhas, colunas, buscaEm, filtros = [], detalhe, chaveDaLinha, rodape }: Props) {
  const [busca, setBusca] = useState("");
  const [escolhas, setEscolhas] = useState<Record<string, string>>({});
  const [ordem, setOrdem] = useState<{ chave: string; asc: boolean } | null>(null);
  const [aberta, setAberta] = useState<string | null>(null);
  const [limite, setLimite] = useState(PASSO);

  const opcoes = useMemo(() => {
    const o: Record<string, string[]> = {};
    for (const f of filtros) {
      o[f.chave] = [...new Set(linhas.map((l) => valorFiltro(f, l)))].sort((a, b) => a.localeCompare(b, "pt-BR"));
    }
    return o;
  }, [linhas, filtros]);

  const visiveis = useMemo(() => {
    const termo = semAcento(busca.trim());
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
        if (x === y) return 0;
        if (x === null || x === undefined || x === "") return 1;
        if (y === null || y === undefined || y === "") return -1;
        const nx = Number(x);
        const ny = Number(y);
        const cmp =
          Number.isFinite(nx) && Number.isFinite(ny) && typeof x !== "boolean"
            ? nx - ny
            : String(x).localeCompare(String(y), "pt-BR");
        return ordem.asc ? cmp : -cmp;
      });
    }
    return r;
  }, [linhas, busca, escolhas, ordem, colunas, filtros, buscaEm]);

  const clicarTitulo = (chave: string) =>
    setOrdem((o) => (o?.chave === chave ? (o.asc ? { chave, asc: false } : null) : { chave, asc: true }));

  const limpar = () => {
    setBusca("");
    setEscolhas({});
    setLimite(PASSO);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
        <label className="relative flex-1 md:min-w-[16rem] md:max-w-sm">
          <span className="sr-only">Buscar</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setLimite(PASSO);
            }}
            placeholder="Buscar…"
            className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        {filtros.map((f) => (
          <label key={f.chave} className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">{f.titulo}</span>
            <select
              value={escolhas[f.chave] ?? ""}
              onChange={(e) => {
                setEscolhas((s) => ({ ...s, [f.chave]: e.target.value }));
                setLimite(PASSO);
              }}
              className="h-10 max-w-[14rem] rounded-md border border-input bg-background px-2 text-sm"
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
        {(busca || Object.values(escolhas).some(Boolean)) && (
          <button type="button" onClick={limpar} className="text-sm text-primary underline underline-offset-2">
            limpar
          </button>
        )}
        <span className="text-sm text-muted-foreground md:ml-auto">
          {visiveis.length} de {linhas.length}
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="bg-secondary text-secondary-foreground">
            <tr>
              {detalhe && <th className="w-8 px-2 py-2" aria-label="Abrir detalhes" />}
              {colunas.map((c) => (
                <th key={c.chave} className={cn("px-3 py-2 font-semibold", c.direita && "text-right")}>
                  <button
                    type="button"
                    onClick={() => clicarTitulo(c.chave)}
                    className={cn("inline-flex items-center gap-1 hover:underline", c.direita && "flex-row-reverse")}
                  >
                    {c.titulo}
                    <ChevronsUpDown
                      className={cn("h-3.5 w-3.5", ordem?.chave === c.chave ? "opacity-100" : "opacity-30")}
                    />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visiveis.length === 0 && (
              <tr>
                <td colSpan={colunas.length + (detalhe ? 1 : 0)} className="px-3 py-8 text-center text-muted-foreground">
                  Nenhuma linha {linhas.length ? "com este filtro" : "no banco"}.
                </td>
              </tr>
            )}
            {visiveis.slice(0, limite).map((l, i) => {
              const k = chaveDaLinha(l, i);
              const estaAberta = aberta === k;
              return (
                <Fragment key={k}>
                  <tr
                    className={cn(
                      "border-t border-border align-top",
                      detalhe && "cursor-pointer hover:bg-muted/60",
                      estaAberta && "bg-muted/60",
                    )}
                    onClick={detalhe ? () => setAberta(estaAberta ? null : k) : undefined}
                  >
                    {detalhe && (
                      <td className="px-2 py-2 text-muted-foreground">
                        {estaAberta ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </td>
                    )}
                    {colunas.map((c) => (
                      <td
                        key={c.chave}
                        className={cn("px-3 py-2", c.direita && "text-right tabular-nums", c.larga && "min-w-[18rem]")}
                      >
                        {c.render ? c.render(l) : (l[c.chave] as ReactNode) ?? "—"}
                      </td>
                    ))}
                  </tr>
                  {detalhe && estaAberta && (
                    <tr className="border-t border-border bg-muted/30">
                      <td colSpan={colunas.length + 1} className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                        {detalhe(l)}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
          {rodape && visiveis.length > 0 && (
            <tfoot className="border-t-2 border-border bg-secondary/60 font-semibold">{rodape(visiveis)}</tfoot>
          )}
        </table>
      </div>
      {visiveis.length > limite && (
        <button
          type="button"
          onClick={() => setLimite((x) => x + PASSO)}
          className="text-sm font-semibold text-primary underline underline-offset-2"
        >
          mostrar mais {Math.min(PASSO, visiveis.length - limite)} de {visiveis.length - limite}
        </button>
      )}
    </div>
  );
}

/** Moldura comum das páginas: título, explicação curta, estados de carregando / erro / vazio. */
export function Pagina({
  titulo,
  descricao,
  carregando,
  erro,
  vazio,
  onRecarregar,
  children,
}: {
  titulo: string;
  descricao?: ReactNode;
  carregando?: boolean;
  erro?: string | null;
  vazio?: boolean;
  onRecarregar?: () => void;
  children?: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-primary-dark">{titulo}</h1>
          {descricao && <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{descricao}</p>}
        </div>
        {onRecarregar && (
          <button
            type="button"
            onClick={onRecarregar}
            disabled={carregando}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-secondary disabled:opacity-50"
          >
            <RefreshCw className={cn("h-4 w-4", carregando && "animate-spin")} /> atualizar
          </button>
        )}
      </header>
      {carregando ? (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          Lendo o banco…
        </div>
      ) : erro ? (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          <p className="font-semibold">Não foi possível ler os dados.</p>
          <p className="mt-1">{erro}</p>
        </div>
      ) : vazio ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
          O banco ainda não tem linhas para esta página (a carga desta parte ainda não foi feita).
        </div>
      ) : (
        children
      )}
    </section>
  );
}

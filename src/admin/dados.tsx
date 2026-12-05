import { useCallback, useEffect, useState, type ReactNode } from "react";
import { sbaDados, BALDE_PECAS } from "@/lib/sbaDados";

// ============================================================================
// Leitura dos dados da área administrativa: cada página chama UMA função do
// banco (public.admin_*), que confere o e-mail na lista de permitidos e
// devolve jsonb. Nenhum dado mora neste código.
// ============================================================================

export type Linha = Record<string, unknown>;

export type FuncaoAdmin =
  | "admin_eu"
  | "admin_controle"
  | "admin_estudos"
  | "admin_concorrentes"
  | "admin_funil"
  | "admin_consorcios"
  | "admin_decisores";

// guarda o que já veio nesta visita, para trocar de menu sem buscar de novo
const memoria = new Map<FuncaoAdmin, unknown>();

export function limparMemoria() {
  memoria.clear();
}

export function mensagemDeErro(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? String(e);
  if (/sem permiss/i.test(msg)) return "Este e-mail não está autorizado a ver esta área.";
  if (/permission denied/i.test(msg)) return "Sessão sem permissão. Saia e entre de novo pelo link do e-mail.";
  if (/Failed to fetch|NetworkError/i.test(msg)) return "Sem conexão com o banco. Confira a internet e tente de novo.";
  if (/function .* does not exist|Could not find the function/i.test(msg))
    return "A função de leitura ainda não existe no banco (a mudança do banco ainda não foi aplicada).";
  return msg;
}

export async function chamar<T>(funcao: FuncaoAdmin): Promise<T> {
  const { data, error } = await sbaDados.rpc(funcao);
  if (error) throw error;
  return data as T;
}

export function useDados<T>(funcao: FuncaoAdmin) {
  const [dados, setDados] = useState<T | undefined>(memoria.get(funcao) as T | undefined);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(!memoria.has(funcao));

  const carregar = useCallback(
    async (forcar = false) => {
      if (!forcar && memoria.has(funcao)) {
        setDados(memoria.get(funcao) as T);
        setCarregando(false);
        return;
      }
      setCarregando(true);
      setErro(null);
      try {
        const d = await chamar<T>(funcao);
        memoria.set(funcao, d);
        setDados(d);
      } catch (e) {
        setErro(mensagemDeErro(e));
      } finally {
        setCarregando(false);
      }
    },
    [funcao],
  );

  useEffect(() => {
    void carregar();
  }, [carregar]);

  return { dados, erro, carregando, recarregar: () => carregar(true) };
}

// ── formatação ───────────────────────────────────────────────────────────────
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const inteiro = new Intl.NumberFormat("pt-BR");

export function reais(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  const n = Number(v);
  return Number.isFinite(n) ? brl.format(n) : String(v);
}

export function numero(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  const n = Number(v);
  return Number.isFinite(n) ? inteiro.format(n) : String(v);
}

export function data(v: unknown): string {
  if (!v) return "—";
  const s = String(v);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : s;
}

export function texto(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (Array.isArray(v)) return v.length ? v.join(", ") : "—";
  if (typeof v === "boolean") return v ? "sim" : "não";
  return String(v);
}

export function bytes(v: unknown): string {
  const n = Number(v);
  if (!Number.isFinite(n)) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/** Texto com os endereços (Drive, PNCP, páginas oficiais) virando links clicáveis. */
export function ComLinks({ valor }: { valor: unknown }): ReactNode {
  const s = texto(valor);
  const partes = s.split(/(https?:\/\/[^\s|·;,)"]+)/g);
  return (
    <>
      {partes.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a
            key={i}
            href={p}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-primary underline underline-offset-2 hover:text-primary-dark"
          >
            {rotuloDoLink(p)}
          </a>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function rotuloDoLink(url: string): string {
  if (/drive\.google\.com/.test(url)) return "Drive";
  const pncp = url.match(/pncp\.gov\.br\/(?:app\/)?contratos\/(\d+\/\d{4}\/\d+)/);
  if (pncp) return `PNCP ${pncp[1]}`;
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

/** Gera um link assinado (5 minutos) para baixar uma peça do balde privado e dispara o download. */
export async function baixarPeca(storagePath: string, nomeArquivo: string) {
  const objeto = storagePath.startsWith(`${BALDE_PECAS}/`)
    ? storagePath.slice(BALDE_PECAS.length + 1)
    : storagePath;
  const { data: d, error } = await sbaDados.storage
    .from(BALDE_PECAS)
    .createSignedUrl(objeto, 300, { download: nomeArquivo });
  if (error || !d?.signedUrl) throw error ?? new Error("o banco não devolveu o link");
  // o link assinado responde como anexo (download=nome): baixa sem sair da página e sem
  // depender de janela nova (que o navegador bloqueia depois de uma espera de rede)
  const a = document.createElement("a");
  a.href = d.signedUrl;
  a.rel = "noopener";
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

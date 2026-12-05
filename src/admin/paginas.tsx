import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Download, ExternalLink, FileText, Hammer } from "lucide-react";
import { cn } from "@/lib/utils";
import { Pagina, Tabela, type Coluna } from "./Tabela";
import {
  ComLinks,
  baixarPeca,
  bytes,
  data,
  mensagemDeErro,
  numero,
  reais,
  texto,
  useDados,
  type Linha,
} from "./dados";

// ============================================================================
// As páginas da área administrativa (fase 1: só leitura). Cada uma lê UMA
// função do banco; nada de dado neste código.
// ============================================================================

const s = (l: Linha, k: string) => (l[k] === null || l[k] === undefined ? "" : String(l[k]));

function Selo({ valor }: { valor: unknown }) {
  const v = texto(valor);
  const cor = /APROVADA-PARA-USO/.test(v)
    ? "bg-green-100 text-green-900"
    : /RESSALVA/.test(v)
      ? "bg-amber-100 text-amber-900"
      : /REPROVADA/.test(v)
        ? "bg-red-100 text-red-900"
        : "bg-muted text-muted-foreground";
  return <span className={cn("inline-block rounded px-1.5 py-0.5 text-xs font-semibold", cor)}>{v}</span>;
}

function Etiqueta({ valor }: { valor: unknown }) {
  const v = texto(valor);
  const cor =
    v === "pronta" || v === "SIM"
      ? "bg-green-100 text-green-900"
      : v === "pronta-com-ressalva" || v === "COM RESSALVA"
        ? "bg-amber-100 text-amber-900"
        : v === "reprovada" || v === "bloqueada" || v === "NÃO"
          ? "bg-red-100 text-red-900"
          : "bg-secondary text-secondary-foreground";
  return <span className={cn("inline-block whitespace-nowrap rounded px-1.5 py-0.5 text-xs", cor)}>{v}</span>;
}

function LinkExterno({ href, children }: { href: unknown; children: ReactNode }) {
  if (!href) return <>—</>;
  return (
    <a
      href={String(href)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className="inline-flex items-center gap-1 text-primary underline underline-offset-2 hover:text-primary-dark"
    >
      {children}
      <ExternalLink className="h-3 w-3" />
    </a>
  );
}

function Campos({ linha, campos }: { linha: Linha; campos: [string, string, ((v: unknown) => ReactNode)?][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
      {campos.map(([k, rotulo, fmt]) => (
        <div key={k}>
          <dt className="text-xs uppercase tracking-wide text-muted-foreground">{rotulo}</dt>
          <dd className="break-words">{fmt ? fmt(linha[k]) : <ComLinks valor={linha[k]} />}</dd>
        </div>
      ))}
    </dl>
  );
}

// ── Início ───────────────────────────────────────────────────────────────────
export function Inicio({ nome }: { nome?: string }) {
  const atalhos: [string, string, string][] = [
    ["/admin/tema-1130/estudos", "Estudos", "Cidades com estudo vigente, valores e as peças para baixar."],
    ["/admin/tema-1130/controle", "Controle por cidade", "O que temos de cada cidade: situação, o que falta, parceiro."],
    ["/admin/tema-1130/concorrentes", "Concorrentes e contratos", "Quem vende a recuperação do IRRF e onde já tem contrato."],
    ["/admin/tema-1130/decisores", "Quem decide nas 30 maiores", "Prefeito, finanças e jurídico, com a fonte oficial."],
    ["/admin/tema-1130/funil", "Funil", "Cidades do Cadastro por etapa de venda e o piso parado em cada uma."],
    ["/admin/residuos/consorcios", "Consórcios", "Os consórcios do chamamento de resíduos (CAIXA/BNDES)."],
    ["/admin/residuos/consorcio-municipios", "Consórcio × municípios", "Cada município de cada consórcio, com os dados do lixo."],
    ["/admin/crm", "CRM", "Fase 2 — em construção."],
  ];
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary-dark">Área administrativa</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {nome ? `Olá, ${nome}. ` : ""}Fase 1: só leitura. Os números vêm do banco do Tema 1130, carregado a partir do
          repositório da SBA.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {atalhos.map(([to, titulo, desc]) => (
          <Link
            key={to}
            to={to}
            className="rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary hover:bg-secondary"
          >
            <p className="font-semibold text-primary-dark">{titulo}</p>
            <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

// ── Tema 1130 · Estudos ──────────────────────────────────────────────────────
function Pecas({ pecas }: { pecas: Linha[] }) {
  const [baixando, setBaixando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  if (!pecas.length) return <p className="text-sm text-muted-foreground">Nenhuma peça registrada no banco para este estudo.</p>;
  const baixar = async (p: Linha) => {
    setErro(null);
    setBaixando(s(p, "sha256"));
    try {
      await baixarPeca(s(p, "storage_path"), s(p, "nome_arquivo"));
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setBaixando(null);
    }
  };
  return (
    <div className="space-y-2">
      <ul className="divide-y divide-border rounded-md border border-border bg-card">
        {pecas.map((p) => (
          <li key={s(p, "sha256") + s(p, "caminho_repo")} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
            <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 break-all">{s(p, "nome_arquivo")}</span>
            <span className="text-xs text-muted-foreground">
              {s(p, "tipo")} · {p.cliente ? "vai ao cliente" : "uso interno"} · {bytes(p.bytes)}
            </span>
            <button
              type="button"
              disabled={!p.storage_path || baixando !== null}
              title={p.storage_path ? "Baixar (link válido por 5 minutos)" : "Esta peça ainda não subiu ao banco"}
              onClick={() => baixar(p)}
              className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary-dark disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              {baixando === s(p, "sha256") ? "gerando link…" : p.storage_path ? "baixar" : "não subiu"}
            </button>
          </li>
        ))}
      </ul>
      {erro && <p className="text-sm text-red-700">{erro}</p>}
    </div>
  );
}

export function Estudos() {
  const { dados, erro, carregando, recarregar } = useDados<Linha[]>("admin_estudos");
  const colunas: Coluna[] = [
    { chave: "nome", titulo: "Cidade", render: (l) => <span className="font-medium">{s(l, "nome")}</span> },
    { chave: "uf", titulo: "UF" },
    { chave: "selo_classe", titulo: "Selo", render: (l) => <Selo valor={l.selo_classe} /> },
    { chave: "anos", titulo: "Anos", render: (l) => texto(l.anos) },
    { chave: "minimo", titulo: "Piso (conservador)", direita: true, render: (l) => reais(l.minimo), ordenarPor: (l) => Number(l.minimo) },
    { chave: "provavel", titulo: "Provável", direita: true, render: (l) => reais(l.provavel), ordenarPor: (l) => Number(l.provavel) },
    { chave: "pode_enviar", titulo: "Pode enviar?", render: (l) => <Etiqueta valor={l.pode_enviar} /> },
    { chave: "data_run", titulo: "Data", render: (l) => data(l.data_run) },
    { chave: "pecas", titulo: "Peças", direita: true, render: (l) => numero((l.pecas as Linha[])?.length ?? 0), ordenarPor: (l) => (l.pecas as Linha[])?.length ?? 0 },
    { chave: "drive_link", titulo: "Drive", render: (l) => <LinkExterno href={l.drive_link}>pasta</LinkExterno> },
  ];
  return (
    <Pagina
      titulo="Estudos"
      descricao="Uma linha por cidade com estudo vigente. Clique na linha para ver os valores por ano e baixar as peças (o link de download vale 5 minutos)."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && dados.length === 0}
      onRecarregar={recarregar}
    >
      <Tabela
        linhas={dados ?? []}
        colunas={colunas}
        buscaEm={["nome", "uf", "pasta", "parceiro", "selo_classe", "run_dir"]}
        filtros={[
          { chave: "uf", titulo: "UF" },
          { chave: "selo_classe", titulo: "Selo" },
          { chave: "pode_enviar", titulo: "Pode enviar?" },
        ]}
        chaveDaLinha={(l) => s(l, "run_dir")}
        rodape={(v) => (
          <tr>
            <td className="px-3 py-2" colSpan={5}>
              Soma do piso das {v.length} linhas filtradas
            </td>
            <td className="px-3 py-2 text-right tabular-nums">{reais(v.reduce((a, l) => a + Number(l.minimo || 0), 0))}</td>
            <td colSpan={5} />
          </tr>
        )}
        detalhe={(l) => (
          <div className="space-y-4">
            <Campos
              linha={l}
              campos={[
                ["selo_texto", "Selo (texto)"],
                ["run_dir", "Estudo (pasta do run)"],
                ["versao_motor", "Versão do motor"],
                ["regua", "Régua"],
                ["maximo", "Máximo", reais],
                ["judicial", "Judicial", reais],
                ["estanc_anual", "Recorrente por ano", reais],
                ["situacao", "Situação no controle"],
                ["parceiro", "Parceiro"],
                ["status_crm", "Status no CRM"],
                ["tem_concorrente", "Tem concorrente?", texto],
              ]}
            />
            {(l.exercicios as Linha[])?.length > 0 && (
              <div className="overflow-x-auto">
                <table className="text-sm">
                  <thead>
                    <tr className="text-xs uppercase text-muted-foreground">
                      <th className="pr-6 text-left">Ano</th>
                      <th className="pr-6 text-right">Conservador</th>
                      <th className="text-right">Teto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(l.exercicios as Linha[]).map((e) => (
                      <tr key={s(e, "ano")}>
                        <td className="pr-6">{s(e, "ano")}</td>
                        <td className="pr-6 text-right tabular-nums">{reais(e.cons)}</td>
                        <td className="text-right tabular-nums">{reais(e.teto)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div>
              <p className="mb-2 text-sm font-semibold">Peças</p>
              <Pecas pecas={(l.pecas as Linha[]) ?? []} />
            </div>
          </div>
        )}
      />
    </Pagina>
  );
}

// ── Tema 1130 · Controle por cidade ──────────────────────────────────────────
export function Controle() {
  const { dados, erro, carregando, recarregar } = useDados<Linha[]>("admin_controle");
  const colunas: Coluna[] = [
    { chave: "nome", titulo: "Cidade", render: (l) => <span className="font-medium">{s(l, "nome")}</span> },
    { chave: "uf", titulo: "UF" },
    { chave: "situacao", titulo: "Situação", render: (l) => <Etiqueta valor={l.situacao} /> },
    { chave: "pode_enviar", titulo: "Pode enviar?", render: (l) => <Etiqueta valor={l.pode_enviar} /> },
    { chave: "valor_conservador", titulo: "Piso", direita: true, render: (l) => reais(l.valor_conservador), ordenarPor: (l) => Number(l.valor_conservador ?? -1) },
    { chave: "parceiro", titulo: "Parceiro", render: (l) => texto(l.parceiro) },
    { chave: "status_crm", titulo: "Status CRM", render: (l) => texto(l.status_crm) },
    { chave: "tem_concorrente", titulo: "Concorrente", render: (l) => (l.tem_concorrente ? texto(l.concorrentes) : "—") },
    { chave: "drive_link", titulo: "Drive", render: (l) => <LinkExterno href={l.drive_link}>pasta</LinkExterno> },
  ];
  return (
    <Pagina
      titulo="Controle por cidade"
      descricao="Uma linha por cidade (acervo, fila e Cadastro). Clique para ver o que falta, o que está guardado, o contrato SBA e de onde veio cada informação."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && dados.length === 0}
      onRecarregar={recarregar}
    >
      <Tabela
        linhas={dados ?? []}
        colunas={colunas}
        buscaEm={["nome", "uf", "chave", "parceiro", "responsavel", "situacao", "motivo", "status_crm", "concorrentes", "contrato_sba"]}
        filtros={[
          { chave: "uf", titulo: "UF" },
          { chave: "situacao", titulo: "Situação" },
          { chave: "pode_enviar", titulo: "Pode enviar?" },
          { chave: "parceiro", titulo: "Parceiro" },
          { chave: "tem_concorrente", titulo: "Concorrente" },
        ]}
        chaveDaLinha={(l) => s(l, "chave")}
        detalhe={(l) => (
          <Campos
            linha={l}
            campos={[
              ["motivo", "Motivo"],
              ["o_que_falta", "O que falta"],
              ["guardado", "O que está guardado"],
              ["contrato_sba", "Contrato SBA"],
              ["concorrentes", "Concorrentes"],
              ["selo_classe", "Selo", (v) => <Selo valor={v} />],
              ["anos", "Anos", texto],
              ["valor_provavel", "Provável", reais],
              ["data_run", "Data do estudo", data],
              ["run_dir", "Estudo (pasta do run)"],
              ["congelada", "Congelada?", texto],
              ["motivo_congelamento", "Motivo do congelamento"],
              ["parado_ate_parceiro", "Parada até o parceiro pedir?", texto],
              ["sub_parceiro", "Sub-parceiro"],
              ["responsavel", "Responsável SBA"],
              ["status_cadastro", "Status no Cadastro"],
              ["data_significativa", "Data significativa"],
              ["observacao_cadastro", "Observação do Cadastro"],
              ["status_fila", "Status na fila"],
              ["sistema_fonte", "Sistema da fonte"],
              ["url_fonte", "Endereço da fonte"],
              ["arquivos_no_banco", "Arquivos no banco", numero],
              ["pecas_no_banco", "Peças no banco", numero],
              ["fontes", "Fontes de cada informação", (v) => <ComLinks valor={v ? Object.entries(v as object).map(([k, x]) => `${k}: ${x}`).join(" · ") : ""} />],
            ]}
          />
        )}
      />
    </Pagina>
  );
}

// ── Tema 1130 · Concorrentes e contratos ─────────────────────────────────────
export function Concorrentes() {
  const { dados, erro, carregando, recarregar } = useDados<Linha[]>("admin_concorrentes");
  const [visao, setVisao] = useState<"concorrentes" | "contratos">("concorrentes");
  const contratos = useMemo(
    () =>
      (dados ?? []).flatMap((c) =>
        ((c.contratos as Linha[]) ?? []).map((k) => ({ ...k, concorrente: c.nome, concorrente_slug: c.slug })),
      ),
    [dados],
  );
  const colConc: Coluna[] = [
    { chave: "nome", titulo: "Concorrente", render: (l) => <span className="font-medium">{s(l, "nome")}</span> },
    { chave: "uf_sede", titulo: "Sede", render: (l) => texto(l.uf_sede) },
    { chave: "tipo", titulo: "Tipo", render: (l) => texto(l.tipo) },
    { chave: "percentual_honorario", titulo: "Honorário", render: (l) => texto(l.percentual_honorario) },
    { chave: "contratos", titulo: "Contratos", direita: true, render: (l) => numero((l.contratos as Linha[])?.length ?? 0), ordenarPor: (l) => (l.contratos as Linha[])?.length ?? 0 },
  ];
  const colContr: Coluna[] = [
    { chave: "municipio_txt", titulo: "Ente", render: (l) => <span className="font-medium">{texto(l.municipio_txt ?? l.ente)}</span> },
    { chave: "uf", titulo: "UF" },
    { chave: "concorrente", titulo: "Concorrente" },
    { chave: "data_contrato", titulo: "Data", render: (l) => data(l.data_contrato) },
    { chave: "situacao", titulo: "Situação", render: (l) => texto(l.situacao) },
    { chave: "valor_ou_percentual", titulo: "Valor ou %", render: (l) => texto(l.valor_ou_percentual) },
    { chave: "observacao", titulo: "Observação (PNCP)", larga: true, render: (l) => <ComLinks valor={l.observacao} /> },
  ];
  const abas = (
    <div className="inline-flex rounded-md border border-border p-0.5 text-sm">
      {(["concorrentes", "contratos"] as const).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => setVisao(v)}
          className={cn("rounded px-3 py-1.5", visao === v ? "bg-primary text-primary-foreground" : "hover:bg-secondary")}
        >
          {v === "concorrentes" ? `Concorrentes (${dados?.length ?? 0})` : `Contratos (${contratos.length})`}
        </button>
      ))}
    </div>
  );
  return (
    <Pagina
      titulo="Concorrentes e contratos"
      descricao="Escritórios e empresas que vendem a recuperação do IRRF municipal, e os contratos achados (com o link do PNCP quando houver)."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && dados.length === 0}
      onRecarregar={recarregar}
    >
      <div className="space-y-4">
        {abas}
        {visao === "concorrentes" ? (
          <Tabela
            linhas={dados ?? []}
            colunas={colConc}
            buscaEm={["nome", "slug", "cnpj", "uf_sede", "tipo", "observacao"]}
            filtros={[{ chave: "uf_sede", titulo: "Sede" }, { chave: "tipo", titulo: "Tipo" }]}
            chaveDaLinha={(l) => s(l, "slug")}
            detalhe={(l) => (
              <div className="space-y-3">
                <Campos
                  linha={l}
                  campos={[
                    ["cnpj", "CNPJ"],
                    ["modelo_cobranca", "Modelo de cobrança"],
                    ["observacao", "Observação"],
                    ["fontes", "Fontes", texto],
                  ]}
                />
                <ul className="space-y-1 text-sm">
                  {((l.contratos as Linha[]) ?? []).map((k, i) => (
                    <li key={i} className="rounded border border-border bg-card px-3 py-2">
                      <span className="font-medium">
                        {texto(k.municipio_txt ?? k.ente)}/{texto(k.uf)}
                      </span>{" "}
                      · {data(k.data_contrato)} · {texto(k.situacao)} · {texto(k.valor_ou_percentual)}
                      <div className="text-xs text-muted-foreground">
                        <ComLinks valor={k.observacao} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          />
        ) : (
          <Tabela
            linhas={contratos}
            colunas={colContr}
            buscaEm={["municipio_txt", "ente", "uf", "concorrente", "objeto", "observacao", "situacao"]}
            filtros={[
              { chave: "uf", titulo: "UF" },
              { chave: "situacao", titulo: "Situação" },
              { chave: "concorrente", titulo: "Concorrente" },
            ]}
            chaveDaLinha={(l, i) => `${s(l, "concorrente_slug")}-${i}`}
            detalhe={(l) => (
              <Campos
                linha={l}
                campos={[
                  ["objeto", "Objeto"],
                  ["pagamento_exito_localizado", "Pagamento de êxito localizado?"],
                  ["valor_pago", "Valor pago"],
                  ["municipio_ibge", "Código IBGE"],
                  ["fontes", "Fontes", texto],
                ]}
              />
            )}
          />
        )}
      </div>
    </Pagina>
  );
}

// ── Tema 1130 · Quem decide nas 30 maiores ───────────────────────────────────
export function Decisores() {
  const { dados, erro, carregando, recarregar } = useDados<Linha[]>("admin_decisores");
  const colunas: Coluna[] = [
    { chave: "ordem", titulo: "Nº", direita: true, ordenarPor: (l) => Number(l.ordem) },
    { chave: "cidade", titulo: "Cidade", render: (l) => <span className="font-medium">{s(l, "cidade")}</span> },
    { chave: "uf", titulo: "UF" },
    { chave: "piso_selado_valor", titulo: "Piso", direita: true, render: (l) => texto(l.piso_selado), ordenarPor: (l) => Number(l.piso_selado_valor ?? -1) },
    { chave: "cargo", titulo: "Cargo", render: (l) => texto(l.cargo) },
    { chave: "nome", titulo: "Nome", render: (l) => texto(l.nome) },
    { chave: "contato_institucional", titulo: "Contato institucional", render: (l) => texto(l.contato_institucional) },
    { chave: "fonte", titulo: "Fonte", render: (l) => <LinkExterno href={l.fonte}>página oficial</LinkExterno> },
  ];
  return (
    <Pagina
      titulo="Quem decide nas 30 maiores"
      descricao="Prefeito, finanças e jurídico das 30 cidades de maior piso, cada nome com a página oficial de onde veio. Clique na linha para ver a situação da informação."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && dados.length === 0}
      onRecarregar={recarregar}
    >
      <Tabela
        linhas={dados ?? []}
        colunas={colunas}
        buscaEm={["cidade", "uf", "cargo", "nome", "contato_institucional", "situacao_da_informacao"]}
        filtros={[
          { chave: "cidade", titulo: "Cidade" },
          { chave: "status_crm", titulo: "Status CRM" },
          { chave: "placar", titulo: "Placar" },
        ]}
        chaveDaLinha={(l, i) => `${s(l, "ordem")}-${s(l, "cargo")}-${i}`}
        detalhe={(l) => (
          <Campos
            linha={l}
            campos={[
              ["situacao_da_informacao", "Situação da informação"],
              ["data_da_fonte", "Data da fonte"],
              ["placar", "Placar"],
              ["status_crm", "Status no CRM"],
              ["pode_enviar", "Pode enviar?"],
              ["ibge", "Código IBGE"],
              ["fonte", "Endereço da fonte"],
            ]}
          />
        )}
      />
    </Pagina>
  );
}

// ── Tema 1130 · Funil ────────────────────────────────────────────────────────
export function Funil() {
  const { dados, erro, carregando, recarregar } = useDados<Linha[]>("admin_funil");
  const [ativa, setAtiva] = useState<string | null>(null);
  const etapa = (l: Linha) => (s(l, "status_crm") || `(sem status no CRM) · ${s(l, "status_cadastro") || "sem status"}`);
  const grupos = useMemo(() => {
    const m = new Map<string, { n: number; piso: number; concorrente: number; podeEnviar: number }>();
    for (const l of dados ?? []) {
      const k = etapa(l);
      const g = m.get(k) ?? { n: 0, piso: 0, concorrente: 0, podeEnviar: 0 };
      g.n += 1;
      g.piso += Number(l.valor_conservador || 0);
      if (l.tem_concorrente) g.concorrente += 1;
      if (l.pode_enviar === "SIM") g.podeEnviar += 1;
      m.set(k, g);
    }
    return [...m.entries()].sort((a, b) => b[1].piso - a[1].piso);
  }, [dados]);
  const total = grupos.reduce((a, [, g]) => a + g.piso, 0);
  const linhas = useMemo(() => (ativa ? (dados ?? []).filter((l) => etapa(l) === ativa) : dados ?? []), [dados, ativa]);
  const colunas: Coluna[] = [
    { chave: "nome", titulo: "Cidade", render: (l) => <span className="font-medium">{s(l, "nome")}</span> },
    { chave: "uf", titulo: "UF" },
    { chave: "parceiro", titulo: "Parceiro", render: (l) => texto(l.parceiro) },
    { chave: "status_cadastro", titulo: "Status", render: (l) => texto(l.status_cadastro) },
    { chave: "status_crm", titulo: "Status CRM", render: (l) => texto(l.status_crm) },
    { chave: "valor_conservador", titulo: "Piso", direita: true, render: (l) => reais(l.valor_conservador), ordenarPor: (l) => Number(l.valor_conservador ?? -1) },
    { chave: "pode_enviar", titulo: "Pode enviar?", render: (l) => <Etiqueta valor={l.pode_enviar} /> },
    { chave: "data_significativa", titulo: "Data", render: (l) => texto(l.data_significativa) },
  ];
  return (
    <Pagina
      titulo="Funil"
      descricao="As cidades do Cadastro agrupadas pelo Status CRM (e, sem ele, pelo Status do Cadastro). O piso é métrica de mesa: não é receita nem previsão. A régua das 9 etapas e o «toque registrado» ainda não estão no banco."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && dados.length === 0}
      onRecarregar={recarregar}
    >
      <div className="space-y-6">
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="bg-secondary text-left text-secondary-foreground">
              <tr>
                <th className="px-3 py-2">Etapa (Status CRM)</th>
                <th className="px-3 py-2 text-right">Cidades</th>
                <th className="px-3 py-2 text-right">Pode enviar = SIM</th>
                <th className="px-3 py-2 text-right">Com concorrente</th>
                <th className="px-3 py-2 text-right">Piso somado</th>
                <th className="px-3 py-2">% do piso</th>
              </tr>
            </thead>
            <tbody>
              {grupos.map(([k, g]) => (
                <tr
                  key={k}
                  onClick={() => setAtiva(ativa === k ? null : k)}
                  className={cn("cursor-pointer border-t border-border hover:bg-muted/60", ativa === k && "bg-muted")}
                >
                  <td className="px-3 py-2 font-medium">{k}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{numero(g.n)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{numero(g.podeEnviar)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{numero(g.concorrente)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{reais(g.piso)}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-24 overflow-hidden rounded bg-muted">
                        <div className="h-full bg-primary" style={{ width: `${total ? (g.piso / total) * 100 : 0}%` }} />
                      </div>
                      <span className="tabular-nums text-muted-foreground">
                        {total ? ((g.piso / total) * 100).toFixed(1).replace(".", ",") : "0"}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-border bg-secondary/60 font-semibold">
              <tr>
                <td className="px-3 py-2">Total</td>
                <td className="px-3 py-2 text-right tabular-nums">{numero(dados?.length ?? 0)}</td>
                <td colSpan={2} />
                <td className="px-3 py-2 text-right tabular-nums">{reais(total)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-semibold">
            {ativa ? (
              <>
                Cidades em «{ativa}» ·{" "}
                <button type="button" className="font-normal text-primary underline" onClick={() => setAtiva(null)}>
                  ver todas
                </button>
              </>
            ) : (
              "Todas as cidades do Cadastro (clique numa etapa acima para filtrar)"
            )}
          </p>
          <Tabela
            linhas={linhas}
            colunas={colunas}
            buscaEm={["nome", "uf", "parceiro", "responsavel", "status_cadastro", "status_crm"]}
            filtros={[{ chave: "uf", titulo: "UF" }, { chave: "parceiro", titulo: "Parceiro" }]}
            chaveDaLinha={(l) => s(l, "chave")}
          />
        </div>
      </div>
    </Pagina>
  );
}

// ── Resíduos & Energia · Consórcios ──────────────────────────────────────────
export function Consorcios() {
  const { dados, erro, carregando, recarregar } = useDados<Linha[]>("admin_consorcios");
  const colunas: Coluna[] = [
    { chave: "posicao", titulo: "Nº", direita: true, ordenarPor: (l) => Number(l.posicao) },
    { chave: "nome_no_resultado", titulo: "Consórcio", larga: true, render: (l) => <span className="font-medium">{s(l, "nome_fantasia") || s(l, "nome_no_resultado")}</span> },
    { chave: "uf", titulo: "UF" },
    { chave: "situacao_edital", titulo: "Edital", render: (l) => texto(l.situacao_edital) },
    { chave: "n_municipios", titulo: "Municípios", direita: true, render: (l) => numero(l.n_municipios), ordenarPor: (l) => Number(l.n_municipios) },
    { chave: "populacao_estimada_2025", titulo: "População 2025", direita: true, render: (l) => numero(l.populacao_estimada_2025), ordenarPor: (l) => Number(l.populacao_estimada_2025) },
    { chave: "rsu_coletado_t_dia_2024", titulo: "Lixo (t/dia)", direita: true, render: (l) => numero(l.rsu_coletado_t_dia_2024), ordenarPor: (l) => Number(l.rsu_coletado_t_dia_2024) },
    { chave: "estruturador", titulo: "Estruturador", render: (l) => texto(l.estruturador) },
  ];
  return (
    <Pagina
      titulo="Consórcios"
      descricao="Os consórcios do Chamamento Público Conjunto 01/2022 (CAIXA/BNDES) de resíduos sólidos urbanos. Clique para ver os dados da Receita, o contato e os municípios."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && dados.length === 0}
      onRecarregar={recarregar}
    >
      <Tabela
        linhas={dados ?? []}
        colunas={colunas}
        buscaEm={["nome_no_resultado", "razao_social_receita", "nome_fantasia", "uf", "cnpj", "ente_responsavel_receita", "estruturador"]}
        filtros={[
          { chave: "uf", titulo: "UF" },
          { chave: "situacao_edital", titulo: "Edital" },
          { chave: "estruturador", titulo: "Estruturador" },
        ]}
        chaveDaLinha={(l) => s(l, "protocolo")}
        detalhe={(l) => (
          <div className="space-y-4">
            <Campos
              linha={l}
              campos={[
                ["nome_no_resultado", "Nome no resultado"],
                ["razao_social_receita", "Razão social (Receita)"],
                ["cnpj", "CNPJ"],
                ["protocolo", "Protocolo"],
                ["situacao_no_programa", "Situação no programa"],
                ["ente_responsavel_receita", "Ente responsável"],
                ["aberto_em", "Aberto em", data],
                ["situacao_cadastral_receita", "Situação cadastral"],
                ["sede_endereco", "Sede"],
                ["telefone", "Telefone"],
                ["email", "E-mail"],
                ["site_ou_contato_extra", "Site / contato"],
                ["municipios_com_dado_sinisa", "Com dado no SINISA"],
                ["municipios_com_disposicao_inadequada", "Com disposição inadequada", numero],
                ["municipios_que_mandam_para_lixao", "Mandam para lixão"],
                ["municipios_que_cobram_pelo_manejo", "Cobram pelo manejo"],
                ["rsu_coletado_t_ano_2024", "Lixo coletado (t/ano 2024)", numero],
                ["municipios_no_cadastro_do_dono", "No Cadastro do dono", numero],
                ["municipios_no_acervo_1130", "No acervo do Tema 1130", numero],
                ["soma_estudos_irrf_minimo", "Soma dos estudos de IRRF", reais],
                ["quadro_de_dirigentes_receita", "Dirigentes (Receita)"],
                ["fonte", "Fontes"],
              ]}
            />
            <div>
              <p className="mb-2 text-sm font-semibold">Municípios ({(l.municipios as Linha[])?.length ?? 0})</p>
              <p className="text-sm">
                {((l.municipios as Linha[]) ?? []).map((m) => s(m, "municipio_nome_ibge") || s(m, "municipio_no_pdf")).join(" · ")}
              </p>
            </div>
          </div>
        )}
      />
    </Pagina>
  );
}

// ── Resíduos & Energia · Consórcio × municípios ──────────────────────────────
export function ConsorcioMunicipios() {
  const { dados, erro, carregando, recarregar } = useDados<Linha[]>("admin_consorcios");
  const linhas = useMemo(
    () =>
      (dados ?? []).flatMap((c) =>
        ((c.municipios as Linha[]) ?? []).map((m) => ({
          ...m,
          consorcio: s(c, "nome_fantasia") || s(c, "nome_no_resultado"),
        })),
      ),
    [dados],
  );
  const colunas: Coluna[] = [
    { chave: "municipio_nome_ibge", titulo: "Município", render: (l) => <span className="font-medium">{s(l, "municipio_nome_ibge") || s(l, "municipio_no_pdf")}</span> },
    { chave: "uf", titulo: "UF" },
    { chave: "consorcio", titulo: "Consórcio", larga: true },
    { chave: "populacao_estimada_2025", titulo: "População 2025", direita: true, render: (l) => numero(l.populacao_estimada_2025), ordenarPor: (l) => Number(l.populacao_estimada_2025) },
    { chave: "rsu_coletado_t_dia_2024", titulo: "Lixo (t/dia)", direita: true, render: (l) => numero(l.rsu_coletado_t_dia_2024), ordenarPor: (l) => Number(l.rsu_coletado_t_dia_2024 ?? -1) },
    { chave: "disposicao_inadequada_pct_2024", titulo: "Disposição inadequada", direita: true, render: (l) => (l.disposicao_inadequada_pct_2024 == null ? "—" : `${numero(l.disposicao_inadequada_pct_2024)}%`), ordenarPor: (l) => Number(l.disposicao_inadequada_pct_2024 ?? -1) },
    { chave: "cobra_pelo_manejo_2024", titulo: "Cobra?", render: (l) => texto(l.cobra_pelo_manejo_2024) },
    { chave: "no_cadastro_do_dono", titulo: "No Cadastro?", render: (l) => texto(l.no_cadastro_do_dono) },
    { chave: "estudo_irrf_minimo", titulo: "Estudo IRRF", direita: true, render: (l) => reais(l.estudo_irrf_minimo), ordenarPor: (l) => Number(l.estudo_irrf_minimo ?? -1) },
  ];
  return (
    <Pagina
      titulo="Consórcio × municípios"
      descricao="Cada município de cada consórcio, com os dados do lixo (SINISA 2024), se está no Cadastro do dono e se já tem estudo do Tema 1130."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && linhas.length === 0}
      onRecarregar={recarregar}
    >
      <Tabela
        linhas={linhas}
        colunas={colunas}
        buscaEm={["municipio_nome_ibge", "municipio_no_pdf", "uf", "consorcio", "destino_do_lixo_domiciliar_2024", "cadastro_parceiro"]}
        filtros={[
          { chave: "uf", titulo: "UF" },
          { chave: "consorcio", titulo: "Consórcio" },
          { chave: "no_cadastro_do_dono", titulo: "No Cadastro?" },
          { chave: "cobra_pelo_manejo_2024", titulo: "Cobra?" },
        ]}
        chaveDaLinha={(l, i) => `${s(l, "protocolo")}-${s(l, "codigo_ibge")}-${i}`}
        detalhe={(l) => (
          <Campos
            linha={l}
            campos={[
              ["municipio_no_pdf", "Nome no PDF"],
              ["codigo_ibge", "Código IBGE"],
              ["populacao_censo_2022", "População (Censo 2022)", numero],
              ["sinisa_respondeu_2024", "Respondeu ao SINISA 2024?"],
              ["rsu_coletado_t_ano_2024", "Lixo coletado (t/ano)", numero],
              ["per_capita_kg_hab_dia_2024", "Por habitante (kg/dia)", numero],
              ["forma_de_cobranca_2024", "Forma de cobrança"],
              ["destino_do_lixo_domiciliar_2024", "Destino do lixo"],
              ["cadastro_parceiro", "Parceiro (Cadastro)"],
              ["cadastro_status", "Status (Cadastro)"],
              ["cadastro_status_crm", "Status CRM"],
              ["acervo_pasta", "Pasta no acervo"],
              ["estudo_irrf_selo", "Selo do estudo", (v) => <Selo valor={v} />],
              ["fonte", "Fontes"],
            ]}
          />
        )}
      />
    </Pagina>
  );
}

// ── CRM (comum a todos os produtos) ──────────────────────────────────────────
export function Crm() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold text-primary-dark">CRM</h1>
      <div className="flex items-start gap-4 rounded-lg border border-dashed border-border bg-card p-6">
        <Hammer className="mt-0.5 h-6 w-6 shrink-0 text-gold" />
        <div className="text-sm">
          <p className="font-semibold">Fase 2 — em construção.</p>
          <p className="mt-1 text-muted-foreground">
            O CRM vai morar aqui, único para todos os produtos (Tema 1130, Resíduos &amp; Energia e os próximos), como
            decidido em 05/12. Nesta fase 1 a área é só de leitura.
          </p>
        </div>
      </div>
    </section>
  );
}

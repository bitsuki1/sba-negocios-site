import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Pagina, Tabela, type Coluna } from "./Tabela";
import { ComLinks, data, dataOrdem, numero, reais, reaisCurto, texto, useVarios, type Linha } from "./dados";
import {
  EM_NEGOCIACAO,
  Etiqueta,
  Legenda,
  LEGENDA_ENVIO,
  LEGENDA_ETAPAS,
  LEGENDA_SELOS,
  LEGENDA_SITUACOES,
  ORDEM_ETAPAS,
  etapa,
  podeEnviar,
  selo,
} from "./rotulos";
import {
  BUSCA_CIDADE,
  Cartao,
  FILTROS_CIDADE,
  LinkExterno,
  caminhoCidade,
  colunasCidade,
  corEtapa,
  n,
  s,
  useNomesConcorrentes,
} from "./comum";

// ============================================================================
// As listas do Tema 1130 e do CRM. Cada linha de cidade abre a página da
// cidade; cada tabela tem colunas a escolher, totais e exportar em CSV.
// ============================================================================

const LEGENDA_CIDADE = [
  { titulo: "Etapa do CRM", itens: LEGENDA_ETAPAS },
  { titulo: "Situação", itens: LEGENDA_SITUACOES },
  { titulo: "Pode enviar?", itens: LEGENDA_ENVIO },
];

function useFiltrosDoEndereco() {
  const [params] = useSearchParams();
  return useMemo(() => Object.fromEntries([...params.entries()]), [params]);
}

// ── Tema 1130 · Cidades (o controle por cidade) ──────────────────────────────
export function Cidades() {
  const { dados, erro, carregando, recarregar } = useVarios<{ admin_controle?: Linha[]; admin_concorrentes?: Linha[] }>([
    "admin_controle",
    "admin_concorrentes",
  ]);
  const nomes = useNomesConcorrentes(dados?.admin_concorrentes);
  const navegar = useNavigate();
  const iniciais = useFiltrosDoEndereco();
  const linhas = dados?.admin_controle ?? [];
  return (
    <Pagina
      sobretitulo="Tema 1130"
      titulo="Todas as cidades, uma por linha"
      descricao="O que temos de cada cidade: valor, situação, se pode enviar, quem está levando e se há concorrente. Use os filtros ou a busca; clique numa cidade para abrir tudo dela."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && linhas.length === 0}
      onRecarregar={recarregar}
    >
      <div className="space-y-4">
        <Tabela
          linhas={linhas}
          colunas={colunasCidade(nomes)}
          buscaEm={BUSCA_CIDADE}
          filtros={FILTROS_CIDADE}
          filtrosIniciais={iniciais}
          chaveDaLinha={(l) => s(l, "chave")}
          aoClicar={(l) => navegar(caminhoCidade(s(l, "chave")))}
          nomeCsv="cidades-tema-1130"
          unidade={["cidade", "cidades"]}
          ordemInicial={{ chave: "valor_conservador", asc: false }}
        />
        <Legenda grupos={LEGENDA_CIDADE} />
      </div>
    </Pagina>
  );
}

// ── Tema 1130 · Estudos ──────────────────────────────────────────────────────
export function Estudos() {
  const { dados, erro, carregando, recarregar } = useVarios<{
    admin_estudos?: Linha[];
    admin_controle?: Linha[];
    admin_concorrentes?: Linha[];
  }>(["admin_estudos", "admin_controle", "admin_concorrentes"]);
  const nomes = useNomesConcorrentes(dados?.admin_concorrentes);
  const navegar = useNavigate();
  const iniciais = useFiltrosDoEndereco();
  const linhas = useMemo(() => {
    const porPasta = new Map((dados?.admin_controle ?? []).map((c) => [s(c, "pasta"), c]));
    return (dados?.admin_estudos ?? []).map((e) => {
      const c = porPasta.get(s(e, "pasta")) ?? {};
      return {
        ...c,
        ...e,
        chave: s(c, "chave") || s(e, "pasta"),
        valor_conservador: e.minimo,
        valor_provavel: e.provavel,
        n_pecas: ((e.pecas as Linha[]) ?? []).length,
      } as Linha;
    });
  }, [dados]);

  const extras: Coluna[] = [
    { chave: "maximo", titulo: "Valor máximo", direita: true, oculta: true, render: (l) => reais(l.maximo), ordenarPor: (l) => n(l, "maximo"), soma: "reais" },
    { chave: "judicial", titulo: "Só pela via judicial", direita: true, oculta: true, render: (l) => reais(l.judicial), ordenarPor: (l) => n(l, "judicial"), soma: "reais" },
    { chave: "estanc_anual", titulo: "Daqui para frente, por ano", direita: true, oculta: true, render: (l) => reais(l.estanc_anual), ordenarPor: (l) => n(l, "estanc_anual"), soma: "reais" },
    { chave: "n_pecas", titulo: "Peças para baixar", direita: true, oculta: true, render: (l) => numero(l.n_pecas), soma: "numero" },
  ];
  const colunas: Coluna[] = [...colunasCidade(nomes).map((c) => (c.chave === "selo_classe" ? { ...c, oculta: false } : c)), ...extras];

  return (
    <Pagina
      sobretitulo="Tema 1130"
      titulo="Os estudos de cada cidade"
      descricao="Uma linha por cidade com estudo vigente: quanto ele achou, se foi aprovado e se já pode ir ao cliente. Clique numa cidade para ver os valores ano a ano e baixar as peças."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && linhas.length === 0}
      textoVazio="Ainda não há estudos no banco: a carga dos estudos ainda não foi feita."
      onRecarregar={recarregar}
    >
      <div className="space-y-4">
        <Tabela
          linhas={linhas}
          colunas={colunas}
          buscaEm={[...BUSCA_CIDADE, "pasta", "run_dir", "selo_classe"]}
          filtros={[
            ...FILTROS_CIDADE.slice(0, 3),
            { chave: "selo", titulo: "Selo", valor: (l) => selo(l.selo_classe).rotulo },
            ...FILTROS_CIDADE.slice(3),
          ]}
          filtrosIniciais={iniciais}
          chaveDaLinha={(l) => s(l, "run_dir") || s(l, "pasta")}
          aoClicar={(l) => navegar(caminhoCidade(s(l, "chave")))}
          nomeCsv="estudos-tema-1130"
          unidade={["estudo", "estudos"]}
          ordemInicial={{ chave: "valor_conservador", asc: false }}
        />
        <Legenda grupos={[...LEGENDA_CIDADE, { titulo: "Selo do estudo", itens: LEGENDA_SELOS }]} />
      </div>
    </Pagina>
  );
}

// ── Tema 1130 · Concorrentes e contratos ─────────────────────────────────────
export function Concorrentes() {
  const { dados, erro, carregando, recarregar } = useVarios<{ admin_concorrentes?: Linha[]; admin_controle?: Linha[] }>([
    "admin_concorrentes",
    "admin_controle",
  ]);
  const navegar = useNavigate();
  const [visao, setVisao] = useState<"contratos" | "concorrentes">("contratos");
  const porIbge = useMemo(
    () => new Map((dados?.admin_controle ?? []).filter((c) => c.municipio_ibge).map((c) => [Number(c.municipio_ibge), c])),
    [dados],
  );
  const lista = dados?.admin_concorrentes ?? [];
  const contratos = useMemo(
    () =>
      lista.flatMap((c) =>
        ((c.contratos as Linha[]) ?? []).map((k) => {
          const cid = k.municipio_ibge ? porIbge.get(Number(k.municipio_ibge)) : undefined;
          return {
            ...k,
            concorrente: s(c, "nome"),
            concorrente_slug: s(c, "slug"),
            chave_cidade: cid ? s(cid, "chave") : "",
            parceiro: cid ? cid.parceiro : null,
            valor_conservador: cid ? cid.valor_conservador : null,
            status_crm: cid ? cid.status_crm : null,
          } as Linha;
        }),
      ),
    [lista, porIbge],
  );
  const colConc: Coluna[] = [
    { chave: "nome", titulo: "Concorrente", render: (l) => <span className="font-medium text-primary-dark">{s(l, "nome")}</span> },
    { chave: "uf_sede", titulo: "Sede", render: (l) => texto(l.uf_sede) },
    { chave: "tipo", titulo: "Tipo", render: (l) => texto(l.tipo) },
    { chave: "percentual_honorario", titulo: "Honorário", render: (l) => texto(l.percentual_honorario) },
    { chave: "modelo_cobranca", titulo: "Como cobra", oculta: true, render: (l) => texto(l.modelo_cobranca) },
    { chave: "cnpj", titulo: "CNPJ", oculta: true, render: (l) => texto(l.cnpj) },
    {
      chave: "contratos",
      titulo: "Contratos achados",
      direita: true,
      render: (l) => numero((l.contratos as Linha[])?.length ?? 0),
      csv: (l) => String((l.contratos as Linha[])?.length ?? 0),
      ordenarPor: (l) => (l.contratos as Linha[])?.length ?? 0,
      soma: (v) => numero(v.reduce((a, l) => a + ((l.contratos as Linha[])?.length ?? 0), 0)),
    },
    { chave: "observacao", titulo: "Observação", oculta: true, larga: true, render: (l) => texto(l.observacao) },
  ];
  const colContr: Coluna[] = [
    {
      chave: "municipio_txt",
      titulo: "Onde",
      render: (l) =>
        l.chave_cidade ? (
          <Link to={caminhoCidade(s(l, "chave_cidade"))} onClick={(e) => e.stopPropagation()} className="font-medium text-primary-dark hover:text-primary hover:underline">
            {texto(l.municipio_txt ?? l.ente)}
          </Link>
        ) : (
          <span className="font-medium">{texto(l.municipio_txt ?? l.ente)}</span>
        ),
      csv: (l) => texto(l.municipio_txt ?? l.ente),
    },
    { chave: "uf", titulo: "UF" },
    { chave: "concorrente", titulo: "Concorrente" },
    { chave: "data_contrato", titulo: "Data do contrato", render: (l) => data(l.data_contrato), ordenarPor: (l) => dataOrdem(l.data_contrato) },
    { chave: "situacao", titulo: "Situação do contrato", render: (l) => texto(l.situacao) },
    { chave: "valor_ou_percentual", titulo: "Valor ou %", render: (l) => texto(l.valor_ou_percentual) },
    { chave: "parceiro", titulo: "Nosso parceiro lá", render: (l) => texto(l.parceiro) },
    { chave: "status_crm", titulo: "Nossa etapa", render: (l) => (l.chave_cidade ? <Etiqueta r={etapa(l.status_crm)} /> : "—"), csv: (l) => (l.chave_cidade ? etapa(l.status_crm).rotulo : "") },
    { chave: "valor_conservador", titulo: "Nosso valor conservador", direita: true, render: (l) => reais(l.valor_conservador), ordenarPor: (l) => n(l, "valor_conservador"), soma: "reais" },
    { chave: "objeto", titulo: "Objeto", oculta: true, larga: true, render: (l) => texto(l.objeto) },
    { chave: "pagamento_exito_localizado", titulo: "Pagamento de êxito achado?", oculta: true, render: (l) => texto(l.pagamento_exito_localizado) },
    { chave: "valor_pago", titulo: "Valor pago", oculta: true, render: (l) => texto(l.valor_pago) },
    { chave: "observacao", titulo: "Observação (com link do PNCP)", oculta: true, larga: true, render: (l) => <ComLinks valor={l.observacao} />, csv: (l) => s(l, "observacao") },
  ];
  const abas = (
    <div className="inline-flex rounded-xl border border-border bg-card p-1 text-sm">
      {(["contratos", "concorrentes"] as const).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => setVisao(v)}
          className={cn("rounded-lg px-4 py-2", visao === v ? "bg-primary text-primary-foreground" : "hover:bg-secondary")}
        >
          {v === "concorrentes" ? `Os concorrentes (${lista.length})` : `Os contratos, cidade a cidade (${contratos.length})`}
        </button>
      ))}
    </div>
  );
  return (
    <Pagina
      sobretitulo="Tema 1130"
      titulo="Quem mais vende a recuperação do IRRF"
      descricao="Escritórios e empresas que oferecem a mesma recuperação às prefeituras, e os contratos achados em cada cidade (com o link do Portal Nacional de Contratações Públicas, o PNCP, quando houver)."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && lista.length === 0}
      onRecarregar={recarregar}
    >
      <div className="space-y-4">
        {abas}
        {visao === "concorrentes" ? (
          <Tabela
            key="conc"
            linhas={lista}
            colunas={colConc}
            buscaEm={["nome", "slug", "cnpj", "uf_sede", "tipo", "observacao"]}
            filtros={[{ chave: "uf_sede", titulo: "Sede" }, { chave: "tipo", titulo: "Tipo" }]}
            chaveDaLinha={(l) => s(l, "slug")}
            nomeCsv="concorrentes"
            unidade={["concorrente", "concorrentes"]}
            ordemInicial={{ chave: "contratos", asc: false }}
            detalhe={(l) => (
              <ul className="space-y-2 text-sm">
                {((l.contratos as Linha[]) ?? []).map((k, i) => (
                  <li key={i} className="rounded-lg border border-border bg-card px-4 py-3">
                    <span className="font-medium">
                      {texto(k.municipio_txt ?? k.ente)}/{texto(k.uf)}
                    </span>{" "}
                    · {data(k.data_contrato)} · {texto(k.situacao)} · {texto(k.valor_ou_percentual)}
                    <div className="mt-1 text-xs text-muted-foreground">
                      <ComLinks valor={k.observacao} />
                    </div>
                  </li>
                ))}
                {!((l.contratos as Linha[]) ?? []).length && <li className="text-muted-foreground">Nenhum contrato achado deste concorrente.</li>}
              </ul>
            )}
          />
        ) : (
          <Tabela
            key="contr"
            linhas={contratos}
            colunas={colContr}
            buscaEm={["municipio_txt", "ente", "uf", "concorrente", "objeto", "observacao", "situacao", "parceiro"]}
            filtros={[
              { chave: "uf", titulo: "UF" },
              { chave: "situacao", titulo: "Situação do contrato" },
              { chave: "concorrente", titulo: "Concorrente" },
              { chave: "nossa", titulo: "Cidade nossa?", valor: (l) => (l.chave_cidade ? "está no nosso controle" : "fora do controle") },
            ]}
            chaveDaLinha={(l, i) => `${s(l, "concorrente_slug")}-${i}`}
            aoClicar={(l) => (l.chave_cidade ? navegar(caminhoCidade(s(l, "chave_cidade"))) : undefined)}
            nomeCsv="contratos-de-concorrentes"
            unidade={["contrato", "contratos"]}
            ordemInicial={{ chave: "data_contrato", asc: false }}
          />
        )}
      </div>
    </Pagina>
  );
}

// ── Tema 1130 · Quem decide nas 30 maiores ───────────────────────────────────
export function Decisores() {
  const { dados, erro, carregando, recarregar } = useVarios<{ admin_decisores?: Linha[]; admin_controle?: Linha[] }>([
    "admin_decisores",
    "admin_controle",
  ]);
  const navegar = useNavigate();
  const linhas = useMemo(() => {
    const porIbge = new Map((dados?.admin_controle ?? []).filter((c) => c.municipio_ibge).map((c) => [Number(c.municipio_ibge), c]));
    return (dados?.admin_decisores ?? []).map((d) => {
      const c = d.ibge ? porIbge.get(Number(d.ibge)) : undefined;
      return { ...d, chave: c ? s(c, "chave") : "", parceiro: c ? c.parceiro : null } as Linha;
    });
  }, [dados]);
  const colunas: Coluna[] = [
    { chave: "ordem", titulo: "Nº", direita: true, ordenarPor: (l) => n(l, "ordem") },
    {
      chave: "cidade",
      titulo: "Cidade",
      render: (l) =>
        l.chave ? (
          <Link to={caminhoCidade(s(l, "chave"))} onClick={(e) => e.stopPropagation()} className="font-medium text-primary-dark hover:text-primary hover:underline">
            {s(l, "cidade")}
          </Link>
        ) : (
          <span className="font-medium">{s(l, "cidade")}</span>
        ),
      csv: (l) => s(l, "cidade"),
    },
    { chave: "uf", titulo: "UF" },
    { chave: "cargo", titulo: "Cargo", render: (l) => texto(l.cargo) },
    { chave: "nome", titulo: "Nome", render: (l) => <span className="font-medium">{texto(l.nome)}</span>, csv: (l) => s(l, "nome") },
    { chave: "contato_institucional", titulo: "Contato oficial", larga: true, render: (l) => texto(l.contato_institucional) },
    { chave: "piso_selado_valor", titulo: "Valor conservador", direita: true, render: (l) => reais(l.piso_selado_valor), ordenarPor: (l) => n(l, "piso_selado_valor") },
    { chave: "status_crm", titulo: "Etapa do CRM", render: (l) => <Etiqueta r={etapa(l.status_crm)} />, csv: (l) => etapa(l.status_crm).rotulo },
    { chave: "pode_enviar", titulo: "Pode enviar?", render: (l) => <Etiqueta r={podeEnviar(l.pode_enviar)} />, csv: (l) => podeEnviar(l.pode_enviar).rotulo },
    { chave: "fonte", titulo: "Fonte", render: (l) => <LinkExterno href={l.fonte}>página oficial</LinkExterno>, csv: (l) => s(l, "fonte") },
    { chave: "parceiro", titulo: "Parceiro", oculta: true, render: (l) => texto(l.parceiro) },
    { chave: "situacao_da_informacao", titulo: "A informação está…", oculta: true, render: (l) => texto(l.situacao_da_informacao) },
    { chave: "data_da_fonte", titulo: "Quando foi lida", oculta: true, render: (l) => texto(l.data_da_fonte) },
    { chave: "placar", titulo: "Placar da fonte", oculta: true, render: (l) => texto(l.placar) },
  ];
  return (
    <Pagina
      sobretitulo="Tema 1130"
      titulo="Quem decide nas 30 cidades de maior valor"
      descricao="Prefeito, finanças e jurídico de cada uma, com o contato oficial e a página de onde veio cada nome. Clique numa linha para abrir a cidade."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && linhas.length === 0}
      onRecarregar={recarregar}
    >
      <Tabela
        linhas={linhas}
        colunas={colunas}
        buscaEm={["cidade", "uf", "cargo", "nome", "contato_institucional", "situacao_da_informacao"]}
        filtros={[
          { chave: "cidade", titulo: "Cidade" },
          { chave: "cargo", titulo: "Cargo" },
          { chave: "etapa", titulo: "Etapa do CRM", valor: (l) => etapa(l.status_crm).rotulo, ordem: ORDEM_ETAPAS },
        ]}
        chaveDaLinha={(l, i) => `${s(l, "ordem")}-${s(l, "cargo")}-${i}`}
        aoClicar={(l) => (l.chave ? navegar(caminhoCidade(s(l, "chave"))) : undefined)}
        nomeCsv="quem-decide-30-maiores"
        unidade={["pessoa", "pessoas"]}
        ordemInicial={{ chave: "ordem", asc: true }}
      />
    </Pagina>
  );
}

// ── CRM · Visão geral (o funil) ──────────────────────────────────────────────
export function CrmVisao() {
  const { dados, erro, carregando, recarregar } = useVarios<{ admin_controle?: Linha[]; admin_concorrentes?: Linha[] }>([
    "admin_controle",
    "admin_concorrentes",
  ]);
  const nomes = useNomesConcorrentes(dados?.admin_concorrentes);
  const navegar = useNavigate();
  const iniciais = useFiltrosDoEndereco();
  const linhas = useMemo(() => (dados?.admin_controle ?? []).filter((l) => l.no_cadastro), [dados]);
  const grupos = useMemo(() => {
    const m = new Map<string, { n: number; valor: number; prontas: number; conc: number }>();
    for (const l of linhas) {
      const e = etapa(l.status_crm).rotulo;
      const g = m.get(e) ?? { n: 0, valor: 0, prontas: 0, conc: 0 };
      g.n += 1;
      g.valor += Number(l.valor_conservador) || 0;
      if (s(l, "pode_enviar").toUpperCase() === "SIM") g.prontas += 1;
      if (l.tem_concorrente) g.conc += 1;
      m.set(e, g);
    }
    return [...ORDEM_ETAPAS, ...[...m.keys()].filter((k) => !ORDEM_ETAPAS.includes(k))].filter((e) => m.has(e)).map((e) => [e, m.get(e)!] as const);
  }, [linhas]);
  const emNeg = grupos.filter(([e]) => EM_NEGOCIACAO.includes(e));
  return (
    <Pagina
      sobretitulo="CRM"
      titulo="As cidades do Cadastro, etapa por etapa"
      descricao="Onde está cada cidade do seu Cadastro na venda (a coluna «Status CRM»). Clique numa etapa para ver as cidades dela. O CRM para anotar contatos chega na fase 2; por enquanto é só leitura."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && linhas.length === 0}
      onRecarregar={recarregar}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Cartao tom="destaque" titulo="Cidades no Cadastro" valor={numero(linhas.length)} detalhe={<>somam {reaisCurto(linhas.reduce((a, l) => a + (Number(l.valor_conservador) || 0), 0))}</>} />
          <Cartao
            titulo="Em negociação"
            valor={numero(emNeg.reduce((a, [, g]) => a + g.n, 0))}
            detalhe={<>somam {reaisCurto(emNeg.reduce((a, [, g]) => a + g.valor, 0))}</>}
          />
          <Cartao tom="verde" titulo="Prontas para enviar" valor={numero(grupos.reduce((a, [, g]) => a + g.prontas, 0))} para={`?envio=${encodeURIComponent("Pode enviar")}`} />
          <Cartao titulo="Com concorrente" valor={numero(grupos.reduce((a, [, g]) => a + g.conc, 0))} para={`?concorrente=${encodeURIComponent("com concorrente")}`} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {grupos.map(([e, g]) => (
            <Link
              key={e}
              to={iniciais.etapa === e ? "?" : `?etapa=${encodeURIComponent(e)}`}
              className={cn(
                "rounded-2xl border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md",
                iniciais.etapa === e ? "border-primary ring-2 ring-primary/30" : "border-border",
              )}
            >
              <div className="flex items-center gap-2 text-sm font-medium">
                <span className={cn("h-2.5 w-2.5 rounded-full", corEtapa(e))} /> {e}
              </div>
              <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-primary-dark">{numero(g.n)}</p>
              <p className="text-sm text-muted-foreground">{reaisCurto(g.valor)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{numero(g.prontas)} prontas</p>
            </Link>
          ))}
        </div>
        <Tabela
          linhas={linhas}
          colunas={colunasCidade(nomes).map((c) => (["responsavel", "sub_parceiro"].includes(c.chave) ? { ...c, oculta: false } : c))}
          buscaEm={BUSCA_CIDADE}
          filtros={[...FILTROS_CIDADE, { chave: "responsavel", titulo: "Responsável" }]}
          filtrosIniciais={iniciais}
          chaveDaLinha={(l) => s(l, "chave")}
          aoClicar={(l) => navegar(caminhoCidade(s(l, "chave")))}
          nomeCsv="crm-cidades-do-cadastro"
          unidade={["cidade", "cidades"]}
          ordemInicial={{ chave: "valor_conservador", asc: false }}
        />
        <Legenda grupos={LEGENDA_CIDADE} />
      </div>
    </Pagina>
  );
}

import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Pagina, Tabela, type Coluna } from "./Tabela";
import { ComLinks, data, dataOrdem, numero, reais, texto, useVarios, type Linha } from "./dados";
import { Etiqueta, Legenda, LEGENDA_ENVIO, LEGENDA_ETAPAS, LEGENDA_SELOS, LEGENDA_SITUACOES, ORDEM_ETAPAS, podeEnviar, selo } from "./rotulos";
import { BUSCA_CIDADE, ContatoClicavel, LinkExterno, aConfirmar, caminhoCidade, colunasCidade, filtrosCidade, n, s, useNomesConcorrentes } from "./comum";
import { etapaViva, mapaCrm } from "./contas";
import { useAlvos } from "./crm";

// ============================================================================
// As listas do Tema 1130. Cada linha de cidade abre a página da cidade; cada
// tabela tem informações a escolher, totais e «Baixar planilha».
// ============================================================================

const LEGENDA_CIDADE = [
  { titulo: "Etapa da venda", itens: LEGENDA_ETAPAS },
  { titulo: "Estudo", itens: LEGENDA_SITUACOES },
  { titulo: "Pode enviar?", itens: LEGENDA_ENVIO },
];

function useFiltrosDoEndereco() {
  const [params] = useSearchParams();
  return useMemo(() => Object.fromEntries([...params.entries()]), [params]);
}

// ── Tema 1130 · Cidades (o controle por cidade) ──────────────────────────────
export function Cidades() {
  const { dados, erro, carregando, recarregar, lidoEm } = useVarios<{ admin_controle?: Linha[]; admin_concorrentes?: Linha[] }>([
    "admin_controle",
    "admin_concorrentes",
  ]);
  const nomes = useNomesConcorrentes(dados?.admin_concorrentes);
  const crm = mapaCrm(useAlvos().dados);
  const navegar = useNavigate();
  const iniciais = useFiltrosDoEndereco();
  const linhas = dados?.admin_controle ?? [];
  return (
    <Pagina
      sobretitulo="Tema 1130"
      titulo="Todas as cidades"
      descricao="Todas as cidades que a SBA acompanha, da maior para a menor em valor, com quem está vendendo e se já pode ir ao cliente. Toque numa cidade para ver tudo dela."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && linhas.length === 0}
      onRecarregar={recarregar}
      lidoEm={lidoEm}
    >
      <div className="space-y-4">
        <Tabela
          linhas={linhas}
          colunas={colunasCidade(nomes, { crm })}
          buscaEm={BUSCA_CIDADE}
          filtros={filtrosCidade(crm)}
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
  const { dados, erro, carregando, recarregar, lidoEm } = useVarios<{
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
    { chave: "judicial", titulo: "Só na Justiça", direita: true, oculta: true, render: (l) => reais(l.judicial), ordenarPor: (l) => n(l, "judicial"), soma: "reais" },
    { chave: "estanc_anual", titulo: "A cada ano, daqui em diante", direita: true, oculta: true, render: (l) => reais(l.estanc_anual), ordenarPor: (l) => n(l, "estanc_anual"), soma: "reais" },
    { chave: "n_pecas", titulo: "Documentos para baixar", direita: true, oculta: true, render: (l) => numero(l.n_pecas), soma: "numero" },
  ];
  const crm = mapaCrm(useAlvos().dados);
  const colunas: Coluna[] = [
    ...colunasCidade(nomes, { crm }).map((c) => (c.chave === "selo_classe" ? { ...c, oculta: false, celular: "etiqueta" as const } : c)),
    ...extras,
  ];

  return (
    <Pagina
      sobretitulo="Tema 1130"
      titulo="Cidades com estudo"
      descricao="Só as cidades que já têm estudo: quanto ele achou, se foi aprovado e se já pode ir ao cliente. Toque para ver ano a ano e baixar os documentos."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && linhas.length === 0}
      textoVazio="Ainda não há estudos para mostrar."
      onRecarregar={recarregar}
      lidoEm={lidoEm}
    >
      <div className="space-y-4">
        <Tabela
          linhas={linhas}
          colunas={colunas}
          buscaEm={[...BUSCA_CIDADE, "pasta", "run_dir", "selo_classe"]}
          filtros={[
            ...filtrosCidade(crm).slice(0, 3),
            { chave: "selo", titulo: "Aprovação", valor: (l) => selo(l.selo_classe).rotulo },
            ...filtrosCidade(crm).slice(3),
          ]}
          filtrosIniciais={iniciais}
          chaveDaLinha={(l) => s(l, "run_dir") || s(l, "pasta")}
          aoClicar={(l) => navegar(caminhoCidade(s(l, "chave")))}
          nomeCsv="estudos-tema-1130"
          unidade={["estudo", "estudos"]}
          ordemInicial={{ chave: "valor_conservador", asc: false }}
        />
        <Legenda grupos={[...LEGENDA_CIDADE, { titulo: "Aprovação do estudo", itens: LEGENDA_SELOS }]} />
      </div>
    </Pagina>
  );
}

// ── Tema 1130 · Concorrentes e contratos ─────────────────────────────────────
export function Concorrentes() {
  const { dados, erro, carregando, recarregar, lidoEm } = useVarios<{ admin_concorrentes?: Linha[]; admin_controle?: Linha[] }>([
    "admin_concorrentes",
    "admin_controle",
  ]);
  const navegar = useNavigate();
  const crm = mapaCrm(useAlvos().dados);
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
            linha_cidade: cid ?? null,
          } as Linha;
        }),
      ),
    [lista, porIbge],
  );
  const colConc: Coluna[] = [
    { chave: "nome", titulo: "Concorrente", render: (l) => <span className="font-medium text-primary-dark">{s(l, "nome")}</span> },
    { chave: "uf_sede", titulo: "Sede", render: (l) => texto(l.uf_sede) },
    { chave: "tipo", titulo: "Tipo", render: (l) => texto(l.tipo) },
    { chave: "percentual_honorario", titulo: "Quanto cobram", render: (l) => texto(l.percentual_honorario) },
    { chave: "modelo_cobranca", titulo: "Como cobra", oculta: true, render: (l) => texto(l.modelo_cobranca) },
    { chave: "cnpj", titulo: "CNPJ", oculta: true, render: (l) => texto(l.cnpj) },
    {
      chave: "contratos",
      titulo: "Contratos encontrados",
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
      titulo: "Cidade",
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
    { chave: "uf", titulo: "Estado" },
    { chave: "concorrente", titulo: "Concorrente", celular: "texto" },
    { chave: "data_contrato", titulo: "Data do contrato", celular: "texto", render: (l) => data(l.data_contrato), ordenarPor: (l) => dataOrdem(l.data_contrato) },
    { chave: "situacao", titulo: "Situação do contrato", render: (l) => texto(l.situacao) },
    { chave: "valor_ou_percentual", titulo: "Valor ou percentual", celular: "texto", render: (l) => texto(l.valor_ou_percentual) },
    { chave: "parceiro", titulo: "Nosso parceiro lá", render: (l) => texto(l.parceiro) },
    {
      chave: "status_crm",
      titulo: "Nossa etapa da venda",
      celular: "etiqueta",
      render: (l) => (l.linha_cidade ? <Etiqueta r={etapaViva(l.linha_cidade as Linha, crm)} /> : "—"),
      csv: (l) => (l.linha_cidade ? etapaViva(l.linha_cidade as Linha, crm).rotulo : ""),
    },
    { chave: "valor_conservador", titulo: "Nosso valor mínimo", direita: true, celular: "valor", render: (l) => reais(l.valor_conservador), ordenarPor: (l) => n(l, "valor_conservador"), soma: "reais" },
    { chave: "objeto", titulo: "Objeto", oculta: true, larga: true, render: (l) => texto(l.objeto) },
    { chave: "pagamento_exito_localizado", titulo: "Já receberam pelo resultado?", oculta: true, render: (l) => texto(l.pagamento_exito_localizado) },
    { chave: "valor_pago", titulo: "Valor pago", oculta: true, render: (l) => texto(l.valor_pago) },
    { chave: "observacao", titulo: "Observação (com link do contrato)", oculta: true, larga: true, render: (l) => <ComLinks valor={l.observacao} />, csv: (l) => s(l, "observacao") },
  ];
  const abas = (
    <div className="inline-flex rounded-xl border border-border bg-card p-1 text-sm">
      {(["contratos", "concorrentes"] as const).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => setVisao(v)}
          className={cn("min-h-11 rounded-lg px-4 py-2", visao === v ? "bg-primary text-primary-foreground" : "hover:bg-secondary")}
        >
          {v === "concorrentes" ? `Concorrentes (${lista.length})` : `Contratos por cidade (${contratos.length})`}
        </button>
      ))}
    </div>
  );
  return (
    <Pagina
      sobretitulo="Tema 1130"
      titulo="Concorrentes"
      descricao="Quem mais oferece esta recuperação às prefeituras e onde já tem contrato, com o link do contrato quando houver. Serve para saber onde chegamos tarde."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && lista.length === 0}
      onRecarregar={recarregar}
      lidoEm={lidoEm}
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
                    <div className="mt-1 text-[13px] text-muted-foreground">
                      <ComLinks valor={k.observacao} />
                    </div>
                  </li>
                ))}
                {!((l.contratos as Linha[]) ?? []).length && <li className="text-muted-foreground">Nenhum contrato encontrado deste concorrente.</li>}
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
              { chave: "uf", titulo: "Estado" },
              { chave: "situacao", titulo: "Situação do contrato" },
              { chave: "concorrente", titulo: "Concorrente" },
              { chave: "nossa", titulo: "Está na nossa lista?", valor: (l) => (l.chave_cidade ? "sim" : "não") },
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
  const { dados, erro, carregando, recarregar, lidoEm } = useVarios<{ admin_decisores?: Linha[]; admin_controle?: Linha[] }>([
    "admin_decisores",
    "admin_controle",
  ]);
  const navegar = useNavigate();
  const crm = mapaCrm(useAlvos().dados);
  const etapaDe = (l: Linha) => (l.linha_cidade ? etapaViva(l.linha_cidade as Linha, crm) : etapaViva({ no_cadastro: false }));
  const linhas = useMemo(() => {
    const porIbge = new Map((dados?.admin_controle ?? []).filter((c) => c.municipio_ibge).map((c) => [Number(c.municipio_ibge), c]));
    return (dados?.admin_decisores ?? []).map((d) => {
      const c = d.ibge ? porIbge.get(Number(d.ibge)) : undefined;
      return { ...d, chave: c ? s(c, "chave") : "", parceiro: c ? c.parceiro : null, linha_cidade: c ?? null } as Linha;
    });
  }, [dados]);
  const colunas: Coluna[] = [
    { chave: "ordem", titulo: "Posição", direita: true, ordenarPor: (l) => n(l, "ordem") },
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
    { chave: "uf", titulo: "Estado" },
    { chave: "cargo", titulo: "Cargo", celular: "texto", render: (l) => texto(l.cargo) },
    { chave: "nome", titulo: "Nome", celular: "texto", render: (l) => <span className="font-medium">{aConfirmar(l.nome)}</span>, csv: (l) => s(l, "nome") },
    { chave: "contato_institucional", titulo: "Contato oficial", larga: true, celular: "texto", render: (l) => <ContatoClicavel valor={l.contato_institucional} /> },
    { chave: "piso_selado_valor", titulo: "Valor mínimo", direita: true, render: (l) => reais(l.piso_selado_valor), ordenarPor: (l) => n(l, "piso_selado_valor") },
    { chave: "status_crm", titulo: "Etapa da venda", render: (l) => <Etiqueta r={etapaDe(l)} />, csv: (l) => etapaDe(l).rotulo },
    { chave: "pode_enviar", titulo: "Pode enviar?", render: (l) => <Etiqueta r={podeEnviar(l.pode_enviar)} />, csv: (l) => podeEnviar(l.pode_enviar).rotulo },
    { chave: "fonte", titulo: "Fonte", render: (l) => <LinkExterno href={l.fonte}>página oficial</LinkExterno>, csv: (l) => s(l, "fonte") },
    { chave: "parceiro", titulo: "Parceiro", oculta: true, render: (l) => texto(l.parceiro) },
    { chave: "situacao_da_informacao", titulo: "Confirmação", oculta: true, render: (l) => aConfirmar(l.situacao_da_informacao) },
    { chave: "data_da_fonte", titulo: "Conferido em", oculta: true, render: (l) => texto(l.data_da_fonte) },
  ];
  return (
    <Pagina
      sobretitulo="Tema 1130"
      titulo="Quem decide nas 30 cidades de maior valor"
      descricao="Prefeito, secretário de finanças e jurídico de cada uma, com o contato oficial. Toque no telefone ou no e-mail para falar direto."
      carregando={carregando}
      erro={erro}
      vazio={!!dados && linhas.length === 0}
      onRecarregar={recarregar}
      lidoEm={lidoEm}
    >
      <Tabela
        linhas={linhas}
        colunas={colunas}
        buscaEm={["cidade", "uf", "cargo", "nome", "contato_institucional", "situacao_da_informacao"]}
        filtros={[
          { chave: "cidade", titulo: "Cidade" },
          { chave: "cargo", titulo: "Cargo" },
          { chave: "etapa", titulo: "Etapa da venda", valor: (l) => etapaDe(l).rotulo, ordem: ORDEM_ETAPAS },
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

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, FileText, FolderOpen, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Pagina } from "./Tabela";
import { baixarPeca, ComLinks, data, mensagemDeErro, numero, reais, reaisCurto, semAcento, texto, useDados, useVarios, type Linha } from "./dados";
import { Etiqueta, podeEnviar, selo, situacao } from "./rotulos";
import { ROTULO_SBA, classeParceiro, etapaViva, grupoParceiro, mapaCrm, quandoTexto, diasAte } from "./contas";
import { BASE_PARCEIROS, Bloco, Campos, ContatoClicavel, LinkExterno, Recolhivel, aConfirmar, anosTexto, caminhoParceiro, n, s, useNomesConcorrentes } from "./comum";
import { ListaDoTempo, useAlvos, useAoMudarCrm, useRegistrar } from "./crm";

// ============================================================================
// A página da cidade: tudo o que a SBA sabe de UMA prefeitura, num lugar só.
// No topo, grudado: valor mínimo, etapa, pode enviar, parceiro, Drive e a
// proposta. Depois o próximo passo do CRM e a linha do tempo; o resto (ano a
// ano, aprovação, documentos, fontes) fica recolhido, a um toque.
// ============================================================================

type Dados = {
  admin_controle?: Linha[];
  admin_estudos?: Linha[];
  admin_concorrentes?: Linha[];
  admin_decisores?: Linha[];
  admin_consorcios?: Linha[];
};

const TIPO_PECA: Record<string, string> = {
  proposta: "Proposta inicial",
  "reunião": "Documento da reunião",
  levantamento: "Levantamento",
  memorial: "Memorial técnico",
  "análise interna": "Análise interna de oportunidade",
  trilha: "Registro da conferência",
};
const ACENTOS: Record<string, string> = {
  Oficio: "Ofício",
  Delegacao: "Delegação",
  Declaracao: "Declaração",
  Analise: "Análise",
  Tecnico: "Técnico",
  Reuniao: "Reunião",
  Inicial: "inicial",
};

/** O nome de gente de um documento: o tipo («Proposta inicial»), ou o nome do arquivo desmontado («Leia primeiro»). */
function nomeDoDocumento(p: Linha): string {
  const t = TIPO_PECA[s(p, "tipo")];
  if (t) return t;
  const arq = s(p, "nome_arquivo");
  const m = arq.match(/^[A-Z]+\d*[A-Z]?_([A-Za-z]+)_/);
  if (m) {
    const palavras = m[1].split(/(?=[A-Z])/).map((w) => ACENTOS[w] ?? w);
    return palavras.map((w, i) => (i === 0 ? w : w.toLowerCase())).join(" ");
  }
  return "Documento";
}

function formato(arq: string): string {
  if (/\.pdf$/i.test(arq)) return "PDF";
  if (/\.docx?$/i.test(arq)) return "Word";
  if (/\.xlsx?$/i.test(arq)) return "Excel";
  return "Arquivo";
}

/** Documentos agrupados: o .docx e o .pdf do mesmo documento numa linha só, com os botões «PDF» e «Word». */
function Documentos({ pecas }: { pecas: Linha[] }) {
  const [baixando, setBaixando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  if (!pecas.length) return <p className="text-[15px] text-muted-foreground">Ainda não há documentos desta cidade.</p>;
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
  const agrupar = (lista: Linha[]) => {
    const m = new Map<string, Linha[]>();
    for (const p of lista) {
      const base = s(p, "nome_arquivo").replace(/\.[^.]+$/, "");
      m.set(base, [...(m.get(base) ?? []), p]);
    }
    return [...m.entries()];
  };
  const grupos: [string, Linha[]][] = [
    ["Para o cliente", pecas.filter((p) => p.cliente)],
    ["Só para a SBA", pecas.filter((p) => !p.cliente)],
  ];
  return (
    <div className="space-y-5">
      {grupos.map(([titulo, lista]) =>
        lista.length ? (
          <div key={titulo}>
            <p className="mb-2 text-sm font-medium text-muted-foreground">
              {titulo} ({agrupar(lista).length})
            </p>
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
              {agrupar(lista).map(([base, arquivos]) => (
                <li key={base} className="flex flex-wrap items-center gap-3 px-3 py-2.5 sm:px-4">
                  <FileText className="h-5 w-5 shrink-0 text-primary/70" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{nomeDoDocumento(arquivos[0])}</p>
                    <p className="truncate text-[13px] text-muted-foreground">{base}</p>
                  </div>
                  <div className="flex gap-2">
                    {arquivos.map((p) => (
                      <button
                        key={s(p, "sha256") + s(p, "caminho_repo")}
                        type="button"
                        disabled={!p.storage_path || baixando !== null}
                        title={p.storage_path ? `Baixar em ${formato(s(p, "nome_arquivo"))}` : "Este documento ainda não está disponível"}
                        onClick={() => baixar(p)}
                        className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary-dark disabled:opacity-40"
                      >
                        <Download className="h-4 w-4" />
                        {baixando === s(p, "sha256") ? "Abrindo…" : p.storage_path ? formato(s(p, "nome_arquivo")) : "Indisponível"}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
      {erro && <p className="text-sm text-red-700">{erro}</p>}
    </div>
  );
}

function Exercicios({ exercicios }: { exercicios: Linha[] }) {
  const maior = Math.max(1, ...exercicios.map((e) => Number(e.cons) || 0));
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-muted-foreground">
            <th className="pb-2 pr-4 font-medium">Ano</th>
            <th className="pb-2 pr-4 text-right font-medium">Mínimo do ano</th>
            <th className="hidden pb-2 pr-4 font-medium sm:table-cell" />
            <th className="hidden pb-2 text-right font-medium sm:table-cell">Máximo do ano</th>
          </tr>
        </thead>
        <tbody>
          {exercicios.map((e) => (
            <tr key={s(e, "ano")} className="border-t border-border/70">
              <td className="py-2 pr-4 font-medium">{s(e, "ano")}</td>
              <td className="py-2 pr-4 text-right tabular-nums">{reais(e.cons)}</td>
              <td className="hidden w-1/3 py-2 pr-4 sm:table-cell">
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${((Number(e.cons) || 0) / maior) * 100}%` }} />
                </div>
              </td>
              <td className="hidden py-2 text-right tabular-nums text-muted-foreground sm:table-cell">{reais(e.teto)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-border font-semibold">
            <td className="pt-2 pr-4">Total</td>
            <td className="pt-2 pr-4 text-right tabular-nums">{reais(exercicios.reduce((a, e) => a + (Number(e.cons) || 0), 0))}</td>
            <td className="hidden sm:table-cell" />
            <td className="hidden sm:table-cell" />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

const ROTULO_FONTE: Record<string, string> = {
  estudo: "Estudo",
  cadastro: "Sua planilha (Cadastro)",
  fila: "Fila de estudos",
  congelamento: "Pausa",
  drive: "Pasta no Drive",
  concorrente: "Concorrentes",
  contrato_sba: "Contrato com a SBA",
  notas: "Notas da cidade",
  parado: "Parada até o parceiro",
};

function useLargo() {
  const q = "(min-width: 1024px)";
  const [largo, setLargo] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setLargo(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return largo;
}

export function Cidade() {
  const { chave: chaveUrl = "" } = useParams();
  const chave = decodeURIComponent(chaveUrl);
  const navegar = useNavigate();
  const largo = useLargo();
  const registrar = useRegistrar();
  const { dados, erro, carregando, recarregar, lidoEm } = useVarios<Dados>(["admin_controle", "admin_estudos", "admin_concorrentes", "admin_decisores", "admin_consorcios"]);
  const crm = useAlvos();
  const tempo = useDados<Linha[]>("admin_linha_do_tempo", { p_alvo: null, p_chave: chave, p_limite: 200 });
  useAoMudarCrm(crm.recarregar);
  useAoMudarCrm(tempo.recarregar);
  const nomes = useNomesConcorrentes(dados?.admin_concorrentes);
  const mapa = useMemo(() => mapaCrm(crm.dados), [crm.dados]);

  const tudo = useMemo(() => {
    if (!dados) return null;
    const c = (dados.admin_controle ?? []).find((l) => s(l, "chave") === chave || s(l, "pasta") === chave);
    const pasta = c ? s(c, "pasta") : chave;
    const e = (dados.admin_estudos ?? []).find((l) => pasta && s(l, "pasta") === pasta);
    if (!c && !e) return { c: undefined, e: undefined, contratos: [], decisores: [], consorcios: [] };
    const nome = s(c ?? e!, "nome");
    const uf = s(c ?? e!, "uf");
    const ibge = n(c ?? {}, "municipio_ibge") ?? n(e ?? {}, "ibge");
    const slugs = Array.isArray(c?.concorrentes) ? (c!.concorrentes as string[]) : [];
    const contratos = (dados.admin_concorrentes ?? []).flatMap((k) =>
      ((k.contratos as Linha[]) ?? [])
        .filter(
          (x) =>
            (ibge !== null && n(x, "municipio_ibge") === ibge) ||
            (slugs.includes(s(k, "slug")) && s(x, "uf") === uf && semAcento(s(x, "municipio_txt")) === semAcento(nome)),
        )
        .map((x): Linha => ({ ...x, concorrente: s(k, "nome"), honorario: k.percentual_honorario })),
    );
    const decisores = (dados.admin_decisores ?? []).filter(
      (d) => (ibge !== null && n(d, "ibge") === ibge) || (semAcento(s(d, "cidade")) === semAcento(nome) && s(d, "uf") === uf),
    );
    const consorcios = (dados.admin_consorcios ?? []).flatMap((k) =>
      ((k.municipios as Linha[]) ?? []).filter((m) => ibge !== null && n(m, "codigo_ibge") === ibge).map((m) => ({ consorcio: k, municipio: m })),
    );
    return { c, e, contratos, decisores, consorcios };
  }, [dados, chave]);

  const c = tudo?.c;
  const e = tudo?.e;
  const l: Linha = { ...(e ?? {}), ...(c ?? {}) };
  const nomeCidade = s(l, "nome") || chave;
  const alvo = mapa.get(s(l, "chave") || chave);
  const rEtapa = etapaViva(l, mapa);
  const rSelo = selo(c?.selo_classe ?? e?.selo_classe);
  const exercicios = ((e?.exercicios as Linha[]) ?? []).filter((x) => x.cons !== null && x.cons !== undefined);
  const pecas = (e?.pecas as Linha[]) ?? [];
  const proposta = pecas.find((p) => p.cliente && s(p, "tipo") === "proposta" && /\.pdf$/i.test(s(p, "nome_arquivo")) && p.storage_path) ?? pecas.find((p) => p.cliente && s(p, "tipo") === "proposta" && p.storage_path);
  const temValor = l.valor_conservador !== undefined && l.valor_conservador !== null;
  const classe = classeParceiro(l);
  const parceiroNome = grupoParceiro(l);

  // ── os blocos ──
  const resumo = (
    <div className="sticky top-14 z-10 -mx-4 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:shadow-sm">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div>
          <p className="text-[13px] text-muted-foreground">Valor mínimo</p>
          <p className="font-display text-xl font-semibold tabular-nums text-primary-dark sm:text-2xl">{temValor ? reaisCurto(l.valor_conservador) : "sem estudo"}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Etiqueta r={rEtapa} />
          <Etiqueta r={podeEnviar(l.pode_enviar)} />
        </div>
        <p className="text-[13px] text-muted-foreground">
          Parceiro: <span className="text-foreground">{classe === "vazio" ? "sem parceiro" : parceiroNome}</span>
        </p>
        <div className="flex gap-2 sm:ml-auto">
          {proposta && <BotaoBaixar p={proposta} />}
          {l.drive_link ? (
            <a href={String(l.drive_link)} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-medium hover:bg-secondary">
              <FolderOpen className="h-4 w-4" /> Drive
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );

  const blocoProximo = (
    <Bloco key="proximo" titulo="Próximo passo" className={cn(alvo && (diasAte(alvo.prox_data) ?? 1) < 0 && "border-red-300")}>
      {alvo ? (
        <div className="space-y-3">
          <p className="text-[15px]">{texto(alvo.prox_passo) === "—" ? <span className="text-muted-foreground">Nenhum próximo passo anotado.</span> : s(alvo, "prox_passo")}</p>
          <p className="text-[13px] text-muted-foreground">
            {alvo.prox_data ? `${data(alvo.prox_data)} · ${quandoTexto(alvo.prox_data)}` : "sem data"}
            {alvo.responsavel ? ` · com ${s(alvo, "responsavel")}` : ""}
          </p>
          <button type="button" onClick={() => registrar(alvo)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-dark">
            <Plus className="h-4 w-4" /> Registrar contato
          </button>
        </div>
      ) : crm.ausente ? (
        <p className="text-[15px] text-muted-foreground">Esta parte do painel ainda está sendo preparada.</p>
      ) : l.no_cadastro === false ? (
        <p className="text-[15px] text-muted-foreground">Esta cidade não está na sua planilha (Cadastro), então ainda não está em venda.</p>
      ) : (
        <p className="text-[15px] text-muted-foreground">{crm.carregando ? "Buscando…" : "Esta cidade ainda não está no CRM."}</p>
      )}
    </Bloco>
  );

  const blocoParceiro = (
    <Bloco key="parceiro" titulo="Quem está vendendo">
      <Campos
        colunas={1}
        itens={[
          [
            "Parceiro",
            classe === "vazio" ? (
              <span className="text-muted-foreground">sem parceiro</span>
            ) : (
              <Link to={caminhoParceiro(BASE_PARCEIROS, parceiroNome)} className="font-medium text-primary hover:underline">
                {parceiroNome}
              </Link>
            ),
          ],
          ...(l.sub_parceiro ? ([["Parceiro de apoio", texto(l.sub_parceiro)]] as [string, ReactNode][]) : []),
          ["Etapa da venda", <Etiqueta key="e" r={rEtapa} />],
          ["Responsável na SBA", texto(alvo?.responsavel ?? l.responsavel)],
          ...(l.contrato_sba ? ([["Contrato com a SBA", texto(l.contrato_sba)]] as [string, ReactNode][]) : []),
          ...(l.data_significativa ? ([["Data-chave (marcada na planilha)", data(l.data_significativa)]] as [string, ReactNode][]) : []),
        ]}
      />
      {classe === "sba" && <p className="mt-3 text-[13px] text-muted-foreground">Na sua planilha o parceiro está como «SBA»: aqui ela aparece como {ROTULO_SBA}.</p>}
    </Bloco>
  );

  const blocoTempo = (
    <Bloco key="tempo" titulo="Linha do tempo" subtitulo="Os contatos registrados no CRM e, em cinza, o que veio da sua planilha.">
      <div className="space-y-3">
        {l.observacao_cadastro ? <p className="rounded-lg bg-secondary px-3 py-2 text-[15px]">Sua anotação: {s(l, "observacao_cadastro")}</p> : null}
        <ListaDoTempo contatos={tempo.dados ?? []} historicoPlanilha={s(l, "historico_cadastro")} />
      </div>
    </Bloco>
  );

  const blocoQuanto = (
    <Bloco
      key="quanto"
      titulo="Quanto há para recuperar"
      subtitulo={e || c?.data_run ? `Estudo de ${data(e?.data_run ?? c?.data_run)} · anos estudados: ${anosTexto(e?.anos ?? c?.anos)}` : undefined}
    >
      {temValor ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-primary-dark p-4 text-white">
              <p className="text-[13px] text-white/80">Valor mínimo</p>
              <p className="mt-1 font-display text-xl font-semibold tabular-nums sm:text-3xl">{reaisCurto(l.valor_conservador)}</p>
            </div>
            <div className="rounded-xl bg-secondary p-4">
              <p className="text-[13px] text-muted-foreground">Valor provável</p>
              <p className="mt-1 font-display text-xl font-semibold tabular-nums text-primary-dark sm:text-3xl">{reaisCurto(l.valor_provavel ?? e?.provavel)}</p>
            </div>
          </div>
          <p className="text-[13px] text-muted-foreground">É o que o estudo mediu: não é receita da SBA nem previsão de entrada.</p>
          <Campos
            colunas={3}
            itens={[
              ["Valor máximo", e?.maximo != null ? reais(e.maximo) : null],
              ["Só na Justiça", e?.judicial != null ? reais(e.judicial) : null],
              ["A cada ano, daqui em diante", e?.estanc_anual != null ? reais(e.estanc_anual) : null],
            ]}
          />
          {exercicios.length > 0 && (
            <details className="rounded-lg border border-border">
              <summary className="min-h-11 cursor-pointer px-3 py-3 text-sm font-medium text-primary">Valores ano a ano</summary>
              <div className="px-3 pb-3">
                <Exercicios exercicios={exercicios} />
              </div>
            </details>
          )}
        </div>
      ) : (
        <p className="text-[15px] text-muted-foreground">Esta cidade ainda não tem estudo.{texto(l.motivo) !== "—" ? ` ${texto(l.motivo)}` : ""}</p>
      )}
    </Bloco>
  );

  const blocoDecide =
    tudo && tudo.decisores.length > 0 ? (
      <Bloco key="decide" titulo="Quem decide" subtitulo="Nomes conferidos no site oficial da prefeitura.">
        <ul className="space-y-4">
          {tudo.decisores.map((d, i) => (
            <li key={i} className="text-[15px]">
              <p className="text-[13px] text-muted-foreground">{texto(d.cargo)}</p>
              <p className="font-medium">{aConfirmar(d.nome)}</p>
              {d.contato_institucional ? (
                <p className="text-sm">
                  <ContatoClicavel valor={d.contato_institucional} />
                </p>
              ) : null}
              <p className="mt-1 text-[13px] text-muted-foreground">
                <LinkExterno href={d.fonte}>página oficial</LinkExterno>
              </p>
            </li>
          ))}
        </ul>
      </Bloco>
    ) : null;

  const blocoConcorrente =
    tudo && tudo.contratos.length > 0 ? (
      <Bloco key="conc" titulo="Concorrente já contratado aqui" subtitulo="Escritórios que já fecharam contrato com esta prefeitura para a mesma recuperação.">
        <ul className="space-y-3">
          {tudo.contratos.map((k, i) => (
            <li key={i} className="rounded-xl border border-red-200 bg-red-50/50 p-3 text-[15px]">
              <p className="font-semibold text-red-900">{s(k, "concorrente")}</p>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Contrato de {data(k.data_contrato)} · situação: {texto(k.situacao)} · {texto(k.valor_ou_percentual)}
                {k.honorario ? ` · cobram ${s(k, "honorario")}` : ""}
              </p>
              {k.objeto ? <p className="mt-2 text-sm">{s(k, "objeto")}</p> : null}
              {k.observacao ? (
                <p className="mt-2 text-[13px] text-muted-foreground">
                  <ComLinks valor={k.observacao} />
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </Bloco>
    ) : tudo && l.tem_concorrente ? (
      <Bloco key="conc" titulo="Concorrente">
        <p className="text-[15px]">{(c?.concorrentes as string[] | undefined)?.map((x) => nomes.get(x) || x).join(", ") || "sim"}</p>
      </Bloco>
    ) : null;

  const blocoAprovacao = (
    <Recolhivel key="aprov" titulo="O estudo foi aprovado?" resumo={rSelo.rotulo}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <Etiqueta r={rSelo} />
          <span className="text-[15px]">{rSelo.explica}</span>
        </div>
        {e?.versao_motor ? <p className="text-sm text-muted-foreground">Calculado pela versão {String(e.versao_motor).replace(/^v/, "")} do método.</p> : null}
        {e?.selo_texto ? (
          <details className="rounded-lg bg-muted/60 p-3 text-sm">
            <summary className="min-h-11 cursor-pointer py-2 font-medium">Ver o parecer completo</summary>
            <p className="mt-2 whitespace-pre-wrap break-words text-muted-foreground">{s(e, "selo_texto")}</p>
            {e?.regua ? <p className="mt-2 break-words text-[13px] text-muted-foreground">Régua: {s(e, "regua")}</p> : null}
          </details>
        ) : null}
      </div>
    </Recolhivel>
  );

  const nDocs = new Set(pecas.map((p) => s(p, "nome_arquivo").replace(/\.[^.]+$/, ""))).size;
  const blocoDocumentos = (
    <Recolhivel key="docs" titulo={`Documentos para baixar (${numero(nDocs)})`} resumo={nDocs ? `${numero(new Set(pecas.filter((p) => p.cliente).map((p) => s(p, "nome_arquivo").replace(/\.[^.]+$/, ""))).size)} para o cliente` : "ainda não há"}>
      <Documentos pecas={pecas} />
    </Recolhivel>
  );

  const vazios: string[] = [];
  const itensFalta: [string, ReactNode][] = [];
  const add = (r: string, v: unknown, mostrar: ReactNode = texto(v)) => (texto(v) === "—" ? vazios.push(r) : itensFalta.push([r, mostrar]));
  add("Motivo", l.motivo);
  add("O que falta", l.o_que_falta);
  add("O que já temos", l.guardado);
  if (l.congelada) itensFalta.push(["Pausada?", `sim — ${texto(l.motivo_congelamento)}`]);
  if (l.parado_ate_parceiro) itensFalta.push(["Parada até o parceiro pedir?", "sim"]);
  add("Posição na fila de estudo", l.status_fila);
  const blocoFalta = (
    <Recolhivel key="falta" titulo="O que falta para ir ao cliente" resumo={`Estudo: ${situacao(l.situacao).rotulo} · Envio: ${podeEnviar(l.pode_enviar).rotulo}`}>
      <Campos itens={[["Estudo", <Etiqueta key="s" r={situacao(l.situacao)} />], ["Pode enviar?", <Etiqueta key="p" r={podeEnviar(l.pode_enviar)} />], ...itensFalta]} />
      {vazios.length > 0 && <p className="mt-3 text-[13px] text-muted-foreground">Sem informação: {vazios.join(", ").toLowerCase()}.</p>}
    </Recolhivel>
  );

  const blocoConsorcio =
    tudo && tudo.consorcios.length > 0 ? (
      <Bloco key="cons" titulo="Consórcio de lixo">
        <ul className="space-y-3 text-[15px]">
          {tudo.consorcios.map(({ consorcio: k, municipio: m }) => (
            <li key={s(k, "protocolo")}>
              <Link to={`/admin/residuos/consorcios?busca=${encodeURIComponent(s(k, "protocolo"))}`} className="font-medium text-primary hover:underline">
                {s(k, "nome_fantasia") || s(k, "nome_no_resultado")}
              </Link>
              <p className="text-[13px] text-muted-foreground">
                {texto(k.situacao_edital)} no programa · {numero(k.n_municipios)} prefeituras
                {m.rsu_coletado_t_dia_2024 != null ? ` · esta cidade coleta ${numero(m.rsu_coletado_t_dia_2024)} toneladas por dia` : ""}
              </p>
            </li>
          ))}
        </ul>
      </Bloco>
    ) : null;

  const blocoFontes = (
    <Recolhivel key="fontes" titulo="De onde vêm os dados">
      <div className="space-y-2 text-sm">
        {l.url_fonte ? (
          <p>
            Site da prefeitura{l.sistema_fonte ? ` (${s(l, "sistema_fonte")})` : ""}: <LinkExterno href={l.url_fonte}>abrir</LinkExterno>
          </p>
        ) : null}
        {l.fontes && typeof l.fontes === "object" ? (
          <details>
            <summary className="min-h-11 cursor-pointer py-2 text-muted-foreground">Arquivos técnicos (para a equipe)</summary>
            <ul className="mt-2 space-y-1 break-all text-[13px] text-muted-foreground">
              {Object.entries(l.fontes as Record<string, unknown>).map(([k, v]) => (
                <li key={k}>
                  <span className="font-medium text-foreground">{ROTULO_FONTE[k] ?? k}:</span> {String(v)}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
        {!l.url_fonte && !l.fontes ? <p className="text-muted-foreground">Sem registro de fonte.</p> : null}
      </div>
    </Recolhivel>
  );

  const ordemCelular = [blocoProximo, blocoParceiro, blocoTempo, blocoQuanto, blocoDecide, blocoConcorrente, blocoAprovacao, blocoDocumentos, blocoFalta, blocoConsorcio, blocoFontes];
  const esquerda = [blocoProximo, blocoQuanto, blocoTempo, blocoConcorrente, blocoAprovacao, blocoDocumentos, blocoFalta];
  const direita = [blocoParceiro, blocoDecide, blocoConsorcio, blocoFontes];

  return (
    <Pagina
      sobretitulo={
        <button type="button" onClick={() => navegar(-1)} className="inline-flex min-h-11 items-center gap-1 hover:underline">
          <ArrowLeft className="h-4 w-4" /> voltar
        </button>
      }
      titulo={
        <>
          {nomeCidade}
          {s(l, "uf") && <span className="font-normal text-muted-foreground"> · {s(l, "uf")}</span>}
        </>
      }
      carregando={carregando}
      erro={erro}
      vazio={!!tudo && !c && !e}
      textoVazio="Não encontrei esta cidade. Ela pode ter saído da lista na última atualização."
      onRecarregar={() => {
        recarregar();
        crm.recarregar();
        tempo.recarregar();
      }}
      lidoEm={lidoEm}
    >
      <div className="space-y-5">
        {resumo}
        {largo ? (
          <div className="grid grid-cols-3 items-start gap-6">
            <div className="col-span-2 min-w-0 space-y-6">{esquerda}</div>
            <div className="min-w-0 space-y-6">{direita}</div>
          </div>
        ) : (
          <div className="space-y-4">{ordemCelular}</div>
        )}
      </div>
    </Pagina>
  );
}

function BotaoBaixar({ p }: { p: Linha }) {
  const [baixando, setBaixando] = useState(false);
  const [erro, setErro] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        setBaixando(true);
        setErro(false);
        try {
          await baixarPeca(s(p, "storage_path"), s(p, "nome_arquivo"));
        } catch {
          setErro(true);
        } finally {
          setBaixando(false);
        }
      }}
      className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary-dark"
      title={erro ? "Não consegui baixar agora. Tente de novo." : "Baixar a proposta inicial"}
    >
      <Download className="h-4 w-4" /> {baixando ? "Abrindo…" : erro ? "Tentar de novo" : "Proposta"}
    </button>
  );
}

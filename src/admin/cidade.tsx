import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, FileText, FolderOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { Pagina } from "./Tabela";
import { ComLinks, baixarPeca, bytes, data, mensagemDeErro, numero, reais, semAcento, texto, useVarios, type Linha } from "./dados";
import { Etiqueta, etapa, nomeParceiro, podeEnviar, SEM_PARCEIRO, selo, situacao } from "./rotulos";
import { Bloco, Campos, LinkExterno, anosTexto, caminhoParceiro, n, s, useNomesConcorrentes } from "./comum";

// ============================================================================
// A página da cidade: tudo o que o banco sabe de UMA cidade, num lugar só —
// estudo e valores, selo em palavras, peças, situação, parceiro e etapa,
// Cadastro, concorrentes, quem decide e consórcio de resíduos. Junta 5 funções
// do banco pelo navegador (por pasta, código IBGE e nome).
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
  "análise interna": "Análise interna",
  trilha: "Relatório de trilha",
};

function Pecas({ pecas }: { pecas: Linha[] }) {
  const [baixando, setBaixando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  if (!pecas.length) return <p className="text-[15px] text-muted-foreground">Nenhuma peça deste estudo foi guardada no banco ainda.</p>;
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
  const grupos: [string, Linha[]][] = [
    ["Vão ao cliente", pecas.filter((p) => p.cliente)],
    ["Uso interno", pecas.filter((p) => !p.cliente)],
  ];
  return (
    <div className="space-y-5">
      {grupos.map(([titulo, lista]) =>
        lista.length ? (
          <div key={titulo}>
            <p className="mb-2 text-sm font-medium text-muted-foreground">
              {titulo} ({lista.length})
            </p>
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
              {lista.map((p) => (
                <li key={s(p, "sha256") + s(p, "caminho_repo")} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                  <FileText className="h-5 w-5 shrink-0 text-primary/70" />
                  <div className="min-w-0 flex-1">
                    <p className="break-all font-medium">{s(p, "nome_arquivo")}</p>
                    <p className="text-xs text-muted-foreground">
                      {TIPO_PECA[s(p, "tipo")] ?? (s(p, "tipo") || "peça")} · {bytes(p.bytes)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!p.storage_path || baixando !== null}
                    title={p.storage_path ? "Baixar (o link vale 5 minutos)" : "Esta peça ainda não subiu ao banco"}
                    onClick={() => baixar(p)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-dark disabled:opacity-40"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {baixando === s(p, "sha256") ? "preparando…" : p.storage_path ? "Baixar" : "não subiu"}
                  </button>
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

function Historico({ texto: t }: { texto: string }) {
  const itens = t
    .split(/\n+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      const m = x.match(/^\[(\d{2}\/\d{2}\/\d{4})(?:\s+(\d{2}:\d{2}))?\]\s*(.*)$/);
      return m ? { quando: m[1] + (m[2] ? ` às ${m[2]}` : ""), o_que: m[3] } : { quando: "", o_que: x };
    });
  return (
    <ol className="relative space-y-4 border-l-2 border-border pl-5">
      {itens.map((i, k) => (
        <li key={k} className="relative">
          <span className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full bg-gold ring-4 ring-card" />
          {i.quando && <p className="text-sm text-muted-foreground">{i.quando}</p>}
          <p className="text-[15px]">{i.o_que}</p>
        </li>
      ))}
    </ol>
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
            <th className="pb-2 pr-4 text-right font-medium">Valor conservador</th>
            <th className="hidden pb-2 pr-4 font-medium sm:table-cell" />
            <th className="pb-2 text-right font-medium">Teto do ano</th>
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
              <td className="py-2 text-right tabular-nums text-muted-foreground">{reais(e.teto)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-border font-semibold">
            <td className="pt-2 pr-4">Total</td>
            <td className="pt-2 pr-4 text-right tabular-nums">{reais(exercicios.reduce((a, e) => a + (Number(e.cons) || 0), 0))}</td>
            <td className="hidden sm:table-cell" />
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

const ROTULO_FONTE: Record<string, string> = {
  estudo: "Estudo",
  cadastro: "Cadastro do dono",
  fila: "Fila de estudos",
  congelamento: "Congelamento",
  drive: "Pasta no Drive",
  concorrente: "Concorrentes",
  contrato_sba: "Contrato com a SBA",
  notas: "Notas da cidade",
  parado: "Parada até o parceiro",
};

export function Cidade() {
  const { chave: chaveUrl = "" } = useParams();
  const chave = decodeURIComponent(chaveUrl);
  const navegar = useNavigate();
  const { dados, erro, carregando, recarregar } = useVarios<Dados>([
    "admin_controle",
    "admin_estudos",
    "admin_concorrentes",
    "admin_decisores",
    "admin_consorcios",
  ]);
  const nomes = useNomesConcorrentes(dados?.admin_concorrentes);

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
        .map((x): Linha => ({ ...x, concorrente: s(k, "nome"), honorario: k.percentual_honorario, cnpj_concorrente: k.cnpj })),
    );
    const decisores = (dados.admin_decisores ?? []).filter(
      (d) => (ibge !== null && n(d, "ibge") === ibge) || (semAcento(s(d, "cidade")) === semAcento(nome) && s(d, "uf") === uf),
    );
    const consorcios = (dados.admin_consorcios ?? []).flatMap((k) =>
      ((k.municipios as Linha[]) ?? [])
        .filter((m) => ibge !== null && n(m, "codigo_ibge") === ibge)
        .map((m) => ({ consorcio: k, municipio: m })),
    );
    return { c, e, contratos, decisores, consorcios };
  }, [dados, chave]);

  const c = tudo?.c;
  const e = tudo?.e;
  const l: Linha = { ...(e ?? {}), ...(c ?? {}) };
  const nomeCidade = s(l, "nome") || chave;
  const parceiro = nomeParceiro(l);
  const rSelo = selo(c?.selo_classe ?? e?.selo_classe);
  const exercicios = ((e?.exercicios as Linha[]) ?? []).filter((x) => x.cons !== null && x.cons !== undefined);

  return (
    <Pagina
      sobretitulo={
        <button type="button" onClick={() => navegar(-1)} className="inline-flex items-center gap-1 hover:underline">
          <ArrowLeft className="h-4 w-4" /> voltar
        </button>
      }
      titulo={
        <>
          {nomeCidade}
          {s(l, "uf") && <span className="font-normal text-muted-foreground"> · {s(l, "uf")}</span>}
        </>
      }
      descricao={
        tudo && (c || e) ? (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Etiqueta r={situacao(l.situacao)} />
            <Etiqueta r={podeEnviar(l.pode_enviar)} />
            <Etiqueta r={etapa(l.status_crm)} />
            {l.tem_concorrente ? <Etiqueta r={{ rotulo: "Tem concorrente", tom: "vermelho", explica: "Há concorrente com contrato nesta cidade." }} /> : null}
          </div>
        ) : undefined
      }
      acoes={
        l.drive_link ? (
          <a
            href={String(l.drive_link)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-dark"
          >
            <FolderOpen className="h-4 w-4" /> Pasta no Drive
          </a>
        ) : undefined
      }
      carregando={carregando}
      erro={erro}
      vazio={!!tudo && !c && !e}
      textoVazio={`Não achei a cidade «${chave}» no banco. Ela pode ter saído do controle na última carga.`}
      onRecarregar={recarregar}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Bloco
            titulo="Quanto há para recuperar"
            subtitulo={
              e || c?.data_run
                ? `Estudo de ${data(e?.data_run ?? c?.data_run)} · anos estudados: ${anosTexto(e?.anos ?? c?.anos)}`
                : "Esta cidade ainda não tem estudo."
            }
          >
            {l.valor_conservador !== undefined && l.valor_conservador !== null ? (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-primary-dark p-5 text-white">
                    <p className="text-sm text-white/80">Valor conservador (o piso)</p>
                    <p className="mt-1 font-display text-2xl font-semibold tabular-nums sm:text-3xl">{reais(l.valor_conservador)}</p>
                  </div>
                  <div className="rounded-xl bg-secondary p-5">
                    <p className="text-sm text-muted-foreground">Valor provável</p>
                    <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-primary-dark sm:text-3xl">{reais(l.valor_provavel ?? e?.provavel)}</p>
                  </div>
                </div>
                <Campos
                  colunas={3}
                  itens={[
                    ["Máximo", e?.maximo != null ? reais(e.maximo) : null],
                    ["Só pela via judicial", e?.judicial != null ? reais(e.judicial) : null],
                    ["Daqui para frente, por ano", e?.estanc_anual != null ? reais(e.estanc_anual) : null],
                  ]}
                />
                {exercicios.length > 0 && <Exercicios exercicios={exercicios} />}
              </div>
            ) : (
              <p className="text-[15px] text-muted-foreground">
                Sem valores: {texto(l.motivo) !== "—" ? texto(l.motivo) : "a cidade ainda não foi estudada."}
              </p>
            )}
          </Bloco>

          <Bloco titulo="Situação e o que falta">
            <Campos
              itens={[
                ["Situação", <span key="s" className="flex flex-col items-start gap-1"><Etiqueta r={situacao(l.situacao)} /><span className="text-sm text-muted-foreground">{situacao(l.situacao).explica}</span></span>],
                ["Pode enviar?", <span key="p" className="flex flex-col items-start gap-1"><Etiqueta r={podeEnviar(l.pode_enviar)} /><span className="text-sm text-muted-foreground">{podeEnviar(l.pode_enviar).explica}</span></span>],
                ["Por que está assim", texto(l.motivo)],
                ["O que falta", texto(l.o_que_falta)],
                ["O que já está guardado", texto(l.guardado)],
                ["Congelada?", l.congelada ? `sim — ${texto(l.motivo_congelamento)}` : "não"],
                ["Parada até o parceiro pedir?", l.parado_ate_parceiro ? "sim" : "não"],
                ["Andamento na fila", texto(l.status_fila)],
              ]}
            />
          </Bloco>

          <Bloco titulo="O selo do estudo" subtitulo="A conferência que diz se o estudo pode ir ao cliente.">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <Etiqueta r={rSelo} />
                <span className="text-[15px]">{rSelo.explica}</span>
              </div>
              {e?.selo_texto ? (
                <details className="rounded-lg bg-muted/60 p-3 text-sm">
                  <summary className="cursor-pointer font-medium">O texto completo do selo</summary>
                  <p className="mt-2 whitespace-pre-wrap break-words text-muted-foreground">{s(e, "selo_texto")}</p>
                </details>
              ) : null}
              {e?.versao_motor || e?.regua ? (
                <p className="text-sm text-muted-foreground">
                  Calculado pelo motor {texto(e?.versao_motor)}
                  {e?.regua ? ` · régua: ${s(e, "regua")}` : ""}
                </p>
              ) : null}
            </div>
          </Bloco>

          <Bloco titulo="Peças para baixar" subtitulo="O link de cada peça vale 5 minutos.">
            <Pecas pecas={(e?.pecas as Linha[]) ?? []} />
          </Bloco>

          {tudo && tudo.contratos.length > 0 && (
            <Bloco titulo="Concorrente com contrato aqui" subtitulo="Contratos achados de escritórios que vendem a mesma recuperação nesta cidade.">
              <ul className="space-y-3">
                {tudo.contratos.map((k, i) => (
                  <li key={i} className="rounded-xl border border-red-200 bg-red-50/50 p-4 text-[15px]">
                    <p className="font-semibold text-red-900">{s(k, "concorrente")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Contrato de {data(k.data_contrato)} · situação: {texto(k.situacao)} · {texto(k.valor_ou_percentual)}
                      {k.honorario ? ` · honorário: ${s(k, "honorario")}` : ""}
                    </p>
                    {k.objeto ? <p className="mt-2 text-sm">{s(k, "objeto")}</p> : null}
                    {k.observacao ? (
                      <p className="mt-2 text-sm text-muted-foreground">
                        <ComLinks valor={k.observacao} />
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Bloco>
          )}
          {tudo && tudo.contratos.length === 0 && l.tem_concorrente ? (
            <Bloco titulo="Concorrente">
              <p className="text-[15px]">{(c?.concorrentes as string[] | undefined)?.map((x) => nomes.get(x) || x).join(", ") || "sim"}</p>
            </Bloco>
          ) : null}
        </div>

        <div className="min-w-0 space-y-6">
          <Bloco titulo="Parceiro e negociação">
            <Campos
              colunas={1}
              itens={[
                [
                  "Parceiro",
                  parceiro === SEM_PARCEIRO ? (
                    <span className="text-muted-foreground">sem parceiro</span>
                  ) : (
                    <Link to={caminhoParceiro("/admin/tema-1130", parceiro)} className="font-medium text-primary hover:underline">
                      {parceiro}
                    </Link>
                  ),
                ],
                ["Sub-parceiro", texto(l.sub_parceiro)],
                ["Responsável na SBA", texto(l.responsavel)],
                ["Etapa do CRM", <Etiqueta key="e" r={etapa(l.status_crm)} />],
                ["Andamento no Cadastro", texto(l.status_cadastro)],
                ["Data significativa", data(l.data_significativa)],
                ["Contrato com a SBA", texto(l.contrato_sba)],
              ]}
            />
          </Bloco>

          <Bloco titulo="Observações do Cadastro">
            <div className="space-y-4">
              {l.observacao_cadastro ? <p className="text-[15px]">{s(l, "observacao_cadastro")}</p> : null}
              {l.historico_cadastro ? (
                <Historico texto={s(l, "historico_cadastro")} />
              ) : !l.observacao_cadastro ? (
                <p className="text-[15px] text-muted-foreground">Nenhuma observação nem histórico no Cadastro.</p>
              ) : null}
            </div>
          </Bloco>

          {tudo && tudo.decisores.length > 0 && (
            <Bloco titulo="Quem decide" subtitulo="Das 30 cidades de maior valor; cada nome com a página oficial de onde veio.">
              <ul className="space-y-4">
                {tudo.decisores.map((d, i) => (
                  <li key={i} className="text-[15px]">
                    <p className="text-sm text-muted-foreground">{texto(d.cargo)}</p>
                    <p className="font-medium">{texto(d.nome)}</p>
                    {d.contato_institucional ? <p className="text-sm">{s(d, "contato_institucional")}</p> : null}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {texto(d.situacao_da_informacao)} · <LinkExterno href={d.fonte}>fonte oficial</LinkExterno>
                    </p>
                  </li>
                ))}
              </ul>
            </Bloco>
          )}

          {tudo && tudo.consorcios.length > 0 && (
            <Bloco titulo="Consórcio de resíduos">
              <ul className="space-y-3 text-[15px]">
                {tudo.consorcios.map(({ consorcio: k, municipio: m }) => (
                  <li key={s(k, "protocolo")}>
                    <Link to={`/admin/residuos/consorcios?busca=${encodeURIComponent(s(k, "protocolo"))}`} className="font-medium text-primary hover:underline">
                      {s(k, "nome_fantasia") || s(k, "nome_no_resultado")}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      {texto(k.situacao_edital)} no edital · {numero(k.n_municipios)} municípios
                      {m.rsu_coletado_t_dia_2024 != null ? ` · aqui: ${numero(m.rsu_coletado_t_dia_2024)} t/dia de lixo` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            </Bloco>
          )}

          <Bloco titulo="De onde vem cada informação">
            <div className="space-y-2 text-sm">
              {l.url_fonte ? (
                <p>
                  Portal da prefeitura{l.sistema_fonte ? ` (${s(l, "sistema_fonte")})` : ""}: <LinkExterno href={l.url_fonte}>abrir</LinkExterno>
                </p>
              ) : null}
              {l.fontes && typeof l.fontes === "object" ? (
                <details>
                  <summary className="cursor-pointer text-muted-foreground">Arquivos de origem no repositório</summary>
                  <ul className="mt-2 space-y-1 break-all text-xs text-muted-foreground">
                    {Object.entries(l.fontes as Record<string, unknown>).map(([k, v]) => (
                      <li key={k}>
                        <span className={cn("font-medium text-foreground")}>{ROTULO_FONTE[k] ?? k}:</span> {String(v)}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
              {!l.url_fonte && !l.fontes ? <p className="text-muted-foreground">Sem registro de fonte.</p> : null}
            </div>
          </Bloco>
        </div>
      </div>
    </Pagina>
  );
}

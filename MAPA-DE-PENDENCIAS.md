# MAPA DE PENDÊNCIAS — SBA · Site (sba-negocios-site)
> **🌐 Sua página:** https://claude.ai/code/artifact/b68922ed-318d-4a98-a5f3-e198e944d614 · **Este mapa no GitHub (o que vale):** https://github.com/bitsuki1/sba-negocios-site/blob/main/MAPA-DE-PENDENCIAS.md — republicada no MESMO endereço a cada mudança (**dois gestos**: ler por ele antes, publicar passando ele).
> **👤 Conta que publica esta página:** `contato@bitsuki.com.br` — medido em 2026-09-17: a página está na lista desta conta. Página do Claude é **privada por conta**: só quem publicou consegue atualizar, e de outra conta ela nem aparece na lista. **Se você abriu noutra conta, NÃO republique** — republicar cria um SEGUNDO endereço, que o dono não acompanha e ninguém mantém; corrija esta linha com a sua conta e publique dali. Ordem do dono, 16/09: *"cada casa, a sua conta"*.
> _⚰️ **2026-09-14 — o endereço anterior (`8bf55b35-ffa5-4c03-9257-67c3fa94f09d`) sumiu.** Não foi renome: a conta tem 42 páginas publicadas e ele não está entre elas. Foi conferido um a um; o mesmo aconteceu com as páginas de outras nove casas no mesmo dia. O conteúdo nunca esteve em risco — a fonte é o `MAPA-DE-PENDENCIAS.md` no git, e a página é a foto dele._
> **Atualizado: 2026-12-07 (v11 — senha do guia feita e Congonhas encerrada em 05/12; área administrativa e painel v3 no ar; falta só as abas na página da cidade do painel)**
>
> **Desde 05/12 o site mudou, pela governança da SBA (montada junto com a unidade por sua palavra de 05/12):** página de Resíduos só com «Minas Gerais» e Ouro Preto · formulário testado e a regra antiga de gravação direta fechada · senha nova do Guia de Etapas · a **área administrativa** `sbanegocios.com.br/admin` (só você entra) e o **painel v3** (Hoje, Vendas/CRM único, menu por produto com HomeBiogás e Estabilizador de Solo, `0244831`, 06/12) · o conserto dos cliques do painel (`632c46c`, 07/12). Hoje não há nada seu; o Search Console segue esperando você dizer.
> **Como responder:** cite o código (*"resolve o P2"*) ou clique na caixa quando eu trouxer. 🔒 = você faz · ⚙️ = eu faço, é só para você ver.
> **Régua desta casa (sua ordem, 26/08):** aqui só o que é 100% do site — código, SEO, conteúdo, publicação. Comercial e negócio moram na unidade `sba-unidades-de-negocios`; o que trava outras casas sobe ao mapa do escritório.

---

# 🔒 SEUS — nada hoje · 1 quando você disser (P2)

> **Saíram em 05/12:** a **P1** (guardar a senha do guia) — você criou a senha nova e guardou no seu gerenciador; e a **P3** (foto ou notícia de Congonhas do Campo) — a cidade saiu da página. Rastro em [TAREFAS-DO-DONO.md](https://github.com/bitsuki1/sba-negocios-site/blob/main/TAREFAS-DO-DONO.md) (T-003 e T-002).

> Você respondeu os 8 itens de 26/08; sete saíram no mesmo dia. Nada novo entrou desde então. Quando eu precisar de você, aparece em **caixa de clique** na tela, nunca em parágrafo no fim de um texto.

## P2 · 🟡 Ligar o Google Search Console — quando você disser (era o item 2 de 26/08: *"faremos depois"*)
> **Levado a você:** não consta nesta casa — o escritório conferiu em 04/10 e não abriu caixa (a decisão D238, sem caixa obrigatória); a casa confirma na próxima resposta.
É a única ferramenta que mostra **o que as pessoas digitaram no Google** antes de chegar ao site. É de graça e é do Google. Sem ela, as correções de 26/08 ficam sem prova: o painel da Vercel dá as visitas, mas não a busca que trouxe cada uma — e é a busca que diz se o trabalho de SEO acertou o alvo.

1. **Abrir o Search Console** → https://search.google.com/search-console/welcome (entre com a conta Google dona do domínio)
2. **Adicionar a propriedade** → do lado esquerdo, escolha **Domínio** (não "Prefixo do URL") → digite `sbanegocios.com.br` → **Continuar** → copie o texto que começa com `google-site-verification=`
3. **Criar o registro na GoDaddy** → https://dcc.godaddy.com/manage/sbanegocios.com.br/dns → **Adicionar registro** → Tipo **TXT** · Nome **@** · Valor = o texto copiado → **Salvar** *(⚠️ só o TXT. NÃO encoste no registro A do @ — o `216.198.79.1` — foi mexer nele que derrubou o site em 17/08)*
4. **Verificar** → volte ao Search Console → **Verificar**. Se disser que não achou, espere uns 15 minutos e tente de novo
5. **Enviar o mapa do site** → https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Asbanegocios.com.br → digite `sitemap.xml` → **Enviar**

**Pronto quando:** a propriedade aparece como verificada (sem aviso vermelho) e o sitemap mostra **Sucesso**. Me avise — duas semanas depois eu leio e digo o que está funcionando (é o N3).
**Rec.:** quando você disser — mas quanto antes melhor, porque o relógio dos dados só começa a contar depois de verificado.

---

# ⚙️ MINHAS — só para você ver

| # | o quê | estado |
|---|---|---|
| M1 | **Apagar os galhos já aterrissados** — medi os 20 galhos do repositório em 03/09: **18** têm tudo o que carregam já na `main` (14 `claude/*` + 4 `escritorio/*`; o laudo do incidente de 17/08 entrou à mão em 25/08, idêntico) e o **`gh-pages`** é do tempo do GitHub Pages. Tento pelo git primeiro; só o que a ferramenta negar vira clique seu, um link por galho | ⏳ |
| M2 | **Decidir a esteira do robô de qualidade** — aplicar ou descartar o commit `7277402` (galho `claude/instance-concurrency-94pbeg`: tira a rodada por PR do linter, metade do consumo de robô). É decisão do escritório, classe B; **o galho não se apaga antes** | ⏳ |
| M3 | **Aposentar o legado do GitHub Pages** — o robô `deploy-pages.yml` (0 de 29 execuções, silenciado em 13/08, nunca removido) e o script `deploy-producao.sh`. Recomendado ao escritório em 25/08, sem decisão até hoje | ⏳ |
| M4 | **Reconciliar as cópias herdadas do escritório** — as cópias são de 22–25/08 e o escritório mudou em 01–03/09: template do mapa (o molde), padrão-ouro, padrão de repo, matriz de lições, índice das regras, a régua de admissão (hoje já tem arquivo-fonte lá — a pendência A-453 fechou) e o gerador do mapa (a cópia de 03/09 já está 5 linhas atrás) | ⏳ |
| M5 | **Trazer o linter novo do kit** — o de lá confere sozinho se a página do mapa está em dia com este arquivo (aviso amarelo quando defasar); o daqui é de 27/08 e não confere | ⏳ |
| M6 | **Faxina de rastro** — 2 linhas defasadas no `CLAUDE.md` (o §5 ainda trata o rename como pendente; o §9 chama de "viva" a carta de 22/08 já processada) + carimbar como processadas as 4 cartas que já chegaram ao destino (2 ao escritório em 25/08, 2 ao comercial em 26/08) | ⏳ |
| M7 | **O escritório corrige o que as superfícies dele dizem errado sobre esta casa** — a regra de boot ainda diz `site-sba-negocios` (nome que nunca existiu: é o projeto na Vercel), e o mapa do portfólio e o registro de apps dizem "GitHub Pages" (é Vercel desde 03/07) | ⏳ |
| M8 | **Ligar ao site o Perfil de Empresa no Google e o link de volta do parceiro CSTR** — as 2 cartas chegaram ao comercial da SBA em 26/08 (entregues pelo escritório); ele ainda não devolveu os endereços. Faço assim que a devolução chegar pela caixa da unidade. _(estava fora da fila, esperando um gatilho; a pista que o guardava foi aposentada — volta como pendência)_ | ⏳ aguarda a devolução |
| M9 | **Reler os números do painel da Vercel** (visitas · páginas vistas · rejeição) e comparar com os **15 · 22 · 87%** de 26/08 — para saber se as correções seguraram quem chega. A partir de **26/09** (30 dias depois das correções); peço o print ou leio pela ferramenta da Vercel, se ela mostrar. _(estava fora da fila, esperando um gatilho; a pista que o guardava foi aposentada — volta como pendência)_ | ⏳ a partir de 26/09 |
| M10 | **Ler o Search Console e dizer por qual busca cada visita chegou** — o veredito do trabalho de SEO. Duas semanas depois de você fazer o **P2**. _(estava fora da fila, esperando um gatilho; a pista que o guardava foi aposentada — volta como pendência)_ | ⏳ aguarda o P2 |
| M12 | **Área administrativa · página de uma cidade com abas** — hoje as partes da página da cidade abrem e fecham uma a uma; a revisão de 06/12 pedia **abas**. Na unidade é o ⚙️ 74 do mapa; a diferença de 1 cidade no funil é o ⚙️ 69 de lá | ⏳ por fazer |
| M11 | **Conferir se 3 publicações ficaram travadas em silêncio na Vercel** — o `CLAUDE.md` §2b avisa que a Vercel recusa publicar gravação no histórico (commit) cujo e-mail o GitHub não reconhece, e ela marca `Blocked` sem derrubar o site (fica servindo o anterior). Medi o histórico em 14/09: **3 commits do escritório entraram com `noreply@anthropic.com`**. Não medi a Vercel — só o git. Se ficaram travados, o que está no ar é mais antigo que a `main`. Conferir na aba Deployments e, se for o caso, refazer a publicação com o e-mail certo | ⏳ 14/09 |

---

# 📌 LIMITES DECLARADOS — ficam para não sumirem, não para serem cobrados

- **Os 4 itens roteados ao comercial da SBA** (a lista dos 39 consórcios do PPI · Perfil de Empresa no Google · link de volta do CSTR · campanha de anúncios) **não são pendência do site** — sua ordem, 26/08. Chegaram ao comercial em 26/08 e foram processados lá; o site só espera a devolução do N1.
- **O robô "chega na main" (D170) não existe nesta casa** — precisa de 1 clique seu (um segredo nas configurações do repositório). A casa declarou em 25/08 e o escritório decide se vale; o plano da onda de 01/09 o previa e não o entregou. Nada trava por causa disso.
- **Colisão de nome `SELO.md` × `SELO-DE-FECHO.md`** — o arquivo daqui carimba só o KIT, não é selo de onda; dúvida registrada em 25/08, o escritório arbitra. Até lá, o aviso no topo do arquivo é a mitigação.
- **O guia de etapas fica fechado** (fora do Google e com senha) — sua decisão, 26/08 (*"mantemos fechado"*). A versão pública resumida que o estudo propôs segue fora do site por sua decisão; reabre só se você pedir.
- **As imagens são o peso do site: 3,5 MB em 26 arquivos, todas JPG/PNG.** Converter para formato moderno cortaria bastante, mas exige ferramenta que o projeto não tem e mexe em arquivo de produto — não feito (instância, 26/08). Só com o seu *"vai"*.
- **Imagem de compartilhamento própria do tema Resíduos (arte 1200×630)** — é peça de design, não de código; não feita (instância, 26/08).
- **Perguntas jurídicas novas no FAQ da tributária** (prazo, prescrição) só entram com fonte do jurídico da SBA — escrever sem fonte seria pior que a lacuna (instância, 26/08).
- **Não há número de volume de busca no estudo de 25/08** — nenhum foi inventado; só o Search Console (P2) responde a isso.
- **Lighthouse não rodado** (a sessão de 26/08 não tinha saída de internet) — o que se mediu foi o peso real dos arquivos gerados.
- **O alerta de OAB** (Provimento 205/2021) no relatório de anúncios é sinalização para os seus advogados validarem, não parecer — quem escreveu não é advogado (instância, 26/08).
- **A chave `sb_publishable_` do Supabase no código é pública por desenho** (D206) — quem protege o dado é a regra de acesso do banco. Não é vazamento e não deve ser "consertada" (escritório e instância, 25/08).
- **A chave do Resend (aviso de lead por e-mail) não está no git** — vive só embutida na função publicada no Supabase (verificado 03/07). Se a função for republicada da fonte, é preciso cadastrar `RESEND_API_KEY` como segredo lá, senão o aviso de lead para em silêncio (o lead continua salvo). Risco aceito por você em 03/07; revogar o lote Resend está no seu *"não faremos"* de 25/08.
- **CNPJ e razão social, logos ConAid/Dynacal e material do time NÃO entram no site** — sua decisão definitiva, 03/07. Não reabrir.
- **Política de Privacidade sem CNPJ e não revisada por advogado** — risco aceito por você em 03/07; dado pessoal de terceiro segue a sua postura de 20/06. Uma linha, e segue.
- **Conteúdo de parceiros (CSTR, ConAid)** é atribuído a eles, não auditado por terceiro; **NEOMAG** marcada como P&D — sua decisão, 03/07.
- **E-mail exibido no site é `@saobentoservicos.com.br`** — domínio próprio descartado para e-mail, sua decisão de 28/06.
- **O DNS mora na GoDaddy e só você mexe** (regra desde 03/07). O incidente de 17/08 (site em loop) veio de um encaminhamento religado no apex — por isso o P2 avisa para não tocar no registro A.
- **A unidade SBA (`sba-unidades-de-negocios`) não se co-monta com este repositório** (D201) — números, textos jurídicos e cases vêm pela caixa, nunca por escrita cruzada.

---
> **Onde mora o resto:** o que já foi feito vive no git e no `HANDOFF-ULTIMO.md` — **não neste mapa**.
> Se esta página abrir vazia, me diga **"republica o meu mapa"**.

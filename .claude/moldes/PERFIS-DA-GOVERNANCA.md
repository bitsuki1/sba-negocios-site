# Os dois tamanhos da governança — casa pequena e casa grande

> Molde do kit (24/12/2026, ficha S-238 do escritório). Complementa `.claude/moldes/MOLDE-DA-GOVERNANCA-DE-CASA.md`, que segue sendo o texto comum. Aqui está **só o que muda com o tamanho**, pelo número da peça de lá. Peça que não aparece na tabela vale igual nos dois tamanhos.
> Esta é a cópia do kit; não se edita na casa.

## Quem decide o tamanho
A casa declara no `.kit`, numa linha:
```
governanca: pequena
```
- **`pequena`**: só a governança está aberta; nenhuma frente.
- **`grande`**: há pelo menos uma frente aberta além da governança.

Quem não declara é medido como `grande`: nada se dispensa por esquecimento. A 1ª frente que abre muda a linha para `grande`, no mesmo pedido em que ela nasce.

## O que muda
| peça do molde | casa pequena | casa grande |
|---|---|---|
| 2 · conferidor de quem está aberto | bastam os do kit: `portfolio-kit/processos/quem_esta_aberto.py` e `abertura.py` | conferidor próprio, no linter e na CI |
| 7 · mapa por frente | um mapa só, o `MAPA-DE-PENDENCIAS.md` da raiz | um `MAPA.md` por frente, e o geral gerado deles |
| 10 · árvore de nós com trava | não tem | opcional, só com organograma grande |
| 12 · o estado de cada área | não tem | sim, se a casa tem áreas |
| 18 · o registro guarda só o vivo | o registro tem uma linha viva; o encerrado vai ao histórico quando a sessão troca | sim, com o mandato da frente fechada em pasta à parte |

## Vale nos dois tamanhos, e o molde ainda não dizia
- **O parado sai do mapa.** Item que não pede nada agora vai inteiro para o `MAPA-PARADOS.md` da raiz (molde do kit: `templates/MAPA-PARADOS.md`), com a data e de quem se espera. No mapa fica uma linha que aponta para ele.
- **«Sem produção própria» é estado válido** (peça 11-b). A casa escreve na `ESTEIRA.md` a linha `**Quem opera:** <repositório da casa que opera>`, e a régua lê o registro das cópias lá. Sem a linha, a régua cobra da própria casa.

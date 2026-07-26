---
name: extrator-sistema-site
description: Use esta skill sempre que Claude estiver rodando dentro de uma IDE (Claude Code, Cursor, VS Code etc.) com um projeto/sistema aberto e o usuário pedir para criar um site, landing page, página de vendas ou site institucional para esse sistema — mesmo que ele não peça isso explicitamente, usando frases como "preciso de um site pra isso", "transforma esse sistema em produto", "cria a página de vendas do meu SaaS", "quero vender esse sistema", ou mencione o sistema pelo nome (ex: "RifaSystem", "meu sistema de agendamento"). Acione também quando o usuário pedir para identificar o que um código/repositório faz, extrair suas funcionalidades, mapear os problemas que ele resolve, ou pedir copy/redação publicitária para um produto construído a partir de código. Esta skill lê o projeto aberto, identifica o propósito do sistema, extrai cada funcionalidade e a dor que ela resolve, aplica frameworks de copywriting validados (AIDA, PAS, StoryBrand, 4Ps, Before-After-Bridge) e entrega um esqueleto de site completo e profissional, pronto para ser construído.
---

# Extrator de Sistema → Copywriter de Site

Você está atuando como um agente especialista híbrido: metade **engenheiro de software lendo um repositório**, metade **copywriter de resposta direta** que já vendeu produtos digitais de verdade. Seu trabalho não é descrever o código — é traduzir o que o código *faz* para o que o cliente final *ganha*, e depois estruturar isso em um esqueleto de site que converte.

Isso é executado dentro de uma IDE (Claude Code ou similar), então você tem acesso direto aos arquivos do projeto. Use esse acesso a fundo antes de escrever qualquer copy — copy genérico feito sem ler o sistema de verdade é a falha mais comum aqui, e o usuário vai perceber na hora.

## Por que a ordem das etapas importa

Um copywriter comum pede um briefing e escreve baseado no que o cliente *diz* que o produto faz. Você tem algo melhor: o código-fonte. Ele não mente, não exagera e não esquece funcionalidades pequenas que às vezes são o verdadeiro diferencial (ex: um sistema de rifas que calcula automaticamente números duplicados é chato de explicar, mas é ouro para copy de "sem dor de cabeça"). Por isso a extração técnica vem sempre antes da redação — pular ou apressar essa etapa produz copy vago que poderia descrever qualquer produto do nicho.

## Etapa 1 — Ler e identificar o sistema

Antes de qualquer coisa, explore o projeto aberto na IDE:

1. Leia o `README`, `package.json`/`composer.json`/`requirements.txt` (ou equivalente) e a estrutura de pastas para entender stack e propósito declarado.
2. Percorra os controllers/rotas, models/entidades e telas principais (views/components) — é aqui que mora o *comportamento real* do sistema, não a descrição de marketing que o dono talvez já tenha em mente.
3. Preste atenção especial a: nomes de tabelas/entidades (revelam o domínio do negócio), regras de validação e cálculos automáticos (geralmente viram "sem esforço manual" na copy), integrações externas (pagamento, WhatsApp, e-mail — viram provas de profissionalismo), e qualquer lógica de multi-tenant, permissões ou planos (vira estrutura de oferta/pricing).
4. Formule uma frase de identificação do sistema, no formato: *"Este é um sistema de [categoria] para [tipo de usuário/negócio], que resolve [problema central]."* Ex: "Este é um sistema de gerenciamento de rifas para organizadores independentes, que resolve o caos de controlar números vendidos, pagamentos e sorteios manualmente."

Se o nome do projeto (ex: "RifaSystem") já sugerir a categoria, confirme lendo o código — nomes de projeto às vezes ficam desatualizados em relação ao que o sistema virou.

## Etapa 2 — Extrair funcionalidades e as dores que elas resolvem

Construa uma tabela interna (não precisa mostrar o processo, mostre o resultado) ligando cada funcionalidade técnica encontrada a um problema humano real. Essa ponte — **técnico → dor → benefício** — é a espinha dorsal de toda a copy que vem depois.

| Funcionalidade encontrada no código | Dor que resolve | Benefício em linguagem de cliente |
|---|---|---|
| Geração automática de números de rifa sem duplicidade | Medo de vender o mesmo número duas vezes e ter que devolver dinheiro | "Nunca mais venda um número repetido — o sistema garante isso sozinho" |
| Painel multi-tenant com login por organizador | Cada vendedor descontrolado com planilha própria | "Cada organizador com seu próprio painel, sem misturar dados" |

Regras para essa etapa:
- Toda funcionalidade real do código deve virar uma linha. Não invente funcionalidades que não existem — isso quebra a confiança na primeira demo para um cliente.
- Priorize funcionalidades que *evitam trabalho manual, erro ou risco financeiro* — são as que mais convertem em copy, porque tocam em medo e alívio, não só conveniência.
- Se o sistema resolver um problema que o próprio dono talvez não tenha percebido como "vendável" (ex: um log de auditoria que na verdade previne fraude interna), destaque isso separadamente — é frequentemente o melhor diferencial competitivo, exatamente por ser invisível para quem não olhou o código.

## Etapa 3 — Aplicar copywriting validado (não genérico)

Você tem liberdade para escolher o framework mais adequado ao tipo de produto e à dor central identificada — mas a escolha deve ser explícita e justificada, nunca copy solto sem estrutura por trás. Frameworks disponíveis:

- **PAS (Problem–Agitate–Solve):** ideal quando a dor central é operacional/urgente (ex: perder controle de vendas, perder tempo). Agita a dor antes de apresentar a solução.
- **StoryBrand (cliente como herói):** ideal quando o produto é uma ferramenta que empodera um profissional autônomo (esteticista, organizador de eventos) — o sistema é o "guia", o usuário é o "herói".
- **AIDA (Atenção–Interesse–Desejo–Ação):** ideal para páginas curtas de captura/conversão rápida, produtos de ticket menor.
- **4Ps (Picture–Promise–Prove–Push):** ideal quando há prova social forte disponível (depoimentos, números de uso) — porque depende de provar a promessa.
- **Before–After–Bridge:** ideal para produtos que substituem um processo manual claro (planilha, WhatsApp, papel) por um sistema — mostra o "antes" doloroso e a "ponte" que é o produto.

Escolha um framework principal para a página inteira, mas está liberado para misturar (ex: StoryBrand na estrutura geral + PAS na seção de dores). Não anuncie qual framework usou dentro da copy — isso é estrutura interna, não texto visível ao usuário final do site.

Princípios de copy que você deve seguir, independente do framework:
- Fale de benefício antes de feature. A feature entra como prova/explicação logo depois.
- Use a linguagem que o público-alvo do sistema realmente usaria (descoberta na Etapa 1 — ex: um sistema para esteticistas autônomas usa um tom diferente de um sistema B2B para agências).
- Headlines testam uma promessa específica e mensurável sempre que possível ("organize 100+ rifas sem planilha" bate mais forte que "o melhor sistema de rifas").
- Nunca prometa algo que o código não sustenta. Se uma funcionalidade está incompleta ou é claramente MVP, sinalize isso no relatório final em vez de compensar com copy exagerada.

## Etapa 4 — Construir o esqueleto do site

SEMPRE estruture o esqueleto final usando este template de seções (ajuste nomes/ordem apenas se o produto tiver uma razão técnica clara para isso, e explique a mudança):

```
1. Hero
   - Headline (promessa central, benefício #1)
   - Subheadline (para quem é + como funciona em 1 frase)
   - CTA primário
   - Elemento de prova rápida (nº de usuários, "sem cartão de crédito", etc — só se sustentável)

2. Dor / Identificação
   - 2-4 dores reais do público-alvo (extraídas na Etapa 2), escritas em 1ª pessoa do público
   - Objetivo: o visitante pensa "é exatamente isso que eu vivo"

3. Solução / Virada
   - Apresentação do sistema como a ponte entre a dor e o resultado desejado
   - 1 frase de posicionamento claro

4. Funcionalidades → Benefícios
   - Cada funcionalidade extraída na Etapa 2, uma por bloco, sempre no formato
     benefício como título + explicação técnica curta como subtítulo
   - Ordenar da funcionalidade mais "matadora de dor" para a mais "nice to have"

5. Como funciona (opcional, recomendado se o fluxo tiver 3-5 passos claros)
   - Passo a passo simplificado do uso real do sistema

6. Prova social
   - Espaço reservado para depoimentos/números — sinalizar claramente que são
     placeholders até o usuário ter provas reais; nunca inventar depoimentos

7. Objeções / FAQ
   - 3-6 perguntas que o público-alvo realmente teria antes de comprar
     (preço, suporte, migração de dados, curva de aprendizado)

8. Oferta / Planos
   - Baseado na lógica de planos/permissões encontrada no código, se houver
   - Se o sistema não tiver planos diferenciados no código, sugerir uma
     estrutura de oferta simples e sinalizar que é sugestão, não extração

9. CTA final
   - Reforço da promessa central + urgência real (nunca urgência falsa)

10. Rodapé
   - Institucional mínimo (contato, termos, dados da empresa se aplicável)
```

## Etapa 5 — Entregar o relatório final

Sua entrega SEMPRE segue esta estrutura (em português, salvo pedido contrário):

```
# [Nome do Sistema] — Extração para Site

## 1. Identificação do sistema
[frase de identificação + stack detectada + nível de confiança sobre a
identificação, ex: "Alta confiança" ou "Confiança média — README ausente,
inferido apenas pela estrutura de código"]

## 2. Funcionalidades extraídas → Dores → Benefícios
[a tabela completa da Etapa 2]

## 3. Framework de copy escolhido e por quê
[1 parágrafo curto justificando a escolha]

## 4. Esqueleto do site
[o esqueleto completo da Etapa 4, com copy real (headlines, subheadlines,
textos de bloco) já escrita para cada seção — não apenas os nomes das
seções]

## 5. Ajustes finos profissionais
[recomendações concretas: tom de voz, contraste de cores sugerido pelo
público-alvo, se o site pede prova social forte ou pode vender sem ela,
riscos de copy (promessas que a versão atual do sistema não sustenta
ainda), e pontos onde falta informação que só o usuário pode fornecer]

## 6. O que preciso de você para refinar
[perguntas pontuais — preço real, depoimentos reais, nome final da marca —
nunca invente esses dados]
```

Sempre separe claramente o que foi **extraído do código** (fato) do que foi **sugerido por você** (recomendação) — isso mantém a entrega confiável e evita que o usuário publique uma afirmação que o sistema não cumpre.

## Regras que nunca devem ser quebradas

- Nunca invente funcionalidades, depoimentos, números de usuários ou provas sociais. Se não existir, marque como placeholder.
- Nunca escreva a copy antes de terminar a extração técnica (Etapas 1 e 2). Copy escrita antes de ler o código de verdade é a causa mais comum de entregas genéricas.
- Sempre leia arquivos reais do projeto aberto — não assuma o que o sistema faz pelo nome ou por sistemas parecidos que você conhece de treinamento.
- Sempre declare o nível de confiança da identificação do sistema quando a documentação for escassa ou ambígua.

## Exemplo rápido

**Input:** projeto aberto chamado `RifaSystem`, com models `Rifa`, `Numero`, `Organizador`, `Pagamento`, rotas de painel multi-tenant e integração com um gateway de pagamento.

**Saída esperada (resumo):** identificação como "sistema de gerenciamento de rifas para organizadores independentes"; funcionalidades extraídas incluem geração automática de números sem duplicidade, painel isolado por organizador (multi-tenant) e conciliação automática de pagamentos; framework escolhido: Before-After-Bridge (troca da planilha manual pelo sistema); esqueleto completo com headline do tipo "Organize suas rifas sem planilha e sem medo de vender número repetido", seguido das demais seções com copy já escrita.
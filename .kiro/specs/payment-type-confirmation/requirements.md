# Requirements Document

## Introduction

Esta feature adiciona um fluxo de seleção de tipo de pagamento ao processo de confirmação de pedidos no painel administrativo do RifaV2. Atualmente, ao clicar em "Confirmar" no `OrderCard`, o pedido é confirmado diretamente como pago. Com esta feature, uma tela/modal intermediária será exibida para que o operador selecione o método de pagamento: **PIX**, **Dinheiro** ou **A Prazo**.

Além disso, o financeiro (`financialService`) será corrigido para que pedidos A Prazo (confirmados com `payment_pending = true`) **não entrem no financeiro** até que o pagamento seja efetivado.

O fluxo de confirmação padrão existente (sem seleção de pagamento), utilizado pelo fluxo do operador (`OperatorConfirmPanel`), **não deve ser alterado**.

## Glossary

- **OrderCard**: Componente React que exibe os dados de um pedido no painel de administração e fornece ações de confirmação e cancelamento.
- **PaymentTypeModal**: Novo componente modal a ser criado, exibido após o operador clicar em "Confirmar" no `OrderCard`, para seleção do tipo de pagamento.
- **PaymentType**: Tipo de pagamento selecionado pelo operador. Valores possíveis: `pix`, `cash`, `credit`.
- **Order**: Entidade de pedido no sistema, com campos `status` (`pending` | `confirmed` | `canceled`) e `payment_pending` (`boolean`).
- **FinancialService**: Serviço responsável por calcular receitas e lucros, consultando apenas pedidos efetivamente pagos.
- **DashboardPage**: Página administrativa principal que lista e gerencia pedidos via `OrderCard`.
- **useOrders**: Hook React que gerencia estado e operações de pedidos no painel administrativo.
- **confirmOrder**: Função do `useOrders` chamada quando um pedido é confirmado via `OrderCard`.
- **confirmCredit**: Método do `orderService` que confirma um pedido como fiado (`payment_pending = true`).
- **markAsPaid**: Método do `orderService` que limpa o `payment_pending` de um pedido fiado, efetivando o pagamento.
- **Pagamento_Pendente_Badge**: Badge vermelho exibido no `OrderCard` quando `order.payment_pending === true`.

## Requirements

---

### Requirement 1: Modal de Seleção de Tipo de Pagamento

**User Story:** Como operador, eu quero escolher o tipo de pagamento ao confirmar um pedido, para que o sistema registre corretamente se foi PIX, Dinheiro ou A Prazo.

#### Acceptance Criteria

1. WHEN o operador clica no botão "Confirmar" de um `OrderCard` com `status === 'pending'`, THE `PaymentTypeModal` SHALL ser exibido antes de qualquer alteração no pedido.

2. THE `PaymentTypeModal` SHALL apresentar exatamente três opções de pagamento: **PIX**, **Dinheiro** e **A Prazo**.

3. WHEN o operador clica em "PIX" no `PaymentTypeModal`, THE `OrderCard` SHALL chamar `orderService.confirm()` com o `id` do pedido, definindo `payment_pending = false`.

4. WHEN o operador clica em "Dinheiro" no `PaymentTypeModal`, THE `OrderCard` SHALL chamar `orderService.confirm()` com o `id` do pedido, definindo `payment_pending = false`.

5. WHEN o operador clica em "A Prazo" no `PaymentTypeModal`, THE `OrderCard` SHALL chamar `orderService.confirmCredit()` com o `id` do pedido, definindo `payment_pending = true`.

6. WHEN o operador fecha o `PaymentTypeModal` sem selecionar nenhuma opção (ação de cancelamento ou clique fora do modal), THE `PaymentTypeModal` SHALL ser descartado sem alterar o `status` ou `payment_pending` do pedido.

7. THE `PaymentTypeModal` SHALL ser descartado automaticamente após a seleção de qualquer tipo de pagamento e a conclusão da operação correspondente.

---

### Requirement 2: Botão "Confirmou pagamento" no OrderCard

**User Story:** Como operador, eu quero marcar um pedido A Prazo como pago diretamente no card, para que o financeiro passe a contabilizá-lo corretamente.

#### Acceptance Criteria

1. WHEN `order.payment_pending === true` e `order.status === 'confirmed'`, THE `OrderCard` SHALL exibir um botão "Confirmou pagamento" imediatamente abaixo do `Pagamento_Pendente_Badge`.

2. WHEN o operador clica no botão "Confirmou pagamento", THE `OrderCard` SHALL chamar `orderService.markAsPaid()` com o `id` do pedido.

3. WHEN `orderService.markAsPaid()` for concluído com sucesso, THE `OrderCard` SHALL refletir `payment_pending = false`, ocultando tanto o `Pagamento_Pendente_Badge` quanto o botão "Confirmou pagamento".

4. IF `orderService.markAsPaid()` retornar erro, THEN THE `OrderCard` SHALL manter o estado visual anterior sem alterações e o `Pagamento_Pendente_Badge` SHALL permanecer visível.

---

### Requirement 3: Isolamento do Financeiro para Pedidos A Prazo

**User Story:** Como administrador, eu quero que pedidos A Prazo não entrem no financeiro enquanto o pagamento não for efetuado, para que os relatórios financeiros reflitam apenas receitas recebidas.

#### Acceptance Criteria

1. WHEN o `FinancialService` calcular o resumo financeiro de uma rifa via `getRaffleFinancial()`, THE `FinancialService` SHALL incluir apenas pedidos com `status = 'confirmed'` **e** `payment_pending = false`.

2. WHEN o `FinancialService` calcular o resumo financeiro de um período via `getPeriodFinancial()`, THE `FinancialService` SHALL incluir apenas pedidos com `status = 'confirmed'` **e** `payment_pending = false`.

3. WHEN um pedido A Prazo tiver `payment_pending` alterado para `false` via `markAsPaid()`, THE `FinancialService` SHALL contabilizar esse pedido nas próximas consultas financeiras.

4. WHILE um pedido possui `payment_pending = true`, THE `FinancialService` SHALL excluir o valor de `total_amount` desse pedido de todas as métricas: `gross_revenue`, `net_profit` e `confirmed_orders`.

---

### Requirement 4: Preservação dos Fluxos Existentes

**User Story:** Como desenvolvedor, eu quero que a nova feature não quebre nenhuma funcionalidade já existente, para que o sistema continue operando corretamente em todos os cenários atuais.

#### Acceptance Criteria

1. WHEN o `OperatorConfirmPanel` confirmar um pedido pelo fluxo do operador, THE `OrderCard` SHALL não exibir o `PaymentTypeModal`, pois esse fluxo utiliza `orderService.confirm()` diretamente sem passar pelo `OrderCard.onConfirm`.

2. WHEN um pedido tiver `status === 'canceled'` ou `status === 'confirmed'` com `payment_pending = false`, THE `OrderCard` SHALL não exibir o botão "Confirmar" nem o `PaymentTypeModal`.

3. THE `useOrders` hook SHALL expor a função `markAsPaid` para que o `DashboardPage` possa repassá-la ao `OrderCard`.

4. WHEN `confirmOrder` for chamado pelo `DashboardPage` com `payment_type === 'pix'` ou `payment_type === 'cash'`, THE `useOrders` SHALL delegar para `orderService.confirm()`.

5. WHEN `confirmOrder` for chamado pelo `DashboardPage` com `payment_type === 'credit'`, THE `useOrders` SHALL delegar para `orderService.confirmCredit()`.

6. THE `orderService.cancel()` SHALL continuar funcionando sem modificações, liberando tickets e cancelando o pedido.

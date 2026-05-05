# Payment API — Cartwave Desafio Técnico

API RESTful para iniciação de pagamentos e consulta de status, construída com **NestJS**, **TypeORM** e **PostgreSQL** seguindo **Arquitetura Hexagonal** (Ports & Adapters).

---

## Arquitetura

```
src/
├── domain/
│   └── payment/
│       ├── payment.entity.ts           # Objeto de domínio puro — sem dependências de framework
│       ├── payment-method.enum.ts
│       ├── payment-status.enum.ts
│       ├── payment-repository.port.ts  # Port: contrato de persistência de pagamentos
│       ├── payment-gateway.port.ts     # Port: contrato de comunicação com o provedor externo
│       └── errors/
│           └── payment-not-found.error.ts
│
├── application/
│   └── use-cases/
│       ├── initiate-payment.use-case.ts   # Orquestra chamada ao gateway → salva no repositório
│       └── get-payment-status.use-case.ts # Consulta o gateway se PENDING, usa cache se finalizado
│
├── infrastructure/
│   ├── persistence/
│   │   ├── payment.orm-entity.ts          # Entidade TypeORM (adapter do port de repositório)
│   │   └── typeorm-payment.repository.ts  # Implementa PaymentRepositoryPort
│   └── http/
│       └── external-payment.gateway.ts    # Implementa PaymentGatewayPort via fetch nativo
│
└── interfaces/
    └── http/
        ├── dtos/
        │   ├── initiate-payment.dto.ts
        │   └── payment-response.dto.ts
        └── payment.controller.ts
```

**A regra de dependência é rigorosamente aplicada:** o domínio não tem importações de framework; a camada de aplicação importa apenas o domínio; infraestrutura e interfaces importam domínio e aplicação, mas nunca uma à outra.

---

## Decisões Técnicas

| Decisão | Justificativa |
|---|---|
| Arquitetura Hexagonal | Isola a lógica de domínio do NestJS, TypeORM e HTTP externo. Os use cases são testáveis com mocks simples, sem subir a aplicação. |
| Ports como tokens de injeção | As constantes `PAYMENT_REPOSITORY_PORT` / `PAYMENT_GATEWAY_PORT` permitem ao DI do NestJS trocar adapters sem tocar nos use cases. |
| `fetch` nativo no gateway | Disponível no Node 18+ sem dependência extra. O nock v14 o intercepta nos testes unitários. |
| `synchronize: true` fora de produção | Schema criado automaticamente em dev/test; em produção desabilitar e usar migrations. |
| Cache de status | `GetPaymentStatusUseCase` consulta o provedor externo apenas enquanto o pagamento está `PENDING`. Quando finalizado (`COMPLETED`/`FAILED`), retorna o valor persistido, evitando chamadas desnecessárias. |
| Erro no nível de domínio | `PaymentNotFoundError` vive no domínio; o controller o converte para `NotFoundException` do NestJS, mantendo a camada de aplicação livre de conceitos HTTP. |

---

## Mapeamento de Contrato com o Provedor Externo

Nossa API recebe valores limpos em maiúsculas. O adapter do gateway faz a tradução antes de chamar o provedor.

### Iniciar Pagamento

| Campo | Nossa API | Provedor Externo |
|---|---|---|
| Corpo da requisição | `{ amount, currency, method, product_id }` | `{ money: { amount, currency }, payment_method, product_id }` |
| Valores de `method` | `PAYPAL`, `CREDIT_CARD`, `DEBIT_CARD`, `PIX` | `pay-pal`, `credit-card`, `debit-card`, `pix` |
| Valores de `status` | `PENDING`, `COMPLETED`, `FAILED` | `pending`, `completed`, `failed` |

### Consultar Status do Pagamento

| | Nossa API | Provedor Externo |
|---|---|---|
| Rota | `GET /api/v1/payments/:paymentId` | `GET /payment-status/:transactionId` |
| ID utilizado | UUID interno (do banco de dados) | `externalTxId` salvo na iniciação |

---

## Rodando Localmente

### Pré-requisitos

- Docker e Docker Compose
- Node.js 18+

### Passo a passo

```bash
# 1. Copiar o arquivo de ambiente e subir o Postgres
cp .env.example .env
docker compose up -d

# 2. Instalar dependências
npm install

# 3. Iniciar a API (schema criado automaticamente na primeira execução)
npm run start:dev
```

A API estará disponível em `http://localhost:3000/api/v1`.  
Documentação Swagger: `http://localhost:3000/docs`

---

## Referência da API

### `POST /api/v1/payments`

Inicia um novo pagamento junto ao provedor externo.

**Corpo da requisição:**
```json
{
  "amount": 3452,
  "currency": "BRL",
  "method": "PAYPAL",
  "product_id": "123e4567-e89b-12d3-a456-426614174000"
}
```

**Resposta `201`:**
```json
{
  "payment_id": "a1b2c3d4-...",
  "status": "PENDING",
  "amount": 3452,
  "currency": "BRL",
  "method": "PAYPAL",
  "product_id": "123e4567-e89b-12d3-a456-426614174000"
}
```

---

### `GET /api/v1/payments/:paymentId`

Retorna o status atual de um pagamento. Consulta o provedor externo se o pagamento ainda estiver `PENDING`.

**Resposta `200`:** mesmo formato acima.  
**Resposta `404`:** pagamento não encontrado.

---

## Executando os Testes

### Testes unitários

```bash
npm test
```

Cobre:
- `InitiatePaymentUseCase` — mapeamento de campos para o gateway, mapeamento de status, propagação de erros
- `GetPaymentStatusUseCase` — erro de não encontrado, consulta ao gateway quando PENDING, cache quando finalizado
- `ExternalPaymentGateway` — mapeamento do contrato HTTP (PAYPAL→pay-pal, etc.) usando **nock** para mockar o provedor
- `TypeOrmPaymentRepository` — mapeamento domínio↔ORM, save e findById
- `PaymentController` — mapeamento DTO↔domínio, conversão de erros para HTTP

### Relatório de cobertura

```bash
npm run test:cov
```

Threshold mínimo configurado: **80%** em statements, branches, funções e linhas.

### Testes de integração / E2E

Requer Docker (o testcontainers sobe um container real de Postgres automaticamente).

```bash
npm run test:e2e
```

Cobre o ciclo completo: HTTP → controller → use case → TypeORM (Postgres real) + nock (provedor externo mockado).

# FABRIX

> Marketplace de modelos 3D para impressão: descubra, compre, imprima e venda.

A **FABRIX** aproxima criadores de modelos 3D e quem imprime. O catálogo vende arquivos digitais, a própria plataforma oferece impressão sob cotação, os criadores têm loja, vendas e repasses via Pix, e a comunidade tem posts, comentários, seguidores, mensagens e denúncias. Uma área administrativa cuida da moderação, das filas e da operação.

> Projeto acadêmico demonstrativo: lojas, produtos, pedidos e valores são fictícios, e os pagamentos rodam em modo de teste.

## Tecnologias

| Parte    | Stack                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------- |
| Frontend | React 19, Vite, TypeScript, Tailwind CSS v4, React Router, Axios, Socket.IO                             |
| Backend  | Node.js, Express 5, TypeScript, Sequelize, PostgreSQL, Socket.IO                                        |
| Serviços | Stripe (pagamentos de teste), MinIO (arquivos, compatível com S3), Mailpit (e-mails de desenvolvimento) |

## Como rodar

Pré-requisitos: Docker e Docker Compose.

1. Copie as variáveis de ambiente e preencha as chaves do Stripe de teste:
   ```bash
   cp .env.example .env
   ```
2. Suba os serviços:
   ```bash
   docker compose up -d --build
   ```
3. Crie as tabelas, as categorias e a demonstração:
   ```bash
   docker compose exec api npm run db:migrate
   docker compose exec api npm run db:seed
   docker compose exec api npm run seed:demo
   ```

| Endereço                   | O que é                                                                           |
| -------------------------- | --------------------------------------------------------------------------------- |
| http://localhost:5173      | Aplicação                                                                         |
| http://localhost:3333/docs | Documentação da API (Swagger)                                                     |
| http://localhost:8025      | Caixa de e-mails de desenvolvimento (Mailpit)                                     |
| http://localhost:9001      | Console do MinIO (usuário e senha em `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY`) |

### Pagamentos de teste

Use o cartão `4242 4242 4242 4242`, com qualquer validade futura e qualquer CVC. Para o pedido virar pago, o webhook do Stripe precisa chegar à API. Em desenvolvimento, use a [Stripe CLI](https://docs.stripe.com/stripe-cli):

```bash
stripe listen --forward-to localhost:3333/api/webhooks/stripe
```

e coloque o `whsec_...` exibido em `STRIPE_WEBHOOK_SECRET`.

## Contas da demonstração

Todas usam a senha **`Fabrix@2026`**.

| Conta                      | E-mail                    | Para mostrar                                                               |
| -------------------------- | ------------------------- | -------------------------------------------------------------------------- |
| Administradora             | `admin@fabrix.demo`       | Painel, filas, moderação, denúncias, repasses, cupons, suporte e atividade |
| Administrador              | `bruno.admin@fabrix.demo` | Segundo responsável das filas                                              |
| Compradora                 | `julia@fabrix.demo`       | Pedidos, downloads, impressões, carrinho, mensagens e notificações         |
| Comprador                  | `pedro@fabrix.demo`       | Pedidos, impressões e denúncias com resultado                              |
| Vendedora (Oficina Camada) | `marina@fabrix.demo`      | Painel do vendedor, vendas, repasse recebido e modelo suspenso             |
| Vendedor (Forma Nova)      | `rafael@fabrix.demo`      | Saldo para repasse, modelo em análise e usuário bloqueado                  |
| Vendedor (Estúdio Prisma)  | `lucas@fabrix.demo`       | Modelo recusado e repasse recebido                                         |
| Vendedora (Ateliê Duarte)  | `camila@fabrix.demo`      | Saldo sem chave Pix cadastrada                                             |
| Solicitante                | `thiago@fabrix.demo`      | Solicitação de vendedor pendente                                           |

Cupom ativo para testar o checkout: `BEMVINDO10` (10% em modelos digitais, um uso por conta).

### Recomeçar a demonstração

Atenção: este comando apaga todos os dados locais (banco e arquivos).

```bash
docker compose down -v
```

Depois repita os passos 2 e 3 de "Como rodar".

## Estrutura

```
backend/    API (rotas → controllers → services → models), migrations, seeders e src/scripts/seedDemo.ts
frontend/   Aplicação React (pages, components, services, hooks, lib)
```

Detalhes de arquitetura e convenções estão em [CLAUDE.md](CLAUDE.md).

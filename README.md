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
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired --forward-to localhost:3333/api/webhooks/stripe
```

e coloque o `whsec_...` exibido em `STRIPE_WEBHOOK_SECRET`. O `--events` deixa passar só os eventos que a API trata. Deixe aberto um `stripe listen` por vez: com dois abertos, os dois recebem todos os pagamentos.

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

## Versão de produção

O `compose.prod.yml` sobe a aplicação compilada, no mesmo formato do servidor da demonstração. Ele usa outro projeto do Docker (`fabrix-prod`), com containers e volumes próprios, e por isso roda junto com o ambiente de desenvolvimento sem atrapalhar.

| Serviço   | O que faz                                                                        |
| --------- | -------------------------------------------------------------------------------- |
| `web`     | nginx com o build do frontend; repassa `/api`, `/socket.io` e `/docs` para a API |
| `api`     | API compilada, sem porta própria: só o nginx fala com ela                         |
| `db`      | PostgreSQL, sem porta publicada                                                   |
| `minio`   | Arquivos dos modelos e imagens (o navegador baixa direto daqui)                   |
| `mailpit` | Caixa de e-mails da demonstração, protegida por usuário e senha                   |

1. Crie um `.env.prod` na raiz (o git ignora). Gere cada segredo com `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`:
   ```
   POSTGRES_DB=fabrix
   POSTGRES_USER=fabrix
   POSTGRES_PASSWORD=<segredo>
   JWT_SECRET=<segredo>
   CORS_ORIGINS=http://localhost:8080
   FRONTEND_URL=http://localhost:8080
   TRUST_PROXY_HOPS=1
   S3_BUCKET_NAME=fabrix-storage
   S3_PUBLIC_BUCKET_NAME=fabrix-public
   S3_REGION=us-east-1
   S3_ENDPOINT=http://minio:9000
   S3_PUBLIC_ENDPOINT=http://localhost:9100
   S3_FORCE_PATH_STYLE=true
   S3_ACCESS_KEY_ID=fabrixdemo
   S3_SECRET_ACCESS_KEY=<segredo>
   STRIPE_SECRET_KEY=<chave de teste do Stripe>
   STRIPE_WEBHOOK_SECRET=<whsec_...>
   SMTP_HOST=mailpit
   SMTP_PORT=1025
   MAIL_FROM="Fabrix <nao-responda@fabrix.demo>"
   SUPPORT_EMAIL=suporte@fabrix.demo
   MAILPIT_UI_AUTH=demo:<senha>
   ```
2. Gere as imagens, crie as tabelas, carregue a demonstração e suba:
   ```bash
   docker compose -f compose.prod.yml --env-file .env.prod build
   docker compose -f compose.prod.yml --env-file .env.prod --profile tools run --rm migrate
   docker compose -f compose.prod.yml --env-file .env.prod --profile tools run --rm seed
   docker compose -f compose.prod.yml --env-file .env.prod up -d
   ```
3. Para os pagamentos, aponte o `stripe listen` para o nginx (porta 8080, em vez de 3333):
   ```bash
   stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired --forward-to localhost:8080/api/webhooks/stripe
   ```

| Endereço                   | O que é                                             |
| -------------------------- | --------------------------------------------------- |
| http://localhost:8080      | Aplicação                                           |
| http://localhost:8080/docs | Documentação da API (Swagger)                       |
| http://localhost:8125      | Mailpit (usuário e senha de `MAILPIT_UI_AUTH`)      |
| http://localhost:9100      | MinIO (arquivos; o navegador acessa direto)         |

Para desligar: `docker compose -f compose.prod.yml --env-file .env.prod down`. Com `-v`, os dados também são apagados.

A seed só roda com `NODE_ENV=production` porque o serviço `seed` liga `ALLOW_DEMO_SEED=true`. Nunca defina essa variável na API.

## Estrutura

```
backend/    API (rotas → controllers → services → models), migrations, seeders e src/scripts/seedDemo.ts
frontend/   Aplicação React (pages, components, services, hooks, lib)
```

Detalhes de arquitetura e convenções estão em [CLAUDE.md](CLAUDE.md).

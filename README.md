# FABRIX

> Marketplace de modelos 3D para impressão: descubra, compre, imprima e venda.

A **FABRIX** aproxima criadores de modelos 3D e quem imprime. O catálogo vende arquivos digitais (com visualizador 3D na página do produto), a própria plataforma oferece impressão sob cotação, os criadores têm loja, vendas e repasses via Pix, e a comunidade tem posts, comentários, seguidores, mensagens e denúncias. Uma área administrativa cuida da moderação, das filas e da operação.

> Projeto acadêmico demonstrativo: lojas, produtos, pedidos e valores são fictícios, e os pagamentos rodam em modo de teste.

## Tecnologias

| Parte    | Stack                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------- |
| Frontend | React 19, Vite, TypeScript, Tailwind CSS v4, React Router, Axios, Socket.IO, three.js                   |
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

Todas usam a senha **`Fabrix@2026`**, menos as duas de admin: em desenvolvimento elas usam a mesma senha, mas no servidor usam a de `DEMO_ADMIN_PASSWORD`, que não fica no repositório (o site é público e qualquer um entraria no painel).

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
| `web`     | nginx (sem root, porta 8080) com o build do frontend; repassa `/api`, `/socket.io` e `/docs` para a API |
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
   DEMO_ADMIN_PASSWORD=<segredo, mín. 12 caracteres>
   ```
   Nas senhas do `.env.prod`, evite `$` (o Compose lê `$algo` como variável e troca por vazio; escreva `$$` se precisar), `#` (vira comentário) e espaços em volta do `=`. Letras, números, `-` e `_` são seguros.
2. Gere as imagens, crie as tabelas, carregue a demonstração e suba. O `--profile tools` no build é obrigatório: sem ele, `migrate` e `seed` ficam com a imagem antiga e não enxergam migrations e scripts novos.
   ```bash
   docker compose -f compose.prod.yml --env-file .env.prod --profile tools build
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

## Servidor da demonstração

A demonstração roda numa VM Ubuntu 24.04 (Azure for Students, Brazil South) com Docker, em **https://fabrix-ifc.duckdns.org**. No servidor, o `compose.vps.yml` complementa o `compose.prod.yml`: o **Caddy** recebe a internet nas portas 80 e 443, emite os certificados HTTPS sozinho (Let's Encrypt) e repassa para os serviços, que deixam de publicar portas.

| Endereço                                  | Vai para                                       |
| ----------------------------------------- | ---------------------------------------------- |
| `https://fabrix-ifc.duckdns.org`          | Site (nginx do `web` → API, Socket.IO e Swagger) |
| `https://arquivos.fabrix-ifc.duckdns.org` | MinIO (imagens e downloads)                    |
| `https://mail.fabrix-ifc.duckdns.org`     | Mailpit (usuário e senha de `MAILPIT_UI_AUTH`) |

O domínio vem do DuckDNS e aponta para o IP fixo da VM; os subdomínios `arquivos.` e `mail.` funcionam sem cadastro extra. O nome não fica nos arquivos: vem de `SITE_DOMAIN` no `.env.prod`.

O `.env.prod` do servidor tem segredos próprios e difere do local em:

| Variável                              | No servidor                                        |
| ------------------------------------- | -------------------------------------------------- |
| `SITE_DOMAIN`                         | `fabrix-ifc.duckdns.org`                           |
| `FRONTEND_URL`, `CORS_ORIGINS`        | `https://fabrix-ifc.duckdns.org`                   |
| `S3_PUBLIC_ENDPOINT`                  | `https://arquivos.fabrix-ifc.duckdns.org`          |
| `TRUST_PROXY_HOPS`                    | `2` (Caddy + nginx; o `compose.vps.yml` já fixa)   |
| `STRIPE_SECRET_KEY`                   | Chave restrita própria do servidor (`rk_test_…`)   |
| `STRIPE_WEBHOOK_SECRET`               | Segredo do endpoint cadastrado no painel do Stripe |

No servidor, o atalho `dc` (no `~/.bashrc`) equivale a `docker compose -f compose.prod.yml -f compose.vps.yml --env-file .env.prod`.

**Atualizar depois de um push.** Use `--profile tools` no build: um `dc build` sozinho pula `migrate` e `seed`, que continuariam com o código antigo (uma migration nova não rodaria, e scripts novos dariam "Cannot find module").

```bash
git pull
dc --profile tools build
dc --profile tools run --rm migrate
dc up -d
```

**Recomeçar a demonstração** (apaga banco e arquivos, mantém os certificados). Nunca use `dc down -v` no servidor: ele apagaria também o `caddy_data`, e o Let's Encrypt limita reemissões.

```bash
dc down
docker volume rm fabrix-prod_postgres_data fabrix-prod_minio_data
dc --profile tools run --rm migrate
dc --profile tools run --rm seed
dc up -d
```

As datas da demonstração são relativas ao dia em que a seed roda: recarregue perto da apresentação.

**Trocar a senha dos admins** sem recarregar a demo (por exemplo, depois de mudar `DEMO_ADMIN_PASSWORD` no `.env.prod`). As sessões abertas dos dois admins são encerradas. O primeiro comando mostra só o tamanho da senha que chega ao container (0 = a variável não está chegando):

```bash
dc --profile tools run --rm seed sh -c 'echo ${#DEMO_ADMIN_PASSWORD}'
dc --profile tools run --rm seed node dist/scripts/setDemoAdminPassword.js
```

**Backup do banco:**

```bash
dc exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > ~/backup-$(date +%F).sql.gz
```

**Stripe:** o webhook está cadastrado no painel (modo de teste) para `https://fabrix-ifc.duckdns.org/api/webhooks/stripe`, com os mesmos quatro eventos do `stripe listen`. Como o PC e o servidor usam a mesma conta de teste, cada ambiente recebe também os eventos do outro; a API registra `checkout_order_not_found` e responde 200 — pode ignorar.

## Limitações conhecidas

**Visualizador 3D:** para girar o modelo, o navegador precisa receber a geometria. Por isso o botão "Ver em 3D" carrega o próprio arquivo do modelo, por um link assinado que expira em 5 minutos. O link só sai para modelos publicados, em STL, OBJ ou 3MF, com até 50 MB (`PREVIEW_MAX_MB`; o tamanho vem do registro do upload ou, sem ele, do próprio bucket), e o pedido tem limite por usuário ou IP. Mesmo assim, quem souber usar as ferramentas do navegador consegue copiar a malha sem comprar. Em produção real, a prévia seria uma versão simplificada gerada no servidor, com menos detalhe que o arquivo vendido.

**Swagger público:** `/docs` e `/openapi.json` ficam abertos também no servidor, de propósito, para mostrar a API na apresentação. Em produção real ficariam atrás de login ou desligados.

**Arquivos enviados:** envios que nunca chegam a ser usados (um arquivo de impressão sem pedido, por exemplo) não são apagados. Para o disco não encher, cada conta envia no máximo `UPLOAD_DAILY_QUOTA_MB` (1 GB) a cada 24 horas.

**MinIO:** a API usa a credencial root do MinIO. Um usuário próprio, com acesso só aos dois buckets, ficou para depois da entrega; até lá, `S3_SECRET_ACCESS_KEY` precisa ser longa e aleatória.

## Estrutura

```
backend/    API (rotas → controllers → services → models), migrations, seeders e src/scripts/seedDemo.ts
frontend/   Aplicação React (pages, components, services, hooks, lib)
```

Detalhes de arquitetura e convenções estão em [CLAUDE.md](CLAUDE.md).

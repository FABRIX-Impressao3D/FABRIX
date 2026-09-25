# Contexto do Projeto FABRIX

## Visao geral

O FABRIX - Da ideia ao objeto e um projeto academico de Engenharia de Software voltado ao desenvolvimento de uma plataforma web de marketplace para impressao 3D e fabricacao digital.

A proposta e centralizar, em uma unica plataforma, etapas relacionadas a criacao, comercializacao e fabricacao de objetos em 3D. O FABRIX nao deve ser tratado apenas como uma loja de modelos 3D nem apenas como um servico de impressao: ele e um ecossistema que conecta clientes, criadores de modelos 3D, vendedores e prestadores de servicos de impressao.

O slogan do projeto e: "Da ideia ao objeto."

## Conceito central

O fluxo conceitual do produto e:

Ideia -> Modelo 3D -> Personalizacao -> Fabricacao -> Produto fisico

O usuario pode entrar nesse fluxo em diferentes pontos. Ele pode comecar com uma ideia, com um modelo 3D pronto, com um arquivo proprio ou simplesmente procurando um produto fisico.

## Problema que o FABRIX resolve

Transformar um projeto digital em um objeto fisico costuma exigir diferentes plataformas, profissionais e negociacoes. Um usuario pode precisar procurar um modelo, encontrar alguem para modifica-lo, contratar um servico de impressao, negociar preco e organizar entrega separadamente.

Ao mesmo tempo, pessoas e empresas que possuem impressoras 3D ou conhecimento de modelagem podem ter dificuldade para encontrar clientes.

O FABRIX busca centralizar e facilitar essa conexao entre demanda e capacidade de fabricacao.

## Publico-alvo

O publico-alvo inclui:

- Pessoas interessadas em produtos personalizados e impressao 3D.
- Usuarios que possuem modelos 3D proprios.
- Criadores e designers de modelos 3D.
- Makers e proprietarios de impressoras 3D.
- Pequenas empresas e profissionais que precisam de prototipagem ou fabricacao de pequenas quantidades.

## Perfis de usuario

Os principais participantes do ecossistema sao:

- Cliente: compra modelos digitais ou produtos fisicos e solicita servicos de fabricacao.
- Criador: publica e comercializa modelos 3D.
- Vendedor: comercializa produtos fisicos.
- Fabricante/Maker: oferece servicos de impressao 3D e usa sua capacidade de producao para atender pedidos.

Um mesmo usuario pode exercer mais de um papel.

## Funcionalidades previstas para o MVP

O MVP deve priorizar funcionalidades essenciais, como:

- Cadastro e autenticacao de usuarios.
- Marketplace de modelos 3D.
- Cadastro e gerenciamento de anuncios.
- Venda de modelos digitais.
- Venda de produtos fisicos.
- Solicitacao de servicos de impressao 3D.
- Envio de modelos proprios para impressao.
- Gerenciamento e acompanhamento de pedidos.
- Diferenciacao de perfis e funcoes dos usuarios.
- Estrutura para avaliacoes e interacao entre participantes.

## Possibilidades futuras

As funcionalidades abaixo sao visoes de expansao, nao requisitos obrigatorios do MVP atual:

- Solicitacao de modelagem ou personalizacao de modelos.
- Rede distribuida de fabricacao conectando pedidos a makers e empresas.
- Cadastro detalhado de equipamentos, materiais, capacidades, localizacao, disponibilidade, precos e avaliacoes de fabricantes.
- Inteligencia artificial para geracao de modelos.
- Calculo altamente automatizado de impressao.
- Integracao completa com pagamentos e logistica.
- Producao em larga escala.
- Expansao para outras tecnologias de fabricacao digital.

## Equipe

O projeto possui tres integrantes:

- Arthur Manenti: desenvolvedor e programador, com atuacao principalmente no frontend, arquitetura da aplicacao e integracao do sistema.
- Gustavo Gugel: desenvolvedor e programador, com atuacao principalmente no backend, banco de dados, APIs e regras de negocio.
- Gustavo Neitzke: responsavel principalmente pelo design e prototipacao no Figma, documentacao, materiais de apresentacao e marketing.

Todos participam conjuntamente do planejamento, levantamento de requisitos, decisoes do produto, testes e acompanhamento do projeto.

## Objetivo do projeto

O objetivo geral e desenvolver uma plataforma web de marketplace voltada a impressao 3D, permitindo a comercializacao de modelos digitais e produtos fisicos, a contratacao de servicos de impressao e o envio de modelos proprios para fabricacao sob demanda.

Os objetivos especificos seguem esta sequencia:

- Analisar as necessidades dos usuarios e os requisitos da plataforma.
- Modelar a estrutura do sistema, seus usuarios, dados, funcionalidades e regras de negocio.
- Projetar a interface e a experiencia de uso.
- Desenvolver as funcionalidades essenciais do FABRIX.
- Testar e avaliar a plataforma em relacao aos requisitos e a usabilidade.

## Diretrizes para agentes

Ao trabalhar neste projeto, use este arquivo como fonte principal de contexto sobre o FABRIX.

Nao invente funcionalidades, tecnologias, regras de negocio, publico-alvo ou caracteristicas que nao estejam definidas aqui ou em outros documentos do projeto. Quando uma decisao ainda nao tiver sido tomada, trate-a como em aberto e apresente-a como possibilidade ou sugestao, nunca como algo ja decidido.

Sempre diferencie claramente entre:

- Requisitos e caracteristicas ja definidos.
- Ideias futuras ou possibilidades de expansao.
- Sugestoes novas propostas durante o desenvolvimento.

O FABRIX deve ser tratado como um projeto academico de Engenharia de Software com um MVP viavel, mas com uma visao de produto que pode futuramente evoluir para uma plataforma de fabricacao digital distribuida.

Ao implementar funcionalidades, prefira solucoes coerentes com o escopo de MVP. Evite complexidade excessiva, integracoes completas ou automacoes avancadas quando elas pertencerem apenas a visao futura do produto.
# FABRIX — instruções para agentes

## Visão geral

O FABRIX é um projeto acadêmico de Engenharia de Software para uma plataforma de
marketplace de impressão 3D e fabricação digital. O conceito do produto é
“Da ideia ao objeto”: conectar clientes, criadores de modelos 3D, vendedores e
fabricantes/makers.

O escopo planejado do MVP inclui cadastro/autenticação, marketplace de modelos,
anúncios, venda de modelos e produtos físicos, solicitação de impressão, envio
de arquivos próprios, pedidos, perfis/funções e avaliações. **A maior parte
desse escopo ainda não está implementada**; consulte [PROJECT_STATUS.md](./PROJECT_STATUS.md).

## Estado real auditado

- O backend já possui health check, cadastro, login, JWT e `GET /api/users/me`.
- A única entidade persistida é `User`.
- O frontend ainda é o template inicial do Vite/React e não chama a API.
- Não há testes automatizados identificáveis.
- O README existente é o README padrão do Vite e não é uma fonte confiável
  para operação do FABRIX.

## Stack utilizada

### Frontend

- React 19, React DOM 19
- TypeScript 6
- Vite 8
- ESLint 10 com `typescript-eslint`
- CSS em `src/index.css` e `src/App.css`

### Backend

- Node.js (a imagem Docker usa `node:24-alpine`; compatibilidade fora dela é UNKNOWN)
- Express 5
- TypeScript 7
- Sequelize 6 e PostgreSQL 16 (via `pg`)
- `bcryptjs` para hash de senhas
- `jsonwebtoken` para JWT
- `dotenv` para ambiente
- Sequelize CLI para migrations
- Docker Compose para API + PostgreSQL

## Arquitetura e convenções

O backend está em `backend/src` e separa `routes`, `controllers`, `services`,
`models`, `middlewares`, `config` e `errors`. `server.ts` autentica a conexão
com o banco antes de chamar `app.listen`. `app.ts` registra JSON, rotas,
tratamento de 404 e tratamento global de erros.

O frontend está em `frontend/src`, com ponto de entrada em `main.tsx` e tela
principal em `App.tsx`. Não há roteador, cliente HTTP, estado global ou camada
de integração atualmente.

Siga os padrões existentes: TypeScript estrito no backend, classes de serviço/
controller existentes, `AppError` para erros esperados, respostas JSON com
`data` para sucessos e `error` para falhas. Preserve o mapeamento Sequelize
camelCase ↔ colunas `snake_case`.

## Decisões e coisas que não devem ser alteradas sem decisão explícita

- Não alterar a arquitetura em camadas nem trocar o ORM, banco, mecanismo de
  autenticação ou ferramentas sem uma decisão registrada em [DECISIONS.md](./DECISIONS.md).
- Não remover a migration existente de `users`, o modelo `User` ou os endpoints
  existentes.
- Não tratar funcionalidades futuras do contexto do projeto (IA, pagamentos/
  logística completas, rede distribuída etc.) como requisitos do MVP sem nova
  decisão.
- Não assumir papéis de usuário, regras de marketplace, formato de arquivos,
  preços ou fluxos de pedido que não estejam no código ou em requisito aprovado.
- Nunca versionar `.env` ou segredos reais.
- Antes de modificar comportamento, atualizar a documentação de status e
  decisões correspondente.

## Como executar

Na raiz, copie `.env.example` para `.env` e ajuste os valores. O backend procura
`../.env` quando executado a partir de `backend`; as variáveis efetivamente
obrigatórias são `JWT_SECRET`, `DB_HOST`, `DB_PORT`, `POSTGRES_DB`,
`POSTGRES_USER` e `POSTGRES_PASSWORD`. A porta da aplicação é `PORT` (fallback
3333), embora o exemplo use `API_PORT`; essa inconsistência está documentada em
[KNOWN_ISSUES.md](./KNOWN_ISSUES.md).

### Com Docker Compose

```powershell
docker compose up --build
```

O Compose sobe `api` e `db`, mas **não executa migrations automaticamente**:

```powershell
docker compose exec api npm run db:migrate
```

O frontend não é um serviço do Compose:

```powershell
Set-Location .\frontend
npm install
npm run dev
```

### Execução local

```powershell
Set-Location .\backend
npm install
npm run db:migrate
npm run dev
```

Backend compilado:

```powershell
Set-Location .\backend
npm run build
npm start
```

## Testes, build e lint

Não há testes automatizados nem scripts de teste no projeto. Os comandos
disponíveis são:

```powershell
Set-Location .\backend
npm run build
npm run db:migrate:status
npm run db:migrate:undo

Set-Location ..\frontend
npm run build
npm run lint
npm run preview
```

Após alterações, execute pelo menos o build da área alterada. No estado
auditado, o build do backend e `db:migrate:status` passaram; build/lint do
frontend não puderam ser executados porque suas dependências locais não estavam
instaladas.

## Instruções específicas

1. Inspecione o código e este handoff antes de implementar.
2. Diferencie sempre implementado, parcial, faltante e UNKNOWN.
3. Para banco, crie migration antes de depender de nova tabela; o servidor não
   chama `sequelize.sync()` nem aplica migrations.
4. Preserve respostas e códigos dos endpoints atuais.
5. Atualize [ARCHITECTURE.md](./ARCHITECTURE.md), [PROJECT_STATUS.md](./PROJECT_STATUS.md)
   e [KNOWN_ISSUES.md](./KNOWN_ISSUES.md) quando o comportamento mudar.
6. Verifique `git diff` e não inclua `node_modules`, `.env` ou artefatos gerados.

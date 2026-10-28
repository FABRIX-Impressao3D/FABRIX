import type { ComponentType } from "react";
import { createBrowserRouter, type Params } from "react-router";
import RequireAuth from "../components/auth/RequireAuth";
import RequireSeller from "../components/auth/RequireSeller";
import RequireAdmin from "../components/auth/RequireAdmin";
import OrderRedirect from "../components/orders/OrderRedirect";
import MainLayout from "../layouts/MainLayout";
import CheckoutLayout from "../layouts/CheckoutLayout";
import AccountLayout from "../layouts/AccountLayout";
import SellerLayout from "../layouts/SellerLayout";
import AdminLayout from "../layouts/AdminLayout";
import { formatOrderNumber } from "../lib/format";
import HomePage from "../pages/HomePage";
import NotFoundPage from "../pages/NotFoundPage";
import ErrorPage from "../pages/ErrorPage";

// Cada página vira um arquivo separado, baixado só quando a rota é aberta.
// A Home e as telas de erro ficam no pacote principal: são a porta de entrada
// e precisam funcionar mesmo se o download de uma página falhar. A forma de
// função (e não `lazy: { Component }`) é a que entrega essa falha ao
// errorElement.
const page = (load: () => Promise<{ default: ComponentType }>) => ({
  lazy: async () => ({ Component: (await load()).default }),
});

export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    // Primeira carga de uma página sob demanda: mostra cabeçalho e rodapé
    // enquanto o arquivo da página chega, em vez da tela em branco.
    hydrateFallbackElement: <MainLayout />,
    // Último recurso, se o próprio layout quebrar.
    errorElement: <ErrorPage />,
    children: [
      {
        // Erro em qualquer página aparece aqui, dentro do layout: cabeçalho e
        // rodapé continuam na tela para a pessoa seguir navegando.
        errorElement: <ErrorPage />,
        children: [
          { index: true, element: <HomePage /> },
          {
            path: "catalogo",
            ...page(() => import("../pages/CatalogPage")),
            handle: { title: "Catálogo" },
          },
          {
            path: "comunidade",
            ...page(() => import("../pages/CommunityPage")),
            handle: { title: "Comunidade" },
          },
          {
            path: "ajuda",
            ...page(() => import("../pages/HelpPage")),
            handle: { title: "Ajuda e contato" },
          },
          {
            path: "ajuda/:tema",
            ...page(() => import("../pages/HelpTopicPage")),
            handle: { dynamicTitle: true },
          },
          {
            path: "privacidade",
            ...page(() => import("../pages/PrivacyPage")),
            handle: { title: "Política de privacidade" },
          },
          {
            path: "termos",
            ...page(() => import("../pages/TermsPage")),
            handle: { title: "Termos de uso" },
          },
          {
            path: "comunidade/modelos/:id",
            ...page(() => import("../pages/ModelPostPage")),
            handle: { dynamicTitle: true },
          },
          {
            path: "produto/:id",
            ...page(() => import("../pages/ProductPage")),
            handle: { dynamicTitle: true },
          },
          {
            path: "criadores/:id",
            ...page(() => import("../pages/CreatorProfilePage")),
            handle: { dynamicTitle: true },
          },
          {
            path: "criadores/:id/conexoes",
            ...page(() => import("../pages/CreatorConnectionsPage")),
            handle: { dynamicTitle: true },
          },
          {
            path: "login",
            ...page(() => import("../pages/LoginPage")),
            handle: { title: "Entrar" },
          },
          {
            path: "cadastro",
            ...page(() => import("../pages/RegisterPage")),
            handle: { title: "Criar conta" },
          },
          {
            path: "recuperar-senha",
            ...page(() => import("../pages/ForgotPasswordPage")),
            handle: { title: "Recuperar senha" },
          },
          {
            path: "redefinir-senha",
            ...page(() => import("../pages/ResetPasswordPage")),
            handle: { title: "Redefinir senha" },
          },
          {
            path: "newsletter/confirmar",
            ...page(() => import("../pages/NewsletterConfirmPage")),
            handle: { title: "Confirmação de inscrição" },
          },
          {
            path: "newsletter/cancelar",
            ...page(() => import("../pages/NewsletterUnsubscribePage")),
            handle: { title: "Cancelar inscrição" },
          },
          {
            element: <RequireAuth />,
            children: [
              {
                path: "carrinho",
                ...page(() => import("../pages/CartPage")),
                handle: { title: "Carrinho" },
              },
              {
                path: "vender",
                ...page(() => import("../pages/SellerApplicationPage")),
                handle: { title: "Venda na Fabrix" },
              },
              {
                path: "imprimir",
                ...page(() => import("../pages/PrintRequestPage")),
                handle: { title: "Imprimir meu arquivo" },
              },
              {
                path: "denunciar/:tipo/:id",
                ...page(() => import("../pages/ReportContentPage")),
                handle: { title: "Denunciar conteúdo" },
              },
              {
                path: "denuncias/:id/enviada",
                ...page(() => import("../pages/ReportSentPage")),
                handle: { title: "Denúncia enviada" },
              },
              // Sem id abre a conversa mais recente.
              {
                path: "mensagens/:id?",
                ...page(() => import("../pages/MessagesPage")),
                handle: { title: "Mensagens" },
              },
              {
                path: "impressoes/:id/sucesso",
                ...page(() => import("../pages/PrintSuccessPage")),
                handle: { title: "Pagamento da impressão" },
              },
              { path: "pedidos/:id", element: <OrderRedirect /> },
              {
                element: <AccountLayout />,
                children: [
                  {
                    path: "conta",
                    ...page(() => import("../pages/AccountPage")),
                    handle: { crumbs: () => [{ label: "Minha conta" }] },
                  },
                  {
                    path: "conta/pedidos",
                    ...page(() => import("../pages/OrdersPage")),
                    handle: {
                      crumbs: () => [
                        { label: "Minha conta", to: "/conta" },
                        { label: "Meus pedidos" },
                      ],
                    },
                  },
                  {
                    path: "conta/pedidos/:id",
                    ...page(() => import("../pages/OrderPage")),
                    handle: {
                      title: "Detalhe do pedido",
                      crumbs: (params: Params) => [
                        { label: "Minha conta", to: "/conta" },
                        { label: "Meus pedidos", to: "/conta/pedidos" },
                        {
                          label: params.id
                            ? formatOrderNumber(params.id)
                            : "Pedido",
                        },
                      ],
                    },
                  },
                  {
                    path: "favoritos",
                    ...page(() => import("../pages/FavoritesPage")),
                    handle: {
                      crumbs: () => [
                        { label: "Minha conta", to: "/conta" },
                        { label: "Favoritos" },
                      ],
                    },
                  },
                  {
                    path: "notificacoes",
                    ...page(() => import("../pages/NotificationPage")),
                    handle: {
                      crumbs: () => [
                        { label: "Minha conta", to: "/conta" },
                        { label: "Notificações" },
                      ],
                    },
                  },
                  {
                    path: "conta/bloqueados",
                    ...page(() => import("../pages/BlockedUsersPage")),
                    handle: {
                      crumbs: () => [
                        { label: "Minha conta", to: "/conta" },
                        { label: "Usuários bloqueados" },
                      ],
                    },
                  },
                  {
                    path: "denuncias",
                    ...page(() => import("../pages/MyReportsPage")),
                    handle: {
                      crumbs: () => [
                        { label: "Minha conta", to: "/conta" },
                        { label: "Minhas denúncias" },
                      ],
                    },
                  },
                  {
                    path: "impressoes",
                    ...page(() => import("../pages/PrintRequestsPage")),
                    handle: {
                      crumbs: () => [
                        { label: "Minha conta", to: "/conta" },
                        { label: "Minhas impressões" },
                      ],
                    },
                  },
                  {
                    path: "impressoes/:id",
                    ...page(() => import("../pages/PrintRequestDetailPage")),
                    handle: {
                      title: "Acompanhamento da impressão",
                      crumbs: () => [
                        { label: "Minha conta", to: "/conta" },
                        { label: "Minhas impressões", to: "/impressoes" },
                        { label: "Acompanhamento" },
                      ],
                    },
                  },
                ],
              },
              {
                element: <RequireSeller />,
                children: [
                  {
                    element: <SellerLayout />,
                    children: [
                      {
                        path: "vendedor",
                        ...page(() => import("../pages/SellerOverviewPage")),
                        handle: {
                          crumbs: () => [{ label: "Painel do vendedor" }],
                        },
                      },
                      {
                        path: "vendedor/modelos",
                        ...page(() => import("../pages/SellerModelsPage")),
                        handle: {
                          crumbs: () => [
                            { label: "Painel do vendedor", to: "/vendedor" },
                            { label: "Meus modelos" },
                          ],
                        },
                      },
                      {
                        path: "vendedor/novo-modelo",
                        ...page(() => import("../pages/SellerModelFormPage")),
                        handle: {
                          crumbs: () => [
                            { label: "Painel do vendedor", to: "/vendedor" },
                            { label: "Adicionar modelo" },
                          ],
                        },
                      },
                      {
                        path: "vendedor/modelos/:id/editar",
                        ...page(() => import("../pages/SellerModelFormPage")),
                        handle: {
                          title: "Editar modelo",
                          crumbs: () => [
                            { label: "Painel do vendedor", to: "/vendedor" },
                            { label: "Meus modelos", to: "/vendedor/modelos" },
                            { label: "Editar" },
                          ],
                        },
                      },
                      {
                        path: "vendedor/vitrine",
                        ...page(() => import("../pages/SellerStorefrontPage")),
                        handle: {
                          crumbs: () => [
                            { label: "Painel do vendedor", to: "/vendedor" },
                            { label: "Minha vitrine" },
                          ],
                        },
                      },
                      {
                        path: "vendedor/vendas",
                        ...page(() => import("../pages/SellerSalesPage")),
                        handle: {
                          crumbs: () => [
                            { label: "Painel do vendedor", to: "/vendedor" },
                            { label: "Vendas" },
                          ],
                        },
                      },
                      {
                        path: "vendedor/recebimentos",
                        ...page(() => import("../pages/SellerPayoutsPage")),
                        handle: {
                          crumbs: () => [
                            { label: "Painel do vendedor", to: "/vendedor" },
                            { label: "Recebimentos" },
                          ],
                        },
                      },
                    ],
                  },
                ],
              },
              {
                element: <RequireAdmin />,
                children: [
                  {
                    element: <AdminLayout />,
                    children: [
                      {
                        path: "admin",
                        ...page(() => import("../pages/AdminOverviewPage")),
                        handle: {
                          title: "Administração",
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Visão geral" },
                          ],
                        },
                      },
                      {
                        path: "admin/vendedores",
                        ...page(() => import("../pages/AdminApplicationsPage")),
                        handle: {
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Solicitações de vendedores" },
                          ],
                        },
                      },
                      {
                        path: "admin/vendedores/:id",
                        ...page(
                          () => import("../pages/AdminApplicationDetailPage"),
                        ),
                        handle: {
                          title: "Solicitação de vendedor",
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            {
                              label: "Solicitações de vendedores",
                              to: "/admin/vendedores",
                            },
                            { label: "Análise" },
                          ],
                        },
                      },
                      {
                        path: "admin/impressoes",
                        ...page(
                          () => import("../pages/AdminPrintRequestsPage"),
                        ),
                        handle: {
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Pedidos de impressão" },
                          ],
                        },
                      },
                      {
                        path: "admin/impressoes/:id",
                        ...page(
                          () => import("../pages/AdminPrintRequestDetailPage"),
                        ),
                        handle: {
                          title: "Pedido de impressão",
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            {
                              label: "Pedidos de impressão",
                              to: "/admin/impressoes",
                            },
                            { label: "Gerenciar" },
                          ],
                        },
                      },
                      {
                        path: "admin/denuncias",
                        ...page(() => import("../pages/AdminReportsPage")),
                        handle: {
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Denúncias" },
                          ],
                        },
                      },
                      {
                        path: "admin/denuncias/:id",
                        ...page(() => import("../pages/AdminReportDetailPage")),
                        handle: {
                          title: "Análise de denúncia",
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Denúncias", to: "/admin/denuncias" },
                            { label: "Análise" },
                          ],
                        },
                      },
                      {
                        path: "admin/usuarios",
                        ...page(() => import("../pages/AdminUsersPage")),
                        handle: {
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Usuários" },
                          ],
                        },
                      },
                      {
                        path: "admin/usuarios/:id",
                        ...page(() => import("../pages/AdminUserDetailPage")),
                        handle: {
                          title: "Detalhe do usuário",
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Usuários", to: "/admin/usuarios" },
                            { label: "Detalhe" },
                          ],
                        },
                      },
                      {
                        path: "admin/suporte",
                        ...page(() => import("../pages/AdminSupportPage")),
                        handle: {
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Suporte" },
                          ],
                        },
                      },
                      {
                        path: "admin/suporte/:id",
                        ...page(
                          () => import("../pages/AdminSupportDetailPage"),
                        ),
                        handle: {
                          title: "Chamado de suporte",
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Suporte", to: "/admin/suporte" },
                            { label: "Chamado" },
                          ],
                        },
                      },
                      {
                        path: "admin/modelos",
                        ...page(() => import("../pages/AdminModelsPage")),
                        handle: {
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Moderação de modelos" },
                          ],
                        },
                      },
                      {
                        path: "admin/modelos/:id",
                        ...page(() => import("../pages/AdminModelReviewPage")),
                        handle: {
                          title: "Análise de modelo",
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            {
                              label: "Moderação de modelos",
                              to: "/admin/modelos",
                            },
                            { label: "Análise" },
                          ],
                        },
                      },
                      {
                        path: "admin/repasses",
                        ...page(() => import("../pages/AdminPayoutsPage")),
                        handle: {
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Repasses" },
                          ],
                        },
                      },
                      {
                        path: "admin/repasses/:sellerId",
                        ...page(
                          () => import("../pages/AdminPayoutRegisterPage"),
                        ),
                        handle: {
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Repasses", to: "/admin/repasses" },
                            { label: "Registrar repasse" },
                          ],
                        },
                      },
                      {
                        path: "admin/cupons",
                        ...page(() => import("../pages/AdminCouponsPage")),
                        handle: {
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Cupons" },
                          ],
                        },
                      },
                      {
                        path: "admin/frete",
                        ...page(() => import("../pages/AdminShippingPage")),
                        handle: {
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Frete" },
                          ],
                        },
                      },
                      {
                        path: "admin/atividade",
                        ...page(() => import("../pages/AdminActivityPage")),
                        handle: {
                          crumbs: () => [
                            { label: "Administração", to: "/admin" },
                            { label: "Atividade" },
                          ],
                        },
                      },
                    ],
                  },
                ],
              },
            ],
          },
          {
            path: "*",
            element: <NotFoundPage />,
            handle: { title: "Página não encontrada" },
          },
        ],
      },
    ],
  },
  {
    element: <CheckoutLayout />,
    hydrateFallbackElement: <CheckoutLayout />,
    errorElement: <ErrorPage />,
    children: [
      {
        element: <RequireAuth />,
        errorElement: <ErrorPage />,
        children: [
          {
            path: "checkout",
            ...page(() => import("../pages/CheckoutPage")),
            handle: { title: "Finalizar compra" },
          },
          {
            path: "pedidos/:id/sucesso",
            ...page(() => import("../pages/OrderSuccessPage")),
            handle: { title: "Confirmação do pedido" },
          },
        ],
      },
    ],
  },
]);

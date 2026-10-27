import { createBrowserRouter, type Params } from "react-router";
import RequireAuth from "../components/auth/RequireAuth";
import CheckoutLayout from "../layouts/CheckoutLayout";
import MainLayout from "../layouts/MainLayout";
import HomePage from "../pages/HomePage";
import CatalogPage from "../pages/CatalogPage";
import ProductPage from "../pages/ProductPage";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import ForgotPasswordPage from "../pages/ForgotPasswordPage";
import ResetPasswordPage from "../pages/ResetPasswordPage";
import CartPage from "../pages/CartPage";
import OrderPage from "../pages/OrderPage";
import NotFoundPage from "../pages/NotFoundPage";
import CheckoutPage from "../pages/CheckoutPage";
import OrderSuccessPage from "../pages/OrderSuccessPage";
import AccountLayout from "../layouts/AccountLayout";
import AccountPage from "../pages/AccountPage";
import OrdersPage from "../pages/OrdersPage";
import OrderRedirect from "../components/orders/OrderRedirect";
import { formatOrderNumber } from "../lib/format";
import FavoritesPage from "../pages/FavoritesPage";
import RequireSeller from "../components/auth/RequireSeller";
import SellerLayout from "../layouts/SellerLayout";
import SellerOverviewPage from "../pages/SellerOverviewPage";
import SellerModelsPage from "../pages/SellerModelsPage";
import SellerModelFormPage from "../pages/SellerModelFormPage";
import SellerSalesPage from "../pages/SellerSalesPage";
import SellerPayoutsPage from "../pages/SellerPayoutsPage";
import SellerStorefrontPage from "../pages/SellerStorefrontPage";
import SellerApplicationPage from "../pages/SellerApplicationPage";
import PrintRequestPage from "../pages/PrintRequestPage";
import NewsletterConfirmPage from "../pages/NewsletterConfirmPage";
import NewsletterUnsubscribePage from "../pages/NewsletterUnsubscribePage";
import PrintRequestsPage from "../pages/PrintRequestsPage";
import PrintRequestDetailPage from "../pages/PrintRequestDetailPage";
import PrintSuccessPage from "../pages/PrintSuccessPage";
import RequireAdmin from "../components/auth/RequireAdmin";
import AdminLayout from "../layouts/AdminLayout";
import AdminOverviewPage from "../pages/AdminOverviewPage";
import AdminApplicationsPage from "../pages/AdminApplicationsPage";
import AdminApplicationDetailPage from "../pages/AdminApplicationDetailPage";
import AdminPrintRequestsPage from "../pages/AdminPrintRequestsPage";
import AdminPrintRequestDetailPage from "../pages/AdminPrintRequestDetailPage";
import AdminReportsPage from "../pages/AdminReportsPage";
import AdminReportDetailPage from "../pages/AdminReportDetailPage";
import AdminUsersPage from "../pages/AdminUsersPage";
import AdminUserDetailPage from "../pages/AdminUserDetailPage";
import AdminModelDetailPage from "../pages/AdminModelDetailPage";
import AdminModelsPage from "../pages/AdminModelsPage";
import AdminPayoutRegisterPage from "../pages/AdminPayoutRegisterPage";
import AdminPayoutsPage from "../pages/AdminPayoutsPage";
import AdminCouponsPage from "../pages/AdminCouponsPage";
import AdminShippingPage from "../pages/AdminShippingPage";
import AdminActivityPage from "../pages/AdminActivityPage";
import NotificationsPage from "../pages/NotificationPage";
import CreatorProfilePage from "../pages/CreatorProfilePage";
import CreatorConnectionsPage from "../pages/CreatorConnectionsPage";
import CommunityPage from "../pages/CommunityPage";
import ModelPostPage from "../pages/ModelPostPage";
import ReportContentPage from "../pages/ReportContentPage";
import ReportSentPage from "../pages/ReportSentPage";
import MyReportsPage from "../pages/MyReportsPage";
import MessagesPage from "../pages/MessagesPage";
import BlockedUsersPage from "../pages/BlockedUsersPage";
import HelpPage from "../pages/HelpPage";
import HelpTopicPage from "../pages/HelpTopicPage";
import AdminSupportPage from "../pages/AdminSupportPage";
import AdminSupportDetailPage from "../pages/AdminSupportDetailPage";
import PrivacyPage from "../pages/PrivacyPage";
import TermsPage from "../pages/TermsPage";

export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "catalogo", element: <CatalogPage /> },
      { path: "comunidade", element: <CommunityPage /> },
      { path: "ajuda", element: <HelpPage /> },
      { path: "ajuda/:tema", element: <HelpTopicPage /> },
      { path: "privacidade", element: <PrivacyPage /> },
      { path: "termos", element: <TermsPage /> },
      { path: "comunidade/modelos/:id", element: <ModelPostPage /> },
      { path: "produto/:id", element: <ProductPage /> },
      { path: "criadores/:id", element: <CreatorProfilePage /> },
      { path: "criadores/:id/conexoes", element: <CreatorConnectionsPage /> },
      { path: "login", element: <LoginPage /> },
      { path: "cadastro", element: <RegisterPage /> },
      { path: "recuperar-senha", element: <ForgotPasswordPage /> },
      { path: "redefinir-senha", element: <ResetPasswordPage /> },
      { path: "newsletter/confirmar", element: <NewsletterConfirmPage /> },
      { path: "newsletter/cancelar", element: <NewsletterUnsubscribePage /> },
      {
        element: <RequireAuth />,
        children: [
          { path: "carrinho", element: <CartPage /> },
          { path: "vender", element: <SellerApplicationPage /> },
          { path: "imprimir", element: <PrintRequestPage /> },
          { path: "denunciar/:tipo/:id", element: <ReportContentPage /> },
          { path: "denuncias/:id/enviada", element: <ReportSentPage /> },
          // Sem id abre a conversa mais recente.
          { path: "mensagens/:id?", element: <MessagesPage /> },
          { path: "impressoes/:id/sucesso", element: <PrintSuccessPage /> },
          { path: "pedidos/:id", element: <OrderRedirect /> },
          {
            element: <AccountLayout />,
            children: [
              {
                path: "conta",
                element: <AccountPage />,
                handle: { crumbs: () => [{ label: "Minha conta" }] },
              },
              {
                path: "conta/pedidos",
                element: <OrdersPage />,
                handle: {
                  crumbs: () => [
                    { label: "Minha conta", to: "/conta" },
                    { label: "Meus pedidos" },
                  ],
                },
              },
              {
                path: "conta/pedidos/:id",
                element: <OrderPage />,
                handle: {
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
                element: <FavoritesPage />,
                handle: {
                  crumbs: () => [
                    { label: "Minha conta", to: "/conta" },
                    { label: "Favoritos" },
                  ],
                },
              },
              {
                path: "notificacoes",
                element: <NotificationsPage />,
                handle: {
                  crumbs: () => [
                    { label: "Minha conta", to: "/conta" },
                    { label: "Notificações" },
                  ],
                },
              },
              {
                path: "conta/bloqueados",
                element: <BlockedUsersPage />,
                handle: {
                  crumbs: () => [
                    { label: "Minha conta", to: "/conta" },
                    { label: "Usuários bloqueados" },
                  ],
                },
              },
              {
                path: "denuncias",
                element: <MyReportsPage />,
                handle: {
                  crumbs: () => [
                    { label: "Minha conta", to: "/conta" },
                    { label: "Minhas denúncias" },
                  ],
                },
              },
              {
                path: "impressoes",
                element: <PrintRequestsPage />,
                handle: {
                  crumbs: () => [
                    { label: "Minha conta", to: "/conta" },
                    { label: "Minhas impressões" },
                  ],
                },
              },
              {
                path: "impressoes/:id",
                element: <PrintRequestDetailPage />,
                handle: {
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
                    element: <SellerOverviewPage />,
                    handle: { crumbs: () => [{ label: "Painel do vendedor" }] },
                  },
                  {
                    path: "vendedor/modelos",
                    element: <SellerModelsPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Painel do vendedor", to: "/vendedor" },
                        { label: "Meus modelos" },
                      ],
                    },
                  },
                  {
                    path: "vendedor/novo-modelo",
                    element: <SellerModelFormPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Painel do vendedor", to: "/vendedor" },
                        { label: "Adicionar modelo" },
                      ],
                    },
                  },
                  {
                    path: "vendedor/modelos/:id/editar",
                    element: <SellerModelFormPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Painel do vendedor", to: "/vendedor" },
                        { label: "Meus modelos", to: "/vendedor/modelos" },
                        { label: "Editar" },
                      ],
                    },
                  },
                  {
                    path: "vendedor/vitrine",
                    element: <SellerStorefrontPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Painel do vendedor", to: "/vendedor" },
                        { label: "Minha vitrine" },
                      ],
                    },
                  },
                  {
                    path: "vendedor/vendas",
                    element: <SellerSalesPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Painel do vendedor", to: "/vendedor" },
                        { label: "Vendas" },
                      ],
                    },
                  },
                  {
                    path: "vendedor/recebimentos",
                    element: <SellerPayoutsPage />,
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
                    element: <AdminOverviewPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Administração", to: "/admin" },
                        { label: "Visão geral" },
                      ],
                    },
                  },
                  {
                    path: "admin/vendedores",
                    element: <AdminApplicationsPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Administração", to: "/admin" },
                        { label: "Solicitações de vendedores" },
                      ],
                    },
                  },
                  {
                    path: "admin/vendedores/:id",
                    element: <AdminApplicationDetailPage />,
                    handle: {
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
                    element: <AdminPrintRequestsPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Administração", to: "/admin" },
                        { label: "Pedidos de impressão" },
                      ],
                    },
                  },
                  {
                    path: "admin/impressoes/:id",
                    element: <AdminPrintRequestDetailPage />,
                    handle: {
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
                    element: <AdminReportsPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Administração", to: "/admin" },
                        { label: "Denúncias" },
                      ],
                    },
                  },
                  {
                    path: "admin/denuncias/:id",
                    element: <AdminReportDetailPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Administração", to: "/admin" },
                        { label: "Denúncias", to: "/admin/denuncias" },
                        { label: "Análise" },
                      ],
                    },
                  },
                  {
                    path: "admin/usuarios",
                    element: <AdminUsersPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Administração", to: "/admin" },
                        { label: "Usuários" },
                      ],
                    },
                  },
                  {
                    path: "admin/usuarios/:id",
                    element: <AdminUserDetailPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Administração", to: "/admin" },
                        { label: "Usuários", to: "/admin/usuarios" },
                        { label: "Detalhe" },
                      ],
                    },
                  },
                  {
                    path: "admin/suporte",
                    element: <AdminSupportPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Administração", to: "/admin" },
                        { label: "Suporte" },
                      ],
                    },
                  },
                  {
                    path: "admin/suporte/:id",
                    element: <AdminSupportDetailPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Administração", to: "/admin" },
                        { label: "Suporte", to: "/admin/suporte" },
                        { label: "Chamado" },
                      ],
                    },
                  },
                  {
                    path: "admin/modelos",
                    element: <AdminModelsPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Administração", to: "/admin" },
                        { label: "Moderação de modelos" },
                      ],
                    },
                  },
                  {
                    path: "admin/modelos/:id",
                    element: <AdminModelDetailPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Administração", to: "/admin" },
                        { label: "Moderação de modelos", to: "/admin/modelos" },
                        { label: "Análise" },
                      ],
                    },
                  },
                  {
                    path: "admin/repasses",
                    element: <AdminPayoutsPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Administração", to: "/admin" },
                        { label: "Repasses" },
                      ],
                    },
                  },
                  {
                    path: "admin/repasses/:sellerId",
                    element: <AdminPayoutRegisterPage />,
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
                    element: <AdminCouponsPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Administração", to: "/admin" },
                        { label: "Cupons" },
                      ],
                    },
                  },
                  {
                    path: "admin/frete",
                    element: <AdminShippingPage />,
                    handle: {
                      crumbs: () => [
                        { label: "Administração", to: "/admin" },
                        { label: "Frete" },
                      ],
                    },
                  },
                  {
                    path: "admin/atividade",
                    element: <AdminActivityPage />,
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
      { path: "*", element: <NotFoundPage /> },
    ],
  },
  {
    element: <CheckoutLayout />,
    children: [
      {
        element: <RequireAuth />,
        children: [
          { path: "checkout", element: <CheckoutPage /> },
          { path: "pedidos/:id/sucesso", element: <OrderSuccessPage /> },
        ],
      },
    ],
  },
]);

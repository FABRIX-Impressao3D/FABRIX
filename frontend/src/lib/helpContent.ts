import {
  CreditCard,
  ShieldCheck,
  Store,
  Truck,
  type LucideIcon,
} from "lucide-react";

export type HelpCategory = "compras" | "impressao" | "conta" | "vender";

export const HELP_CATEGORIES: {
  value: HelpCategory;
  label: string;
  hint: string;
  // Texto da página do tema (/ajuda/:tema) e atalhos para as telas do assunto.
  intro: string;
  shortcuts: { to: string; label: string }[];
  icon: LucideIcon;
}[] = [
  {
    value: "compras",
    label: "Compras e pagamentos",
    hint: "Carrinho, checkout, cupons e downloads",
    intro:
      "Tudo sobre comprar modelos digitais: como pagar, usar cupom, baixar os arquivos depois da aprovação e acompanhar ou cancelar um pedido.",
    shortcuts: [
      { to: "/conta/pedidos", label: "Meus pedidos" },
      { to: "/carrinho", label: "Meu carrinho" },
    ],
    icon: CreditCard,
  },
  {
    value: "impressao",
    label: "Impressão e entrega",
    hint: "Cotação, produção, frete e acompanhamento",
    intro:
      "Como funciona o serviço de impressão sob demanda: envio do arquivo, cotação pela equipe, pagamento, produção, frete por região e acompanhamento até a entrega.",
    shortcuts: [
      { to: "/imprimir", label: "Imprimir meu arquivo" },
      { to: "/impressoes", label: "Minhas impressões" },
    ],
    icon: Truck,
  },
  {
    value: "conta",
    label: "Conta e segurança",
    hint: "Acesso, privacidade, denúncias e bloqueios",
    intro:
      "Acesso à conta, recuperação de senha, quais dados ficam visíveis, como denunciar ou bloquear alguém e o que fazer se a sua conta for bloqueada.",
    shortcuts: [
      { to: "/conta", label: "Minha conta" },
      { to: "/denuncias", label: "Minhas denúncias" },
    ],
    icon: ShieldCheck,
  },
  {
    value: "vender",
    label: "Quero vender",
    hint: "Solicitação, moderação e repasses",
    intro:
      "Do pedido para virar vendedor até receber: solicitação de acesso, moderação dos modelos, vitrine da loja, comissão e repasses via Pix.",
    shortcuts: [
      { to: "/vender", label: "Solicitar acesso de vendedor" },
      { to: "/vendedor", label: "Painel do vendedor" },
    ],
    icon: Store,
  },
];

export type FaqItem = {
  id: string;
  category: HelpCategory;
  question: string;
  answer: string;
  link?: { to: string; label: string };
};

// Respostas fiéis ao funcionamento real da plataforma. Valores de comissão,
// prazo de repasse e expiração seguem os padrões do .env de demonstração.
export const FAQ: FaqItem[] = [
  {
    id: "download",
    category: "compras",
    question: "Como recebo o modelo depois de comprar?",
    answer:
      "Assim que o pagamento é aprovado, o arquivo fica liberado em Minha conta → Meus pedidos. O link de download é gerado na hora, e você pode baixar de novo sempre que precisar.",
    link: { to: "/conta/pedidos", label: "Ir para meus pedidos" },
  },
  {
    id: "pagamento",
    category: "compras",
    question: "Quais formas de pagamento posso usar?",
    answer:
      "O pagamento acontece no checkout seguro do Stripe, com cartão de crédito. Pix, boleto e parcelamento aparecem quando estão habilitados. Este é um projeto acadêmico: os pagamentos rodam em modo de teste e nenhum valor é cobrado de verdade.",
  },
  {
    id: "cupom",
    category: "compras",
    question: "Posso usar cupom de desconto?",
    answer:
      "Sim, em compras de modelos digitais. Informe o código no checkout. Vale um cupom por pedido, e cada cupom tem validade, pedido mínimo e limite de uso. Cupons não valem para impressões.",
  },
  {
    id: "cancelar-pedido",
    category: "compras",
    question: "Posso cancelar um pedido?",
    answer:
      "Pedidos aguardando pagamento podem ser cancelados em Meus pedidos, e expiram sozinhos se o pagamento não for concluído. Pedidos já pagos não podem ser cancelados, porque o arquivo já foi liberado.",
  },
  {
    id: "como-imprimir",
    category: "impressao",
    question: "Como funciona a impressão pela Fabrix?",
    answer:
      "Envie seu arquivo (STL, OBJ ou 3MF) ou escolha um modelo que você comprou, configure material, cor e preenchimento e veja a estimativa. Nossa equipe confere o arquivo e envia a cotação; depois do pagamento, a peça entra em produção e é enviada com código de rastreio.",
    link: { to: "/imprimir", label: "Imprimir meu arquivo" },
  },
  {
    id: "frete",
    category: "impressao",
    question: "Quanto custa e quanto demora o frete?",
    answer:
      "O frete tem valor fixo e prazo por região, calculados pela UF do endereço de entrega, e ficam congelados no pedido. O prazo do frete começa depois da produção e da postagem.",
  },
  {
    id: "cancelar-impressao",
    category: "impressao",
    question: "Posso cancelar uma impressão?",
    answer:
      "Sim, enquanto ela aguarda cotação ou está cotada (antes do pagamento), em Minhas impressões. Depois de paga, fale com a equipe: o cancelamento feito pela operação estorna o valor.",
    link: { to: "/impressoes", label: "Ver minhas impressões" },
  },
  {
    id: "marcas",
    category: "impressao",
    question: "As peças podem ter marcas de impressão?",
    answer:
      "Sim. A impressão FDM constrói o objeto em camadas, o que deixa uma textura característica. Confira as fotos e os cuidados descritos no modelo antes de pedir.",
  },
  {
    id: "senha",
    category: "conta",
    question: "Esqueci minha senha. E agora?",
    answer:
      "Use “Esqueci minha senha” na tela de login. Enviamos um link que vale por 30 minutos e só pode ser usado uma vez. Ao trocar a senha, você sai de todos os aparelhos.",
    link: { to: "/recuperar-senha", label: "Recuperar senha" },
  },
  {
    id: "denunciar",
    category: "conta",
    question: "Como denuncio um conteúdo ou bloqueio alguém?",
    answer:
      "Use a bandeira nos posts e “Denunciar comentário” nos comentários. Em Mensagens, você pode denunciar a conversa ou bloquear a pessoa. Quem é denunciado não vê o seu nome, e o resultado aparece em Minhas denúncias.",
    link: { to: "/denuncias", label: "Ver minhas denúncias" },
  },
  {
    id: "privacidade",
    category: "conta",
    question: "Quais dados meus ficam visíveis?",
    answer:
      "No perfil público de criadores aparecem só o nome da loja, a apresentação, a cidade e os números de seguidores. E-mail, telefone e CPF nunca são exibidos para outras pessoas.",
  },
  {
    id: "conta-bloqueada",
    category: "conta",
    question: "Minha conta foi bloqueada. O que faço?",
    answer:
      "A equipe de moderação pode bloquear uma conta por violar as regras. Você recebe um e-mail com o motivo, que também aparece quando tenta entrar. Nada é apagado. Para contestar, envie uma mensagem pelo formulário desta página, escolhendo o assunto Conta e segurança, e cite o e-mail da conta.",
  },
  {
    id: "comecar-vender",
    category: "vender",
    question: "Como começo a vender na Fabrix?",
    answer:
      "Envie uma solicitação em Venda na Fabrix com o nome da loja, uma apresentação e o seu portfólio. Depois da aprovação, o painel do vendedor libera o cadastro de modelos, e cada modelo passa pela moderação antes de entrar no catálogo.",
    link: { to: "/vender", label: "Solicitar acesso de vendedor" },
  },
  {
    id: "comissao",
    category: "vender",
    question: "Quanto a Fabrix cobra e quando recebo?",
    answer:
      "A plataforma retém uma comissão sobre cada venda (10% nesta demonstração). O seu ganho fica disponível 7 dias após o pagamento e é repassado via Pix para a chave cadastrada em Recebimentos.",
  },
  {
    id: "vitrine",
    category: "vender",
    question: "Como edito a minha loja depois de aprovada?",
    answer:
      "Em Minha vitrine, no painel do vendedor, você troca o avatar e a capa e edita a apresentação, a cidade e os materiais. Essas mudanças aparecem na hora no seu perfil público. O nome da loja vem da solicitação aprovada e não muda por lá.",
    link: { to: "/vendedor/vitrine", label: "Editar minha vitrine" },
  },
  {
    id: "direitos",
    category: "vender",
    question: "Posso vender qualquer modelo 3D?",
    answer:
      "Só modelos que você tem direito de comercializar. Confira a licença de uso e não publique arquivos que violem direitos autorais: a moderação pode recusar ou suspender o modelo.",
  },
];

export const helpTopicPath = (value: HelpCategory) => `/ajuda/${value}`;

// Busca sem diferenciar maiúsculas nem acentos ("impressao" acha "impressão").
export const normalizeSearch = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

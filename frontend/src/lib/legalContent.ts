export type LegalSection = {
  id: string;
  title: string;
  paragraphs: string[];
  items?: string[];
};

export type LegalDocumentContent = {
  title: string;
  description: string;
  updatedAt: string;
  sections: LegalSection[];
};

const DEMO_NOTICE =
  "A Fabrix é um projeto acadêmico demonstrativo. Lojas, produtos, pedidos e valores são fictícios, e os pagamentos rodam em modo de teste.";

export const PRIVACY_POLICY: LegalDocumentContent = {
  title: "Política de privacidade",
  description: "Quais dados a Fabrix usa, para quê e como você controla cada um.",
  updatedAt: "26/10/2026",
  sections: [
    {
      id: "projeto",
      title: "Sobre este documento",
      paragraphs: [
        DEMO_NOTICE,
        "Mesmo assim, tratamos os dados como trataríamos em produção, seguindo a Lei Geral de Proteção de Dados (Lei 13.709/2018).",
      ],
    },
    {
      id: "dados",
      title: "Dados que coletamos",
      paragraphs: ["Coletamos só o necessário para cada função:"],
      items: [
        "Conta: nome, e-mail, senha (guardada apenas como hash), telefone e, se você informar, CPF.",
        "Entrega: endereços cadastrados para pedidos de impressão.",
        "Compras: itens, valores, cupons e status do pagamento. Os dados do cartão ficam com o Stripe e nunca passam pela Fabrix.",
        "Arquivos: modelos 3D e imagens que você envia, guardados em armazenamento de objetos.",
        "Comunidade: curtidas, favoritos, comentários, seguidores, mensagens, bloqueios e denúncias.",
        "Vendedores: nome da loja, apresentação, portfólio, CPF ou CNPJ e chave Pix para repasses.",
        "Contato: nome, e-mail, assunto e mensagem enviados pelo “Fale com a Fabrix”.",
      ],
    },
    {
      id: "uso",
      title: "Para que usamos",
      paragraphs: [
        "Para criar e proteger sua conta, processar compras e impressões, liberar downloads, pagar vendedores, moderar conteúdo e responder aos seus contatos.",
        "Novidades por e-mail só são enviadas se você se inscrever e confirmar pelo link que mandamos.",
      ],
    },
    {
      id: "compartilhamento",
      title: "Com quem compartilhamos",
      paragraphs: [
        "Com o Stripe, para processar pagamentos, e com o serviço de e-mail, para mensagens transacionais. Não vendemos dados a ninguém.",
        "No perfil público de criadores aparecem só o nome da loja, a apresentação, a cidade e os números de seguidores. E-mail, telefone e CPF nunca são exibidos para outras pessoas.",
        "Quem é denunciado não vê quem fez a denúncia.",
      ],
    },
    {
      id: "navegador",
      title: "O que fica no seu navegador",
      paragraphs: [
        "Guardamos os tokens de sessão no navegador para manter você conectado. Com “Lembrar de mim” eles ficam até você sair; sem essa opção, somem ao fechar o navegador.",
        "Não usamos cookies de publicidade nem rastreadores de terceiros.",
      ],
    },
    {
      id: "seguranca",
      title: "Segurança e registros",
      paragraphs: [
        "Senhas são guardadas com hash, os links de recuperação valem por pouco tempo e só uma vez, e limitamos tentativas repetidas por conta ou endereço IP.",
        "Ações da equipe de administração (aprovar, suspender, registrar repasses, responder chamados) ficam num registro de auditoria, sem dados pessoais sensíveis.",
      ],
    },
    {
      id: "direitos",
      title: "Seus direitos",
      paragraphs: [
        "Você pode consultar e corrigir seus dados em Minha conta, cancelar a newsletter pelo link de qualquer e-mail e pedir acesso, correção ou exclusão pelo “Fale com a Fabrix”.",
        "Alguns registros, como pedidos pagos e repasses, podem ser mantidos pelo prazo exigido por lei mesmo após a exclusão da conta.",
      ],
    },
  ],
};

export const TERMS_OF_USE: LegalDocumentContent = {
  title: "Termos de uso",
  description: "As regras para comprar, imprimir, vender e participar da comunidade.",
  updatedAt: "26/10/2026",
  sections: [
    {
      id: "projeto",
      title: "Sobre a Fabrix",
      paragraphs: [
        DEMO_NOTICE,
        "Ao criar uma conta, você concorda com estes termos e com a Política de privacidade.",
      ],
    },
    {
      id: "conta",
      title: "Sua conta",
      paragraphs: [
        "Você é responsável pelas informações da conta e pelo sigilo da senha. Avise-nos se suspeitar de acesso indevido: trocar a senha encerra a sessão em todos os aparelhos.",
      ],
    },
    {
      id: "compras",
      title: "Compras de modelos digitais",
      paragraphs: [
        "Você compra o direito de baixar o arquivo, conforme a licença informada no anúncio. O arquivo é liberado após a aprovação do pagamento e pode ser baixado de novo em Meus pedidos.",
        "Pedidos aguardando pagamento podem ser cancelados e expiram sozinhos. Pedidos pagos não são cancelados, porque o arquivo já foi entregue.",
        "Cupons valem apenas para modelos digitais, um por pedido, dentro da validade e dos limites de cada cupom.",
      ],
    },
    {
      id: "impressao",
      title: "Serviço de impressão",
      paragraphs: [
        "A impressão é feita pela operação da Fabrix sob cotação. Você pode cancelar enquanto a solicitação aguarda cotação ou pagamento; depois de paga, o cancelamento é feito pela equipe, com estorno.",
        "Peças impressas em camadas podem apresentar marcas típicas do processo. O frete é calculado por região e fica fixo no pedido.",
      ],
    },
    {
      id: "vender",
      title: "Vender na Fabrix",
      paragraphs: [
        "Para vender é preciso ter a solicitação aprovada. Cada modelo passa por moderação antes de entrar no catálogo e pode ser recusado ou suspenso.",
        "A plataforma retém uma comissão sobre cada venda. O valor líquido fica disponível após o período de carência e é repassado via Pix para a chave cadastrada.",
        "Você só pode publicar modelos que tem direito de comercializar.",
      ],
    },
    {
      id: "comunidade",
      title: "Conduta na comunidade",
      paragraphs: ["Não é permitido publicar ou enviar:"],
      items: [
        "conteúdo que viole direitos autorais ou de terceiros;",
        "ofensas, assédio, discriminação ou ameaças;",
        "spam, golpes ou links maliciosos;",
        "arquivos que não correspondam ao anúncio.",
      ],
    },
    {
      id: "moderacao",
      title: "Denúncias e moderação",
      paragraphs: [
        "Qualquer pessoa pode denunciar posts, comentários e conversas. A equipe analisa e pode ocultar conteúdo, suspender modelos ou revogar o acesso de vendedor. Você também pode bloquear quem não quer que fale com você.",
      ],
    },
    {
      id: "alteracoes",
      title: "Alterações nestes termos",
      paragraphs: [
        "Podemos atualizar estes termos. A data no topo indica a versão em vigor. Dúvidas podem ser enviadas pelo “Fale com a Fabrix”.",
      ],
    },
  ],
};
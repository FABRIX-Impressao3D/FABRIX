import type { DigitalModelStatus } from "../../models/DigitalModel";
import type { PixKeyType } from "../../models/SellerPayoutProfile";
import type { AddressFields } from "../../models/Address";
import type { CouponType } from "../../models/Coupon";
import type {
  PrintMaterial,
  PrintRequestStatus,
} from "../../models/PrintRequest";
import { ContentReportReason } from "../../models/ContentReport";
import { SupportSubject } from "../../models/SupportRequest";
import { env } from "../../config/env";

// Dados fictícios da demonstração. Todas as contas usam o domínio
// fabrix.demo e a mesma senha (documentada no README), menos os admins.
export const DEMO_PASSWORD = "Fabrix@2026";

// O servidor da demo é público: com a senha do README qualquer um viraria
// admin. Fora de produção, sem a variável, vale a senha comum.
export const getDemoAdminPassword = (): string => {
  const password = env.demoAdminPassword;

  if (password) {
    if (password.length < 12) {
      throw new Error(
        "A variável DEMO_ADMIN_PASSWORD deve ter pelo menos 12 caracteres.",
      );
    }
    return password;
  }

  if (env.isProduction) {
    throw new Error(
      "Defina DEMO_ADMIN_PASSWORD para criar os admins da demonstração em produção.",
    );
  }

  return DEMO_PASSWORD;
};

export type DemoUserKey =
  | "carolina"
  | "bruno"
  | "julia"
  | "pedro"
  | "marina"
  | "rafael"
  | "lucas"
  | "camila"
  | "thiago";

export interface DemoUser {
  key: DemoUserKey;
  name: string;
  email: string;
  phone: string | null;
  isAdmin?: boolean;
}

// A primeira conta serve de marcador: se ela existir, a demo já foi carregada.
export const DEMO_USERS: DemoUser[] = [
  {
    key: "carolina",
    name: "Carolina Mendes",
    email: "admin@fabrix.demo",
    phone: "11987650001",
    isAdmin: true,
  },
  {
    key: "bruno",
    name: "Bruno Alves",
    email: "bruno.admin@fabrix.demo",
    phone: null,
    isAdmin: true,
  },
  {
    key: "julia",
    name: "Júlia Costa",
    email: "julia@fabrix.demo",
    phone: "11987650002",
  },
  {
    key: "pedro",
    name: "Pedro Santos",
    email: "pedro@fabrix.demo",
    phone: "21987650003",
  },
  {
    key: "marina",
    name: "Marina Rocha",
    email: "marina@fabrix.demo",
    phone: "41987650004",
  },
  {
    key: "rafael",
    name: "Rafael Lima",
    email: "rafael@fabrix.demo",
    phone: "31987650005",
  },
  {
    key: "lucas",
    name: "Lucas Prado",
    email: "lucas@fabrix.demo",
    phone: "48987650006",
  },
  {
    key: "camila",
    name: "Camila Duarte",
    email: "camila@fabrix.demo",
    phone: "81987650007",
  },
  {
    key: "thiago",
    name: "Thiago Nunes",
    email: "thiago@fabrix.demo",
    phone: "51987650008",
  },
];

export interface DemoSeller {
  user: DemoUserKey;
  storeName: string;
  bio: string;
  city: string;
  experience: string;
  materials: string[];
  capacity: string;
  // CPF ou CNPJ válidos (dígitos verificadores corretos), mas fictícios.
  document: string;
  portfolioUrl: string;
  pix: { type: PixKeyType; key: string } | null;
  submittedDaysAgo: number;
  // Sem data de análise: a solicitação fica pendente na fila do admin.
  reviewedDaysAgo?: number;
}

export const DEMO_SELLERS: DemoSeller[] = [
  {
    user: "marina",
    storeName: "Oficina Camada",
    bio: "Peças de decoração e organização pensadas para imprimir sem suportes.",
    city: "Curitiba, PR",
    experience:
      "Modelagem 3D desde 2019, com mais de 200 peças vendidas em feiras maker.",
    materials: ["PLA", "PETG"],
    capacity: "Até 20 peças por semana",
    document: "11222333000181",
    portfolioUrl: "https://example.com/oficina-camada",
    pix: { type: "cnpj", key: "11222333000181" },
    submittedDaysAgo: 75,
    reviewedDaysAgo: 73,
  },
  {
    user: "rafael",
    storeName: "Forma Nova",
    bio: "Luminárias e jogos de mesa com encaixes precisos e montagem sem cola.",
    city: "Belo Horizonte, MG",
    experience: "Designer de produto, modela para impressão FDM e resina.",
    materials: ["PLA", "Resina"],
    capacity: "Até 10 peças por semana",
    document: "52998224725",
    portfolioUrl: "https://example.com/forma-nova",
    pix: { type: "email", key: "pix.formanova@fabrix.demo" },
    submittedDaysAgo: 70,
    reviewedDaysAgo: 68,
  },
  {
    user: "lucas",
    storeName: "Estúdio Prisma",
    bio: "Miniaturas detalhadas e acessórios para a sua mesa de trabalho.",
    city: "Florianópolis, SC",
    experience: "Pinta e modela miniaturas para RPG há seis anos.",
    materials: ["Resina", "PLA"],
    capacity: "Até 15 peças por semana",
    document: "11144477735",
    portfolioUrl: "https://example.com/estudio-prisma",
    pix: { type: "phone", key: "+5511988881234" },
    submittedDaysAgo: 65,
    reviewedDaysAgo: 63,
  },
  {
    // Sem chave Pix de propósito: aparece no aviso da tela de repasses.
    user: "camila",
    storeName: "Ateliê Duarte",
    bio: "Acessórios de cosplay e organizadores com acabamento artesanal.",
    city: "Recife, PE",
    experience: "Cosplayer e maker, imprime as próprias peças desde 2020.",
    materials: ["PLA", "TPU"],
    capacity: "Até 8 peças por semana",
    document: "39053344705",
    portfolioUrl: "https://example.com/atelie-duarte",
    pix: null,
    submittedDaysAgo: 50,
    reviewedDaysAgo: 48,
  },
  {
    // Pendente há mais de 48h: aparece com prioridade alta na fila.
    user: "thiago",
    storeName: "Camada Zero",
    bio: "Peças funcionais para oficina e automotivo.",
    city: "Porto Alegre, RS",
    experience:
      "Técnico mecânico, começou a modelar peças de reposição em 2023.",
    materials: ["PETG", "ABS"],
    capacity: "Até 12 peças por semana",
    document: "11444777000161",
    portfolioUrl: "https://example.com/camada-zero",
    pix: null,
    submittedDaysAgo: 3,
  },
];

// [quem segue, criador, há quantos dias]
export const DEMO_FOLLOWS: [DemoUserKey, DemoUserKey, number][] = [
  ["julia", "marina", 39],
  ["julia", "rafael", 38],
  ["julia", "lucas", 19],
  ["pedro", "marina", 35],
  ["pedro", "lucas", 35],
  ["pedro", "camila", 2],
  ["marina", "rafael", 60],
  ["rafael", "marina", 59],
  ["lucas", "camila", 30],
];

// [usuário, modelo, há quantos dias]
export const DEMO_LIKES: [DemoUserKey, string, number][] = [
  ["julia", "vaso-aurora", 39],
  ["julia", "luminaria-lua", 38],
  ["julia", "cachepo-geometrico", 10],
  ["julia", "mascara-cosplay", 19],
  ["pedro", "vaso-aurora", 35],
  ["pedro", "miniatura-castelo", 30],
  ["pedro", "suporte-headset", 11],
  ["pedro", "jogo-da-velha", 11],
  ["marina", "luminaria-lua", 45],
  ["rafael", "vaso-aurora", 50],
  ["lucas", "porta-canetas-hex", 28],
];

export const DEMO_FAVORITES: [DemoUserKey, string, number][] = [
  ["julia", "jogo-da-velha", 16],
  ["julia", "suporte-headset", 9],
  ["julia", "miniatura-castelo", 22],
  ["pedro", "mascara-cosplay", 5],
  ["pedro", "luminaria-lua", 4],
];

export interface DemoComment {
  key: string;
  model: string;
  author: DemoUserKey;
  body: string;
  daysAgo: number;
  hour?: number;
  // Ocultado pela moderação (o motivo usa os códigos de denúncia).
  hidden?: { by: DemoUserKey; reason: ContentReportReason; daysAgo: number };
}

export const DEMO_COMMENTS: DemoComment[] = [
  {
    key: "vaso-julia",
    model: "vaso-aurora",
    author: "julia",
    body: "Imprimi em PLA translúcido e ficou lindo com luz de fundo!",
    daysAgo: 30,
  },
  {
    key: "vaso-marina",
    model: "vaso-aurora",
    author: "marina",
    body: "Que bom, Júlia! Com camada de 0,16 mm a torção fica ainda mais suave.",
    daysAgo: 29,
  },
  {
    key: "vaso-pedro",
    model: "vaso-aurora",
    author: "pedro",
    body: "Funciona com um copo de vidro por dentro? Queria usar com flores naturais.",
    daysAgo: 20,
  },
  {
    key: "vaso-marina-2",
    model: "vaso-aurora",
    author: "marina",
    body: "Funciona sim, Pedro: o diâmetro interno comporta um copo de até 7 cm.",
    daysAgo: 19,
  },
  {
    key: "lua-julia",
    model: "luminaria-lua",
    author: "julia",
    body: "Qual fita de LED vocês recomendam?",
    daysAgo: 25,
  },
  {
    key: "lua-rafael",
    model: "luminaria-lua",
    author: "rafael",
    body: "Uma fita 5 V de 30 cm em branco quente cabe certinho na base.",
    daysAgo: 24,
  },
  {
    key: "castelo-pedro",
    model: "miniatura-castelo",
    author: "pedro",
    body: "Detalhes incríveis, saiu perfeito em resina.",
    daysAgo: 18,
  },
  {
    key: "headset-julia",
    model: "suporte-headset",
    author: "julia",
    body: "Aguenta headset pesado?",
    daysAgo: 10,
  },
  {
    key: "headset-lucas",
    model: "suporte-headset",
    author: "lucas",
    body: "Aguenta, testei com fones de até 400 g.",
    daysAgo: 9,
  },
  {
    key: "canetas-lucas",
    model: "porta-canetas-hex",
    author: "lucas",
    body: "Ficaria ótimo com uma tampa para os clipes.",
    daysAgo: 7,
  },
  {
    key: "mascara-spam",
    model: "mascara-cosplay",
    author: "thiago",
    body: "Vendo esse mesmo modelo mais barato, me chama no privado.",
    daysAgo: 5,
    hidden: { by: "bruno", reason: "spam", daysAgo: 4 },
  },
  {
    key: "cachepo-spam",
    model: "cachepo-geometrico",
    author: "thiago",
    body: "Compre seguidores e curtidas baratos, link no meu perfil!!!",
    daysAgo: 2,
  },
];

export interface DemoMessage {
  from: "user" | "creator";
  body: string;
  daysAgo: number;
  hour: number;
  minute?: number;
  unread?: boolean;
}

export interface DemoConversation {
  key: string;
  user: DemoUserKey;
  creator: DemoUserKey;
  model: string | null;
  messages: DemoMessage[];
}

export const DEMO_CONVERSATIONS: DemoConversation[] = [
  {
    key: "julia-marina",
    user: "julia",
    creator: "marina",
    model: "vaso-aurora",
    messages: [
      { from: "user", body: "Oi, Marina! O Vaso Aurora fica bom em PETG?", daysAgo: 6, hour: 10 },
      {
        from: "creator",
        body: "Fica sim! Use uns 240 °C e a ventoinha em 30%.",
        daysAgo: 6,
        hour: 10,
        minute: 20,
      },
      { from: "user", body: "Perfeito, vou testar. Obrigada!", daysAgo: 6, hour: 10, minute: 25 },
      {
        from: "creator",
        body: "Depois me manda uma foto de como ficou!",
        daysAgo: 0,
        hour: 8,
        unread: true,
      },
    ],
  },
  {
    key: "pedro-lucas",
    user: "pedro",
    creator: "lucas",
    model: "miniatura-castelo",
    messages: [
      { from: "user", body: "Lucas, você tem a porta do castelo separada?", daysAgo: 15, hour: 21 },
      {
        from: "creator",
        body: "Tenho! Vou incluir no arquivo na próxima atualização.",
        daysAgo: 14,
        hour: 9,
      },
      { from: "user", body: "Show, obrigado!", daysAgo: 14, hour: 9, minute: 30 },
    ],
  },
  {
    key: "thiago-rafael",
    user: "thiago",
    creator: "rafael",
    model: null,
    messages: [
      {
        from: "user",
        body: "Oi, faço modelos iguais aos seus pela metade do preço.",
        daysAgo: 2,
        hour: 22,
      },
      {
        from: "user",
        body: "Me chama no WhatsApp que te passo o catálogo completo.",
        daysAgo: 1,
        hour: 7,
      },
    ],
  },
];

// [quem bloqueia, bloqueado, há quantos dias]
export const DEMO_BLOCKS: [DemoUserKey, DemoUserKey, number][] = [
  ["rafael", "thiago", 1],
];

export type DemoReportTarget =
  | { type: "comment"; key: string }
  | { type: "model"; key: string }
  | { type: "message"; conversation: string };

export interface DemoReport {
  reporter: DemoUserKey;
  target: DemoReportTarget;
  reason: ContentReportReason;
  details?: string;
  daysAgo: number;
  review?: {
    by: DemoUserKey;
    status: "reviewed" | "dismissed";
    note: string;
    daysAgo: number;
  };
}

export const DEMO_REPORTS: DemoReport[] = [
  {
    reporter: "julia",
    target: { type: "comment", key: "cachepo-spam" },
    reason: "spam",
    daysAgo: 1,
  },
  {
    reporter: "pedro",
    target: { type: "model", key: "suporte-headset" },
    reason: "intellectual_property",
    details: "Parece igual a um suporte publicado em outro site, com outro autor.",
    daysAgo: 2,
  },
  {
    reporter: "rafael",
    target: { type: "message", conversation: "thiago-rafael" },
    reason: "spam",
    details: "Oferecendo cópias dos meus modelos fora da plataforma.",
    daysAgo: 1,
  },
  {
    reporter: "pedro",
    target: { type: "comment", key: "mascara-spam" },
    reason: "spam",
    daysAgo: 5,
    review: {
      by: "bruno",
      status: "reviewed",
      note: "Divulgação de venda fora da plataforma. Comentário ocultado.",
      daysAgo: 4,
    },
  },
  {
    reporter: "julia",
    target: { type: "model", key: "organizador-grid" },
    reason: "intellectual_property",
    details: "O desenho é o mesmo de um organizador gratuito conhecido.",
    daysAgo: 35,
    review: {
      by: "carolina",
      status: "reviewed",
      note: "Confirmado que é derivado de projeto de terceiros. Modelo suspenso.",
      daysAgo: 34,
    },
  },
  {
    reporter: "pedro",
    target: { type: "comment", key: "canetas-lucas" },
    reason: "other",
    daysAgo: 6,
    review: {
      by: "carolina",
      status: "dismissed",
      note: "Comentário legítimo sobre o modelo.",
      daysAgo: 6,
    },
  },
];

export interface DemoSupportRequest {
  user: DemoUserKey | null;
  name: string;
  email: string;
  subject: SupportSubject;
  orderReference: string | null;
  message: string;
  daysAgo: number;
  answered?: { by: DemoUserKey; note: string; daysAgo: number };
}

export const DEMO_SUPPORT_REQUESTS: DemoSupportRequest[] = [
  {
    user: null,
    name: "Ana Ribeiro",
    email: "ana.ribeiro@example.com",
    subject: "compras",
    orderReference: null,
    message:
      "Paguei um modelo e ainda não apareceu em Meus pedidos. Quanto tempo leva para o pagamento ser confirmado?",
    daysAgo: 1,
  },
  {
    user: "julia",
    name: "Júlia Costa",
    email: "julia@fabrix.demo",
    subject: "impressao",
    orderReference: null,
    message:
      "Minha máscara de cosplay aparece como enviada, mas o código de rastreio ainda não tem movimentação. Está tudo certo?",
    daysAgo: 2,
  },
  {
    user: "pedro",
    name: "Pedro Santos",
    email: "pedro@fabrix.demo",
    subject: "vender",
    orderReference: null,
    message:
      "Quero começar a vender meus modelos. Vocês aceitam arquivos 3MF com várias peças no mesmo projeto?",
    daysAgo: 6,
    answered: {
      by: "carolina",
      note: "Respondido por e-mail: 3MF aceito, uma peça por anúncio.",
      daysAgo: 5,
    },
  },
];

export type DemoTone = "sky" | "sand" | "graphite";

export interface DemoModel {
  key: string;
  seller: DemoUserKey;
  title: string;
  description: string;
  priceCents: number;
  category: string;
  status: DigitalModelStatus;
  reviewNote?: string;
  daysAgo: number;
  tone: DemoTone;
  sizeMm: [number, number, number];
}

export const DEMO_MODELS: DemoModel[] = [
  {
    key: "vaso-aurora",
    seller: "marina",
    title: "Vaso Aurora",
    description:
      "Vaso decorativo com torção suave, impresso em modo vaso (uma parede só). Não é estanque: use com plantas secas ou um copo por dentro.",
    priceCents: 3990,
    category: "casa-decoracao",
    status: "published",
    daysAgo: 60,
    tone: "sky",
    sizeMm: [120, 120, 180],
  },
  {
    key: "cachepo-geometrico",
    seller: "marina",
    title: "Cachepô Geométrico",
    description:
      "Cachepô facetado para suculentas, com prato de drenagem encaixável. Imprime sem suportes.",
    priceCents: 2990,
    category: "casa-decoracao",
    status: "published",
    daysAgo: 55,
    tone: "sand",
    sizeMm: [100, 100, 90],
  },
  {
    key: "gancho-ferramentas",
    seller: "marina",
    title: "Gancho Modular para Ferramentas",
    description:
      "Kit de ganchos para painel perfurado (pegboard) de 25 mm. Inclui três tamanhos no mesmo arquivo.",
    priceCents: 1490,
    category: "ferramentas",
    status: "published",
    daysAgo: 40,
    tone: "graphite",
    sizeMm: [60, 30, 80],
  },
  {
    key: "organizador-grid",
    seller: "marina",
    title: "Organizador Grid",
    description: "Organizador de gaveta em módulos de 42 mm que se encaixam.",
    priceCents: 1990,
    category: "organizacao",
    status: "suspended",
    reviewNote:
      "Suspenso após denúncia procedente de direitos autorais (modelo derivado de projeto de terceiros).",
    daysAgo: 36,
    tone: "sand",
    sizeMm: [126, 84, 42],
  },
  {
    key: "luminaria-lua",
    seller: "rafael",
    title: "Luminária Lua",
    description:
      "Luminária esférica com relevo lunar, para fita de LED ou lâmpada E27 de baixa potência. Imprima em PLA branco.",
    priceCents: 4590,
    category: "iluminacao",
    status: "published",
    daysAgo: 50,
    tone: "sand",
    sizeMm: [150, 150, 150],
  },
  {
    key: "jogo-da-velha",
    seller: "rafael",
    title: "Jogo da Velha de Bolso",
    description:
      "Tabuleiro com tampa deslizante que guarda as peças. Duas cores, sem suportes.",
    priceCents: 1590,
    category: "brinquedos-jogos",
    status: "published",
    daysAgo: 30,
    tone: "sky",
    sizeMm: [90, 90, 20],
  },
  {
    key: "luminaria-origami",
    seller: "rafael",
    title: "Luminária Origami",
    description:
      "Luminária de mesa com dobras inspiradas em origami. Encaixe para soquete E27 e base com passagem de cabo.",
    priceCents: 2490,
    category: "iluminacao",
    status: "pending_review",
    daysAgo: 4,
    tone: "sand",
    sizeMm: [160, 160, 210],
  },
  {
    key: "miniatura-castelo",
    seller: "lucas",
    title: "Miniatura Castelo de Pedra",
    description:
      "Torre de castelo modular para RPG de mesa, em escala 28 mm. Ideal para resina.",
    priceCents: 3490,
    category: "miniaturas",
    status: "published",
    daysAgo: 45,
    tone: "graphite",
    sizeMm: [80, 80, 140],
  },
  {
    key: "suporte-headset",
    seller: "lucas",
    title: "Suporte de Headset",
    description:
      "Suporte de mesa para fone de ouvido com base antiderrapante (TPU opcional).",
    priceCents: 2290,
    category: "eletronicos",
    status: "published",
    daysAgo: 25,
    tone: "graphite",
    sizeMm: [110, 100, 260],
  },
  {
    key: "suporte-orbit",
    seller: "lucas",
    title: "Suporte Orbit v2",
    description:
      "Suporte articulado para celular e tablet. Nova versão com dobradiça reforçada.",
    priceCents: 1800,
    category: "eletronicos",
    status: "pending_review",
    daysAgo: 1,
    tone: "sky",
    sizeMm: [90, 80, 120],
  },
  {
    key: "chaveiro-dragao",
    seller: "lucas",
    title: "Chaveiro Dragão",
    description: "Chaveiro articulado em formato de dragão.",
    priceCents: 990,
    category: "miniaturas",
    status: "rejected",
    reviewNote:
      "Arquivo idêntico a um modelo de terceiros. Envie um modelo autoral para nova análise.",
    daysAgo: 20,
    tone: "graphite",
    sizeMm: [70, 25, 10],
  },
  {
    key: "porta-canetas-hex",
    seller: "camila",
    title: "Porta-canetas Hex",
    description:
      "Porta-canetas hexagonal empilhável, com divisórias para lápis e réguas.",
    priceCents: 1200,
    category: "organizacao",
    status: "published",
    daysAgo: 42,
    tone: "sky",
    sizeMm: [80, 70, 100],
  },
  {
    key: "mascara-cosplay",
    seller: "camila",
    title: "Máscara de Cosplay Raposa",
    description:
      "Máscara de raposa em três partes, com encaixe para elástico. Lixe e pinte para acabamento.",
    priceCents: 5990,
    category: "cosplay",
    status: "published",
    daysAgo: 38,
    tone: "sand",
    sizeMm: [200, 180, 90],
  },
];

export interface DemoCoupon {
  code: string;
  type: CouponType;
  value: number;
  minOrderCents: number;
  maxRedemptions: number | null;
  maxPerUser: number;
  // Dias a partir de hoje (negativo = passado); null = sem limite.
  startsInDays: number | null;
  expiresInDays: number | null;
  active: boolean;
}

// Um cupom de cada estado da tela de cupons.
export const DEMO_COUPONS: DemoCoupon[] = [
  {
    code: "BEMVINDO10",
    type: "percent",
    value: 10,
    minOrderCents: 0,
    maxRedemptions: 500,
    maxPerUser: 1,
    startsInDays: -60,
    expiresInDays: 60,
    active: true,
  },
  {
    code: "MAKER15",
    type: "percent",
    value: 15,
    minOrderCents: 5000,
    maxRedemptions: 100,
    maxPerUser: 1,
    startsInDays: -40,
    expiresInDays: -5,
    active: true,
  },
  {
    code: "PRIMAVERA5",
    type: "fixed",
    value: 500,
    minOrderCents: 2000,
    maxRedemptions: null,
    maxPerUser: 2,
    startsInDays: 10,
    expiresInDays: 40,
    active: true,
  },
  {
    code: "PAUSADO20",
    type: "percent",
    value: 20,
    minOrderCents: 0,
    maxRedemptions: 50,
    maxPerUser: 1,
    startsInDays: null,
    expiresInDays: null,
    active: false,
  },
];

export interface DemoAddress {
  user: DemoUserKey;
  label: string;
  fields: AddressFields;
}

export const DEMO_ADDRESSES: DemoAddress[] = [
  {
    user: "julia",
    label: "Casa",
    fields: {
      recipient: "Júlia Costa",
      phone: "11987650002",
      cep: "01310100",
      street: "Avenida Paulista",
      number: "1000",
      complement: "Apto 52",
      district: "Bela Vista",
      city: "São Paulo",
      state: "SP",
    },
  },
  {
    user: "pedro",
    label: "Casa",
    fields: {
      recipient: "Pedro Santos",
      phone: "21987650003",
      cep: "22070011",
      street: "Avenida Atlântica",
      number: "2000",
      complement: null,
      district: "Copacabana",
      city: "Rio de Janeiro",
      state: "RJ",
    },
  },
];

export interface DemoOrder {
  buyer: DemoUserKey;
  items: string[];
  daysAgo: number;
  status: "paid" | "canceled";
  coupon?: string;
}

// Pagos há mais de 7 dias = saldo liberado; pagos há 2–3 dias = em carência.
export const DEMO_ORDERS: DemoOrder[] = [
  {
    buyer: "julia",
    items: ["vaso-aurora", "luminaria-lua"],
    daysAgo: 40,
    status: "paid",
  },
  {
    buyer: "pedro",
    items: ["vaso-aurora", "miniatura-castelo", "porta-canetas-hex"],
    daysAgo: 36,
    status: "paid",
  },
  {
    buyer: "julia",
    items: ["miniatura-castelo", "mascara-cosplay"],
    daysAgo: 20,
    status: "paid",
    coupon: "BEMVINDO10",
  },
  // Expirou sem pagamento (o item voltou para o carrinho).
  { buyer: "julia", items: ["jogo-da-velha"], daysAgo: 15, status: "canceled" },
  {
    buyer: "pedro",
    items: ["cachepo-geometrico", "jogo-da-velha", "suporte-headset"],
    daysAgo: 12,
    status: "paid",
  },
  {
    buyer: "julia",
    items: ["gancho-ferramentas", "porta-canetas-hex"],
    daysAgo: 3,
    status: "paid",
  },
  {
    buyer: "pedro",
    items: ["luminaria-lua", "mascara-cosplay"],
    daysAgo: 2,
    status: "paid",
  },
];

export interface DemoPayout {
  seller: DemoUserKey;
  paidBy: DemoUserKey;
  daysAgo: number;
  note: string;
}

// Cada repasse leva os itens do vendedor já liberados naquela data.
export const DEMO_PAYOUTS: DemoPayout[] = [
  {
    seller: "marina",
    paidBy: "bruno",
    daysAgo: 25,
    note: "Pix enviado às 11h. Comprovante E2E demonstrativo.",
  },
  {
    seller: "lucas",
    paidBy: "carolina",
    daysAgo: 10,
    note: "Pix enviado às 11h. Comprovante E2E demonstrativo.",
  },
];

// Itens que a Júlia deixou no carrinho (para demonstrar o checkout).
export const DEMO_CART: { user: DemoUserKey; items: string[] } = {
  user: "julia",
  items: ["jogo-da-velha"],
};

export interface DemoPrint {
  user: DemoUserKey;
  model: string;
  status: PrintRequestStatus;
  // Precisa ser >= posição do status na linha do tempo (1 dia por etapa).
  daysAgo: number;
  material: PrintMaterial;
  color: string;
  infillPercentage: number;
  layerHeightMm: number;
  quantity: number;
  // Os STL da demo são sólidos: a escala deixa o preço realista.
  scalePercent: number;
  notes?: string;
  operatorNote?: string;
  trackingCode?: string;
}

export const DEMO_PRINTS: DemoPrint[] = [
  {
    user: "julia",
    model: "vaso-aurora",
    status: "requested",
    daysAgo: 1,
    material: "pla",
    color: "Branco",
    infillPercentage: 20,
    layerHeightMm: 0.2,
    quantity: 1,
    scalePercent: 50,
    notes: "Se possível, acabamento fosco.",
  },
  {
    user: "julia",
    model: "luminaria-lua",
    status: "quoted",
    daysAgo: 4,
    material: "pla",
    color: "Branco",
    infillPercentage: 15,
    layerHeightMm: 0.2,
    quantity: 1,
    scalePercent: 60,
    operatorNote: "Cotação inclui lixamento leve da emenda.",
  },
  {
    user: "pedro",
    model: "miniatura-castelo",
    status: "in_production",
    daysAgo: 6,
    material: "resin",
    color: "Cinza",
    infillPercentage: 20,
    layerHeightMm: 0.05,
    quantity: 1,
    scalePercent: 30,
  },
  {
    user: "julia",
    model: "mascara-cosplay",
    status: "shipped",
    daysAgo: 12,
    material: "pla",
    color: "Laranja",
    infillPercentage: 20,
    layerHeightMm: 0.16,
    quantity: 1,
    scalePercent: 40,
    trackingCode: "BR123456785BR",
  },
  {
    user: "pedro",
    model: "vaso-aurora",
    status: "delivered",
    daysAgo: 25,
    material: "petg",
    color: "Azul",
    infillPercentage: 20,
    layerHeightMm: 0.2,
    quantity: 2,
    scalePercent: 50,
    trackingCode: "BR987654321BR",
  },
];

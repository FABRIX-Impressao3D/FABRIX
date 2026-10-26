import type { DigitalModelStatus } from "../../models/DigitalModel";
import type { PixKeyType } from "../../models/SellerPayoutProfile";

// Dados fictícios da demonstração. Todas as contas usam o domínio
// fabrix.demo e a mesma senha (documentada no README).
export const DEMO_PASSWORD = "Fabrix@2026";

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
    daysAgo: 35,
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

import bcrypt from "bcryptjs";
import { QueryTypes, Transaction } from "sequelize";
import { sequelize } from "../config/database";
import { env } from "../config/env";
import "../models";
import { Category } from "../models/Category";
import { DigitalModel } from "../models/DigitalModel";
import { DigitalModelCategory } from "../models/DigitalModelCategory";
import { SellerApplication } from "../models/SellerApplication";
import { SellerApplicationEvent } from "../models/SellerApplicationEvent";
import { SellerPayoutProfile } from "../models/SellerPayoutProfile";
import { User } from "../models/User";
import { storageProvider } from "../providers/StorageProvider/implementations/S3StorageProvider";
import { getContentType } from "../validation/fileSignature";
import { buildBoxStl, buildThumbnailSvg, uploadDemoFile } from "./demo/assets";
import { seedCommerce } from "./demo/commerce";
import {
  DEMO_MODELS,
  DEMO_PASSWORD,
  DEMO_SELLERS,
  DEMO_USERS,
  getDemoAdminPassword,
} from "./demo/fixtures";
import {
  daysAgo,
  stamp,
  type DemoModels,
  type DemoUsers,
} from "./demo/helpers";
import { seedBackoffice } from "./demo/backoffice";
import { seedCommunity } from "./demo/community";

const seedUsers = async (transaction: Transaction): Promise<DemoUsers> => {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const adminPasswordHash = await bcrypt.hash(getDemoAdminPassword(), 12);
  const users: Partial<DemoUsers> = {};

  for (const [index, demo] of DEMO_USERS.entries()) {
    users[demo.key] = await User.create(
      {
        name: demo.name,
        email: demo.email,
        passwordHash: demo.isAdmin ? adminPasswordHash : passwordHash,
        phone: demo.phone,
        cpf: null,
        newsletter: false,
        newsletterConsentAt: null,
        sellerAuthorized: false,
        isAdmin: demo.isAdmin ?? false,
        ...stamp(daysAgo(90 - index)),
      },
      { transaction, silent: true },
    );
  }

  return users as DemoUsers;
};

const seedSellers = async (users: DemoUsers, transaction: Transaction) => {
  for (const seller of DEMO_SELLERS) {
    const user = users[seller.user];
    const submittedAt = daysAgo(seller.submittedDaysAgo);
    const reviewedAt =
      seller.reviewedDaysAgo === undefined
        ? null
        : daysAgo(seller.reviewedDaysAgo, 15);

    const [row] = await sequelize.query<{ n: string }>(
      "SELECT nextval('seller_application_protocol_seq') AS n",
      { type: QueryTypes.SELECT, transaction },
    );

    const application = await SellerApplication.create(
      {
        userId: user.id,
        storeName: seller.storeName,
        bio: seller.bio,
        portfolioUrl: seller.portfolioUrl,
        document: seller.document,
        city: seller.city,
        experience: seller.experience,
        materials: seller.materials,
        capacity: seller.capacity,
        portfolioFiles: [],
        protocol: `SV-${submittedAt.getFullYear()}-${String(row.n).padStart(6, "0")}`,
        submittedAt,
        status: reviewedAt ? "approved" : "pending",
        rejectionReason: null,
        reviewedAt,
        ...stamp(submittedAt),
      },
      { transaction, silent: true },
    );

    await SellerApplicationEvent.create(
      {
        applicationId: application.id,
        type: "submitted",
        actorId: user.id,
        createdAt: submittedAt,
      },
      { transaction },
    );

    if (reviewedAt) {
      await SellerApplicationEvent.create(
        {
          applicationId: application.id,
          type: "approved",
          actorId: users.carolina.id,
          createdAt: reviewedAt,
        },
        { transaction },
      );
      await user.update({ sellerAuthorized: true }, { transaction });
    }

    if (seller.pix) {
      await SellerPayoutProfile.create(
        {
          userId: user.id,
          pixKeyType: seller.pix.type,
          pixKey: seller.pix.key,
          ...stamp(reviewedAt ?? submittedAt),
        },
        { transaction, silent: true },
      );
    }
  }
};

const seedModels = async (
  users: DemoUsers,
  transaction: Transaction,
): Promise<DemoModels> => {
  const categories = await Category.findAll({ transaction });
  const categoryBySlug = new Map(
    categories.map((category) => [category.slug, category]),
  );
  const models: DemoModels = {};

  for (const demo of DEMO_MODELS) {
    const seller = users[demo.seller];
    const category = categoryBySlug.get(demo.category);

    if (!category) {
      throw new Error(
        `Categoria "${demo.category}" não encontrada. Rode "npm run db:seed" antes.`,
      );
    }

    const { fileKey, analysis } = await uploadDemoFile(
      {
        ownerId: seller.id,
        folder: "models",
        kind: "model",
        originalName: `${demo.key}.stl`,
        contentType: getContentType(".stl"),
        content: buildBoxStl(demo.key, demo.sizeMm),
        analyze: true,
      },
      transaction,
    );
    const thumbnail = await uploadDemoFile(
      {
        ownerId: seller.id,
        folder: "thumbnails",
        kind: "thumbnail",
        originalName: `${demo.key}.svg`,
        contentType: "image/svg+xml",
        content: buildThumbnailSvg(demo.title, demo.tone),
      },
      transaction,
    );

    const reviewed = demo.status !== "pending_review";

    const model = await DigitalModel.create(
      {
        sellerId: seller.id,
        title: demo.title,
        description: demo.description,
        priceCents: demo.priceCents,
        fileKey,
        thumbnailUrl: storageProvider.getPublicUrl(thumbnail.fileKey),
        status: demo.status,
        reviewNote: demo.reviewNote ?? null,
        reviewedBy: reviewed ? users.carolina.id : null,
        reviewedAt: reviewed
          ? daysAgo(Math.max(demo.daysAgo - 1, 0), 16)
          : null,
        ...stamp(daysAgo(demo.daysAgo)),
      },
      { transaction, silent: true },
    );

    await DigitalModelCategory.create(
      { digitalModelId: model.id, categoryId: category.id },
      { transaction },
    );

    models[demo.key] = { model, analysis };
  }

  return models;
};

const main = async () => {
  if (env.isProduction && !env.allowDemoSeed) {
    throw new Error(
      "A seed de demonstração não roda em produção. No servidor da demonstração, use ALLOW_DEMO_SEED=true.",
    );
  }

  await sequelize.authenticate();

  const marker = await User.findOne({ where: { email: DEMO_USERS[0].email } });

  if (marker) {
    console.info(
      `A demonstração já está carregada (${DEMO_USERS[0].email} existe). Para recomeçar, zere o banco e o MinIO (veja o README).`,
    );
    return;
  }

  // Os arquivos vão para o MinIO durante a transação: se algo falhar, o banco
  // volta ao estado anterior e só sobram arquivos órfãos no bucket.
  await sequelize.transaction(async (transaction) => {
    const users = await seedUsers(transaction);
    await seedSellers(users, transaction);
    const models = await seedModels(users, transaction);
    await seedCommerce(users, models, transaction);
    await seedCommunity(users, models, transaction);
    await seedBackoffice(users, models, transaction);
  });

  console.info(
    `Demonstração carregada: ${DEMO_USERS.length} contas e ${DEMO_MODELS.length} modelos. Senha das contas: ${DEMO_PASSWORD} (admins: a de DEMO_ADMIN_PASSWORD, quando definida).`,
  );
};

main()
  .catch((error) => {
    console.error("Falha ao carregar a demonstração:", error);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());

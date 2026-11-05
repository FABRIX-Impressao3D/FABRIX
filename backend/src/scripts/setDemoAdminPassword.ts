import bcrypt from "bcryptjs";
import { sequelize } from "../config/database";
import { env } from "../config/env";
import "../models";
import { User } from "../models/User";
import { AuthService } from "../services/authService";
import { DEMO_USERS, getDemoAdminPassword } from "./demo/fixtures";

// Troca a senha dos admins de uma demo já carregada (a seed roda uma vez só)
// e encerra as sessões abertas com a senha antiga.
const main = async () => {
  if (env.isProduction && !env.allowDemoSeed) {
    throw new Error(
      "Este script só roda no servidor da demonstração, com ALLOW_DEMO_SEED=true.",
    );
  }

  await sequelize.authenticate();

  const passwordHash = await bcrypt.hash(getDemoAdminPassword(), 12);
  const authService = new AuthService();
  let updated = 0;

  for (const demo of DEMO_USERS.filter((item) => item.isAdmin)) {
    const user = await User.findOne({ where: { email: demo.email } });

    if (!user) {
      console.warn(`${demo.email} não existe: nada a trocar.`);
      continue;
    }

    await sequelize.transaction(async (transaction) => {
      await user.update({ passwordHash }, { transaction });
      await authService.logoutAll(user.id, transaction);
    });
    updated += 1;
  }

  console.info(
    `Senha trocada em ${updated} conta(s) de admin; as sessões abertas foram encerradas.`,
  );
};

main()
  .catch((error) => {
    console.error("Falha ao trocar a senha dos admins:", error);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());

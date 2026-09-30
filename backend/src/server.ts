import { sequelize } from "./config/database";
import { env } from "./config/env";
import { app } from "./app";
import "./models/User";
import "./models/Category";
import "./models/DigitalModel";
import "./models/DigitalModelCategory";
import "./models/categoryAssociations";
import "./models/Cart";
import "./models/CartItem";
import "./models/cartAssociations";
import "./models/Order";
import "./models/OrdemItem";
import "./models/orderAssociations";
import "./models/Payment";
import "./models/paymentAssociations";
import "./models/PrintRequest";
import "./models/printRequestAssociations";
import "./models/SellerApplication";
import "./models/sellerApplicationAssociations";

const startServer = async () => {
  try {
    await sequelize.authenticate();

    console.log("Conexão com PostgreSQL estabelecida com sucesso.");

    app.listen(env.port, () => {
      console.log(
        `A API do FABRIX está rodando em http://localhost:${env.port}`,
      );
    });
  } catch (error) {
    console.error("Não foi possível conectar ao banco de dados:", error);
    process.exit(1);
  }
};

void startServer();

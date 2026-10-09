"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const run = (sql) => queryInterface.sequelize.query(sql);

    // Remove duplicatas antigas do carrinho (mantém o item mais antigo),
    // senão o índice único abaixo falharia.
    await run(`
      DELETE FROM cart_items a
      USING cart_items b
      WHERE a.cart_id = b.cart_id
        AND a.digital_model_id = b.digital_model_id
        AND (a.created_at, a.id) > (b.created_at, b.id)
    `);

    // Mantém só o pedido pendente mais recente de cada comprador.
    await run(`
      UPDATE orders
      SET status = 'canceled', updated_at = CURRENT_TIMESTAMP
      WHERE status = 'pending_payment'
        AND id NOT IN (
          SELECT DISTINCT ON (buyer_id) id
          FROM orders
          WHERE status = 'pending_payment'
          ORDER BY buyer_id, created_at DESC
        )
    `);

    await queryInterface.addIndex("cart_items", ["cart_id", "digital_model_id"], {
      unique: true,
      name: "cart_items_cart_model_unique",
    });

    await queryInterface.addIndex("order_items", ["order_id", "digital_model_id"], {
      unique: true,
      name: "order_items_order_model_unique",
    });

    await run(`
      CREATE UNIQUE INDEX orders_one_pending_per_buyer_unique
      ON orders (buyer_id)
      WHERE status = 'pending_payment'
    `);

    await run(`
      ALTER TABLE orders
      ADD CONSTRAINT orders_total_price_non_negative CHECK (total_price_cents >= 0)
    `);
    await run(`
      ALTER TABLE order_items
      ADD CONSTRAINT order_items_price_non_negative CHECK (price_cents >= 0)
    `);
  },

  async down(queryInterface) {
    const run = (sql) => queryInterface.sequelize.query(sql);

    await run("ALTER TABLE order_items DROP CONSTRAINT IF EXISTS order_items_price_non_negative");
    await run("ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_total_price_non_negative");
    await run("DROP INDEX IF EXISTS orders_one_pending_per_buyer_unique");
    await queryInterface.removeIndex("order_items", "order_items_order_model_unique");
    await queryInterface.removeIndex("cart_items", "cart_items_cart_model_unique");
  },
};
require('dotenv').config();
const { Client } = require('pg');

(async () => {
  const client = new Client({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT),
    user: process.env.DB_USERNAME, password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query(`
      CREATE TABLE IF NOT EXISTS pqrs (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        company_id varchar NOT NULL,
        created_by_id uuid NOT NULL REFERENCES users(id),
        order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
        customer_id uuid REFERENCES client_records(id) ON DELETE SET NULL,
        customer_name varchar NOT NULL,
        customer_nit varchar NOT NULL,
        received_date date NOT NULL,
        contact_name varchar NOT NULL,
        contact_phone varchar NOT NULL,
        contact_email varchar NOT NULL,
        type varchar NOT NULL,
        product_service varchar NOT NULL,
        invoice_number varchar NOT NULL DEFAULT '',
        lot varchar NOT NULL DEFAULT '',
        delivery_date date,
        quantity varchar NOT NULL DEFAULT '',
        description text NOT NULL,
        requested_solution text NOT NULL,
        signature_name varchar NOT NULL DEFAULT '',
        signature_accepted boolean NOT NULL DEFAULT false,
        status varchar NOT NULL DEFAULT 'pendiente',
        management_note text NOT NULL DEFAULT ''
      )
    `);
    await client.query('ALTER TABLE pqrs ALTER COLUMN created_by_id DROP NOT NULL');
    await client.query(`
      CREATE TABLE IF NOT EXISTS pqrs_attachments (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        pqrs_id uuid NOT NULL REFERENCES pqrs(id) ON DELETE CASCADE,
        name varchar NOT NULL,
        mime_type varchar NOT NULL,
        size integer NOT NULL,
        data bytea NOT NULL
      )
    `);
    await client.query('CREATE INDEX IF NOT EXISTS idx_pqrs_company_created ON pqrs (company_id, created_at)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_pqrs_attachments_pqrs ON pqrs_attachments (pqrs_id)');
    await client.query('COMMIT');
    console.log('Tablas de PQRS disponibles.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
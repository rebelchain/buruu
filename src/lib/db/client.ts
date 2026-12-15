import { createClient, type Client } from "@libsql/client";

let singletonClient: Client | null = null;
let initialized = false;

export function createDbClient(url?: string, authToken?: string): Client {
  const defaultUrl = process.env.VERCEL
    ? "file:/tmp/buruu.db"
    : "file:./local.db";
  return createClient({
    url: url ?? process.env.DATABASE_URL ?? defaultUrl,
    authToken: authToken ?? process.env.DATABASE_AUTH_TOKEN,
  });
}

export async function initSchema(client: Client): Promise<void> {
  await client.executeMultiple(`
    CREATE TABLE IF NOT EXISTS bounties (
      id TEXT PRIMARY KEY,
      repo_slug TEXT NOT NULL,
      issue_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      total_usdc REAL NOT NULL,
      prover_split_pct INTEGER NOT NULL DEFAULT 20,
      fixer_split_pct INTEGER NOT NULL DEFAULT 80,
      maintainer_address TEXT NOT NULL,
      reviewer_address TEXT NOT NULL,
      developer_address TEXT NOT NULL,
      contract_id TEXT,
      deploy_tx_hash TEXT,
      fund_tx_hash TEXT,
      status TEXT NOT NULL DEFAULT 'DRAFT',
      locked_test_path TEXT,
      locked_test_sha256 TEXT,
      m1_step TEXT NOT NULL DEFAULT 'PENDING',
      m1_release_tx_hash TEXT,
      m2_step TEXT NOT NULL DEFAULT 'PENDING',
      m2_release_tx_hash TEXT,
      is_demo_showcase INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS webhook_deliveries (
      delivery_id TEXT PRIMARY KEY,
      bounty_id TEXT NOT NULL,
      stage TEXT NOT NULL,
      pr_number INTEGER NOT NULL,
      commit_sha TEXT NOT NULL,
      test_file_path TEXT NOT NULL,
      test_sha256 TEXT NOT NULL,
      test_result TEXT NOT NULL,
      outcome TEXT NOT NULL,
      error_message TEXT,
      created_at TEXT NOT NULL
    );
  `);
}

export async function getDb(): Promise<Client> {
  if (!singletonClient) {
    singletonClient = createDbClient();
  }
  if (!initialized) {
    await initSchema(singletonClient);
    initialized = true;
  }
  return singletonClient;
}

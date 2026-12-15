import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { normalizeConfiguredEnv } from "@/lib/env";

describe("Environment configuration & placeholder guard", () => {
  it("treats empty strings, whitespace, and template placeholders as unconfigured", () => {
    expect(normalizeConfiguredEnv(undefined)).toBeNull();
    expect(normalizeConfiguredEnv("")).toBeNull();
    expect(normalizeConfiguredEnv("   ")).toBeNull();
    expect(normalizeConfiguredEnv("your_cavos_app_id")).toBeNull();
    expect(normalizeConfiguredEnv("your_trustless_work_v1_api_key")).toBeNull();
    expect(
      normalizeConfiguredEnv("S_YOUR_STELLAR_TESTNET_ATTESTOR_SECRET")
    ).toBeNull();
    expect(
      normalizeConfiguredEnv("replace_with_32_byte_hex_secret")
    ).toBeNull();
    expect(normalizeConfiguredEnv("CHANGEME")).toBeNull();
    expect(normalizeConfiguredEnv("<your-app-id>")).toBeNull();
  });

  it("preserves trimmed real configuration values", () => {
    expect(normalizeConfiguredEnv("  app_live_12345  ")).toBe("app_live_12345");
    expect(normalizeConfiguredEnv("tw_v1_abcdef0123456789")).toBe(
      "tw_v1_abcdef0123456789"
    );
  });

  it("ensures raw .env.example leaves optional credentials unconfigured for zero-config Demo Mode", () => {
    const raw = fs.readFileSync(
      path.resolve(process.cwd(), ".env.example"),
      "utf8"
    );
    const parsed = new Map<string, string>();
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m) parsed.set(m[1], m[2]);
    }

    expect(normalizeConfiguredEnv(parsed.get("NEXT_PUBLIC_CAVOS_APP_ID"))).toBeNull();
    expect(normalizeConfiguredEnv(parsed.get("TRUSTLESS_WORK_API_KEY"))).toBeNull();
    expect(normalizeConfiguredEnv(parsed.get("CI_ATTESTOR_SECRET"))).toBeNull();
    expect(normalizeConfiguredEnv(parsed.get("GITHUB_WEBHOOK_SECRET"))).toBeNull();
    expect(parsed.get("DATABASE_URL")).toBe("file:./local.db");
    expect(parsed.get("NEXT_PUBLIC_CAVOS_NETWORK")).toBe("testnet");
  });
});

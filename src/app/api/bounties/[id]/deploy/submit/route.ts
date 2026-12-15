import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/client";
import { TrustlessWorkClient } from "@/lib/trustless-work/client";
import { submitDeployService } from "@/lib/bounties/service";

const bodySchema = z.object({
  signedXdr: z.string().min(10),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  let parsedBody: z.infer<typeof bodySchema>;
  try {
    parsedBody = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_PAYLOAD", error: "signedXdr is required" },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const db = await getDb();
  const twClient = new TrustlessWorkClient();

  try {
    const result = await submitDeployService({
      bountyId: id,
      signedXdr: parsedBody.signedXdr,
      db,
      twClient,
    });

    return NextResponse.json(result.body, { status: result.status });
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Deploy submit failed";
    const friendly = raw.includes("tx_insufficient_balance")
      ? "Maintainer wallet has 0 XLM for Stellar Testnet Soroban network fees. Fund the G... account with Testnet XLM and retry."
      : raw;
    return NextResponse.json(
      { ok: false, code: "UPSTREAM_ERROR", error: friendly },
      { status: raw.includes("tx_insufficient_balance") ? 422 : 502 }
    );
  }
}

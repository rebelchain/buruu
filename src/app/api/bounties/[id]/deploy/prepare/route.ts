import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/client";
import { normalizeConfiguredEnv } from "@/lib/env";
import { TrustlessWorkClient } from "@/lib/trustless-work/client";
import { prepareDeployService } from "@/lib/bounties/service";

const bodySchema = z.object({
  signer: z.string().min(1),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const attestorSecret = normalizeConfiguredEnv(process.env.CI_ATTESTOR_SECRET);
  if (!attestorSecret) {
    return NextResponse.json(
      { ok: false, code: "SERVER_MISCONFIGURED", error: "CI_ATTESTOR_SECRET not configured" },
      { status: 500 }
    );
  }

  let parsedBody: z.infer<typeof bodySchema>;
  try {
    parsedBody = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_PAYLOAD", error: "signer is required" },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const db = await getDb();
  const twClient = new TrustlessWorkClient();

  try {
    const result = await prepareDeployService({
      bountyId: id,
      signer: parsedBody.signer,
      db,
      twClient,
      attestorSecret,
    });

    return NextResponse.json(result.body, { status: result.status });
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Deploy prepare failed";
    return NextResponse.json(
      { ok: false, code: "UPSTREAM_ERROR", error: raw },
      { status: 502 }
    );
  }
}

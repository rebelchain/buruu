import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/client";
import { TrustlessWorkClient } from "@/lib/trustless-work/client";
import { prepareFundService } from "@/lib/bounties/service";

const bodySchema = z.object({
  signer: z.string().min(1),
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
      { ok: false, code: "INVALID_PAYLOAD", error: "signer is required" },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const db = await getDb();
  const twClient = new TrustlessWorkClient();

  try {
    const result = await prepareFundService({
      bountyId: id,
      signer: parsedBody.signer,
      db,
      twClient,
    });

    return NextResponse.json(result.body, { status: result.status });
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Fund prepare failed";
    return NextResponse.json(
      { ok: false, code: "UPSTREAM_ERROR", error: raw },
      { status: 502 }
    );
  }
}

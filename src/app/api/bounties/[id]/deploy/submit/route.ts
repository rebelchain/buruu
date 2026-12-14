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

  const result = await submitDeployService({
    bountyId: id,
    signedXdr: parsedBody.signedXdr,
    db,
    twClient,
  });

  return NextResponse.json(result.body, { status: result.status });
}

import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { listBounties } from "@/lib/db/bounties";
import { createBountyService } from "@/lib/bounties/service";

export async function GET() {
  const db = await getDb();
  const bounties = await listBounties(db);
  return NextResponse.json({ ok: true, bounties });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", error: "Malformed JSON body" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const result = await createBountyService({ input: body, db });
  return NextResponse.json(result.body, { status: result.status });
}

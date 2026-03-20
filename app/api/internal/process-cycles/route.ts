import { NextRequest, NextResponse } from "next/server";
import { processDueSubscriptionCycles } from "@/lib/services/cycle-processor";

function isAuthorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    return false;
  }

  const bearerToken = request.headers.get("authorization")?.replace("Bearer ", "");
  const cronToken = request.headers.get("x-cron-secret");

  return bearerToken === secret || cronToken === secret;
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      {
        ok: false,
        message: "Nao autorizado."
      },
      { status: 401 }
    );
  }

  const processedAt = new Date();
  const result = await processDueSubscriptionCycles(processedAt);

  return NextResponse.json({
    ok: result.errors.length === 0,
    processedAt: processedAt.toISOString(),
    ...result
  });
}

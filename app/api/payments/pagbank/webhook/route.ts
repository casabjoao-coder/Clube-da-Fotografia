import { NextRequest, NextResponse } from "next/server";
import { handlePagBankWebhookEvent } from "@/lib/services/payment-service";

export async function POST(request: NextRequest) {
  const payload = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const eventType =
    typeof payload.event === "string"
      ? payload.event
      : typeof payload.type === "string"
        ? payload.type
        : "pagbank.event";
  const providerEventId =
    typeof payload.id === "string" ? payload.id : undefined;

  const payment = await handlePagBankWebhookEvent({
    payload,
    eventType,
    providerEventId
  });

  return NextResponse.json({
    ok: true,
    matchedPayment: payment?.referenceCode ?? null
  });
}

import { NextRequest, NextResponse } from "next/server";
import { authorizeOrganizerAccess } from "@/lib/auth/organizerGuard";
import { validateExchangeDates } from "@/lib/currencies";
import { hashPin } from "@/lib/crypto/seal";
import { sendPrivacySafeEmail } from "@/lib/notifications/email";
import { sanitizeForOrganizer } from "@/lib/sanitize";
import { storage } from "@/lib/storage/fileStore";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const exchange = await storage.getExchangeByOrganizerCode(code);
  if (!exchange) {
    return NextResponse.json({ error: "Exchange not found." }, { status: 404 });
  }
  const denied = await authorizeOrganizerAccess(req, exchange);
  if (denied) return denied;
  return NextResponse.json(sanitizeForOrganizer(exchange));
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const existing = await storage.getExchangeByOrganizerCode(code);
  if (!existing) {
    return NextResponse.json({ error: "Exchange not found." }, { status: 404 });
  }
  const denied = await authorizeOrganizerAccess(req, existing);
  if (denied) return denied;

  const body = (await req.json()) as {
    title?: string;
    description?: string;
    budgetAmount?: number;
    currency?: string;
    shippingDeadline?: string;
    exchangeDate?: string;
    exchangeTime?: string;
    hostTimezone?: string;
    minCycleLength?: 2 | 3;
    organizerPin?: string;
    revealNightOpen?: boolean;
  };

  const nextShipping =
    body.shippingDeadline !== undefined
      ? body.shippingDeadline
      : existing.shippingDeadline;
  const nextExchangeDate =
    body.exchangeDate !== undefined ? body.exchangeDate : existing.exchangeDate;

  const dateError = validateExchangeDates(nextShipping, nextExchangeDate);
  if (dateError) {
    return NextResponse.json({ error: dateError }, { status: 400 });
  }

  const updated = await storage.updateExchange(existing.id, (curr) => ({
    ...curr,
    title: body.title !== undefined ? body.title.trim() || curr.title : curr.title,
    description:
      body.description !== undefined
        ? body.description.trim() || undefined
        : curr.description,
    budgetAmount:
      typeof body.budgetAmount === "number" && body.budgetAmount > 0
        ? body.budgetAmount
        : curr.budgetAmount,
    currency: body.currency ? body.currency.toUpperCase() : curr.currency,
    shippingDeadline:
      body.shippingDeadline !== undefined
        ? body.shippingDeadline
        : curr.shippingDeadline,
    exchangeDate:
      body.exchangeDate !== undefined ? body.exchangeDate : curr.exchangeDate,
    exchangeTime:
      body.exchangeTime !== undefined
        ? body.exchangeTime.trim() || curr.exchangeTime
        : curr.exchangeTime,
    hostTimezone:
      body.hostTimezone !== undefined
        ? body.hostTimezone.trim() || curr.hostTimezone
        : curr.hostTimezone,
    minCycleLength:
      curr.status === "draft" && (body.minCycleLength === 2 || body.minCycleLength === 3)
        ? body.minCycleLength
        : curr.minCycleLength,
    organizerPinHash:
      body.organizerPin && body.organizerPin.trim().length >= 4
        ? hashPin(body.organizerPin.trim(), curr.id)
        : curr.organizerPinHash,
    revealNightOpen:
      curr.status === "drawn" && typeof body.revealNightOpen === "boolean"
        ? body.revealNightOpen
        : curr.revealNightOpen,
  }));

  if (
    updated &&
    !existing.revealNightOpen &&
    body.revealNightOpen === true &&
    existing.status === "drawn"
  ) {
    const activeWithEmail = updated.participants.filter(
      (p) => p.status === "active" && p.email
    );
    await Promise.allSettled(
      activeWithEmail.map((p) =>
        sendPrivacySafeEmail({
          to: p.email,
          category: "reveal-night",
          subject: `${updated.title}: Reveal Night is unlocked!`,
          text: `Hi ${p.name},\n\nYour organizer just unlocked Reveal Night for "${updated.title}".\nOpen your Secret Santa portal to see if you guessed your Santa right!\n\nHappy gifting!`,
        })
      )
    );
  }

  if (!updated) {
    return NextResponse.json({ error: "Exchange not found." }, { status: 404 });
  }

  return NextResponse.json(sanitizeForOrganizer(updated));
}

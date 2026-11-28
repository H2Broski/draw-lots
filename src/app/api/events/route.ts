import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { events } from "@/lib/db/schema";
import { generateToken, hashToken } from "@/lib/tokens";
import { createEventSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const adminToken = generateToken(32);
    const adminTokenHash = hashToken(adminToken);

    const eventDate = data.eventDate ? new Date(data.eventDate) : null;
    const budgetAmount =
      data.budgetAmount && data.budgetAmount !== ""
        ? data.budgetAmount
        : null;

    const db = getDb();
    const [created] = await db
      .insert(events)
      .values({
        name: data.name,
        eventDate: eventDate && !Number.isNaN(eventDate.getTime()) ? eventDate : null,
        budgetAmount,
        currency: data.currency || "USD",
        notes: data.notes || "",
        privacyMode: data.privacyMode,
        adminTokenHash,
        organizerEmail: data.organizerEmail || null,
      })
      .returning({ id: events.id });

    const origin =
      process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    const adminPath = `/admin/${adminToken}`;
    const adminUrl = `${origin}${adminPath}`;

    return NextResponse.json({
      eventId: created.id,
      adminToken,
      adminPath,
      adminUrl,
    });
  } catch (error) {
    console.error("Create event error", error);
    const message =
      error instanceof Error && error.message.includes("DATABASE_URL")
        ? "DATABASE_URL is not set. Add it to .env.local and restart the dev server."
        : "Failed to create event. Check database configuration.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

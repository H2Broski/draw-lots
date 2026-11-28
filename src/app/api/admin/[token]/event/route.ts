import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getEventByAdminToken } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { events } from "@/lib/db/schema";
import { updateEventSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const event = await getEventByAdminToken(token);
    if (!event) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const parsed = updateEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const eventDate = data.eventDate ? new Date(data.eventDate) : null;
    const budgetAmount = data.budgetAmount && data.budgetAmount !== "" ? data.budgetAmount : null;

    const db = getDb();
    await db
      .update(events)
      .set({
        name: data.name,
        eventDate: eventDate && !Number.isNaN(eventDate.getTime()) ? eventDate : null,
        budgetAmount,
        currency: data.currency || "USD",
        notes: data.notes || "",
        privacyMode: data.privacyMode,
        organizerEmail: data.organizerEmail || null,
        updatedAt: new Date(),
      })
      .where(eq(events.id, event.id));

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Update event error", error);
    return NextResponse.json({ error: "Failed to update event" }, { status: 500 });
  }
}

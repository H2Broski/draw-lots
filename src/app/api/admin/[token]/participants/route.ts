import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getEventByAdminToken } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { assignments, events, participants } from "@/lib/db/schema";
import { generateToken } from "@/lib/tokens";
import { participantSchema } from "@/lib/validators";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const event = await getEventByAdminToken(token);
    if (!event) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const parsed = participantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const db = getDb();
    const [created] = await db
      .insert(participants)
      .values({
        eventId: event.id,
        name: parsed.data.name,
        contactEmail: parsed.data.contactEmail || null,
        wishlist: parsed.data.wishlist || "",
        revealToken: generateToken(24),
      })
      .returning();

    if (event.status === "drawn") {
      await db.delete(assignments).where(eq(assignments.eventId, event.id));
      await db
        .update(events)
        .set({ status: "draft", drawnAt: null, updatedAt: new Date() })
        .where(eq(events.id, event.id));
    }

    return NextResponse.json({ participant: created, drawReset: event.status === "drawn" });
  } catch (error) {
    console.error("Add participant error", error);
    return NextResponse.json({ error: "Failed to add participant" }, { status: 500 });
  }
}

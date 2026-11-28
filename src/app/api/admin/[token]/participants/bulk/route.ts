import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getEventByAdminToken } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { assignments, events, participants } from "@/lib/db/schema";
import { generateToken } from "@/lib/tokens";
import { bulkParticipantsSchema } from "@/lib/validators";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const event = await getEventByAdminToken(token);
    if (!event) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const parsed = bulkParticipantsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const names = parsed.data.names
      .split(/[\n,;]+/)
      .map((n) => n.trim())
      .filter(Boolean)
      .slice(0, 200);

    if (names.length === 0) {
      return NextResponse.json({ error: "No valid names found" }, { status: 400 });
    }

    const db = getDb();
    const values = names.map((name) => ({
      eventId: event.id,
      name: name.slice(0, 120),
      revealToken: generateToken(24),
      wishlist: "",
    }));

    const created = await db.insert(participants).values(values).returning();

    if (event.status === "drawn") {
      await db.delete(assignments).where(eq(assignments.eventId, event.id));
      await db
        .update(events)
        .set({ status: "draft", drawnAt: null, updatedAt: new Date() })
        .where(eq(events.id, event.id));
    }

    return NextResponse.json({ count: created.length, drawReset: event.status === "drawn" });
  } catch (error) {
    console.error("Bulk add participants error", error);
    return NextResponse.json({ error: "Failed to add participants" }, { status: 500 });
  }
}

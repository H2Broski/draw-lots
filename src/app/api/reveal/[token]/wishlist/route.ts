import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { participants } from "@/lib/db/schema";
import { wishlistSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const body = await request.json();
    const parsed = wishlistSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const db = getDb();
    const [updated] = await db
      .update(participants)
      .set({ wishlist: parsed.data.wishlist, updatedAt: new Date() })
      .where(eq(participants.revealToken, token))
      .returning({ id: participants.id });

    if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Wishlist update error", error);
    return NextResponse.json({ error: "Failed to update wishlist" }, { status: 500 });
  }
}

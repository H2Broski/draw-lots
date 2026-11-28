import { notFound } from "next/navigation";
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { getEventByAdminToken } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { assignments, exclusions, participants } from "@/lib/db/schema";

export const instant = false;

export default async function AdminPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  await connection();
  const { token } = await params;
  const event = await getEventByAdminToken(token);
  if (!event) notFound();

  const db = getDb();
  const [eventParticipants, eventExclusions, eventAssignments] = await Promise.all([
    db.query.participants.findMany({
      where: eq(participants.eventId, event.id),
      orderBy: (p, { asc }) => [asc(p.createdAt)],
    }),
    db.query.exclusions.findMany({
      where: eq(exclusions.eventId, event.id),
    }),
    db.query.assignments.findMany({
      where: eq(assignments.eventId, event.id),
    }),
  ]);

  const canViewAssignments = event.privacyMode === "organizer_visible";
  const assignmentMap = canViewAssignments
    ? Object.fromEntries(eventAssignments.map((a) => [a.giverParticipantId, a.receiverParticipantId]))
    : {};

  return (
    <AdminDashboard
      adminToken={token}
      event={{
        id: event.id,
        name: event.name,
        eventDate: event.eventDate?.toISOString() ?? null,
        budgetAmount: event.budgetAmount,
        currency: event.currency,
        notes: event.notes,
        privacyMode: event.privacyMode,
        organizerEmail: event.organizerEmail,
        status: event.status,
        drawnAt: event.drawnAt?.toISOString() ?? null,
      }}
      participants={eventParticipants.map((p) => ({
        id: p.id,
        name: p.name,
        contactEmail: p.contactEmail,
        wishlist: p.wishlist,
        revealToken: p.revealToken,
      }))}
      exclusions={eventExclusions.map((e) => ({
        id: e.id,
        giverParticipantId: e.giverParticipantId,
        blockedParticipantId: e.blockedParticipantId,
      }))}
      assignments={assignmentMap}
      canViewAssignments={canViewAssignments}
    />
  );
}

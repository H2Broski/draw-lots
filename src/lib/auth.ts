import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { assignments, events, participants } from "./db/schema";
import { hashToken } from "./tokens";

export async function getEventByAdminToken(token: string) {
  const db = getDb();
  const adminTokenHash = hashToken(token);
  const event = await db.query.events.findFirst({
    where: eq(events.adminTokenHash, adminTokenHash),
  });
  return event ?? null;
}

export async function getRevealByToken(token: string) {
  const db = getDb();
  const participant = await db.query.participants.findFirst({
    where: eq(participants.revealToken, token),
    with: {
      event: true,
    },
  });
  if (!participant) return null;

  const assignment = await db.query.assignments.findFirst({
    where: eq(assignments.giverParticipantId, participant.id),
    with: {
      receiver: true,
    },
  });

  return { participant, event: participant.event, assignment: assignment ?? null };
}

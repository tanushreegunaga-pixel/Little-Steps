import crypto from 'node:crypto';

export function createAuditService(db) {
  async function logAdminAction({
    actorUid,
    actorEmail,
    action,
    targetCollection,
    targetId,
    summary,
    beforeSnapshot = null,
    afterSnapshot = null,
  }) {
    const id = crypto.randomUUID();
    const entry = {
      id,
      actorUid,
      actorEmail: actorEmail || null,
      action,
      targetCollection,
      targetId,
      summary,
      beforeSnapshot,
      afterSnapshot,
      createdAt: new Date().toISOString(),
    };
    await db.collection('auditLogs').doc(id).set(entry);
    return entry;
  }

  return { logAdminAction };
}

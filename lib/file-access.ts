import { can } from './rbac';
import type { FilePurpose } from './signed-links';

export type FileViewer = { id: string; role: string } | null;

/**
 * A file is readable by the member it belongs to, or by a role whose permission
 * covers that kind of document. Nothing else — there is no anonymous access.
 */
export function canAccessFile(purpose: FilePurpose, ownerId: string, viewer: FileViewer): boolean {
  if (!viewer) return false;
  if (viewer.id === ownerId) return true;

  switch (purpose) {
    case 'identity-photo':
    case 'identity-document':
      return can(viewer.role, 'identity:review');
    case 'receipt':
      return can(viewer.role, 'payments:review');
    case 'card':
      return can(viewer.role, 'cards:manage');
    case 'profile-photo':
      return can(viewer.role, 'members:read');
  }
}

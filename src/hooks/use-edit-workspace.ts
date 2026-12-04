import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { apiGet, apiPost } from '@/lib/api-client';
import {
  EditWorkspaceWriter,
  type EditWorkspace,
  type SavedEditWorkspace,
} from '@/lib/edit-workspace';
import { trackWorkflowEvent } from '@/lib/workflow-analytics';

export function useEditWorkspace(
  userId: string | undefined,
  enabled: boolean,
  state: EditWorkspace,
  restore: (state: EditWorkspace) => void
) {
  useEffect(() => {
    if (!enabled || !userId) return;
    trackWorkflowEvent('workflow_open', { workflow: 'edit' });
    return () => trackWorkflowEvent('workflow_exit', { workflow: 'edit' });
  }, [enabled, userId]);
  const restoreRef = useRef(restore);
  restoreRef.current = restore;
  const writer = useRef<EditWorkspaceWriter | undefined>(undefined);
  const [owner, setOwner] = useState<string>();
  const [error, setError] = useState(false);
  const lastSaved = useRef('');
  const loaded = useQuery({
    queryKey: ['edit-workspace', userId],
    enabled: enabled && Boolean(userId),
    queryFn: () => apiGet<SavedEditWorkspace>('/api/studio/edit-workspace'),
    refetchOnWindowFocus: false,
    gcTime: 0,
    refetchOnMount: 'always',
  });
  useEffect(() => {
    writer.current?.close();
    writer.current = undefined;
    setOwner(undefined);
    setError(false);
    return () => writer.current?.close();
  }, [userId, enabled]);
  useEffect(() => {
    if (!enabled || !userId || !loaded.data || owner === userId) return;
    const boundUser = userId;
    writer.current = new EditWorkspaceWriter(
      loaded.data.revision,
      (next, revision) =>
        apiPost('/api/studio/edit-workspace', {
          userId: boundUser,
          state: next,
          revision,
        })
    );
    lastSaved.current = JSON.stringify(loaded.data.state);
    restoreRef.current(loaded.data.state);
    setOwner(userId);
  }, [enabled, userId, loaded.data, owner]);
  const serialized = JSON.stringify(state);
  useEffect(() => {
    if (
      !enabled ||
      !userId ||
      owner !== userId ||
      !writer.current ||
      lastSaved.current === serialized
    )
      return;
    const active = writer.current;
    const timer = setTimeout(() => {
      void active
        .save(JSON.parse(serialized))
        .then((saved) => {
          if (saved && writer.current === active) {
            lastSaved.current = serialized;
            setError(false);
          }
        })
        .catch(() => {
          if (writer.current === active) {
            setError(true);
            trackWorkflowEvent('workflow_error', { workflow: 'edit' });
          }
        });
    }, 700);
    return () => clearTimeout(timer);
  }, [serialized, enabled, userId, owner]);
  return {
    error: error || loaded.isError,
    ready: owner === userId && Boolean(userId),
    save: async (next: EditWorkspace) => {
      if (!writer.current || owner !== userId)
        throw new Error('Wait for the saved edit workspace to load.');
      const saved = await writer.current.save(next);
      if (saved) {
        lastSaved.current = JSON.stringify(next);
        setError(false);
      }
    },
  };
}

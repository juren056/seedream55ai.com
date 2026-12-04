import { useEffect, useState } from 'react';

import type { StudioAsset } from '@/modules/creative-projects/service';
import { referenceRoles, type ReferenceSet } from '@/lib/reference-sets';
import { trackWorkflowEvent } from '@/lib/workflow-analytics';

export function ReferenceSetEditor({
  assets,
  sets,
  activeId,
  onChange,
  copy,
  disabled,
}: {
  assets: StudioAsset[];
  sets: ReferenceSet[];
  activeId?: string;
  disabled?: boolean;
  onChange: (sets: ReferenceSet[], activeId?: string) => void;
  copy: Record<
    | 'title'
    | 'name'
    | 'create'
    | 'add'
    | 'remove'
    | 'up'
    | 'down'
    | 'notice'
    | 'none',
    string
  >;
}) {
  useEffect(() => {
    trackWorkflowEvent('workflow_open', { workflow: 'reference_set' });
    return () =>
      trackWorkflowEvent('workflow_exit', { workflow: 'reference_set' });
  }, []);
  const [name, setName] = useState('');
  const active = sets.find((set) => set.id === activeId);
  function update(items: ReferenceSet['items']) {
    if (!active) return;
    onChange(
      sets.map((set) => (set.id === active.id ? { ...set, items } : set)),
      active.id
    );
  }
  return (
    <fieldset
      disabled={disabled}
      className="border-border mt-4 space-y-3 rounded-xl border p-3 text-sm"
    >
      <legend className="px-1 font-semibold">{copy.title}</legend>
      <p className="text-muted-foreground text-xs">{copy.notice}</p>
      <select
        aria-label={copy.title}
        value={activeId || ''}
        className="bg-background w-full rounded-md border p-2"
        onChange={(event) => onChange(sets, event.target.value || undefined)}
      >
        <option value="">{copy.none}</option>
        {sets.map((set) => (
          <option key={set.id} value={set.id}>
            {set.name}
          </option>
        ))}
      </select>
      <div className="flex gap-2">
        <input
          aria-label={copy.name}
          placeholder={copy.name}
          maxLength={120}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="bg-background min-w-0 flex-1 rounded-md border p-2"
        />
        <button
          type="button"
          disabled={!name.trim() || sets.length >= 50}
          onClick={() => {
            const id = crypto.randomUUID();
            onChange([...sets, { id, name: name.trim(), items: [] }], id);
            setName('');
          }}
        >
          {copy.create}
        </button>
      </div>
      {active && (
        <>
          <ol className="space-y-2">
            {active.items.map((item, index) => (
              <li
                key={item.assetId}
                className="flex flex-wrap items-center gap-2"
              >
                <span>{index + 1}</span>
                <img
                  src={assets.find((asset) => asset.id === item.assetId)?.url}
                  alt=""
                  className="h-9 w-9 rounded object-cover"
                />
                <select
                  aria-label={`Role ${index + 1}`}
                  value={item.role}
                  className="bg-background min-w-0 rounded border p-1"
                  onChange={(event) =>
                    update(
                      active.items.map((entry, i) =>
                        i === index
                          ? {
                              ...entry,
                              role: event.target
                                .value as ReferenceSet['items'][number]['role'],
                            }
                          : entry
                      )
                    )
                  }
                >
                  {referenceRoles.map((role) => (
                    <option key={role}>{role}</option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label={`${copy.up} ${index + 1}`}
                  disabled={index === 0}
                  onClick={() => {
                    const items = [...active.items];
                    [items[index - 1], items[index]] = [
                      items[index],
                      items[index - 1],
                    ];
                    update(items);
                  }}
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={`${copy.down} ${index + 1}`}
                  disabled={index === active.items.length - 1}
                  onClick={() => {
                    const items = [...active.items];
                    [items[index + 1], items[index]] = [
                      items[index],
                      items[index + 1],
                    ];
                    update(items);
                  }}
                >
                  ↓
                </button>
                <button
                  type="button"
                  aria-label={`${copy.remove} ${index + 1}`}
                  onClick={() =>
                    update(active.items.filter((_, i) => i !== index))
                  }
                >
                  ×
                </button>
              </li>
            ))}
          </ol>
          <select
            aria-label={copy.add}
            value=""
            disabled={active.items.length >= 10}
            className="bg-background w-full rounded-md border p-2"
            onChange={(event) => {
              if (event.target.value)
                update([
                  ...active.items,
                  { assetId: event.target.value, role: 'Other' },
                ]);
            }}
          >
            <option value="">
              {copy.add} ({active.items.length}/10)
            </option>
            {assets
              .filter(
                (asset) =>
                  (asset.sourceTaskId ||
                    /\/api\/studio\/assets\/asset_[a-f0-9]{40}$/.test(
                      asset.url
                    )) &&
                  !active.items.some((item) => item.assetId === asset.id)
              )
              .map((asset) => (
                <option value={asset.id} key={asset.id}>
                  v{asset.version} · {asset.operation}
                </option>
              ))}
          </select>
          <button
            type="button"
            onClick={() =>
              onChange(
                sets.filter((set) => set.id !== active.id),
                undefined
              )
            }
          >
            {copy.remove} {active.name}
          </button>
        </>
      )}
    </fieldset>
  );
}

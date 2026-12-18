import { useState, type FormEvent } from 'react';
import { Plus, Trash2, Check } from 'lucide-react';
import { useAppState } from '../context/AppState';
import { Button, Card, IconButton, PageHeader } from '../components/ui';

export function Gear() {
  const { gearLists, addGearList, removeGearList, addGearItem, toggleGearItem, removeGearItem } = useAppState();
  const [openListId, setOpenListId] = useState<string | null>(gearLists[0]?.id ?? null);
  const [newListName, setNewListName] = useState('');
  const [newItemLabel, setNewItemLabel] = useState('');

  const openList = gearLists.find((g) => g.id === openListId);

  const packed = openList?.items.filter((i) => i.checked).length ?? 0;
  const total = openList?.items.length ?? 0;

  const submitList = (e: FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    addGearList(newListName.trim());
    setNewListName('');
  };

  const submitItem = (e: FormEvent) => {
    e.preventDefault();
    if (!openList || !newItemLabel.trim()) return;
    addGearItem(openList.id, newItemLabel.trim());
    setNewItemLabel('');
  };

  return (
    <div className="space-y-4">
      <PageHeader lead="Pack your" title="Gear" />

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1">
        {gearLists.map((g) => (
          <button
            key={g.id}
            type="button"
            aria-pressed={g.id === openListId}
            onClick={() => setOpenListId(g.id)}
            className={`min-h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold ${
              g.id === openListId ? 'bg-accent text-deep-950' : 'bg-surface text-ink'
            }`}
          >
            {g.name}
          </button>
        ))}
      </div>

      {openList && (
        <Card className="space-y-4">
          <div className="flex min-h-11 items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-ink">{openList.name}</h2>
              <p className="text-sm text-ink-muted">
                {total === 0 ? 'No items yet' : packed === total ? 'All packed' : `${packed} of ${total} packed`}
              </p>
            </div>
            {openList.preset === 'custom' && (
              <IconButton
                label={`Delete ${openList.name} list`}
                onClick={() => {
                  removeGearList(openList.id);
                  setOpenListId(gearLists.find((g) => g.id !== openList.id)?.id ?? null);
                }}
              >
                <Trash2 size={18} />
              </IconButton>
            )}
          </div>

          {total > 0 && (
            <div
              role="progressbar"
              aria-label="Items packed"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={packed}
              className="h-2 overflow-hidden rounded-full bg-white/15"
            >
              <div className="h-full rounded-full bg-accent" style={{ width: `${(packed / total) * 100}%` }} />
            </div>
          )}

          <div>
            {openList.items.map((item) => (
              <div key={item.id} className="flex items-center">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={item.checked}
                  onClick={() => toggleGearItem(openList.id, item.id)}
                  className="flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                      item.checked ? 'bg-accent text-deep-950' : 'border-2 border-ink-muted'
                    }`}
                  >
                    {item.checked && <Check size={14} strokeWidth={3} />}
                  </span>
                  <span className={`text-sm ${item.checked ? 'text-ink-muted line-through' : 'text-ink'}`}>{item.label}</span>
                </button>
                <IconButton label={`Remove ${item.label}`} onClick={() => removeGearItem(openList.id, item.id)}>
                  <Trash2 size={16} />
                </IconButton>
              </div>
            ))}
          </div>

          <form onSubmit={submitItem} className="flex gap-2">
            <input
              aria-label="New item"
              value={newItemLabel}
              onChange={(e) => setNewItemLabel(e.target.value)}
              placeholder="Add item"
              className="field"
            />
            <Button type="submit" aria-label="Add item">
              <Plus size={18} />
            </Button>
          </form>
        </Card>
      )}

      <form onSubmit={submitList}>
        <Card>
          <h2 className="mb-3 text-base font-semibold text-ink">Make your own list</h2>
          <div className="flex gap-2">
            <input
              aria-label="New list name"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="List name"
              className="field"
            />
            <Button type="submit" variant="secondary">
              Create
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}

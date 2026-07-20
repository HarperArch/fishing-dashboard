import { useState } from 'react';
import { Plus, Trash2, Check } from 'lucide-react';
import { useAppState } from '../context/AppState';

export function Gear() {
  const { gearLists, addGearList, removeGearList, addGearItem, toggleGearItem, removeGearItem } = useAppState();
  const [openListId, setOpenListId] = useState<string | null>(gearLists[0]?.id ?? null);
  const [newListName, setNewListName] = useState('');
  const [newItemLabel, setNewItemLabel] = useState('');

  const openList = gearLists.find((g) => g.id === openListId);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
        {gearLists.map((g) => {
          const checkedCount = g.items.filter((i) => i.checked).length;
          return (
            <button
              key={g.id}
              onClick={() => setOpenListId(g.id)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap transition-colors ${
                g.id === openListId ? 'border-teal-400 bg-teal-400/15 text-teal-300' : 'border-deep-700 text-sand-200/60'
              }`}
            >
              {g.name} {g.items.length > 0 && <span className="opacity-60">({checkedCount}/{g.items.length})</span>}
            </button>
          );
        })}
      </div>

      <div className="flex gap-2">
        <input
          value={newListName}
          onChange={(e) => setNewListName(e.target.value)}
          placeholder="New custom list name"
          className="flex-1 rounded-lg border border-deep-700 bg-deep-950 px-3 py-2 text-sm text-sand-200 placeholder:text-sand-200/30"
        />
        <button
          onClick={() => {
            if (!newListName.trim()) return;
            addGearList(newListName.trim());
            setNewListName('');
          }}
          className="rounded-lg border border-deep-700 px-3 text-sand-200/70 hover:border-teal-400 hover:text-teal-300"
        >
          <Plus size={16} />
        </button>
      </div>

      {openList && (
        <div className="rounded-xl border border-deep-700 bg-deep-900/50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="font-display text-base text-sand-200">{openList.name}</p>
            {openList.preset === 'custom' && (
              <button onClick={() => { removeGearList(openList.id); setOpenListId(gearLists.find((g) => g.id !== openList.id)?.id ?? null); }} className="text-sand-200/40 hover:text-sun-400">
                <Trash2 size={15} />
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            {openList.items.map((item) => (
              <label key={item.id} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-deep-950/40">
                <button
                  onClick={() => toggleGearItem(openList.id, item.id)}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                    item.checked ? 'border-teal-400 bg-teal-400 text-deep-950' : 'border-deep-600'
                  }`}
                >
                  {item.checked && <Check size={13} />}
                </button>
                <span className={`flex-1 text-sm ${item.checked ? 'text-sand-200/40 line-through' : 'text-sand-200/85'}`}>
                  {item.label}
                </span>
                <button onClick={() => removeGearItem(openList.id, item.id)} className="text-sand-200/30 hover:text-sun-400">
                  <Trash2 size={13} />
                </button>
              </label>
            ))}
            {openList.items.length === 0 && <p className="text-sm text-sand-200/40 py-2">No items yet.</p>}
          </div>

          <div className="flex gap-2 pt-1">
            <input
              value={newItemLabel}
              onChange={(e) => setNewItemLabel(e.target.value)}
              placeholder="Add item"
              className="flex-1 rounded-lg border border-deep-700 bg-deep-950 px-3 py-1.5 text-sm text-sand-200 placeholder:text-sand-200/30"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newItemLabel.trim()) {
                  addGearItem(openList.id, newItemLabel.trim());
                  setNewItemLabel('');
                }
              }}
            />
            <button
              onClick={() => {
                if (!newItemLabel.trim()) return;
                addGearItem(openList.id, newItemLabel.trim());
                setNewItemLabel('');
              }}
              className="rounded-lg border border-deep-700 px-3 text-sand-200/70 hover:border-teal-400 hover:text-teal-300"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

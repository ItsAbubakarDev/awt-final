"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createEquipment, deleteEquipment, updateEquipment, type ActionState } from "@/app/staff/actions";
import { useToast } from "@/components/Toaster";
import UnitGrid from "@/components/UnitGrid";
import { assetCode, type Resource } from "@/lib/types";

const input = "w-full rounded border border-line bg-surface px-3 py-2 text-sm";

/** Shows a toast for successful actions; errors stay inline next to the form. */
function useResultToast(state: ActionState, onOk?: () => void) {
  const toast = useToast();
  const last = useRef<ActionState>(null);
  useEffect(() => {
    if (state && state !== last.current) {
      last.current = state;
      if (state.ok) {
        toast(state.message);
        onOk?.();
      }
    }
  }, [state, toast, onOk]);
}

function Fields({ r }: { r?: Resource }) {
  const p = r ? `e${r.id}-` : "new-";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1 sm:col-span-2">
        <label htmlFor={`${p}name`} className="text-sm font-medium">Name</label>
        <input id={`${p}name`} name="name" required minLength={2} defaultValue={r?.name} className={input} />
      </div>
      <div className="space-y-1">
        <label htmlFor={`${p}category`} className="text-sm font-medium">Category</label>
        <input id={`${p}category`} name="category" required list="category-options" defaultValue={r?.category} className={input} />
      </div>
      <div className="space-y-1">
        <label htmlFor={`${p}lab`} className="text-sm font-medium">Lab</label>
        <input id={`${p}lab`} name="lab" list="lab-options" defaultValue={r?.lab} className={input} />
      </div>
      <div className="space-y-1">
        <label htmlFor={`${p}total`} className="text-sm font-medium">Total units</label>
        <input id={`${p}total`} name="totalQuantity" type="number" min={0} required defaultValue={r?.totalQuantity ?? 1} className={input} />
        {r && r.onLoan > 0 && <p className="text-xs text-muted">{r.onLoan} on loan, so the total cannot go below {r.onLoan}.</p>}
      </div>
      <div className="space-y-1 sm:col-span-2">
        <label htmlFor={`${p}description`} className="text-sm font-medium">Description</label>
        <textarea id={`${p}description`} name="description" rows={2} defaultValue={r?.description} className={input} />
      </div>
    </div>
  );
}

export function AddEquipmentForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createEquipment, null);
  const formRef = useRef<HTMLFormElement>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  useResultToast(state, () => {
    formRef.current?.reset();
    if (detailsRef.current) detailsRef.current.open = false;
  });
  return (
    <details ref={detailsRef} className="group rounded-lg border border-line bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-medium">
        Add equipment
        <span aria-hidden="true" className="text-xl leading-none text-muted group-open:rotate-45">+</span>
      </summary>
      <form ref={formRef} action={action} className="space-y-4 border-t border-line px-5 py-5" aria-label="Add equipment">
        <Fields />
        {state && !state.ok && <p role="alert" className="text-sm text-danger">{state.message}</p>}
        <button disabled={pending} className="rounded bg-ink px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          {pending ? "Adding…" : "Add to catalogue"}
        </button>
      </form>
    </details>
  );
}

export function EquipmentRow({ r }: { r: Resource }) {
  const [editing, setEditing] = useState(false);
  const [saveState, save, saving] = useActionState<ActionState, FormData>(updateEquipment, null);
  const [delState, remove, removing] = useActionState<ActionState, FormData>(deleteEquipment, null);
  useResultToast(saveState, () => setEditing(false));
  useResultToast(delState);

  return (
    <li className="px-5 py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="font-medium">{r.name}</p>
          <p className="text-sm text-muted">
            <span className="font-mono">{assetCode(r.id)}</span>, {r.category}, {r.lab || "No lab set"}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-40">
            <UnitGrid availableQuantity={r.availableQuantity} totalQuantity={r.totalQuantity} />
            <p className="mt-1 font-mono text-xs text-muted">{r.availableQuantity}/{r.totalQuantity} on the shelf</p>
          </div>
          <button onClick={() => setEditing((e) => !e)} aria-expanded={editing} className="rounded border border-line px-3 py-1.5 text-sm font-medium hover:border-ink">
            {editing ? "Close" : "Edit"}
          </button>
          <form
            action={remove}
            onSubmit={(e) => {
              if (!window.confirm(`Remove ${r.name} from the catalogue?`)) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={r.id} />
            <button disabled={removing} className="rounded border border-line px-3 py-1.5 text-sm font-medium hover:border-danger hover:text-danger disabled:opacity-50" aria-label={`Remove ${r.name}`}>
              Remove
            </button>
          </form>
        </div>
      </div>
      {delState && !delState.ok && <p role="alert" className="mt-2 text-sm text-danger">{delState.message}</p>}
      {editing && (
        <form action={save} className="mt-4 space-y-4 rounded-lg border border-line bg-canvas/50 p-4" aria-label={`Edit ${r.name}`}>
          <input type="hidden" name="id" value={r.id} />
          <Fields r={r} />
          {saveState && !saveState.ok && <p role="alert" className="text-sm text-danger">{saveState.message}</p>}
          <button disabled={saving} className="rounded bg-ink px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            {saving ? "Saving…" : "Save changes"}
          </button>
        </form>
      )}
    </li>
  );
}

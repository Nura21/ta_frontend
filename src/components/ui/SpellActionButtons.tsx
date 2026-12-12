"use client";

import React from "react";
import { Feather, Flame } from "lucide-react";

interface SpellActionButtonsProps {
  onEdit: () => void;
  onDelete: () => void;
  editLabel?: string;
  deleteLabel?: string;
  itemName?: string;
}

export function SpellActionButtons({
  onEdit,
  onDelete,
  editLabel = "Transfigure",
  deleteLabel = "Evanesco",
  itemName,
}: SpellActionButtonsProps) {
  return (
    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
      <button
        type="button"
        onClick={onEdit}
        aria-label={itemName ? `Transfigure ${itemName}` : editLabel}
        className="btn-spell-edit"
      >
        <Feather className="h-3.5 w-3.5 text-amber-700" />
        <span>{editLabel}</span>
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={itemName ? `Evanesco ${itemName}` : deleteLabel}
        className="btn-spell-banish"
      >
        <Flame className="h-3.5 w-3.5 text-rose-600" />
        <span>{deleteLabel}</span>
      </button>
    </div>
  );
}

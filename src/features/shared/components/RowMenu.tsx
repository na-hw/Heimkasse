"use client";

import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { DropdownMenu, IconButton, type MenuEntry } from "@/components/ui";
import type { MoveDirection } from "../reorder";

interface RowMenuProps {
  /** Names the item for screen readers ("Actions for …"). */
  name: string;
  items: readonly MenuEntry[];
  /** Turn off in long lists (one tooltip per row is expensive). */
  showTooltip?: boolean;
}

/** "⋯" button with the actions of one list item. */
export function RowMenu({ name, items, showTooltip }: RowMenuProps) {
  const { t } = useTranslation();
  return (
    <DropdownMenu
      trigger={
        <IconButton
          label={t("common.actionsFor", { name })}
          icon={<MoreHorizontal />}
          showTooltip={showTooltip}
        />
      }
      items={items}
    />
  );
}

export const MENU_SEPARATOR: MenuEntry = { type: "separator", id: "sep" };

/** The standard entries of row menus, so label, icon and tone are the same everywhere. */
export function useMenuEntries() {
  const { t } = useTranslation();
  return {
    edit: (onSelect: () => void): MenuEntry => ({
      id: "edit",
      label: t("common.edit"),
      icon: <Pencil />,
      onSelect,
    }),
    remove: (onSelect: () => void): MenuEntry => ({
      id: "delete",
      label: t("common.delete"),
      icon: <Trash2 />,
      tone: "danger",
      onSelect,
    }),
    /** Archive or unarchive, depending on the current state. */
    archive: (archived: boolean, onChange: (archived: boolean) => void): MenuEntry => ({
      id: "archive",
      label: t(archived ? "common.unarchive" : "common.archive"),
      icon: archived ? <ArchiveRestore /> : <Archive />,
      onSelect: () => onChange(!archived),
    }),
    /** Move up/down for the item at `index` of `count`. */
    move: (
      index: number,
      count: number,
      onMove: (direction: MoveDirection) => void,
    ): MenuEntry[] => [
      {
        id: "up",
        label: t("common.moveUp"),
        icon: <ArrowUp />,
        disabled: index <= 0,
        onSelect: () => onMove("up"),
      },
      {
        id: "down",
        label: t("common.moveDown"),
        icon: <ArrowDown />,
        disabled: index === count - 1,
        onSelect: () => onMove("down"),
      },
    ],
  };
}

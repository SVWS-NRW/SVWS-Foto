import { computed, ref, type ComputedRef, type Ref } from 'vue';
import type { MenuItem } from 'primevue/menuitem';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import { PhotoTileInteractionService, type TileMenuEntry } from '../services/photo-tile-interaction.service';

type MenuAction = Exclude<TileMenuEntry['action'], 'separator'>;

/** Was die Menüeinträge außerhalb des geteilten Zustands auslösen. */
export interface TileMenuCallbacks {
  openEditor(tileId: string): void;
  resetEdit(tileId: string): void;
}

/** Kontextmenü der Kacheln. */
export interface PhotoTileMenu {
  /** Kachel, für die das Menü zuletzt geöffnet wurde. */
  readonly contextTileId: Ref<string | null>;
  readonly items: ComputedRef<MenuItem[]>;
  /** Merkt die Kachel vor; markiert sie, außer sie liegt in einer Mehrfachauswahl. */
  prepare(tileId: string): void;
}

const LABELS: Record<MenuAction, { label: string; icon: string }> = {
  edit: { label: 'Foto bearbeiten…', icon: 'pi pi-pencil' },
  resetEdit: { label: 'Bearbeitung zurücksetzen', icon: 'pi pi-undo' },
  recouple: { label: 'Entkopplung aufheben', icon: 'pi pi-undo' },
  decouple: { label: 'Foto entkoppeln (löschen)', icon: 'pi pi-ban' },
  assign: { label: 'Aktuelles Foto zuweisen', icon: 'pi pi-link' },
  unassign: { label: 'Zuweisung aufheben', icon: 'pi pi-times' },
};

const interaction = new PhotoTileInteractionService();

/**
 * Baut das Kontextmenü einer Kachel; welche Einträge es gibt und wann sie
 * gesperrt sind, entscheidet der {@link PhotoTileInteractionService}.
 *
 * @param isEdit - ob der Bearbeiten-Modus aktiv ist
 * @param callbacks - Editor öffnen bzw. Bearbeitung zurücksetzen
 */
export function usePhotoTileMenu(isEdit: Ref<boolean>, callbacks: TileMenuCallbacks): PhotoTileMenu {
  const staging = usePhotoStagingStore();
  const contextTileId = ref<string | null>(null);
  const contextTile = computed(() => staging.tiles.find((tile) => tile.id === contextTileId.value) ?? null);

  const commands: Record<MenuAction, (tileId: string) => void> = {
    edit: (tileId) => callbacks.openEditor(tileId),
    resetEdit: (tileId) => callbacks.resetEdit(tileId),
    recouple: (tileId) => staging.markTileForDeletion(tileId, false),
    decouple: (tileId) => staging.markTileForDeletion(tileId, true),
    assign: (tileId) => assignSelectedPerson(staging, tileId),
    unassign: (tileId) => staging.unassignTile(tileId),
  };
  return {
    contextTileId,
    items: computed(() =>
      interaction
        .menuEntries(contextTile.value, {
          isEditMode: isEdit.value,
          hasMultiSelection: staging.hasMultiSelection,
          selectedPersonId: staging.selectedPersonId,
        })
        .map((entry) => toMenuItem(entry, contextTileId, commands))
    ),
    prepare: (tileId): void => {
      if (interaction.selectsOnContext(staging.selectedTileIds, tileId)) {
        staging.selectTile(tileId);
      }
      contextTileId.value = tileId;
    },
  };
}

/** Beschriftet einen Menüeintrag und bindet seinen Befehl an die vorgemerkte Kachel. */
function toMenuItem(
  entry: TileMenuEntry,
  contextTileId: Ref<string | null>,
  commands: Record<MenuAction, (tileId: string) => void>
): MenuItem {
  if (entry.action === 'separator') {
    return { separator: true };
  }
  const command = commands[entry.action];
  return { ...LABELS[entry.action], disabled: entry.disabled, command: () => runFor(contextTileId, command) };
}

/** Führt einen Befehl für die vorgemerkte Kachel aus (ohne Ziel: nichts). */
function runFor(contextTileId: Ref<string | null>, command: (tileId: string) => void): void {
  if (contextTileId.value !== null) {
    command(contextTileId.value);
  }
}

function assignSelectedPerson(staging: ReturnType<typeof usePhotoStagingStore>, tileId: string): void {
  if (staging.selectedPersonId !== null) {
    staging.assign(tileId, staging.selectedPersonId);
    staging.clearSelection();
  }
}

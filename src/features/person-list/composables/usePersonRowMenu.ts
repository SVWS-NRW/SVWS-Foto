import { computed, ref, type ComputedRef, type Ref } from 'vue';
import type { MenuItem } from 'primevue/menuitem';
import { usePhotoStagingStore } from '@/stores/photo-staging.store';
import { useSessionStore } from '@/stores/session.store';
import { usePersonListStore } from '@/stores/person-list.facade';
import {
  PersonRowMenuService,
  type PersonRowMenuAction,
  type PersonRowMenuEntry,
} from '../services/person-row-menu.service';

/** Was die Einträge zum gespeicherten Foto auslösen. */
export interface PersonRowMenuCallbacks {
  editStored(idPerson: number): void;
  downloadStored(idPerson: number): void;
  deleteStored(idPerson: number): void;
}

/** Kontextmenü der Personenzeilen. */
export interface PersonRowMenu {
  /** Zeile, für die das Menü zuletzt geöffnet wurde. */
  readonly contextRowId: Ref<number | null>;
  readonly items: ComputedRef<MenuItem[]>;
  /** Merkt die Zeile vor und markiert die Person. */
  prepare(idPerson: number): void;
}

const LABELS: Record<PersonRowMenuAction, { label: string; icon: string }> = {
  assign: { label: 'Aktuelles Foto zuweisen', icon: 'pi pi-link' },
  unassign: { label: 'Zuweisung aufheben', icon: 'pi pi-times' },
  editStored: { label: 'Gespeichertes Foto bearbeiten…', icon: 'pi pi-pencil' },
  downloadStored: { label: 'Gespeichertes Foto speichern unter…', icon: 'pi pi-download' },
  deleteStored: { label: 'Gespeichertes Foto löschen…', icon: 'pi pi-trash' },
};

const menu = new PersonRowMenuService();

/**
 * Baut das Kontextmenü einer Personenzeile; welche Einträge es gibt und wann
 * sie gesperrt sind, entscheidet der {@link PersonRowMenuService}.
 *
 * @param callbacks - Bearbeiten, Herunterladen und Löschen des gespeicherten Fotos
 */
export function usePersonRowMenu(callbacks: PersonRowMenuCallbacks): PersonRowMenu {
  const staging = usePhotoStagingStore();
  const session = useSessionStore();
  const contextRowId = ref<number | null>(null);

  const commands: Record<PersonRowMenuAction, (idPerson: number) => void> = {
    assign: (idPerson) => assignSelectedTile(staging, idPerson),
    unassign: (idPerson) => staging.unassignPerson(idPerson),
    editStored: (idPerson) => callbacks.editStored(idPerson),
    downloadStored: (idPerson) => callbacks.downloadStored(idPerson),
    deleteStored: (idPerson) => callbacks.deleteStored(idPerson),
  };
  return {
    contextRowId,
    items: computed(() => {
      const id = contextRowId.value;
      return menu
        .entries({
          contextRowId: id,
          selectedTileId: staging.selectedTileId,
          isAssigned: id !== null && staging.assignedPersonIds.has(id),
          // Fotostatus des aktiven Modus — die Weiche steckt in der Fassade.
          hasStoredFoto: id !== null && usePersonListStore().fotoStatus.has(id),
          canEditFotos: session.canEditFotos,
        })
        .map((entry) => toMenuItem(entry, contextRowId, commands));
    }),
    prepare: (idPerson): void => {
      staging.selectPerson(idPerson);
      contextRowId.value = idPerson;
    },
  };
}

/** Beschriftet einen Menüeintrag und bindet seinen Befehl an die vorgemerkte Zeile. */
function toMenuItem(
  entry: PersonRowMenuEntry,
  contextRowId: Ref<number | null>,
  commands: Record<PersonRowMenuAction, (idPerson: number) => void>
): MenuItem {
  if (entry.action === 'separator') {
    return { separator: true };
  }
  const command = commands[entry.action];
  return {
    ...LABELS[entry.action],
    disabled: entry.disabled,
    command: (): void => {
      if (contextRowId.value !== null) {
        command(contextRowId.value);
      }
    },
  };
}

/** Weist der Zeile die markierte Kachel zu und hebt danach die Auswahl auf. */
function assignSelectedTile(staging: ReturnType<typeof usePhotoStagingStore>, idPerson: number): void {
  if (staging.selectedTileId !== null) {
    staging.assign(staging.selectedTileId, idPerson);
    staging.clearSelection();
  }
}

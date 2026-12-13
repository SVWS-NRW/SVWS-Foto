import { onMounted, onUnmounted } from 'vue';
import { usePhotoStagingStore, WEBCAM_DRAG_TYPE } from '@/stores/photo-staging.store';
import { PersonDropService } from '../services/person-drop.service';

/** Die Ablage-Ereignisse der Personentabelle. */
export interface PersonRowDrop {
  /** Hebt beim Ziehen die Zeile unter dem Cursor hervor. */
  onDragOver(event: DragEvent): void;
  /** Löscht die Hervorhebung, sobald der Cursor die Tabelle verlässt. */
  onDragLeave(event: DragEvent): void;
  /** Nimmt eine gezogene Kachel oder ein Webcam-Standbild entgegen. */
  onDrop(event: DragEvent): void;
}

const DROP_TARGET_CLASS = 'is-drop-target';
const drops = new PersonDropService();

/**
 * Die ganze Zeile der Personentabelle ist Ablagefläche für Kacheln und
 * Webcam-Standbilder.
 *
 * Die Hervorhebung des Drop-Ziels läuft über direkte DOM-Manipulation der
 * `<tr>`, weil PrimeVue die Zeilen rendert. Beim Setzen werden zuerst **alle**
 * markierten Zeilen geleert (verlässlich, unabhängig von hängengebliebenen
 * Referenzen); zusätzlich räumen window-Listener für `drop`/`dragend` auf,
 * damit das Grün nach dem Zuordnen sicher verschwindet.
 */
export function usePersonRowDrop(): PersonRowDrop {
  const staging = usePhotoStagingStore();
  const clear = (): void => setDropTarget(null);
  onMounted(() => {
    window.addEventListener('dragend', clear);
    window.addEventListener('drop', clear);
  });
  onUnmounted(() => {
    window.removeEventListener('dragend', clear);
    window.removeEventListener('drop', clear);
  });

  return {
    onDragOver: (event): void => setDropTarget(rowFromEvent(event)),
    onDragLeave: (event): void => {
      const zone = event.currentTarget as HTMLElement;
      if (!(event.relatedTarget instanceof Node) || !zone.contains(event.relatedTarget)) {
        setDropTarget(null);
      }
    },
    onDrop: (event): void => {
      const line = rowFromEvent(event);
      setDropTarget(null);
      const drop = drops.interpret({
        idAttr: line?.querySelector('[data-person-id]')?.getAttribute('data-person-id'),
        webcam: event.dataTransfer?.getData(WEBCAM_DRAG_TYPE),
        tileId: event.dataTransfer?.getData('application/x-tile-id'),
      });
      if (drop.kind === 'webcam') {
        // Der Webcam-Bereich hält die Aufnahme und speichert selbst.
        staging.requestWebcamAssign(drop.idPerson);
      } else if (drop.kind === 'tile') {
        // Bewusst KEINE Auswahl setzen: die Zeile soll nach dem Drop nicht
        // markiert bleiben. Das ↔-Symbol erscheint als Bestätigung.
        staging.assign(drop.tileId, drop.idPerson);
      }
    },
  };
}

function setDropTarget(line: HTMLElement | null): void {
  document
    .querySelectorAll(`tr.${DROP_TARGET_CLASS}`)
    .forEach((el) => el.classList.remove(DROP_TARGET_CLASS));
  line?.classList.add(DROP_TARGET_CLASS);
}

/** Die `<tr>` unter dem Ereigniszielelement, sofern es eine Personenzeile ist. */
function rowFromEvent(event: DragEvent): HTMLElement | null {
  const line = (event.target as HTMLElement | null)?.closest('tr');
  return line?.querySelector('[data-person-id]') ? line : null;
}

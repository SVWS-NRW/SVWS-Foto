import type { App } from 'vue';
import PrimeVue from 'primevue/config';
import { definePreset } from '@primevue/themes';
import Aura from '@primevue/themes/aura';
import Tooltip from 'primevue/tooltip';
import ConfirmationService from 'primevue/confirmationservice';
import ToastService from 'primevue/toastservice';
import { PRIMEVUE_LOCALE_DE } from './primevue-locale-de';

/**
 * Preset der SVWS-Apps (ADR 0017): PrimeVue **Aura** mit seiner Standard-Primärfarbe
 * Emerald. Die Farben der App selbst stehen als eigene CSS-Variablen in
 * `styles/theme.css`; dort werden auch `--p-primary-color` und `--p-primary-hover-color`
 * fest auf die Emerald-Werte der ADR gesetzt.
 *
 * Abweichend vom Web-Standard von Aura bleibt SVWS Foto ein dichtes Desktop-Werkzeug:
 * kleinere Eckenradien und kompaktere Formularfelder (ADR 0017 von SVWS Foto).
 */
const SvwsAuraDesktop = definePreset(Aura, {
  semantic: {
    /* Kleinere Radien: Fenster und Felder wirken wie native Steuerelemente. */
    borderRadius: {
      none: '0',
      xs: '2px',
      sm: '3px',
      md: '4px',
      lg: '5px',
      xl: '7px',
    },

    /*
     * Kompakte Formularfelder. `paddingY` bestimmt die Höhe von Eingabefeldern und
     * Schaltflächen (Button erbt `form.field.padding.y`). Der SelectButton erbt das
     * nicht — sein Padding steht unten unter `components.togglebutton`.
     */
    formField: {
      borderRadius: '4px',
      paddingX: '0.6rem',
      paddingY: '0.35rem',
    },

    /* Dezenter, präziser Fokusrahmen statt breitem Web-Glow. */
    focusRing: {
      width: '1px',
      style: 'solid',
      offset: '2px',
    },

    /*
     * Dunkle Flächen Emerald-getönt statt Aura-Zink, damit PrimeVue-Komponenten zu den
     * Flächen der ADR passen: 900 = `--surface`, 700 = `--app-border`, 950 nahe `--bg-a`.
     */
    colorScheme: {
      /*
       * Primärfarbe wie in ADR 0017: Emerald-600/700 hell, Emerald-400/300 dunkel. Aura
       * nimmt sonst Emerald-500 bzw. -400 — und seine eigenen :root-Variablen schlagen
       * eine gleichrangige CSS-Regel in theme.css.
       */
      light: {
        primary: {
          color: '{primary.600}',
          hoverColor: '{primary.700}',
          activeColor: '{primary.800}',
        },
      },
      dark: {
        primary: {
          color: '{primary.400}',
          hoverColor: '{primary.300}',
          activeColor: '{primary.200}',
        },
        surface: {
          0: '#ffffff',
          50: '#f2f5f4',
          100: '#e5ebe9',
          200: '#cbd6d3',
          300: '#a6b8b3',
          400: '#7d968f',
          500: '#58756d',
          600: '#3d5a52',
          700: '#2a4040',
          800: '#1f3a33',
          900: '#142b25',
          950: '#091c19',
        },
      },
    },
  },
  components: {
    /*
     * Der Aura-ToggleButton hat einen Rahmen (`root.padding`) und darin eine Fläche
     * (`content.padding`). Beide zusammen ergeben vertikal 0.35rem — dieselbe Höhe wie
     * Schaltflächen und Formularfelder.
     */
    togglebutton: {
      root: {
        padding: '0.1rem',
      },
      content: {
        padding: '0.25rem 0.6rem',
      },
    },
  },
});

/** Registriert PrimeVue inkl. Theme und der genutzten Dienste/Direktiven. */
export function installPrimeVue(app: App): void {
  app.use(PrimeVue, {
    theme: {
      preset: SvwsAuraDesktop,
      options: {
        /*
         * Klassenbasierter Dunkelmodus wie in allen SVWS-Apps: Die Dark-Tokens greifen,
         * sobald `.dark` am <html> hängt. Gesetzt wird die Klasse von useTheme()
         * (shared/composables/useTheme.ts) und — vor dem ersten Anstrich — vom
         * Inline-Skript in index.html.
         */
        darkModeSelector: '.dark',
      },
    },
    locale: PRIMEVUE_LOCALE_DE,
  });
  app.use(ConfirmationService);
  app.use(ToastService);
  app.directive('tooltip', Tooltip);
}

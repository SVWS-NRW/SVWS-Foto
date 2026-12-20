import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { nextTick, reactive } from 'vue';
import { useSchemaOptions, MANUAL_OPTION } from './useSchemaOptions';
import type { SchemaListService } from '../services/schema-list.service';

function setup(names: string[], schema = '') {
  const form = reactive({ baseUrl: 'https://svws.test', trust: false, schema });
  const service = { fetchNames: vi.fn(async () => names) } as unknown as SchemaListService;
  const result = useSchemaOptions(
    () => form.baseUrl,
    () => form.trust,
    () => form.schema,
    (value) => {
      form.schema = value;
    },
    service
  );
  return { form, result, service };
}

async function laden(): Promise<void> {
  await vi.advanceTimersByTimeAsync(700);
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useSchemaOptions', () => {
  it('zeigt ohne Liste nur das Textfeld', async () => {
    const { result } = setup([]);
    await laden();

    expect(result.options.value).toEqual([]);
    expect(result.showTextInput.value).toBe(true);
  });

  it('wählt ein vorhandenes Schema vor und blendet das Textfeld aus', async () => {
    const { result } = setup(['gym', 'real'], 'real');
    await laden();

    expect(result.selectValue.value).toBe('real');
    expect(result.showTextInput.value).toBe(false);
  });

  it('wechselt bei unbekanntem Schema auf manuell, ohne den Wert zu leeren', async () => {
    const { form, result } = setup(['gym'], 'mein');
    await laden();

    expect(result.selectValue.value).toBe(MANUAL_OPTION);
    expect(result.showTextInput.value).toBe(true);
    expect(form.schema).toBe('mein');
  });

  it('leert das Schema bei „Andere …“ und übernimmt eine Auswahl', async () => {
    const { form, result } = setup(['gym'], 'gym');
    await laden();

    result.select(MANUAL_OPTION);
    expect(form.schema).toBe('');
    expect(result.showTextInput.value).toBe(true);

    result.select('gym');
    expect(form.schema).toBe('gym');
    expect(result.showTextInput.value).toBe(false);
  });

  it('entprellt Änderungen der Adresse und setzt die Liste zurück', async () => {
    const { form, result, service } = setup(['gym']);
    await laden();
    expect(service.fetchNames).toHaveBeenCalledTimes(1);

    form.baseUrl = 'https://anders.test';
    await nextTick();
    expect(result.options.value).toEqual([]);
    await vi.advanceTimersByTimeAsync(300);
    expect(service.fetchNames).toHaveBeenCalledTimes(1);
    await laden();
    expect(service.fetchNames).toHaveBeenCalledTimes(2);
  });
});

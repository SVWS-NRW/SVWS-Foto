import { describe, it, expect } from 'vitest';
import { nextTick, ref } from 'vue';
import { useLoginForm } from './useLoginForm';
import type { LoginCredentials } from '@/shared/types/login.types';

const gemerkt: LoginCredentials = {
  baseUrl: 'https://svws.test',
  schema: 'gymabc',
  username: 'lehrer',
  password: 'geheim',
  trustSelfSigned: false,
};

function setup(initial: LoginCredentials = gemerkt) {
  const source = ref(initial);
  return { source, form: useLoginForm(() => source.value) };
}

describe('useLoginForm', () => {
  it('übernimmt die Vorbelegung samt gemerktem Kennwort', () => {
    const { form } = setup();

    expect(form.fields.password).toBe('geheim');
  });

  it.each([
    ['baseUrl', 'https://fremd.test'],
    ['schema', 'andere'],
    ['username', 'admin'],
  ] as const)('leert das gemerkte Kennwort, sobald sich %s ändert', async (feld, wert) => {
    const { form } = setup();

    form.fields[feld] = wert;
    await nextTick();

    expect(form.fields.password).toBe('');
  });

  it('lässt ein selbst eingegebenes Kennwort stehen', async () => {
    const { form } = setup({ ...gemerkt, password: '' });
    form.fields.password = 'neu';

    form.fields.baseUrl = 'https://fremd.test';
    await nextTick();

    expect(form.fields.password).toBe('neu');
  });

  it('übernimmt eine später geladene Vorbelegung', async () => {
    const { source, form } = setup({ ...gemerkt, password: '' });

    source.value = { ...gemerkt };
    await nextTick();

    expect(form.fields.password).toBe('geheim');
  });

  it('warnt bei http:// zu einem fremden Rechner', async () => {
    const { form } = setup();

    form.fields.baseUrl = 'http://svws.schule.local';
    await nextTick();

    expect(form.isUnencrypted.value).toBe(true);
  });

  it('ergänzt ein fehlendes https://', () => {
    const { form } = setup();
    form.fields.baseUrl = 'svws.test';

    form.ensureScheme();

    expect(form.fields.baseUrl).toBe('https://svws.test');
  });
});

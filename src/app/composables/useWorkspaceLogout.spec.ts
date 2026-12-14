import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useWorkspaceLogout } from './useWorkspaceLogout';

const calls: string[] = [];
const logout = vi.fn(() => calls.push('logout'));
const reset = vi.fn(() => calls.push('reset'));

vi.mock('@/features/auth/composables/useAuth', () => ({
  useAuth: (): { logout: typeof logout } => ({ logout }),
}));
vi.mock('@/features/consent/composables/useConsentStatus', () => ({
  useConsentStatus: (): { reset: typeof reset } => ({ reset }),
}));

describe('useWorkspaceLogout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    calls.length = 0;
  });

  it('meldet ab und verwirft den Einwilligungs-Zwischenspeicher', () => {
    useWorkspaceLogout()();

    expect(calls).toEqual(['logout', 'reset']);
  });
});

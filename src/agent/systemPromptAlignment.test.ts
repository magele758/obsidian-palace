import { describe, expect, it } from 'vitest';
import { createPalaceToolRegistry } from './palaceTools';
import { AGENT_SYSTEM_PROMPT } from './systemPrompt';
import { fakeVaultApp } from './testSupport';

function uniqueSorted(names: string[]): string[] {
  return [...new Set(names)].sort();
}

describe('agent system prompt alignment', () => {
  it('mentions exactly the tools registered with a sandbox and no vault QA', () => {
    expect(AGENT_SYSTEM_PROMPT).not.toContain('search_vault_qa');
    expect(AGENT_SYSTEM_PROMPT).toMatch(/Prefer `search_vault`/);

    const backtickNames = uniqueSorted(
      [...AGENT_SYSTEM_PROMPT.matchAll(/`([a-z][a-z0-9_]*)`/g)].map((match) => match[1])
    );

    const registeredNames = uniqueSorted(
      createPalaceToolRegistry({
        app: fakeVaultApp(),
        sandboxProvider: {
          name: 'stub',
          init: async () => undefined,
          execute: async () => ({ stdout: '', stderr: '', exitCode: 0 }),
          destroy: async () => undefined,
        },
      })
        .getAll()
        .map((tool) => tool.name)
    );

    expect(backtickNames).toEqual(registeredNames);
    expect(registeredNames).toContain('execute_code');
    expect(registeredNames).not.toContain('search_vault_qa');
    expect(registeredNames).not.toContain('get_vault_status');
  });
});

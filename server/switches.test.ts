import { describe, expect, it } from 'vitest';
import { switchedOn } from './app';

describe('on/off environment variables', () => {
  it('reads 1, true, yes and on as on, whatever the case or spacing', () => {
    for (const v of ['1', 'true', 'TRUE', ' yes ', 'On']) expect(switchedOn(v)).toBe(true);
  });
  it('reads anything else, or nothing, as off', () => {
    for (const v of [undefined, '', '0', 'false', 'no', 'off', 'enabled']) expect(switchedOn(v)).toBe(false);
  });
});

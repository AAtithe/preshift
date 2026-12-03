// The same code under the Edify brand (BRAND=edify): emails, role names and the firm's label
// read Edify Rota and WS Payroll, and never name Preshift or Williams, Stanley & Co.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const OTHER = /Preshift|Williams|Stanley|preshift\.co\.uk/;

describe('Edify brand', () => {
  beforeEach(() => {
    vi.stubEnv('BRAND', 'edify');
    vi.resetModules();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('signs emails as Edify Rota, run by WS Payroll', async () => {
    const mail = await import('./mail');
    const emails = [
      mail.resetEmail('a@example.com', 'https://rota.example.com/reset', 30),
      mail.inviteEmail('a@example.com', 'Ana', 'Olivia', 'General manager', 'https://rota.example.com/i', 7),
      mail.staffInviteEmail('a@example.com', 'Ana', 'Olivia', 'Soho', 'https://rota.example.com/s', 7),
      mail.signupEmail('a@example.com', 'Ana', 'The Crown', 'https://rota.example.com/c', 24),
    ];
    for (const m of emails) {
      expect(`${m.subject}\n${m.text}\n${m.html}`).not.toMatch(OTHER);
      expect(m.text).toContain('Edify Rota, run by WS Payroll and TeamPay.');
    }
    expect(emails[0].subject).toBe('Reset your Edify Rota password');
  });

  it('names the firm-side roles and audience after WS Payroll', async () => {
    const access = await import('../src/engine/access');
    expect(access.AUDIENCE_LABEL.ws).toBe('WS Payroll');
    const firm = access.ROLES.filter((r) => r.audience === 'ws');
    expect(firm.length).toBeGreaterThan(0);
    for (const r of firm) {
      expect(`${r.name} ${r.about}`).not.toMatch(OTHER);
      expect(`${r.name} ${r.about}`).not.toMatch(/WS Payroll payroll/);
    }
    expect(firm.map((r) => r.name)).toContain('WS Payroll client partner');
    expect(firm.map((r) => r.name)).toContain('WS Payroll bureau');
  });

  it('keeps Preshift Rota as the default brand', async () => {
    vi.unstubAllEnvs();
    vi.stubEnv('BRAND', '');
    vi.resetModules();
    const mail = await import('./mail');
    expect(mail.resetEmail('a@example.com', 'x', 30).subject).toBe('Reset your Preshift Rota password');
  });
});

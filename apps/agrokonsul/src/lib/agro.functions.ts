import { z } from 'zod';
import { publicFn, ZiteError } from 'zitejs/start';
import { loadForSession, login, resolveSession, saveDomainFor } from './access.server';
import { endSession, readSession } from './auth.server';

export const getPortalData = publicFn({
  method: 'GET',
  description: 'Loads the portal data the visitor may see from the Google Sheets database',
}).handler(async () => {
  const session = await resolveSession(await readSession());
  const data = await loadForSession(session);
  // Sheet rows are free-form, so they travel as JSON text.
  return { json: JSON.stringify({ session, data }) };
});

export const loginPortal = publicFn({
  method: 'POST',
  description: 'Signs an admin or client in with the email/username and password stored in the spreadsheet',
})
  .validator(z.object({ mode: z.enum(['admin', 'client']), identifier: z.string().min(1), password: z.string().min(1) }))
  .handler(async ({ data }) => {
    const ok = await login(data.mode, data.identifier, data.password);
    if (!ok) throw new ZiteError('UNAUTHORIZED', 'Email/username atau password salah, atau akun tidak aktif.');
    return { ok: true };
  });

export const logoutPortal = publicFn({
  method: 'POST',
  description: 'Signs the current admin or client out',
}).handler(async () => {
  endSession();
  return { ok: true };
});

export const saveDomain = publicFn({
  method: 'POST',
  description: 'Saves one data type from the back office to its Google Sheets spreadsheet, if the admin has access',
})
  .validator(z.object({ domain: z.string(), json: z.string() }))
  .handler(async ({ data }) => {
    const session = await resolveSession(await readSession());
    if (session.kind !== 'admin') throw new ZiteError('FORBIDDEN', 'Hanya admin yang dapat menyimpan data.');
    await saveDomainFor(session, data.domain, JSON.parse(data.json));
    return { ok: true };
  });

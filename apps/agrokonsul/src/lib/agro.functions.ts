import { z } from 'zod';
import { publicFn, signedInFn, ZiteError } from 'zitejs/start';
import { loadForSession, resolveSession, saveDomainFor } from './access.server';

export const getPortalData = publicFn({
  method: 'GET',
  description: 'Loads the portal data the visitor may see from the Google Sheets database',
}).handler(async ({ context }) => {
  const session = await resolveSession(context.user?.email ?? null);
  const data = await loadForSession(session);
  // Sheet rows are free-form, so they travel as JSON text.
  return { json: JSON.stringify({ session, data }) };
});

export const saveDomain = signedInFn({
  method: 'POST',
  description: 'Saves one data type from the back office to its Google Sheets spreadsheet, if the admin has access',
})
  .validator(
    z.object({
      domain: z.string(),
      json: z.string(),
    }),
  )
  .handler(async ({ data, context }) => {
    const session = await resolveSession(context.user.email);
    if (session.kind !== 'admin') throw new ZiteError('FORBIDDEN', 'Hanya admin yang dapat menyimpan data.');
    await saveDomainFor(session, data.domain, JSON.parse(data.json));
    return { ok: true };
  });

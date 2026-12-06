import { Hono } from 'hono';
import { templatesService } from './templates.service';
import { requireAuth, type AuthContext } from '../../middleware/require-auth';
import { validateBody } from '../../middleware/validate';
import { createTemplateSchema, updateTemplateSchema } from '@hisab/shared';

export const templatesRoutes = new Hono<AuthContext>();

templatesRoutes.use('*', requireAuth);

const notFound = (c: any) =>
  c.json({ error: { code: 'TEMPLATE_NOT_FOUND', message: 'টেমপ্লেটটি খুঁজে পাওয়া যায়নি' } }, 404);

// GET /api/templates - The user's quick-add templates
templatesRoutes.get('/', async (c) => {
  const user = c.get('user');
  return c.json({ data: await templatesService.list(user.id) });
});

// POST /api/templates - Save a template
templatesRoutes.post('/', validateBody(createTemplateSchema), async (c) => {
  const user = c.get('user');
  const body = c.get('validatedBody' as any);
  return c.json({ data: await templatesService.create(user.id, body) }, 201);
});

// PATCH /api/templates/:id - Rename or change the amount
templatesRoutes.patch('/:id', validateBody(updateTemplateSchema), async (c) => {
  const user = c.get('user');
  const body = c.get('validatedBody' as any);
  const updated = await templatesService.update(user.id, c.req.param('id'), body);
  return updated ? c.json({ data: updated }) : notFound(c);
});

// DELETE /api/templates/:id
templatesRoutes.delete('/:id', async (c) => {
  const user = c.get('user');
  const deleted = await templatesService.remove(user.id, c.req.param('id'));
  return deleted ? c.json({ data: { id: c.req.param('id') } }) : notFound(c);
});

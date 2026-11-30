import cors from 'cors';
import express from 'express';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import type { Application, StoredDocument } from './types.js';
type IncomingDocument = { name?: unknown; contentType?: unknown; data?: unknown };

const app = express();
const port = Number(process.env.PORT ?? 3000);
const apiDirectory = path.dirname(fileURLToPath(import.meta.url));
const dataDirectory = path.resolve(apiDirectory, '../data');
const uploadsDirectory = path.join(dataDirectory, 'uploads');
const databasePath = path.join(dataDirectory, 'applications.json');
const allowedTypes: Record<string, { extension: string; signature: (data: Buffer) => boolean }> = {
  'application/pdf': { extension: '.pdf', signature: (data) => data.subarray(0, 5).toString() === '%PDF-' },
  'image/jpeg': { extension: '.jpg', signature: (data) => data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff },
  'image/png': { extension: '.png', signature: (data) => data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
};
const maxFileSize = 5 * 1024 * 1024;

app.use(cors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173' }));
app.use(express.json({ limit: '15mb' }));

async function readApplications(): Promise<Application[]> {
  await mkdir(uploadsDirectory, { recursive: true });
  try {
    return JSON.parse(await readFile(databasePath, 'utf8')) as Application[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    if (error instanceof SyntaxError) throw new Error('The saved application data is invalid JSON. Preserve the data file and check it before continuing.');
    throw error;
  }
}

async function saveApplications(applications: Application[]) {
  await mkdir(dataDirectory, { recursive: true });
  const temporaryPath = `${databasePath}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(applications, null, 2), 'utf8');
  await rename(temporaryPath, databasePath);
}

function publicApplication(application: Application) {
  const { documents, ...fields } = application;
  return { ...fields, documents: documents.map(({ id, name, contentType, size }) => ({ id, name, contentType, size })) };
}

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', service: 'hcl-hackathon-api' });
});

app.get('/api/applications', async (_request, response, next) => {
  try {
    const applications = await readApplications();
    response.json(applications.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(publicApplication));
  } catch (error) { next(error); }
});

app.post('/api/applications', async (request, response, next) => {
  try {
    const body = request.body as Record<string, unknown>;
    const requiredFields = ['name', 'email', 'phone', 'address', 'accountType'];
    const missing = requiredFields.filter((field) => typeof body[field] !== 'string' || !(body[field] as string).trim());
    if (missing.length) {
      response.status(400).json({ error: `Complete the required fields: ${missing.join(', ')}.` });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email as string)) {
      response.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }
    if (typeof body.notes !== 'undefined' && typeof body.notes !== 'string') {
      response.status(400).json({ error: 'Notes must be text.' });
      return;
    }
    const incoming = body.documents;
    if (!Array.isArray(incoming) || incoming.length !== 2) {
      response.status(400).json({ error: 'Upload an identity document and proof of address.' });
      return;
    }

    await mkdir(uploadsDirectory, { recursive: true });
    const documents: StoredDocument[] = [];
    for (const candidate of incoming as IncomingDocument[]) {
      if (typeof candidate.name !== 'string' || !candidate.name.trim() || candidate.name.length > 200 || typeof candidate.contentType !== 'string' || typeof candidate.data !== 'string') {
        response.status(400).json({ error: 'A document is missing valid file details.' });
        return;
      }
      const typeInfo = allowedTypes[candidate.contentType];
      if (!typeInfo) {
        response.status(400).json({ error: 'Documents must be PDF, JPG, or PNG files.' });
        return;
      }
      const buffer = Buffer.from(candidate.data, 'base64');
      if (!buffer.length || buffer.length > maxFileSize || buffer.toString('base64').replace(/=+$/, '') !== candidate.data.replace(/=+$/, '')) {
        response.status(400).json({ error: 'Each document must be a valid file no larger than 5 MB.' });
        return;
      }
      if (!typeInfo.signature(buffer)) {
        response.status(400).json({ error: `The contents of ${candidate.name} do not match its file type.` });
        return;
      }
      const id = randomUUID();
      const storageName = `${id}${typeInfo.extension}`;
      await writeFile(path.join(uploadsDirectory, storageName), buffer, { flag: 'wx' });
      documents.push({ id, name: path.basename(candidate.name), contentType: candidate.contentType, size: buffer.length, storageName });
    }

    const applications = await readApplications();
    const application: Application = {
      id: randomUUID(), reference: `APP-${new Date().getFullYear()}-${randomUUID().slice(0, 6).toUpperCase()}`,
      name: (body.name as string).trim(), email: (body.email as string).trim(), phone: (body.phone as string).trim(),
      address: (body.address as string).trim(), accountType: (body.accountType as string).trim(),
      notes: typeof body.notes === 'string' ? body.notes.trim() : '', documents, status: 'pending_review', createdAt: new Date().toISOString(),
    };
    applications.push(application);
    await saveApplications(applications);
    response.status(201).json(publicApplication(application));
  } catch (error) { next(error); }
});

app.get('/api/applications/:applicationId/documents/:documentId', async (request, response, next) => {
  try {
    const applications = await readApplications();
    const application = applications.find((item) => item.id === request.params.applicationId);
    const document = application?.documents.find((item) => item.id === request.params.documentId);
    if (!document) {
      response.status(404).json({ error: 'Document not found.' });
      return;
    }
    response.download(path.join(uploadsDirectory, document.storageName), document.name);
  } catch (error) { next(error); }
});

app.patch('/api/applications/:applicationId/approve', async (request, response, next) => {
  try {
    const applications = await readApplications();
    const application = applications.find((item) => item.id === request.params.applicationId);
    if (!application) {
      response.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (application.status !== 'pending_review') {
      response.status(409).json({ error: 'This application has already moved to the next stage.' });
      return;
    }
    application.status = 'next_stage';
    application.reviewedAt = new Date().toISOString();
    await saveApplications(applications);
    response.json(publicApplication(application));
  } catch (error) { next(error); }
});

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  console.error('Request failed:', error);
  if (response.headersSent) return;
  const requestError = error as { status?: number; type?: string };
  const status = requestError.status && requestError.status >= 400 && requestError.status < 600 ? requestError.status : 500;
  const message = requestError.type === 'entity.parse.failed'
    ? 'Request body must contain valid JSON.'
    : requestError.type === 'entity.too.large'
      ? 'The request is too large. Each uploaded file must be 5 MB or smaller.'
      : 'The request could not be completed. Please try again.';
  response.status(status).json({ error: message });
});

app.listen(port, () => {
  console.log(`HCL HACKATHON API listening on http://localhost:${port}`);
});

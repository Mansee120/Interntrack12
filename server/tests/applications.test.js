import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';

let mongo;
let agent;
let otherAgent;

before(async () => {
  process.env.JWT_SECRET = 'test-secret';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await mongoose.connection.db.dropDatabase();
  agent = request.agent(app);
  otherAgent = request.agent(app);
  await agent
    .post('/api/auth/register')
    .send({ name: 'Mansi Patil', email: 'mansi@example.com', password: 'password123' });
  await otherAgent
    .post('/api/auth/register')
    .send({ name: 'Other User', email: 'other@example.com', password: 'password123' });
});

const sampleApplication = {
  company: 'Frigga Cloud',
  role: 'Software Developer Intern',
  location: 'Remote',
  status: 'Applied',
  appliedDate: '2026-12-01',
  notes: 'Referred by a friend.',
};

test('requires authentication for all application routes', async () => {
  const res = await request(app).get('/api/applications');
  assert.equal(res.status, 401);
  assert.match(res.body.error.message, /authentication required/i);
});

test('creates an application with defaults and returns it', async () => {
  const res = await agent.post('/api/applications').send({ company: 'Acme', role: 'Developer' });

  assert.equal(res.status, 201);
  assert.equal(res.body.application.company, 'Acme');
  assert.equal(res.body.application.status, 'Applied');
  assert.ok(res.body.application.id);
  assert.equal(res.body.application._id, undefined);
});

test('rejects an invalid application payload', async () => {
  const res = await agent
    .post('/api/applications')
    .send({ company: '', status: 'NotAStatus', jobUrl: 'not-a-url' });

  assert.equal(res.status, 400);
  const paths = res.body.error.details.map((d) => d.path);
  assert.ok(paths.includes('company'));
  assert.ok(paths.includes('role'));
  assert.ok(paths.includes('status'));
  assert.ok(paths.includes('jobUrl'));
});

test('lists only the current user applications', async () => {
  await agent.post('/api/applications').send(sampleApplication);
  await otherAgent.post('/api/applications').send({ company: 'Other Co', role: 'Engineer' });

  const res = await agent.get('/api/applications');
  assert.equal(res.status, 200);
  assert.equal(res.body.applications.length, 1);
  assert.equal(res.body.applications[0].company, 'Frigga Cloud');
});

test('filters by status and searches company or role', async () => {
  await agent.post('/api/applications').send(sampleApplication);
  await agent.post('/api/applications').send({ company: 'Acme', role: 'Backend Intern', status: 'Interview' });
  await agent.post('/api/applications').send({ company: 'Globex', role: 'Frontend Intern', status: 'Rejected' });

  const byStatus = await agent.get('/api/applications?status=Interview');
  assert.equal(byStatus.body.applications.length, 1);
  assert.equal(byStatus.body.applications[0].company, 'Acme');

  const bySearch = await agent.get('/api/applications?search=frontend');
  assert.equal(bySearch.body.applications.length, 1);
  assert.equal(bySearch.body.applications[0].company, 'Globex');

  const byCompany = await agent.get('/api/applications?search=frigga');
  assert.equal(byCompany.body.applications.length, 1);
  assert.equal(byCompany.body.applications[0].role, 'Software Developer Intern');
});

test('updates and deletes an application', async () => {
  const created = await agent.post('/api/applications').send(sampleApplication);
  const id = created.body.application.id;

  const updated = await agent.patch(`/api/applications/${id}`).send({ status: 'Interview' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.application.status, 'Interview');

  const deleted = await agent.delete(`/api/applications/${id}`);
  assert.equal(deleted.status, 204);

  const missing = await agent.get(`/api/applications/${id}`);
  assert.equal(missing.status, 404);
});

test('prevents one user from reading, updating or deleting another user application', async () => {
  const created = await agent.post('/api/applications').send(sampleApplication);
  const id = created.body.application.id;

  assert.equal((await otherAgent.get(`/api/applications/${id}`)).status, 404);
  assert.equal((await otherAgent.patch(`/api/applications/${id}`).send({ status: 'Offer' })).status, 404);
  assert.equal((await otherAgent.delete(`/api/applications/${id}`)).status, 404);
});

test('returns 404 for malformed ids', async () => {
  const res = await agent.get('/api/applications/not-an-id');
  assert.equal(res.status, 404);
});

test('aggregates stats per status', async () => {
  await agent.post('/api/applications').send({ company: 'A', role: 'R', status: 'Applied' });
  await agent.post('/api/applications').send({ company: 'B', role: 'R', status: 'Applied' });
  await agent.post('/api/applications').send({ company: 'C', role: 'R', status: 'Interview' });
  await agent.post('/api/applications').send({ company: 'D', role: 'R', status: 'Offer' });

  const res = await agent.get('/api/applications/stats');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.stats, {
    total: 4,
    Applied: 2,
    Interview: 1,
    Offer: 1,
    Rejected: 0,
    Withdrawn: 0,
  });
});

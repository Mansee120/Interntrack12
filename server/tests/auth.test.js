import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';

let mongo;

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
});

const validUser = {
  name: 'Mansi Patil',
  email: 'mansi@example.com',
  password: 'password123',
};

test('registers a user, sets an httpOnly session cookie and returns the profile', async () => {
  const res = await request(app).post('/api/auth/register').send(validUser);

  assert.equal(res.status, 201);
  assert.equal(res.body.user.email, validUser.email);
  assert.equal(res.body.user.name, validUser.name);
  assert.equal(res.body.user.passwordHash, undefined);
  assert.ok(res.headers['set-cookie'][0].includes('token='));
  assert.ok(res.headers['set-cookie'][0].includes('HttpOnly'));
});

test('rejects duplicate emails with 409', async () => {
  await request(app).post('/api/auth/register').send(validUser);
  const res = await request(app).post('/api/auth/register').send(validUser);

  assert.equal(res.status, 409);
  assert.match(res.body.error.message, /already exists/i);
});

test('rejects an invalid registration payload with field details', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'A', email: 'not-an-email', password: 'short' });

  assert.equal(res.status, 400);
  assert.equal(res.body.error.message, 'Validation failed');
  const paths = res.body.error.details.map((d) => d.path);
  assert.ok(paths.includes('name'));
  assert.ok(paths.includes('email'));
  assert.ok(paths.includes('password'));
});

test('logs in with valid credentials and rejects a wrong password', async () => {
  await request(app).post('/api/auth/register').send(validUser);

  const bad = await request(app)
    .post('/api/auth/login')
    .send({ email: validUser.email, password: 'wrong-password' });
  assert.equal(bad.status, 401);

  const ok = await request(app)
    .post('/api/auth/login')
    .send({ email: validUser.email, password: validUser.password });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.user.email, validUser.email);
});

test('GET /me requires authentication and returns the current user when signed in', async () => {
  const anonymous = await request(app).get('/api/auth/me');
  assert.equal(anonymous.status, 401);

  const agent = request.agent(app);
  await agent.post('/api/auth/register').send(validUser);

  const res = await agent.get('/api/auth/me');
  assert.equal(res.status, 200);
  assert.equal(res.body.user.email, validUser.email);
});

test('logout clears the session cookie', async () => {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send(validUser);
  await agent.post('/api/auth/logout');

  const res = await agent.get('/api/auth/me');
  assert.equal(res.status, 401);
});

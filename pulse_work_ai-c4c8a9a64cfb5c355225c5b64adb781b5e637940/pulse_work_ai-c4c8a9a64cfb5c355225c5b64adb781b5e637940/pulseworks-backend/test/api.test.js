import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import app from "../src/app.js";
import {
  clearAuthCookie,
  createAuthToken,
  hashPassword,
  setAuthCookie,
  verifyAuthToken,
  verifyPassword,
} from "../src/auth.js";
import { createOriginValidator } from "../src/cors.js";
import { requireRole } from "../src/middleware/auth.js";
import {
  createActivitySchema,
  createTaskSchema,
  createUserSchema,
  loginSchema,
  registerSchema,
  sendMessageSchema,
} from "../src/validation.js";

process.env.JWT_SECRET = "unit-test-auth-secret-that-is-long-enough";

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("health endpoint includes Helmet security headers", async () => {
  const [response, loopbackResponse] = await Promise.all([
    fetch(`${baseUrl}/api/health`, {
      headers: { Origin: "http://localhost:5173" },
    }),
    fetch(`${baseUrl}/api/health`, {
      headers: { Origin: "http://127.0.0.1:5173" },
    }),
  ]);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-security-policy") !== null, true);
  assert.equal(response.headers.get("access-control-allow-origin"), "http://localhost:5173");
  assert.deepEqual(await response.json(), { status: "ok" });
  assert.equal(loopbackResponse.status, 200);
  assert.equal(loopbackResponse.headers.get("access-control-allow-origin"), "http://127.0.0.1:5173");
});

test("CORS allows credentialed auth requests from local Vite ports", async () => {
  for (const path of ["/api/auth/login", "/api/auth/register"]) {
    const origin = "http://localhost:5174";
    const preflight = await fetch(`${baseUrl}${path}`, {
      method: "OPTIONS",
      headers: {
        Origin: origin,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
      },
    });

    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
    assert.equal(preflight.headers.get("access-control-allow-credentials"), "true");

    const response = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(response.status, 400);
    assert.equal(response.headers.get("access-control-allow-origin"), origin);
    assert.equal(response.headers.get("access-control-allow-credentials"), "true");
  }
});

test("CORS rejects origins outside the configured allowlist", async () => {
  const response = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: "https://untrusted.example" },
  });

  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: "Origin not allowed" });
});

test("production CORS accepts only explicitly configured origins", () => {
  const originalNodeEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "production";
    const isOriginAllowed = createOriginValidator("https://pulseworks.vercel.app");

    assert.equal(isOriginAllowed("https://pulseworks.vercel.app"), true);
    assert.equal(isOriginAllowed("https://preview-pulseworks.vercel.app"), false);
    assert.equal(isOriginAllowed("http://localhost:5174"), false);
  } finally {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }
});

test("CRUD input schemas sanitize text and reject mass-assignment fields", () => {
  const user = createUserSchema.parse({
    name: "<b>Olivia Rhye</b>",
    email: "OLIVIA@example.com",
  });
  assert.equal(user.name, "Olivia Rhye");
  assert.equal(user.email, "olivia@example.com");
  assert.throws(() => createUserSchema.parse({
    name: "Olivia Rhye",
    email: "olivia@example.com",
    isAdmin: true,
  }), { name: "ZodError" });

  const task = createTaskSchema.parse({
    title: "  Ship the dashboard  ",
    project: "Product design",
    assignee: "507f1f77bcf86cd799439011",
    priority: "High",
    dueDate: "2026-12-01",
  });
  assert.equal(task.title, "Ship the dashboard");
  assert.throws(() => createTaskSchema.parse({
    ...task,
    dueDate: "2026-02-31",
  }), { name: "ZodError" });
});

test("registration creates only member-role inputs and validates passwords", () => {
  const registration = registerSchema.parse({
    name: "  Olivia Rhye ",
    email: "OLIVIA@example.com",
    password: "correct-horse",
  });
  assert.equal(registration.name, "Olivia Rhye");
  assert.equal(registration.email, "olivia@example.com");
  assert.throws(() => registerSchema.parse({
    name: "Olivia Rhye",
    email: "olivia@example.com",
    password: "correct-horse",
    role: "admin",
  }), { name: "ZodError" });
  assert.throws(() => loginSchema.parse({
    email: "olivia@example.com",
    password: "short",
  }), { name: "ZodError" });
});

test("realtime chat and activity inputs are sanitized and constrained", () => {
  const message = sendMessageSchema.parse({
    receiverId: "507f1f77bcf86cd799439011",
    content: "  <b>Hello team</b>  ",
  });
  assert.equal(message.content, "Hello team");
  assert.throws(() => sendMessageSchema.parse({
    receiverId: "not-an-id",
    content: "Hello",
  }), { name: "ZodError" });
  assert.throws(() => sendMessageSchema.parse({
    receiverId: "507f1f77bcf86cd799439011",
    content: "  ",
  }), { name: "ZodError" });
  assert.throws(() => sendMessageSchema.parse({
    receiverId: "507f1f77bcf86cd799439011",
    content: "Hello",
    senderId: "507f1f77bcf86cd799439012",
  }), { name: "ZodError" });

  assert.deepEqual(createActivitySchema.parse({
    action: "completed",
    subject: "  <i>Launch plan</i> ",
  }), { action: "completed", subject: "Launch plan" });
  assert.throws(() => createActivitySchema.parse({
    action: "arbitrary",
    subject: "Launch plan",
  }), { name: "ZodError" });
});

test("passwords are hashed and JWT signatures are verified", async () => {
  const passwordHash = await hashPassword("correct-horse");
  assert.notEqual(passwordHash, "correct-horse");
  assert.equal(await verifyPassword("correct-horse", passwordHash), true);
  assert.equal(await verifyPassword("wrong-password", passwordHash), false);
  assert.equal(await verifyPassword("correct-horse", "invalid-hash"), false);

  const token = createAuthToken("507f1f77bcf86cd799439011");
  assert.deepEqual(verifyAuthToken(token), { userId: "507f1f77bcf86cd799439011" });
  const [header, payload, signature] = token.split(".");
  const changedSignature = `${signature[0] === "a" ? "b" : "a"}${signature.slice(1)}`;
  assert.throws(() => verifyAuthToken(`${header}.${payload}.${changedSignature}`), { status: 401 });

  let cookie;
  setAuthCookie({ setHeader: (_name, value) => { cookie = value; } }, token);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);

  const originalNodeEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "production";
    setAuthCookie({ setHeader: (_name, value) => { cookie = value; } }, token);
    assert.match(cookie, /SameSite=None/);
    assert.match(cookie, /Secure/);
    clearAuthCookie({ setHeader: (_name, value) => { cookie = value; } });
    assert.match(cookie, /SameSite=None/);
    assert.match(cookie, /Secure/);
  } finally {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }
});

test("authentication-protected endpoints reject requests without a session cookie", async () => {
  const responses = await Promise.all([
    fetch(`${baseUrl}/api/auth/me`),
    fetch(`${baseUrl}/api/tasks`),
    fetch(`${baseUrl}/api/users`),
    fetch(`${baseUrl}/api/users/directory`),
    fetch(`${baseUrl}/api/messages/unread`),
    fetch(`${baseUrl}/api/messages?with=507f1f77bcf86cd799439011`),
    fetch(`${baseUrl}/api/activity`),
    fetch(`${baseUrl}/api/tasks/507f1f77bcf86cd799439011/attachments`, {
      method: "POST",
      body: new FormData(),
    }),
  ]);
  for (const response of responses) {
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: "Authentication required" });
  }
});

test("role middleware denies members and allows admins for admin-only operations", () => {
  const requireAdmin = requireRole("admin");
  assert.throws(() => requireAdmin({ user: { role: "member" } }, {}, () => {}), { status: 403 });

  let continued = false;
  requireAdmin({ user: { role: "admin" } }, {}, () => { continued = true; });
  assert.equal(continued, true);
});

test("invalid JSON requests receive a client error from global middleware", async () => {
  const response = await fetch(`${baseUrl}/api/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{invalid",
  });

  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "Invalid JSON request body");
});

test("unknown API routes use the global not-found handler", async () => {
  const response = await fetch(`${baseUrl}/api/missing`);
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "Route not found" });
});

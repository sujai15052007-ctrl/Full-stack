import { afterAll, beforeAll, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { createAuthToken } from "../src/auth.js";

process.env.JWT_SECRET = "unit-test-auth-secret-that-is-long-enough";

const users = new Map();
const tasks = new Map();
const testUserId = "507f1f77bcf86cd799439011";
const adminUserId = "507f1f77bcf86cd799439012";
let nextId = 1;
let app;
let server;
let baseUrl;

function query(value) {
  return {
    populate() { return this; },
    select() { return this; },
    sort() { return this; },
    lean: async () => value,
    then(resolve, reject) {
      return Promise.resolve(value).then(resolve, reject);
    },
  };
}

const userModel = {
  create: jest.fn(async (input) => {
    const id = (nextId++).toString(16).padStart(24, "0");
    const user = { _id: id, createdAt: new Date(), updatedAt: new Date(), ...input };
    users.set(id, user);
    return user;
  }),
  exists: jest.fn(async ({ _id }) => users.has(String(_id))),
  find: jest.fn(() => query([...users.values()])),
  findById: jest.fn((id) => query(users.get(String(id)) ?? null)),
  findByIdAndDelete: jest.fn((id) => {
    const user = users.get(String(id)) ?? null;
    users.delete(String(id));
    return query(user);
  }),
  findByIdAndUpdate: jest.fn((id, input) => {
    const user = users.get(String(id));
    if (user) Object.assign(user, input, { updatedAt: new Date() });
    return query(user ?? null);
  }),
  findOne: jest.fn(({ email }) => ({
    select: async () => [...users.values()].find((user) => user.email === email) ?? null,
  })),
};

const taskModel = {
  create: jest.fn(async (input) => {
    const id = (nextId++).toString(16).padStart(24, "0");
    const task = {
      _id: id,
      status: "To do",
      attachments: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      ...input,
    };
    task.populate = async () => task;
    tasks.set(id, task);
    return task;
  }),
  exists: jest.fn(async ({ assignee }) =>
    [...tasks.values()].some((task) => String(task.assignee) === String(assignee))),
  find: jest.fn(() => query([...tasks.values()])),
  findById: jest.fn((id) => query(tasks.get(String(id)) ?? null)),
  findByIdAndDelete: jest.fn((id) => {
    const task = tasks.get(String(id)) ?? null;
    tasks.delete(String(id));
    return query(task);
  }),
  findByIdAndUpdate: jest.fn((id, input) => {
    const task = tasks.get(String(id));
    if (task) Object.assign(task, input, { updatedAt: new Date() });
    return query(task ?? null);
  }),
};

const activityModel = {
  create: jest.fn(async (input) => ({
    ...input,
    populate: async () => {},
    toObject() { return input; },
  })),
};

await jest.unstable_mockModule("../src/models/User.js", () => ({ default: userModel }));
await jest.unstable_mockModule("../src/models/Task.js", () => ({ default: taskModel }));
await jest.unstable_mockModule("../src/models/Activity.js", () => ({ default: activityModel }));
({ default: app } = await import("../src/app.js"));

function seedUser(id, role = "member") {
  users.set(id, {
    _id: id,
    name: role === "admin" ? "Workspace Admin" : "Taylor Member",
    email: role === "admin" ? "admin@example.com" : "member@example.com",
    passwordHash: "$2b$not-a-real-password-hash",
    initials: role === "admin" ? "WA" : "TM",
    color: "lilac",
    role,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  });
}

function cookieFor(id) {
  return `pulseworks_token=${createAuthToken(id)}`;
}

async function request(path, { userId = testUserId, ...options } = {}) {
  return fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(userId ? { Cookie: cookieFor(userId) } : {}),
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
}

beforeAll(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

afterAll(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

beforeEach(() => {
  users.clear();
  tasks.clear();
  nextId = 1;
  seedUser(testUserId);
  seedUser(adminUserId, "admin");
  jest.clearAllMocks();
});

describe("authentication routes", () => {
  test("registers members, returns a safe user, and supports the session lifecycle", async () => {
    const registration = await request("/api/auth/register", {
      userId: null,
      method: "POST",
      body: JSON.stringify({
        name: "  Alex Rivera ",
        email: "ALEX@example.com",
        password: "correct-horse",
      }),
    });

    expect(registration.status).toBe(201);
    const registerBody = await registration.json();
    expect(registerBody.data).toMatchObject({
      name: "Alex Rivera",
      email: "alex@example.com",
      role: "member",
    });
    expect(registerBody.data).not.toHaveProperty("passwordHash");
    expect(registration.headers.get("set-cookie")).toMatch(/HttpOnly/);

    const sessionCookie = registration.headers.get("set-cookie").split(";")[0];
    const me = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: sessionCookie } });
    expect(me.status).toBe(200);
    expect((await me.json()).data.email).toBe("alex@example.com");

    const logout = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { Cookie: sessionCookie },
    });
    expect(logout.status).toBe(204);
    expect(logout.headers.get("set-cookie")).toMatch(/Max-Age=0/);
  });

  test("logs in valid users and rejects invalid credentials or registration roles", async () => {
    const user = users.get(testUserId);
    user.passwordHash = await (await import("../src/auth.js")).hashPassword("correct-horse");

    const login = await request("/api/auth/login", {
      userId: null,
      method: "POST",
      body: JSON.stringify({ email: user.email, password: "correct-horse" }),
    });
    expect(login.status).toBe(200);
    expect(login.headers.get("set-cookie")).toMatch(/HttpOnly/);

    const badLogin = await request("/api/auth/login", {
      userId: null,
      method: "POST",
      body: JSON.stringify({ email: user.email, password: "wrong-password" }),
    });
    expect(badLogin.status).toBe(401);
    expect(await badLogin.json()).toEqual({ error: "Invalid email or password" });

    const privilegedRegistration = await request("/api/auth/register", {
      userId: null,
      method: "POST",
      body: JSON.stringify({
        name: "Escalation Attempt",
        email: "admin2@example.com",
        password: "correct-horse",
        role: "admin",
      }),
    });
    expect(privilegedRegistration.status).toBe(400);
  });
});

describe("task CRUD routes", () => {
  const taskInput = {
    title: "Ship dashboard",
    project: "Pulse",
    assignee: testUserId,
    priority: "High",
    dueDate: "2026-12-20",
  };

  test("creates, lists, reads, updates, and deletes tasks", async () => {
    const created = await request("/api/tasks", {
      method: "POST",
      body: JSON.stringify(taskInput),
    });
    expect(created.status).toBe(201);
    const createdBody = await created.json();
    expect(createdBody.data).toMatchObject({ title: "Ship dashboard", status: "To do" });
    const taskId = createdBody.data._id;

    const list = await request("/api/tasks");
    expect(list.status).toBe(200);
    expect((await list.json()).data).toHaveLength(1);

    const detail = await request(`/api/tasks/${taskId}`);
    expect((await detail.json()).data._id).toBe(taskId);

    const updated = await request(`/api/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "Complete", title: "Ship Pulse dashboard" }),
    });
    expect(updated.status).toBe(200);
    expect((await updated.json()).data).toMatchObject({
      title: "Ship Pulse dashboard",
      status: "Complete",
    });

    const deleted = await request(`/api/tasks/${taskId}`, { method: "DELETE" });
    expect(deleted.status).toBe(204);
    expect((await request(`/api/tasks/${taskId}`)).status).toBe(404);
  });

  test("rejects malformed task payloads and invalid identifiers", async () => {
    const badPayload = await request("/api/tasks", {
      method: "POST",
      body: JSON.stringify({ ...taskInput, assignee: "invalid-id" }),
    });
    expect(badPayload.status).toBe(400);
    expect((await badPayload.json()).error).toBe("Invalid request");

    const badId = await request("/api/tasks/not-an-id");
    expect(badId.status).toBe(400);
    expect((await badId.json()).error).toBe("Invalid request");
  });
});

describe("user CRUD routes", () => {
  test("restricts user management to admins and supports admin CRUD", async () => {
    const forbidden = await request("/api/users");
    expect(forbidden.status).toBe(403);

    const list = await request("/api/users", { userId: adminUserId });
    expect(list.status).toBe(200);
    expect((await list.json()).data).toHaveLength(2);

    const created = await request("/api/users", {
      userId: adminUserId,
      method: "POST",
      body: JSON.stringify({
        name: "New Teammate",
        email: "new@example.com",
        password: "correct-horse",
        role: "member",
      }),
    });
    expect(created.status).toBe(201);
    const createdBody = await created.json();
    expect(createdBody.data).toMatchObject({ email: "new@example.com", role: "member" });
    expect(createdBody.data).not.toHaveProperty("passwordHash");
    const userId = createdBody.data._id;

    const detail = await request(`/api/users/${userId}`, { userId: adminUserId });
    expect((await detail.json()).data.name).toBe("New Teammate");

    const updated = await request(`/api/users/${userId}`, {
      userId: adminUserId,
      method: "PATCH",
      body: JSON.stringify({ name: "Updated Teammate" }),
    });
    expect((await updated.json()).data.name).toBe("Updated Teammate");

    const deleted = await request(`/api/users/${userId}`, {
      userId: adminUserId,
      method: "DELETE",
    });
    expect(deleted.status).toBe(204);
  });

  test("requires authentication for user and task CRUD endpoints", async () => {
    const [usersResponse, tasksResponse] = await Promise.all([
      request("/api/users", { userId: null }),
      request("/api/tasks", { userId: null }),
    ]);
    expect(usersResponse.status).toBe(401);
    expect(tasksResponse.status).toBe(401);
  });
});

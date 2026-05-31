const bcrypt = require("bcryptjs");
const { randomUUID } = require("crypto");

const users = [];
const tasks = [];

function now() {
  return new Date().toISOString();
}

function withoutPassword(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    passwordHash: user.passwordHash,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

async function createUser({ name, email, password }) {
  const existing = users.find((user) => user.email === email);

  if (existing) {
    const error = new Error("Email is already registered");
    error.status = 409;
    throw error;
  }

  const timestamp = now();
  const user = {
    id: randomUUID(),
    name,
    email,
    passwordHash: await bcrypt.hash(password, 10),
    createdAt: timestamp,
    updatedAt: timestamp
  };

  users.push(user);
  return withoutPassword(user);
}

async function findUserByEmail(email) {
  const user = users.find((candidate) => candidate.email === email);
  return user ? withoutPassword(user) : null;
}

async function findUserById(id) {
  const user = users.find((candidate) => candidate.id === id);
  return user ? withoutPassword(user) : null;
}

async function createTask(ownerId, payload) {
  const timestamp = now();
  const task = {
    id: randomUUID(),
    title: payload.title,
    description: payload.description || "",
    stage: payload.stage || "Todo",
    owner: ownerId,
    createdAt: timestamp,
    updatedAt: timestamp
  };

  tasks.push(task);
  return { ...task };
}

async function listTasks(ownerId) {
  return tasks
    .filter((task) => task.owner === ownerId)
    .sort((first, second) => first.createdAt.localeCompare(second.createdAt))
    .map((task) => ({ ...task }));
}

async function updateTask(ownerId, taskId, payload) {
  const task = tasks.find(
    (candidate) => candidate.id === taskId && candidate.owner === ownerId
  );

  if (!task) {
    return null;
  }

  Object.assign(task, payload, { updatedAt: now() });
  return { ...task };
}

async function deleteTask(ownerId, taskId) {
  const index = tasks.findIndex(
    (candidate) => candidate.id === taskId && candidate.owner === ownerId
  );

  if (index === -1) {
    return false;
  }

  tasks.splice(index, 1);
  return true;
}

module.exports = {
  createTask,
  createUser,
  deleteTask,
  findUserByEmail,
  findUserById,
  listTasks,
  updateTask
};

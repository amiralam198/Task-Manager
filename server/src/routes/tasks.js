const express = require("express");

const requireAuth = require("../middleware/auth");
const { Task, stages } = require("../models/Task");
const memoryStore = require("../data/memoryStore");
const { shouldUseMongo } = require("../config/db");

const router = express.Router();

function taskResponse(task) {
  return {
    id: task.id,
    title: task.title,
    description: task.description || "",
    stage: task.stage,
    owner: task.owner?.toString?.() || task.owner,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt
  };
}

function validateTaskInput(req, res, next) {
  const payload = {};

  if (Object.prototype.hasOwnProperty.call(req.body, "title")) {
    const title = String(req.body.title || "").trim();

    if (!title) {
      return res.status(400).json({ message: "Task title is required" });
    }

    if (title.length > 120) {
      return res.status(400).json({ message: "Task title must be 120 characters or less" });
    }

    payload.title = title;
  }

  if (Object.prototype.hasOwnProperty.call(req.body, "description")) {
    const description = String(req.body.description || "").trim();

    if (description.length > 800) {
      return res.status(400).json({ message: "Description must be 800 characters or less" });
    }

    payload.description = description;
  }

  if (Object.prototype.hasOwnProperty.call(req.body, "stage")) {
    const stage = String(req.body.stage || "").trim();

    if (!stages.includes(stage)) {
      return res.status(400).json({ message: "Invalid task stage" });
    }

    payload.stage = stage;
  }

  if (req.method === "POST" && !payload.title) {
    return res.status(400).json({ message: "Task title is required" });
  }

  req.taskPayload = payload;
  return next();
}

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const mongo = await shouldUseMongo();
    const tasks = mongo
      ? await Task.find({ owner: req.user.id }).sort({ createdAt: 1 })
      : await memoryStore.listTasks(req.user.id);

    return res.json({ tasks: tasks.map(taskResponse) });
  } catch (error) {
    return next(error);
  }
});

router.post("/", validateTaskInput, async (req, res, next) => {
  try {
    const mongo = await shouldUseMongo();
    const task = mongo
      ? await Task.create({
          ...req.taskPayload,
          stage: req.taskPayload.stage || "Todo",
          owner: req.user.id
        })
      : await memoryStore.createTask(req.user.id, {
          ...req.taskPayload,
          stage: req.taskPayload.stage || "Todo"
        });

    return res.status(201).json({ task: taskResponse(task) });
  } catch (error) {
    return next(error);
  }
});

router.put("/:id", validateTaskInput, async (req, res, next) => {
  try {
    const mongo = await shouldUseMongo();
    const task = mongo
      ? await Task.findOneAndUpdate(
          { _id: req.params.id, owner: req.user.id },
          req.taskPayload,
          { new: true, runValidators: true }
        )
      : await memoryStore.updateTask(req.user.id, req.params.id, req.taskPayload);

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    return res.json({ task: taskResponse(task) });
  } catch (error) {
    return next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const mongo = await shouldUseMongo();
    const deleted = mongo
      ? await Task.findOneAndDelete({ _id: req.params.id, owner: req.user.id })
      : await memoryStore.deleteTask(req.user.id, req.params.id);

    if (!deleted) {
      return res.status(404).json({ message: "Task not found" });
    }

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

module.exports = router;

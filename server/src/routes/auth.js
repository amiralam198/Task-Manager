const bcrypt = require("bcryptjs");
const express = require("express");

const User = require("../models/User");
const memoryStore = require("../data/memoryStore");
const { shouldUseMongo } = require("../config/db");
const { publicUser, signToken } = require("../utils/auth");

const router = express.Router();

function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

function validateAuthPayload(req, res, next) {
  const name = String(req.body.name || "").trim();
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || "");

  if (req.path === "/register" && name.length < 2) {
    return res.status(400).json({ message: "Name must be at least 2 characters" });
  }

  if (!email.includes("@") || email.length < 5) {
    return res.status(400).json({ message: "Enter a valid email address" });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }

  req.authPayload = { name, email, password };
  return next();
}

router.post("/register", validateAuthPayload, async (req, res, next) => {
  try {
    const { name, email, password } = req.authPayload;
    const mongo = await shouldUseMongo();
    let user;

    if (mongo) {
      const existing = await User.findOne({ email });

      if (existing) {
        return res.status(409).json({ message: "Email is already registered" });
      }

      user = await User.create({
        name,
        email,
        passwordHash: await bcrypt.hash(password, 10)
      });
    } else {
      user = await memoryStore.createUser({ name, email, password });
    }

    return res.status(201).json({
      token: signToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", validateAuthPayload, async (req, res, next) => {
  try {
    const { email, password } = req.authPayload;
    const mongo = await shouldUseMongo();
    const user = mongo
      ? await User.findOne({ email })
      : await memoryStore.findUserByEmail(email);

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);

    if (!validPassword) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    return res.json({
      token: signToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;

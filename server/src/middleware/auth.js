const User = require("../models/User");
const memoryStore = require("../data/memoryStore");
const { shouldUseMongo } = require("../config/db");
const { verifyToken } = require("../utils/auth");

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const payload = verifyToken(token);
    const mongo = await shouldUseMongo();
    const user = mongo
      ? await User.findById(payload.sub)
      : await memoryStore.findUserById(payload.sub);

    if (!user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email
    };

    return next();
  } catch (error) {
    return res.status(401).json({ message: "Authentication required" });
  }
}

module.exports = requireAuth;

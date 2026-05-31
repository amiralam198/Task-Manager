const jwt = require("jsonwebtoken");

const secret = process.env.JWT_SECRET || "development-only-secret-change-me";
const expiresIn = "7d";

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email
    },
    secret,
    { expiresIn }
  );
}

function verifyToken(token) {
  return jwt.verify(token, secret);
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email
  };
}

module.exports = {
  publicUser,
  signToken,
  verifyToken
};

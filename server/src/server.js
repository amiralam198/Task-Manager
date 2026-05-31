require("dotenv").config();

const app = require("./app");

const port = process.env.PORT || 5001;

app.listen(port, () => {
  console.log(`API server running on port ${port}`);
});

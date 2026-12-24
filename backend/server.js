
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// Test API route
app.get("/", (req, res) => {
  res.json({
    message: "Student Management API is running!",
    database: "PostgreSQL"
  });
});
  app.get("/", (req, res1) => {
    res1.json({
    message: "Student oihrgf ning!",
    database: "PostgreSQL"
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

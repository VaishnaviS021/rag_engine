import express from "express";
// import { askClaude } from "./src/config/model.js";
import dotenv from "dotenv";
dotenv.config();

import sample_documents from "./src/routes/sample_documents.js";

const app = express();

// askClaude("Hello Claude")
//   .then((res) => console.log("Claude Response:", res))
//   .catch((err) => console.error("Claude Error:", err));

app.get("/", (req, res) => {
  res.send("RAG App Backend is running!");
});

// Routes
app.use("/api/v1", sample_documents);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server started on http://localhost:${PORT}`);
});

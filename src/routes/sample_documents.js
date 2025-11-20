import express from "express";

import {
  //   fetchSampleDocuments,
   askQuestion,
  PostSampleDocuments,
} from "../controllers/sample_documents.js";

const router = express.Router();


router.post("/process/start/:id", PostSampleDocuments);
router.get("/ask", askQuestion);

export default router;

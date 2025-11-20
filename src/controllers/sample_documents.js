import {
  startEmbeddingProcess,
  startEmbeddingUserQuestionProcess,
} from "../services/sample_documents.js";

export const PostSampleDocuments = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await startEmbeddingProcess(id);

    res.status(200).json({
      success: true,
      message: "Embedding process completed successfully",
      data: result,
      error: null,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Embedding process not completed",
      data: null,
      error: error.message,
    });
  }
};

export const askQuestion = async (req, res) => {
  try {
    const { question } = req.query;

    if (!question) {
      return res.status(400).json({
        status: "error",
        message: "Question is required",
      });
    }

    const result = await startEmbeddingUserQuestionProcess(question);

    res.status(200).json({
      success: true,
      message: "Answer generated successfully",
      data: result,
      error: null,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Answer not generated",
      data: null,
      error: error.message,
    });
  }
};

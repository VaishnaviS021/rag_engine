import supabase from "../config/db.js";
import { OllamaEmbeddings } from "@langchain/ollama";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import dotenv from "dotenv";
// import { RetrievalQAChain } from "langchain/chains/retrieval";
import { ChatAnthropic } from "@langchain/anthropic";
import { PromptTemplate } from "@langchain/core/prompts";

dotenv.config();

const embeddingsModel = new OllamaEmbeddings({
  model: "nomic-embed-text",
  baseUrl: "http://localhost:11434",
});

// Chunker
const textSplitter = new RecursiveCharacterTextSplitter({
  chunkSize: 500,
  chunkOverlap: 0,
});

export const startEmbeddingProcess = async (id) => {
  console.log(`\n🔍 Starting embedding for Document: ${id}`);

  try {
    // 1️⃣ Fetch document
    const docResult = await supabase
      .from("sample_documents")
      .select("content, url")
      .eq("id", id)
      .single();

    if (docResult.error || !docResult.data)
      throw new Error("Document not found");

    const { content, url } = docResult.data;

    // 2️⃣ Check existing chunks
    const existingResult = await supabase
      .from("embedding_documents")
      .select("id")
      .eq("url", url);

    if (existingResult.error) throw new Error(existingResult.error.message);

    const existingData = existingResult.data || [];

    // 3️⃣ If ANY existing chunks → delete all
    if (existingData.length > 0) {
      console.log(`🗑️ Deleting ${existingData.length} old chunks...`);

      const { error: deleteErr } = await supabase
        .from("embedding_documents")
        .delete()
        .eq("url", url);

      if (deleteErr) throw new Error(deleteErr.message);
    }

    // 4️⃣ Split content
    const chunks = await textSplitter.splitText(content);
    console.log(`Document split into ${chunks.length} chunks.`);

    // 5️⃣ Compute embeddings + build new records
    const newRows = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const embedding = await embeddingsModel.embedQuery(chunk);

      newRows.push({
        document_id: id,
        url,
        chunk_index: i,
        chunk_text: chunk,
        embedding_vector: embedding,
      });
    }

    // 6️⃣ Insert all fresh chunks
    console.log(`✨ Inserting ${newRows.length} new chunks...`);

    const { error: insertErr } = await supabase
      .from("embedding_documents")
      .insert(newRows);

    if (insertErr) throw new Error(insertErr.message);

    return { id };
  } catch (err) {
    console.error("❌ Embedding Error:", err.message);
    throw new Error(`Failed to embed document: ${err.message}`);
  }
};

const searchSimilarChunks = async (queryEmbedding, topK = 5) => {
  try {
    // Use Supabase RPC function for vector similarity search
    const { data, error } = await supabase.rpc("match_embeddings", {
      query_embedding: queryEmbedding,
      match_threshold: 0.5, // Minimum similarity threshold (0-1)
      match_count: topK,
    });

    if (error) {
      console.error("Supabase search error:", error);
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error("Error in searchSimilarChunks:", error);
    return [];
  }
};

/**
 * Main RAG function with Supabase vector search
 */
export const startEmbeddingUserQuestionProcess = async (question) => {
  try {
    console.log("Processing question:", question);

    // Step 1: Generate embedding for the user's question
    const queryEmbedding = await embeddingsModel.embedQuery(question);
    console.log(
      "Generated query embedding, dimensions:",
      queryEmbedding.length
    );

    // Step 2: Search for similar chunks in Supabase
    const similarChunks = await searchSimilarChunks(queryEmbedding, 5);
    console.log(`Found ${similarChunks.length} similar chunks`);

    if (similarChunks.length === 0) {
      return {
        answer:
          "I don't have enough information to answer that question based on the available documents.",
        sources: [],
        question,
      };
    }

    // Step 3: Build context from retrieved chunks
    const contextParts = similarChunks.map((chunk, idx) => {
      return `[Source ${idx + 1}] (Similarity: ${
        chunk.similarity?.toFixed(3) || "N/A"
      })
Document: ${chunk.page_name || "Unknown"}
Content: ${chunk.chunk_text}`;
    });

    const context = contextParts.join("\n\n---\n\n");

    // Step 4: Create prompt with context
    const template = `You are a highly intelligent and reliable AI assistant.
Answer the question based ONLY on the context provided below.

Context:
{context}

Important rules:
- If the answer cannot be found in the context, say "I don't know based on the provided context."
- Never guess or fabricate information
- Provide clear, simple, and correct explanations
- Reference specific sources when possible

Question: {question}

Answer:`;

    const prompt = PromptTemplate.fromTemplate(template);

    // Step 5: Format the prompt with context and question
    const formattedPrompt = await prompt.format({
      context: context,
      question: question,
    });

    // Step 6: Initialize Anthropic LLM
    const llm = new ChatAnthropic({
      modelName: "claude-sonnet-4-20250514",
      apiKey: process.env.ANTHROPIC_API_KEY,
      temperature: 0.3, // Lower temperature for more factual responses
    });

    // Step 7: Get answer from LLM
    const response = await llm.invoke(formattedPrompt);

    // Step 8: Extract sources metadata
    const sources = similarChunks.map((chunk) => ({
      documentId: chunk.document_id,
      pageName: chunk.page_name,
      pageNumber: chunk.page_number,
      chunkIndex: chunk.chunk_index,
      similarity: chunk.similarity,
      url: chunk.url,
    }));

    return {
      answer: response.content,
      sources: sources,
      question: question,
    };
  } catch (error) {
    console.error("RAG Error:", error);
    throw new Error(`Failed to generate answer: ${error.message}`);
  }
};

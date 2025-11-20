import dotenv from "dotenv";
dotenv.config();

import axios from "axios";

const config = {
  apiUrl: "https://api.anthropic.com/v1/messages",
  apiKey: process.env.ANTHROPIC_API_KEY,
  version: "2023-06-01",
};

export async function askClaude(prompt) {
  try {


    const response = await axios.post(
      config.apiUrl,
      {
        model: "claude-sonnet-4-20250514",
        max_tokens: 200,
        messages: [{ role: "user", content: prompt }],
      },
      {
        headers: {
          "x-api-key": config.apiKey,
          "anthropic-version": config.version,
          "content-type": "application/json",
        },
      }
    );

    console.log("🤖 Claude Response:", response.data);

    return response.data;
  } catch (err) {
    console.error("❌ Claude API Error:", err.response?.data || err.message);
    return err.response?.data || err.message;
  }
}



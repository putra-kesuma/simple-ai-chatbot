import { GoogleGenAI } from "@google/genai";
import "dotenv/config";
import express from "express";
import multer from "multer";
import fs from "fs/promises";
import cors from "cors";

const app = express();
const upload = multer();
const ai = new GoogleGenAI({});


const geminiModels = {
    text: 'gemini-2.5-flash-lite',
    chat: 'gemini-2.5-pro',
    image: 'gemini-2.5-flash',
    audio: 'gemini-2.5-flash',
    document: 'gemini-2.5-flash-lite'
};


app.use(cors()); // biar bisa diakses dari domain lain

app.use(express.json()); // biar bisa baca req.body dari postman
app.use(express.static('static')); // biar bisa akses file di folder static



app.post('/generate-text', async (req, res) => {

  const { message } = req.body || {};

  // Guard clause -- validasi input
  if (!message || typeof message !== 'string') {
    res.status(400).json({ message: "Pesan tidak ada atau format-nya tidak sesuai." });
    return; // biar function-nya berhenti di sini
  }

  const response = await ai.models.generateContent({
    contents: message,
    model: geminiModels.text
  });

  res.status(200).json({
    reply: response.text
  });
});

app.post('/chat', async (req, res) => {
  const { conversation } = req.body;


  // Guard clause 1 -- cek apakah conversation ada & tipe datanya array
  if (!conversation || !Array.isArray(conversation)) {
    res.status(400).json({
      success: false,
      data: null,
      message: 'Percakapan tidak valid!'
    });
  }

  // Guard clause 2 -- cek tiap item di dalam array-nya
  let dataIsInvalid = false; // semantic

  conversation.forEach(item => {
    if (!item) {
      dataIsInvalid = true;
    } else if (typeof item !== 'object') {
      dataIsInvalid = true;
    } else if (!item.role || !item.message) {
      dataIsInvalid = true;
    }
  });

  if (dataIsInvalid) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Ada data yang invalid pada percakapan yang dikirim.'
    });
  }

  // Mapping
  const contents = conversation.map(item => {
    return {
      role: item.role,
      parts: [
        { text: item.message }
      ]
    }
  });

  try {
    const aiResponse = await ai.models.generateContent({
      model: geminiModels.chat,
      contents // ES6 shorthand
    });

    return res.status(200).json({
      success: true,
      data: aiResponse.text,
      message: null
    });
  } catch (e) {
    return res.status(e.code || 500).json({
      success: false,
      data: null,
      message: e.message
    });
  }
});


const port = 3000;

app.listen(port, () => {
    console.log("server running", port);
});

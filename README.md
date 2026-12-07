# 2jzGte_x_Prowin

Web console (React + Vite + TypeScript) ported from the `2jzGte_x_Prowin` Android app for connecting to the Gemini Multimodal Live WebSocket API with text and real-time voice audio.

## Features
- **Console**: Connect/disconnect WebSocket live session, toggle microphone streaming (16kHz PCM), send text prompts, view color-coded terminal logs, and play incoming 24kHz PCM audio responses.
- **Rules**: Edit and save custom system instructions.
- **Settings**: Configure Gemini API key, model ID (with quick preset tabs), and voice audio toggle (persisted in `localStorage`).

## Running Locally
```bash
npm install
npm run dev
```

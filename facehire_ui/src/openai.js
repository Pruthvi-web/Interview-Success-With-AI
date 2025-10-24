// src/openai.js
import OpenAI from "openai";

// Prefer env var; allow runtime overrides for local testing
const apiKey =
  process.env.REACT_APP_OPENAI_API_KEY ||
  (typeof window !== 'undefined' ? window.OPENAI_API_KEY : undefined) ||
  (typeof localStorage !== 'undefined' ? localStorage.getItem('OPENAI_API_KEY') : undefined);

if (!apiKey || String(apiKey).trim() === '') {
  // eslint-disable-next-line no-console
  console.error(
    'Missing OpenAI API key. Set REACT_APP_OPENAI_API_KEY in facehire_ui/.env.local or set window.OPENAI_API_KEY at runtime.'
  );
}

export const openai = new OpenAI({
  apiKey,
  dangerouslyAllowBrowser: true,
});

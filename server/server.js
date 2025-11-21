// server/server.js (ESM version)

import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
app.use(cors());
app.use(express.json());

// ------------------
// Path handling (ESM safe)
// ------------------
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, "data.json");

// ---- Helpers ----
function readDb() {
  return JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
}

function writeDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// ---- API ----

app.get("/systems", (req, res) => {
  const db = readDb();
  res.json(db.electrical_systems);
});

app.post("/systems", (req, res) => {
  const db = readDb();
  const newSystem = {
    id: Date.now(),
    created_at: new Date().toISOString(),
    ...req.body
  };
  db.electrical_systems.unshift(newSystem);
  writeDb(db);
  res.json(newSystem);
});

app.put("/systems/:id", (req, res) => {
  const id = Number(req.params.id);
  const db = readDb();

  const index = db.electrical_systems.findIndex((s) => s.id === id);
  if (index === -1) return res.status(404).json({ error: "Error en el sistema" });

  db.electrical_systems[index] = {
    ...db.electrical_systems[index],
    ...req.body
  };

  writeDb(db);
  res.json(db.electrical_systems[index]);
});

app.listen(3001, () => {
  console.log("Local API running on http://localhost:3001");
});

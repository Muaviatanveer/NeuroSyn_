// scripts/seedRetriever.js

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import retriever from '../services/retriever.js';

dotenv.config();

const jsonPath = path.join(process.cwd(), 'data', 'insights.json');
const rawData = fs.readFileSync(jsonPath, 'utf-8');
const insights = JSON.parse(rawData);

async function seedRetriever() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    for (const insight of insights) {
      await retriever.add(insight); // assuming .add() method exists in your retriever
    }

    console.log('✅ Insights seeded to retriever successfully');
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to seed insights:', err);
    process.exit(1);
  }
}

seedRetriever();

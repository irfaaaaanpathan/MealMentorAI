import { query } from '../config/database.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Run the database schema migration.
 * Reads schema.sql and executes it against the connected PostgreSQL database.
 */
async function migrate() {
  console.log('🔄 Starting database migration...');
  
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
    
    await query(schemaSql);
    
    console.log('✅ Database migration completed successfully!');
    console.log('   Tables created: users, meals, nutrition_entries, daily_summaries, water_logs, health_reports, chat_messages');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error(error);
    process.exit(1);
  }
}

migrate();

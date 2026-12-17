import { checkDatabase, pool } from "./pool.js";

try {
  await checkDatabase();
  console.log("Database connection ok");
} finally {
  await pool.end();
}

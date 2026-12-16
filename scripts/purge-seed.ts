import { scriptDB } from "./db";

scriptDB().then(async ({ db, mode }) => {
  const n = await db.purgeSeed();
  console.log(`Removed ${n} sample curves (${mode} mode).`);
});

// SQLite bridge for the same application service used by the hosted Worker.
// All statements in a batch commit together, just as with the D1 binding.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

export function openDatabase(path=':memory:') {
  const sqlite = new DatabaseSync(path);
  sqlite.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode=WAL;');
  sqlite.exec('CREATE TABLE IF NOT EXISTS __rift_migrations (file TEXT PRIMARY KEY)');
  const migrations = fileURLToPath(new URL('../drizzle/',import.meta.url));
  for (const file of readdirSync(migrations).filter(n=>/^\d+_.*\.sql$/.test(n)).sort()) {
    if(sqlite.prepare('SELECT 1 FROM __rift_migrations WHERE file=?').get(file)) continue;
    sqlite.exec('BEGIN IMMEDIATE');
    try {
      sqlite.exec(readFileSync(join(migrations,file),'utf8'));
      sqlite.prepare('INSERT INTO __rift_migrations(file) VALUES(?)').run(file);
      sqlite.exec('COMMIT');
    } catch(error) { sqlite.exec('ROLLBACK'); throw error; }
  }
  return {
    prepare(query){
      const statement=sqlite.prepare(query);
      return {bind(...args){return {
        first(){return statement.get(...args)||null},
        all(){return {results:statement.all(...args)}}
      }}};
    },
    batch(statements){
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const result=statements.map(statement=>statement.all());
        sqlite.exec('COMMIT');return result;
      } catch(error) {sqlite.exec('ROLLBACK');throw error;}
    },
    close(){sqlite.close()}
  };
}

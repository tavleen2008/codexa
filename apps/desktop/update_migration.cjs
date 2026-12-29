const fs = require('fs');
const path = require('path');

const metaDir = path.join(__dirname, 'src/database/migrations/meta');
const snapshot0004Path = path.join(metaDir, '0004_snapshot.json');
const snapshot0005Path = path.join(metaDir, '0005_snapshot.json');
const journalPath = path.join(metaDir, '_journal.json');
const migrationPath = path.join(__dirname, 'src/database/migrations/0005_notes_to_problems.sql');

// 1. Update Snapshot
const snapshot = JSON.parse(fs.readFileSync(snapshot0004Path, 'utf8'));
snapshot.id = '00000000-0000-0000-0000-000000000005'; // doesn't matter much
snapshot.prevId = '00000000-0000-0000-0000-000000000004'; // or grab from 0004

const notesDef = snapshot.tables.notes;
notesDef.columns = {
  id: {
    name: 'id',
    type: 'integer',
    primaryKey: true,
    notNull: true,
    autoincrement: true
  },
  problem_id: {
    name: 'problem_id',
    type: 'integer',
    primaryKey: false,
    notNull: true,
    autoincrement: false
  },
  title: {
    name: 'title',
    type: 'text',
    primaryKey: false,
    notNull: true,
    autoincrement: false,
    default: "''"
  },
  content: {
    name: 'content',
    type: 'text',
    primaryKey: false,
    notNull: true,
    autoincrement: false,
    default: "''"
  },
  updated_at: {
    name: 'updated_at',
    type: 'integer',
    primaryKey: false,
    notNull: true,
    autoincrement: false
  }
};
notesDef.foreignKeys = {
  notes_problem_id_problems_id_fk: {
    name: 'notes_problem_id_problems_id_fk',
    tableFrom: 'notes',
    tableTo: 'problems',
    columnsFrom: ['problem_id'],
    columnsTo: ['id'],
    onDelete: 'cascade',
    onUpdate: 'no action'
  }
};

fs.writeFileSync(snapshot0005Path, JSON.stringify(snapshot, null, 2));

// 2. Update Journal
const journal = JSON.parse(fs.readFileSync(journalPath, 'utf8'));
// Check if 0005 already exists
if (!journal.entries.find(e => e.idx === 5)) {
  journal.entries.push({
    idx: 5,
    version: '6',
    when: Date.now(),
    tag: '0005_notes_to_problems',
    breakpoints: true
  });
  fs.writeFileSync(journalPath, JSON.stringify(journal, null, 2));
}

// 3. Write SQL migration
const sql = `
CREATE TABLE \`new_notes\` (
\t\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
\t\`problem_id\` integer NOT NULL,
\t\`title\` text DEFAULT '' NOT NULL,
\t\`content\` text DEFAULT '' NOT NULL,
\t\`updated_at\` integer NOT NULL,
\tFOREIGN KEY (\`problem_id\`) REFERENCES \`problems\`(\`id\`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO \`new_notes\` (\`id\`, \`problem_id\`, \`title\`, \`content\`, \`updated_at\`)
SELECT n.\`id\`, s.\`problem_id\`, '', n.\`content\`, cast(strftime('%s', 'now') as integer) * 1000
FROM \`notes\` n
JOIN \`sessions\` s ON n.\`session_id\` = s.\`id\`;
--> statement-breakpoint
DROP TABLE \`notes\`;
--> statement-breakpoint
ALTER TABLE \`new_notes\` RENAME TO \`notes\`;
`;
fs.writeFileSync(migrationPath, sql);

console.log('Migration created successfully.');

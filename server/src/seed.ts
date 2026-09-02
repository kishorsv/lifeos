/**
 * LifeOS — development seed script.
 * Creates a demo admin + regular user with sample contacts, tasks, activity,
 * notifications and analytics data so the dashboard is immediately explorable.
 *
 * Usage:
 *   cd server
 *   npm run seed
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { query } from './config/db.js';

async function seed() {
  console.log('🌱 Seeding LifeOS demo data…');

  const passwordHash = await bcrypt.hash('password123', 12);

  await query(`DELETE FROM user_activity`);
  await query(`DELETE FROM notifications`);
  await query(`DELETE FROM tasks`);
  await query(`DELETE FROM contacts`);
  await query(`DELETE FROM email_verifications`);
  await query(`DELETE FROM password_resets`);
  await query(`DELETE FROM sessions`);
  await query(`DELETE FROM settings`);
  await query(`DELETE FROM profiles`);
  await query(`DELETE FROM users`);

  const [admin, demo] = await Promise.all([
    query(
      `INSERT INTO users (email, password_hash, name, role, email_verified_at)
       VALUES ($1, $2, $3, 'admin', now())
       RETURNING id`,
      ['admin@lifeos.app', passwordHash, 'Alex Admin'],
    ),
    query(
      `INSERT INTO users (email, password_hash, name, role, email_verified_at)
       VALUES ($1, $2, $3, 'user', now())
       RETURNING id`,
      ['demo@lifeos.app', passwordHash, 'Dana Demo'],
    ),
  ]);

  const adminId = admin.rows[0].id;
  const demoId = demo.rows[0].id;

  await Promise.all([
    query(`INSERT INTO profiles (user_id, display_name, title, company) VALUES ($1, 'Alex Admin', 'Platform Admin', 'LifeOS')`, [adminId]),
    query(`INSERT INTO settings (user_id) VALUES ($1)`, [adminId]),
    query(`INSERT INTO profiles (user_id, display_name, title, company, location, timezone) VALUES ($1, 'Dana Demo', 'Head of Sales', 'Northwind Studio', 'New York, USA', 'America/New_York')`, [demoId]),
    query(`INSERT INTO settings (user_id) VALUES ($1)`, [demoId]),
  ]);

  const contactsData = [
    ['Amelia', 'Hart', 'amelia@northwind.studio', 'Northwind Studio', 'VP Revenue', 'qualified', 24000, ['enterprise', 'warm']],
    ['Daniel', 'Okafor', 'd.okafor@pioneerlabs.io', 'Pioneer Labs', 'CEO', 'proposal', 56000, ['startup', 'hot']],
    ['Sofia', 'Marchetti', 'sofia@brightpath.co', 'Brightpath', 'Operations Lead', 'lead', 12000, ['agency']],
    ['Liam', 'Chen', 'liam.chen@atlasworks.com', 'Atlasworks', 'CTO', 'won', 88000, ['enterprise']],
    ['Priya', 'Sharma', 'priya@kayamo.io', 'Kayamo', 'Founder', 'lead', 6500, ['startup']],
    ['Marcus', 'Rivera', 'marcus@fluxwave.tech', 'Fluxwave', 'Sales Director', 'proposal', 33500, ['warm', 'q3']],
    ['Elena', 'Petrov', 'elena@meridians.co', 'Meridians', 'COO', 'qualified', 41000, ['enterprise']],
    ['Noah', 'Kim', 'noah@stripe-light.com', 'Stripelight', 'Product Lead', 'lost', 15000, ['startup']],
  ];

  for (const [firstName, lastName, email, company, role, status, dealValue, tags] of contactsData) {
    const [{ rows }] = await Promise.all([
      query(
        `INSERT INTO contacts (user_id, first_name, last_name, email, company, role, status, deal_value, tags, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, now() - (random() * interval '30 days'))
         RETURNING id`,
        [demoId, firstName, lastName, email, company, role, status, dealValue, tags],
      ),
    ]);
    await query(
      `INSERT INTO user_activity (user_id, type, metadata, created_at)
       VALUES ($1, 'contact.created', jsonb_build_object('email', $2), now() - (random() * interval '30 days'))`,
      [demoId, email],
    );
    const contactId = rows[0].id;
    if (Math.random() > 0.4) {
      await query(
        `INSERT INTO tasks (user_id, contact_id, title, status, priority, due_date)
         VALUES ($1, $2, $3, 'todo', 'high', now() + interval '3 days')`,
        [demoId, contactId, `Follow up with ${firstName}`],
      );
    }
  }

  const tasksData = [
    ['Prepare Q3 pitch deck', 'todo', 'high', '2026-09-15T09:00:00Z'],
    ['Call references for Meridians', 'in_progress', 'medium', '2026-09-02T09:00:00Z'],
    ['Update pricing page copy', 'todo', 'low', '2026-09-20T09:00:00Z'],
    ['Send contract to Atlasworks', 'done', 'high', '2026-08-25T09:00:00Z'],
    ['Book product demo for Kayamo', 'in_progress', 'medium', '2026-09-05T09:00:00Z'],
  ];
  for (const [title, status, priority, dueDate] of tasksData) {
    await query(
      `INSERT INTO tasks (user_id, title, description, status, priority, due_date, created_at)
       VALUES ($1, $2, '', $3, $4, $5, now() - interval '7 days')`,
      [demoId, title, status, priority, dueDate],
    );
    await query(
      `INSERT INTO user_activity (user_id, type, metadata) VALUES ($1, 'task.created', jsonb_build_object('title', $2))`,
      [demoId, title],
    );
  }

  await query(
    `INSERT INTO notifications (user_id, title, body, type) VALUES
      ($1, 'Welcome to LifeOS 👋', 'Add your first contact to start building your pipeline.', 'info'),
      ($1, 'Weekly report ready', 'Your workspace summary is available in Analytics.', 'success')`,
    [demoId],
  );

  await query(
    `INSERT INTO user_activity (user_id, type, metadata) VALUES
      ($1, 'auth.register', jsonb_build_object('email', 'demo@lifeos.app')),
      ($1, 'auth.login', jsonb_build_object('email', 'demo@lifeos.app'))`,
    [demoId],
  );

  console.log('✅ Seeding complete.');
  console.log('');
  console.log('  Admin:  admin@lifeos.app   / password123');
  console.log('  Demo:   demo@lifeos.app    / password123');
  console.log('');
  console.log('💡 Delete these accounts before production.');
}

seed()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    const pool = (await import('./config/db.js')).default;
    await pool.end();
  });
const bcrypt = require('bcryptjs');
const { pool, closePool } = require('../config/database');

async function seedDatabase() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Roles
    const roles = [
      { name: 'customer', description: 'Customer who can browse products and book meetings' },
      { name: 'host', description: 'Product specialist host who manages availability and meetings' },
      { name: 'admin', description: 'Platform administrator with full system access' },
    ];
    for (const r of roles) {
      await client.query(
        `INSERT INTO roles (name, description)
         VALUES ($1, $2)
         ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description`,
        [r.name, r.description]
      );
    }

    const roleRows = await client.query('SELECT id, name FROM roles');
    const roleMap = Object.fromEntries(roleRows.rows.map((r) => [r.name, r.id]));

    // 2. Demo users (development seed passwords - change before any real use)
    const adminPass = await bcrypt.hash('Admin@123', 10);
    const hostPass = await bcrypt.hash('Host@123', 10);
    const customerPass = await bcrypt.hash('Customer@123', 10);

    const users = [
      {
        role: 'admin',
        full_name: 'Maya Patel',
        email: 'admin@bcbuzzconnect.local',
        password_hash: adminPass,
        company: 'BCBUZZ Connect',
        job_title: 'Platform Administrator',
        timezone: 'UTC',
        bio: 'Oversees platform configuration, product catalog, and team scheduling policies.',
      },
      {
        role: 'host',
        full_name: 'Arjun Nair',
        email: 'arjun.host@bcbuzzconnect.local',
        password_hash: hostPass,
        company: 'BCBUZZ Connect',
        job_title: 'Senior Solutions Architect',
        timezone: 'UTC',
        bio: 'Specializes in enterprise workflow automation and PulseCRM architecture.',
      },
      {
        role: 'host',
        full_name: 'Clara Jensen',
        email: 'clara.host@bcbuzzconnect.local',
        password_hash: hostPass,
        company: 'BCBUZZ Connect',
        job_title: 'Product Specialist',
        timezone: 'UTC',
        bio: 'Leads technical demos for FlowDesk Analytics and CloudShield Suite.',
      },
      {
        role: 'host',
        full_name: 'David Kim',
        email: 'david.host@bcbuzzconnect.local',
        password_hash: hostPass,
        company: 'BCBUZZ Connect',
        job_title: 'Security Solutions Lead',
        timezone: 'UTC',
        bio: 'Helps security and IT teams evaluate CloudShield Suite deployments.',
      },
      {
        role: 'customer',
        full_name: 'Elena Rostova',
        email: 'customer@bcbuzzconnect.local',
        password_hash: customerPass,
        company: 'Northstar Labs',
        job_title: 'Operations Director',
        timezone: 'UTC',
        bio: 'Evaluating product suite options for a distributed operations team.',
      },
    ];

    const userMap = {};
    for (const u of users) {
      const res = await client.query(
        `INSERT INTO users (role_id, full_name, email, password_hash, company, job_title, timezone, bio)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (email) DO UPDATE SET
           full_name = EXCLUDED.full_name,
           job_title = EXCLUDED.job_title,
           company = EXCLUDED.company,
           bio = EXCLUDED.bio
         RETURNING id, email`,
        [roleMap[u.role], u.full_name, u.email, u.password_hash, u.company, u.job_title, u.timezone, u.bio]
      );
      userMap[u.email] = res.rows[0].id;
    }

    // 3. Three company products
    const products = [
      {
        slug: 'pulsecrm-pro',
        name: 'PulseCRM Pro',
        tagline: 'Streamlined customer relationships and pipeline clarity.',
        description:
          'PulseCRM Pro centralizes customer accounts, deal pipelines, and follow-up cadences in a single calm workspace built for fast-moving sales and success teams.',
        features: [
          'Unified contact and account timeline',
          'Visual deal stages with forecasting',
          'Automated follow-up reminders',
          'Role-based team permissions and audit trails',
        ],
        default_duration_minutes: 30,
        buffer_minutes: 10,
        display_order: 1,
      },
      {
        slug: 'flowdesk-analytics',
        name: 'FlowDesk Analytics',
        tagline: 'Real-time operational insights without the clutter.',
        description:
          'FlowDesk Analytics transforms service queues, SLAs, and team workloads into clear executive dashboards and actionable weekly reports.',
        features: [
          'Live SLA and response-time tracking',
          'Customizable team performance widgets',
          'Scheduled CSV and summary exports',
          'Multi-department trend comparisons',
        ],
        default_duration_minutes: 45,
        buffer_minutes: 15,
        display_order: 2,
      },
      {
        slug: 'cloudshield-suite',
        name: 'CloudShield Suite',
        tagline: 'Practical access governance and security compliance.',
        description:
          'CloudShield Suite gives engineering and IT leaders continuous visibility into user access, policy enforcement, and compliance readiness across cloud tools.',
        features: [
          'Centralized access review workflows',
          'Policy drift alerts and remediation logs',
          'SOC 2 and ISO 27001 readiness checklists',
          'Granular audit event retention',
        ],
        default_duration_minutes: 60,
        buffer_minutes: 15,
        display_order: 3,
      },
    ];

    const productMap = {};
    for (const p of products) {
      const res = await client.query(
        `INSERT INTO products (slug, name, tagline, description, features, default_duration_minutes, buffer_minutes, display_order)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name,
           tagline = EXCLUDED.tagline,
           description = EXCLUDED.description,
           features = EXCLUDED.features,
           default_duration_minutes = EXCLUDED.default_duration_minutes,
           buffer_minutes = EXCLUDED.buffer_minutes,
           display_order = EXCLUDED.display_order
         RETURNING id, slug`,
        [
          p.slug,
          p.name,
          p.tagline,
          p.description,
          JSON.stringify(p.features),
          p.default_duration_minutes,
          p.buffer_minutes,
          p.display_order,
        ]
      );
      productMap[p.slug] = res.rows[0].id;
    }

    // 4. Host-Product assignments
    const assignments = [
      ['arjun.host@bcbuzzconnect.local', 'pulsecrm-pro'],
      ['arjun.host@bcbuzzconnect.local', 'flowdesk-analytics'],
      ['clara.host@bcbuzzconnect.local', 'pulsecrm-pro'],
      ['clara.host@bcbuzzconnect.local', 'flowdesk-analytics'],
      ['clara.host@bcbuzzconnect.local', 'cloudshield-suite'],
      ['david.host@bcbuzzconnect.local', 'cloudshield-suite'],
    ];
    for (const [email, slug] of assignments) {
      await client.query(
        `INSERT INTO host_products (host_id, product_id)
         VALUES ($1, $2)
         ON CONFLICT (host_id, product_id) DO NOTHING`,
        [userMap[email], productMap[slug]]
      );
    }

    // 5. Host weekly availability (Mon–Fri, 09:00–17:00 UTC)
    const hostEmails = [
      'arjun.host@bcbuzzconnect.local',
      'clara.host@bcbuzzconnect.local',
      'david.host@bcbuzzconnect.local',
    ];
    for (const email of hostEmails) {
      const hostId = userMap[email];
      const existing = await client.query(
        'SELECT COUNT(*)::int AS cnt FROM host_availability WHERE host_id = $1',
        [hostId]
      );
      if (existing.rows[0].cnt === 0) {
        for (const day of [1, 2, 3, 4, 5]) {
          await client.query(
            `INSERT INTO host_availability (host_id, day_of_week, start_time, end_time, is_active)
             VALUES ($1, $2, '09:00:00', '17:00:00', TRUE)`,
            [hostId, day]
          );
        }
      }
    }

    // 6. System Settings
    const settings = [
      { key: 'default_meeting_duration_minutes', value: 30, description: 'Default duration for new meetings' },
      { key: 'default_buffer_minutes', value: 10, description: 'Default buffer time between consecutive meetings' },
      { key: 'min_booking_notice_minutes', value: 30, description: 'Minimum advance notice required before a booking' },
      { key: 'max_booking_advance_days', value: 60, description: 'How many days ahead customers can book' },
      { key: 'default_meeting_provider', value: 'mock', description: 'Default video provider (mock, google_meet, zoom, teams)' },
      { key: 'allow_customer_reschedule', value: true, description: 'Whether customers can reschedule their own bookings' },
      { key: 'allow_customer_cancel', value: true, description: 'Whether customers can cancel their own bookings' },
      { key: 'company_name', value: 'BCBUZZ Connect', description: 'Display name of the organization' },
    ];
    for (const s of settings) {
      await client.query(
        `INSERT INTO system_settings (key, value, description)
         VALUES ($1, $2::jsonb, $3)
         ON CONFLICT (key) DO NOTHING`,
        [s.key, JSON.stringify(s.value), s.description]
      );
    }

    await client.query('COMMIT');
    console.log('[Seed] Seed data inserted successfully.');
    console.log('[Seed] Demo accounts (dev only):');
    console.log('  Admin:    admin@bcbuzzconnect.local / Admin@123');
    console.log('  Host:     arjun.host@bcbuzzconnect.local / Host@123');
    console.log('  Host:     clara.host@bcbuzzconnect.local / Host@123');
    console.log('  Host:     david.host@bcbuzzconnect.local / Host@123');
    console.log('  Customer: customer@bcbuzzconnect.local / Customer@123');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  seedDatabase()
    .then(() => closePool())
    .catch(async (err) => {
      console.error('[Seed] Failed:', err.message);
      await closePool();
      process.exit(1);
    });
}

module.exports = { seedDatabase };

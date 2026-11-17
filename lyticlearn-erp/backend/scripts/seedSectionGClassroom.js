const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432', 10),
  database: 'skct_database',
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'darsh0011',
});

async function seedSectionG() {
  const secG = await pool.query("SELECT id FROM sections WHERE section_name = 'Section G' LIMIT 1");
  const secGId = secG.rows[0]?.id;
  if (!secGId) throw new Error('Section G not found');

  // Teacher user ID lookup helper
  async function getTeacherUserId(email) {
    const r = await pool.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email]);
    if (!r.rows[0]) throw new Error(`User not found for ${email}`);
    return r.rows[0].id;
  }

  // Subject lookup helper
  async function getSubjectId(code) {
    const r = await pool.query('SELECT id FROM subjects WHERE subject_code = $1', [code]);
    if (!r.rows[0]) throw new Error(`Subject not found for ${code}`);
    return r.rows[0].id;
  }

  const narmathaId = await getTeacherUserId('narmadha@skct.edu.in');
  const saranyaId = await getTeacherUserId('saranya.it@skct.edu.in');
  const gurannaId = await getTeacherUserId('guranna@skct.edu.in');
  const vaishnaviId = await getTeacherUserId('vaishnavi.bytexl@skct.edu.in');
  const edwinId = await getTeacherUserId('edwinpremkumar.it@skct.edu.in');

  const cryptoSubId = await getSubjectId('23IT502');
  const dcSubId = await getSubjectId('23ITC03');
  const testingSubId = await getSubjectId('23CS502');
  const cismSubId = await getSubjectId('23CS504');
  const appdevSubId = await getSubjectId('23IT505');
  const twmSubId = await getSubjectId('TWM');

  const posts = [
    {
      subject_id: cryptoSubId,
      posted_by: narmathaId,
      post_type: 'ASSIGNMENT',
      title: 'Assignment 1: Public Key Cryptosystems & Diffie-Hellman Key Exchange Analysis',
      content: 'Implement and analyze the mathematical security behind Diffie-Hellman key exchange and RSA. Submit clean Python/Java implementation with benchmark report.',
      attachment_name: 'Crypto_Assignment_1_Guide.pdf',
      attachment_url: 'https://skct.edu.in/resources/crypto/assignment1.pdf',
      due_date: '2026-12-18 23:59:00',
      max_points: 100
    },
    {
      subject_id: cryptoSubId,
      posted_by: narmathaId,
      post_type: 'MATERIAL',
      title: 'Applied Cryptography: Block Ciphers, DES, AES & Modes of Operation Reference Guide',
      content: 'Comprehensive lecture handouts covering symmetric key ciphers, Feistel networks, AES Galois field arithmetic, and CBC/GCM operational modes.',
      attachment_name: 'Unit_1_2_Applied_Cryptography.pdf',
      attachment_url: 'https://skct.edu.in/resources/crypto/unit1_2_handbook.pdf',
      due_date: null,
      max_points: 100
    },
    {
      subject_id: dcSubId,
      posted_by: saranyaId,
      post_type: 'ASSIGNMENT',
      title: 'Lab Exercise 2: Distributed Shared Memory & Message Passing via RPC',
      content: 'Design a distributed key-value store utilizing RPC (Remote Procedure Call) protocol. Ensure fault tolerance and vector clock synchronization.',
      attachment_name: 'Distributed_Systems_Lab_2.pdf',
      attachment_url: 'https://skct.edu.in/resources/dc/lab2.pdf',
      due_date: '2026-12-22 17:00:00',
      max_points: 100
    },
    {
      subject_id: dcSubId,
      posted_by: saranyaId,
      post_type: 'MATERIAL',
      title: 'Distributed Systems Lecture Notes: Consensus, Paxos & Byzantine Fault Tolerance',
      content: 'In-depth notes on distributed consensus, leader election, Paxos, Raft, and handling network partitions (CAP theorem).',
      attachment_name: 'DC_Consensus_Protocols.pdf',
      attachment_url: 'https://skct.edu.in/resources/dc/consensus.pdf',
      due_date: null,
      max_points: 100
    },
    {
      subject_id: testingSubId,
      posted_by: gurannaId,
      post_type: 'ASSIGNMENT',
      title: 'Assignment 1: Boundary Value Analysis & Equivalence Partitioning Test Suite',
      content: 'Identify boundary conditions and write equivalence partition test suites for the college billing portal module.',
      attachment_name: 'Software_Testing_Assignment_1.pdf',
      attachment_url: 'https://skct.edu.in/resources/testing/assignment1.pdf',
      due_date: '2026-12-20 23:59:00',
      max_points: 100
    },
    {
      subject_id: testingSubId,
      posted_by: gurannaId,
      post_type: 'MATERIAL',
      title: 'Software Quality & Testing Automation: JUnit & Selenium Framework Handbook',
      content: 'Lab setup guide for Selenium WebDriver, TestNG assertions, Page Object Model (POM), and CI test automation.',
      attachment_name: 'Selenium_POM_Handbook.pdf',
      attachment_url: 'https://skct.edu.in/resources/testing/selenium.pdf',
      due_date: null,
      max_points: 100
    },
    {
      subject_id: cismSubId,
      posted_by: gurannaId,
      post_type: 'ASSIGNMENT',
      title: 'Cloud Lab 1: Multi-Tier Web Application Infrastructure Provisioning',
      content: 'Deploy an automated cloud architecture with load balancers, private subnets, auto-scaling groups, and managed SQL instances.',
      attachment_name: 'CISM_Lab1_Specification.pdf',
      attachment_url: 'https://skct.edu.in/resources/cism/lab1.pdf',
      due_date: '2026-12-24 17:00:00',
      max_points: 100
    },
    {
      subject_id: cismSubId,
      posted_by: gurannaId,
      post_type: 'MATERIAL',
      title: 'Cloud Infrastructure & Services: Cloud Virtualization & Security Reference Guide',
      content: 'Comprehensive reference notes on hypervisors, VPC networking, security groups, IAM access policies, and storage tiers.',
      attachment_name: 'CISM_Module1_Guide.pdf',
      attachment_url: 'https://skct.edu.in/resources/cism/module1.pdf',
      due_date: null,
      max_points: 100
    },
    {
      subject_id: appdevSubId,
      posted_by: vaishnaviId,
      post_type: 'ASSIGNMENT',
      title: 'Sprint 1 Project: REST API Integration & Responsive UI State Architecture (Sec G)',
      content: 'Develop the frontend user interface for campus event ticketing with offline caching, responsive layouts, and authentication tokens.',
      attachment_name: 'AppDev_Sprint1_Brief.pdf',
      attachment_url: 'https://skct.edu.in/resources/appdev/sprint1.pdf',
      due_date: '2026-12-28 23:59:00',
      max_points: 100
    },
    {
      subject_id: appdevSubId,
      posted_by: vaishnaviId,
      post_type: 'MATERIAL',
      title: 'Modern Mobile & Web App Engineering: Component Design Patterns & Hooks (Sec G)',
      content: 'Architectural patterns for scalable web & mobile applications: state management, hooks, memoization, and API middleware.',
      attachment_name: 'React_State_Patterns.pdf',
      attachment_url: 'https://skct.edu.in/resources/appdev/patterns.pdf',
      due_date: null,
      max_points: 100
    },
    {
      subject_id: twmSubId,
      posted_by: edwinId,
      post_type: 'ANNOUNCEMENT',
      title: 'Welcome to Semester V: Section G Tutor Ward Session & Academic Action Plan',
      content: 'Dear students of Section G, welcome to Semester V. Our weekly Tutor Ward Meet (TWM) will take place every Day Order IV Period V. Review your semester roadmaps.',
      attachment_name: 'III_IT_G_Academic_Calendar.pdf',
      attachment_url: 'https://skct.edu.in/resources/twm/calendar.pdf',
      due_date: null,
      max_points: 100
    }
  ];

  for (const p of posts) {
    const existing = await pool.query(
      'SELECT id FROM classroom_posts WHERE section_id = $1 AND title = $2',
      [secGId, p.title]
    );
    if (existing.rows.length === 0) {
      await pool.query(`
        INSERT INTO classroom_posts (
          section_id, subject_id, posted_by, post_type, title, content,
          attachment_name, attachment_url, due_date, max_points
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      `, [
        secGId, p.subject_id, p.posted_by, p.post_type, p.title, p.content,
        p.attachment_name, p.attachment_url, p.due_date, p.max_points
      ]);
      console.log('Inserted Section G post:', p.title);
    } else {
      console.log('Already exists:', p.title);
    }
  }

  console.log('Section G classroom posts seeded successfully!');
  pool.end();
}

seedSectionG().catch(err => {
  console.error(err);
  process.exit(1);
});

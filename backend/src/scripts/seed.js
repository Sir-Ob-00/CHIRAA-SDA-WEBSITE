import { completeWebsiteDefaults } from '../utils/website-defaults.js'
import bcrypt from 'bcryptjs'
import { pool, withTransaction } from '../config/db.js'
import { env } from '../config/env.js'

await withTransaction(async client => {
  await client.query("INSERT INTO districts (id,name,location) VALUES ('chiraa','Chiraa District SDA','Chiraa, Ghana') ON CONFLICT (id) DO NOTHING")
  await client.query("INSERT INTO settings (id,district_label,support_email,show_reminders) VALUES (1,'Chiraa District SDA','support@example.com',true) ON CONFLICT (id) DO NOTHING")
  await client.query("INSERT INTO congregations (id,district_id,name,code,location,status) VALUES ('cedar','chiraa','Central Church','CEDAR','Demo community A','Active'),('river','chiraa','Newtown Church','RIVER','Demo community B','Active'),('hill','chiraa','Maranatha Church','HILL','Demo community C','Active') ON CONFLICT (id) DO NOTHING")
  await client.query("INSERT INTO departments (id,name,full_name,status) VALUES ('ay','AY','Adventist Youth','Active'),('sabbath-school','Sabbath School','Sabbath School','Active'),('women','Women','Women''s Ministry','Active'),('men','Men','Men''s Ministry','Active'),('children','Children','Children''s Ministry','Active'),('music','Music','Music Department','Active') ON CONFLICT (id) DO NOTHING")
  await client.query("INSERT INTO reporting_periods (id,label,starts_on,ends_on,status) VALUES ('2026-09','September 2026','2026-09-01','2026-09-30','Closed'),('2026-11','November 2026','2026-11-01','2026-11-30','Closed'),('2026-12','December 2026','2026-12-01','2026-12-31','Open'),('2027-01','January 2027','2027-01-01','2027-01-31','Upcoming') ON CONFLICT (id) DO NOTHING")
  await client.query("INSERT INTO reporting_quarters (id,label,starts_on,ends_on,period_ids) VALUES ('2026-Q3','Q3 2026','2026-07-01','2026-09-30','{2026-09}'),('2026-Q4','Q4 2026','2026-10-01','2026-12-31','{2026-10,2026-11,2026-12}'),('2027-Q1','Q1 2027','2027-01-01','2027-03-31','{2027-01,2027-02,2027-03}') ON CONFLICT (id) DO NOTHING")

  const hash = await bcrypt.hash(env.seedPassword, 12)
  const roles = [
    ['system-admin','System Administrator','admin'],
    ['district-pastor','District Pastor','pastor'],
    ['district-clerk','District Clerk','district-clerk'],
    ['local-church-clerk','Local Church Clerk','cedar-clerk'],
    ['district-treasury','District Treasury Officer','district-treasury'],
    ['local-treasurer','Local Church Treasurer','cedar-treasurer'],
    ['district-department-leader','District Department Leader','district-ay-leader'],
    ['local-department-leader','Local Department Leader','cedar-ay-leader'],
  ]
  for (const [role, name, slug] of roles) {
    const officerId = `officer-${slug}`
    const email = slug === 'admin' ? 'admin@example.com' : `${slug}@example.com`
    await client.query(`
      INSERT INTO officers (id,name,email,password_hash,status)
      VALUES ($1,$2,$3,$4,'Active')
      ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,email=EXCLUDED.email,password_hash=EXCLUDED.password_hash,status='Active'
    `, [officerId, `Sample ${name}`, email, hash])
    const local = ['local-church-clerk','local-treasurer','local-department-leader'].includes(role)
    const districtDepartment = role === 'district-department-leader'
    await client.query(`
      INSERT INTO role_assignments (officer_id,role,district_id,church_id,department_id,status)
      VALUES ($1,$2,'chiraa',$3,$4,'Active')
      ON CONFLICT DO NOTHING
    `, [officerId, role, local ? 'cedar' : null, role.endsWith('department-leader') ? 'ay' : null])
  }

  for (let i = 1; i <= 12; i++) {
    const church = ['cedar','cedar','cedar','cedar','river','river','river','river','hill','hill','hill','hill'][i - 1]
    await client.query(`
      INSERT INTO members (id,church_id,department_id,name,email,status,joined_on,notes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      ON CONFLICT (id) DO NOTHING
    `, [`m${i}`, church, ['ay','sabbath-school','women','men','children','music'][i % 6], `Demo Member ${String(i).padStart(3, '0')}`, `member${i}@example.com`, i % 4 === 0 ? 'Inactive' : 'Active', '2025-01-01', 'Fictional membership register entry.'])
  }

  await client.query(`
    INSERT INTO treasury_entries (church_id,kind,category,amount_minor,currency,date,reference,giver,note)
    VALUES
      ('cedar','Receipt','Tithe',45000,'GHS','2026-12-05','RCPT-CED-1205-01','Sample Member 001','Fictional giving entry'),
      ('cedar','Receipt','Sabbath offering',32000,'GHS','2026-12-05','RCPT-CED-1205-02','Sample Member 002','Fictional giving entry'),
      ('cedar','Receipt','Special giving',32500,'GHS','2026-12-12','RCPT-CED-1212-01','Sample Member 003','Fictional giving entry'),
      ('cedar','Expense','Programme supplies',18000,'GHS','2026-12-05','PAY-CED-1205-01','','Fictional expense'),
      ('cedar','Expense','Printing',9500,'GHS','2026-12-12','PAY-CED-1212-01','','Fictional expense'),
      ('river','Receipt','Tithe and offering',86000,'GHS','2026-12-05','RCPT-RIV-1205-01','Sample Member 005','Fictional giving entry'),
      ('river','Expense','Meeting materials',21000,'GHS','2026-12-08','PAY-RIV-1208-01','','Fictional expense'),
      ('hill','Receipt','Sabbath offering',64000,'GHS','2026-12-06','RCPT-HIL-1206-01','Sample Member 009','Fictional giving entry'),
      ('hill','Expense','Children''s programme supplies',12000,'GHS','2026-12-06','PAY-HIL-1206-01','','Fictional expense')
    ON CONFLICT DO NOTHING
  `)

  await client.query(`
    INSERT INTO treasury_documents (church_id,period_id,title,date,category,reference,status,amount_minor,note)
    VALUES
      ('cedar','2026-12','Offering count sheet','2026-12-05','Receipt support','DOC-CED-1205-01','Attached',77000,'Fictional sample document'),
      ('cedar','2026-12','Programme supplies receipt','2026-12-12','Expense support','DOC-CED-1212-01','Attached',18000,'Fictional sample document'),
      ('river','2026-12','Offering summary sheet','2026-12-05','Receipt support','DOC-RIV-1205-01','Pending',86000,'Fictional sample document'),
      ('hill','2026-12','Children''s supplies receipt','2026-12-06','Expense support','DOC-HIL-1206-01','Attached',12000,'Fictional sample document')
  `)

  await completeWebsiteDefaults(client)
})
await pool.end()
console.log(`Seed complete. Local password: ${env.seedPassword}`)

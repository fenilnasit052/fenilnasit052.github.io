-- Support Desk Analytics | SQLite sample project
-- Synthetic data only. Run: sqlite3 support.db < support-database.sql
PRAGMA foreign_keys = ON;
BEGIN;
DROP TABLE IF EXISTS tickets;
DROP TABLE IF EXISTS agents;
DROP TABLE IF EXISTS customers;
CREATE TABLE customers (
    customer_id INTEGER PRIMARY KEY,
    customer_name TEXT NOT NULL,
    region TEXT NOT NULL
);
CREATE TABLE agents (
    agent_id INTEGER PRIMARY KEY,
    agent_name TEXT NOT NULL,
    specialty TEXT NOT NULL
);
CREATE TABLE tickets (
    ticket_id INTEGER PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
    agent_id INTEGER REFERENCES agents(agent_id),
    category TEXT NOT NULL,
    priority TEXT NOT NULL CHECK(priority IN ('Low','Medium','High','Critical')),
    status TEXT NOT NULL CHECK(status IN ('Open','In Progress','Resolved')),
    created_at TEXT NOT NULL,
    resolved_at TEXT,
    CHECK((status = 'Resolved') = (resolved_at IS NOT NULL)),
    CHECK(resolved_at IS NULL OR resolved_at >= created_at)
);
CREATE INDEX idx_tickets_status ON tickets(status, priority);
CREATE INDEX idx_tickets_agent ON tickets(agent_id);
INSERT INTO customers VALUES
(1,'Sample Customer A','South'),(2,'Sample Customer B','West'),
(3,'Sample Customer C','North'),(4,'Sample Customer D','South');
INSERT INTO agents VALUES
(1,'Agent A','Application'),(2,'Agent B','Database'),(3,'Agent C','Network');
INSERT INTO tickets VALUES
(101,1,1,'Login','High','Resolved','2026-12-27 09:00','2026-12-27 10:00'),
(102,2,2,'Reporting','Medium','Resolved','2026-12-27 10:00','2026-12-27 12:30'),
(103,3,3,'Connectivity','Critical','In Progress','2026-12-28 11:00',NULL),
(104,4,1,'Application','Low','Open','2026-12-28 13:00',NULL),
(105,1,2,'Data Validation','High','Resolved','2026-12-28 15:00','2026-12-28 18:00'),
(106,3,NULL,'Account','Medium','Open','2026-12-29 09:00',NULL);
COMMIT;
-- Q1: open work queue, highest priority first
SELECT t.ticket_id, c.customer_name, t.category, t.priority, t.status,
       COALESCE(a.agent_name,'Unassigned') AS agent
FROM tickets t JOIN customers c USING(customer_id)
LEFT JOIN agents a USING(agent_id)
WHERE t.status <> 'Resolved'
ORDER BY CASE t.priority WHEN 'Critical' THEN 1 WHEN 'High' THEN 2 WHEN 'Medium' THEN 3 ELSE 4 END,t.created_at;
-- Q2: ticket volume and resolution rate by category
SELECT category, COUNT(*) AS total, SUM(status='Resolved') AS resolved,
       ROUND(100.0*SUM(status='Resolved')/COUNT(*),1) AS resolution_pct
FROM tickets GROUP BY category ORDER BY total DESC, category;
-- Q3: workload by agent, including agents with zero tickets
SELECT a.agent_name,COUNT(t.ticket_id) AS assigned,
       SUM(CASE WHEN t.status <> 'Resolved' THEN 1 ELSE 0 END) AS outstanding
FROM agents a LEFT JOIN tickets t USING(agent_id)
GROUP BY a.agent_id ORDER BY outstanding DESC,a.agent_id;
-- Q4: average resolution time by agent
SELECT a.agent_name,ROUND(AVG((julianday(t.resolved_at)-julianday(t.created_at))*24),2) AS avg_hours
FROM tickets t JOIN agents a USING(agent_id)
WHERE t.status='Resolved' GROUP BY a.agent_id;
-- Q5: regional support volume
SELECT c.region,COUNT(t.ticket_id) AS ticket_count
FROM customers c LEFT JOIN tickets t USING(customer_id)
GROUP BY c.region ORDER BY ticket_count DESC;

import { boolean, integer, jsonb, pgTable, real, text, timestamp } from "drizzle-orm/pg-core";

export const usersTable = pgTable("specguard_users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  initials: text("initials").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectsTable = pgTable("specguard_projects", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  repository: text("repository"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const documentsTable = pgTable("specguard_documents", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull(),
  name: text("name").notNull(),
  type: text("type").notNull(),
  content: text("content").notNull(),
  size: text("size").notNull(),
  pageCount: integer("page_count").notNull().default(1),
  status: text("status").notNull().default("ready"),
  requirementCount: integer("requirement_count").notNull().default(0),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
});

export const analysesTable = pgTable("specguard_analyses", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull(),
  status: text("status").notNull().default("completed"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  duration: text("duration").notNull().default("0.0s"),
  requirementsExtracted: integer("requirements_extracted").notNull().default(0),
  riskScore: real("risk_score").notNull().default(0),
  findings: jsonb("findings").notNull().default([]),
  graph: jsonb("graph").notNull().default({ nodes: [], edges: [] }),
  agentRuns: jsonb("agent_runs").notNull().default([]),
});

export type User = typeof usersTable.$inferSelect;
export type Project = typeof projectsTable.$inferSelect;
export type Document = typeof documentsTable.$inferSelect;
export type Analysis = typeof analysesTable.$inferSelect;
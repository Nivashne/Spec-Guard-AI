import { randomUUID } from "node:crypto";
import { Router, type IRouter } from "express";
import { and, asc, desc, eq } from "drizzle-orm";
import { db, analysesTable, documentsTable, projectsTable, usersTable } from "@workspace/db";
import {
  AuthSession,
  CreateAnalysisBody,
  CreateAnalysisParams,
  CreateAnalysisResponse,
  CreateDocumentBody,
  CreateDocumentParams,
  CreateDocumentResponse,
  CreateProjectBody,
  CreateProjectResponse,
  GetAnalysesParams,
  GetAnalysesResponse,
  GetAnalysisParams,
  GetAnalysisResponse,
  GetCurrentUserResponse,
  GetDocumentsParams,
  GetDocumentsResponse,
  GetProjectParams,
  GetProjectResponse,
  GetProjectSummaryParams,
  GetProjectSummaryResponse,
  GetProjectsResponse,
  LoginBody,
  LoginResponse,
  RegisterBody,
  RegisterResponse,
} from "@workspace/api-zod";
import { getRequestUser, hashPassword, setSessionCookie, signToken, verifyPassword } from "../lib/auth";
import { runAnalysis } from "../lib/analysis-engine";

const router: IRouter = Router();

function publicUser(user: typeof usersTable.$inferSelect) {
  return { id: user.id, email: user.email, name: user.name, initials: user.initials };
}

async function requireUser(req: Parameters<Parameters<IRouter["get"]>[1]>[0], res: Parameters<Parameters<IRouter["get"]>[1]>[1]): Promise<typeof usersTable.$inferSelect | null> {
  const user = await getRequestUser(req);
  if (!user) {
    res.status(401).json({ error: "Authentication required" });
    return null;
  }
  return user;
}

async function projectFor(id: string, ownerId: string) {
  const [project] = await db.select().from(projectsTable).where(and(eq(projectsTable.id, id), eq(projectsTable.ownerId, ownerId))).limit(1);
  return project;
}

async function serializeProject(project: typeof projectsTable.$inferSelect) {
  const documents = await db.select().from(documentsTable).where(eq(documentsTable.projectId, project.id));
  const analyses = await db.select().from(analysesTable).where(eq(analysesTable.projectId, project.id)).orderBy(desc(analysesTable.createdAt));
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    repository: project.repository,
    documentCount: documents.length,
    findingCount: analyses[0] ? (analyses[0].findings as unknown[]).length : 0,
    riskScore: analyses[0]?.riskScore ?? 0,
    updatedAt: project.updatedAt.toISOString(),
  };
}

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, parsed.data.email.toLowerCase())).limit(1);
  if (existing[0]) { res.status(409).json({ error: "An account with that email already exists" }); return; }
  const name = parsed.data.name.trim();
  const user = { id: `usr_${randomUUID()}`, email: parsed.data.email.toLowerCase(), name, passwordHash: hashPassword(parsed.data.password), initials: name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() };
  await db.insert(usersTable).values(user);
  const project = { id: `prj_${randomUUID()}`, ownerId: user.id, name: "Atlas Platform", description: "Requirements intelligence for the next release", repository: "github.com/acme/atlas-platform" };
  await db.insert(projectsTable).values(project);
  await db.insert(documentsTable).values([
    { id: `doc_${randomUUID()}`, projectId: project.id, name: "platform-requirements.md", type: "Requirements", content: "The platform must require MFA for all admin users. The platform must not require MFA for admin users in the first release. The API gateway shall validate every request. The data layer must encrypt customer records at rest.", size: "4.2 KB", pageCount: 3, requirementCount: 4 },
    { id: `doc_${randomUUID()}`, projectId: project.id, name: "security-policy.pdf", type: "Policy", content: "All admin access shall use MFA. Customer data must be encrypted at rest. The API gateway shall reject requests without a validated token.", size: "892 KB", pageCount: 8, requirementCount: 3 },
  ]);
  const documents = await db.select().from(documentsTable).where(eq(documentsTable.projectId, project.id));
  const report = runAnalysis(documents);
  await db.insert(analysesTable).values({ id: `anl_${randomUUID()}`, projectId: project.id, ...report, status: "completed", duration: "2.8s" });
  const token = signToken(user as typeof usersTable.$inferSelect);
  setSessionCookie(res, token);
  res.status(201).json(RegisterResponse.parse({ token, user: publicUser(user as typeof usersTable.$inferSelect) }));
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, parsed.data.email.toLowerCase())).limit(1);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) { res.status(401).json({ error: "Invalid email or password" }); return; }
  const token = signToken(user);
  setSessionCookie(res, token);
  res.json(LoginResponse.parse({ token, user: publicUser(user) }));
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const user = await requireUser(req, res);
  if (!user) return;
  res.json(GetCurrentUserResponse.parse(publicUser(user)));
});

router.get("/projects", async (req, res): Promise<void> => {
  const user = await requireUser(req, res);
  if (!user) return;
  const projects = await db.select().from(projectsTable).where(eq(projectsTable.ownerId, user.id)).orderBy(desc(projectsTable.updatedAt));
  res.json(GetProjectsResponse.parse(await Promise.all(projects.map(serializeProject))));
});

router.post("/projects", async (req, res): Promise<void> => {
  const user = await requireUser(req, res);
  if (!user) return;
  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const project = { id: `prj_${randomUUID()}`, ownerId: user.id, ...parsed.data, repository: parsed.data.repository ?? null };
  await db.insert(projectsTable).values(project);
  res.status(201).json(CreateProjectResponse.parse(await serializeProject(project as typeof projectsTable.$inferSelect)));
});

router.get("/projects/:projectId", async (req, res): Promise<void> => {
  const params = GetProjectParams.safeParse(req.params);
  const user = await requireUser(req, res);
  if (!user) return;
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const project = await projectFor(params.data.projectId, user.id);
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }
  res.json(GetProjectResponse.parse(await serializeProject(project)));
});

router.get("/projects/:projectId/summary", async (req, res): Promise<void> => {
  const params = GetProjectSummaryParams.safeParse(req.params);
  const user = await requireUser(req, res);
  if (!user) return;
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const project = await projectFor(params.data.projectId, user.id);
  if (!project) { res.status(404).json({ error: "Project not found" }); return; }
  const serialized = await serializeProject(project);
  const documents = await db.select().from(documentsTable).where(eq(documentsTable.projectId, project.id));
  const analyses = await db.select().from(analysesTable).where(eq(analysesTable.projectId, project.id)).orderBy(asc(analysesTable.createdAt));
  const latest = analyses.at(-1);
  const findings = (latest?.findings ?? []) as Array<{ confidence?: number; severity?: string }>;
  const summary = {
    project: serialized,
    totalRequirements: documents.reduce((sum, document) => sum + document.requirementCount, 0),
    contradictions: findings.length,
    criticalFindings: findings.filter((finding) => finding.severity === "critical").length,
    avgConfidence: findings.length ? findings.reduce((sum, finding) => sum + (finding.confidence ?? 0), 0) / findings.length : 0,
    lastRunAt: latest?.createdAt.toISOString() ?? null,
    trend: analyses.slice(-6).map((analysis, index) => ({ label: `Run ${index + 1}`, score: analysis.riskScore, findings: (analysis.findings as unknown[]).length })),
  };
  res.json(GetProjectSummaryResponse.parse(summary));
});

router.get("/projects/:projectId/documents", async (req, res): Promise<void> => {
  const params = GetDocumentsParams.safeParse(req.params);
  const user = await requireUser(req, res);
  if (!user) return;
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  if (!await projectFor(params.data.projectId, user.id)) { res.status(404).json({ error: "Project not found" }); return; }
  const documents = await db.select().from(documentsTable).where(eq(documentsTable.projectId, params.data.projectId)).orderBy(desc(documentsTable.uploadedAt));
  res.json(GetDocumentsResponse.parse(documents.map((document) => ({ ...document, uploadedAt: document.uploadedAt.toISOString() }))));
});

router.post("/projects/:projectId/documents", async (req, res): Promise<void> => {
  const params = CreateDocumentParams.safeParse(req.params);
  const user = await requireUser(req, res);
  if (!user) return;
  const parsed = CreateDocumentBody.safeParse(req.body);
  if (!params.success || !parsed.success) { res.status(400).json({ error: "Invalid document payload" }); return; }
  if (!await projectFor(params.data.projectId, user.id)) { res.status(404).json({ error: "Project not found" }); return; }
  const lines = parsed.data.content.split(/\n|(?<=[.!?])\s+/).filter((line) => line.trim());
  const document = { id: `doc_${randomUUID()}`, projectId: params.data.projectId, name: parsed.data.name, type: parsed.data.type, content: parsed.data.content, size: `${(parsed.data.content.length / 1024).toFixed(1)} KB`, pageCount: parsed.data.pageCount ?? Math.max(1, Math.ceil(lines.length / 5)), status: "ready", requirementCount: lines.filter((line) => /\b(shall|must|should|required|will)\b/i.test(line)).length };
  await db.insert(documentsTable).values(document);
  await db.update(projectsTable).set({ updatedAt: new Date() }).where(eq(projectsTable.id, params.data.projectId));
  res.status(201).json(CreateDocumentResponse.parse({ ...document, uploadedAt: new Date().toISOString() }));
});

router.get("/projects/:projectId/analyses", async (req, res): Promise<void> => {
  const params = GetAnalysesParams.safeParse(req.params);
  const user = await requireUser(req, res);
  if (!user) return;
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  if (!await projectFor(params.data.projectId, user.id)) { res.status(404).json({ error: "Project not found" }); return; }
  const analyses = await db.select().from(analysesTable).where(eq(analysesTable.projectId, params.data.projectId)).orderBy(desc(analysesTable.createdAt));
  res.json(GetAnalysesResponse.parse(analyses.map((analysis) => ({ ...analysis, createdAt: analysis.createdAt.toISOString() }))));
});

router.post("/projects/:projectId/analyses", async (req, res): Promise<void> => {
  const params = CreateAnalysisParams.safeParse(req.params);
  const user = await requireUser(req, res);
  if (!user) return;
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const body = CreateAnalysisBody.safeParse(req.body ?? {});
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }
  if (!await projectFor(params.data.projectId, user.id)) { res.status(404).json({ error: "Project not found" }); return; }
  const allDocuments = await db.select().from(documentsTable).where(eq(documentsTable.projectId, params.data.projectId));
  const selected = body.data.documentIds?.length ? allDocuments.filter((document) => body.data.documentIds?.includes(document.id)) : allDocuments;
  const report = runAnalysis(selected);
  const analysis = { id: `anl_${randomUUID()}`, projectId: params.data.projectId, status: "completed", duration: `${(1.9 + report.findings.length * 0.2).toFixed(1)}s`, ...report };
  await db.insert(analysesTable).values(analysis);
  await db.update(projectsTable).set({ updatedAt: new Date() }).where(eq(projectsTable.id, params.data.projectId));
  res.status(201).json(CreateAnalysisResponse.parse({ ...analysis, createdAt: new Date().toISOString() }));
});

router.get("/projects/:projectId/analyses/:analysisId", async (req, res): Promise<void> => {
  const params = GetAnalysisParams.safeParse(req.params);
  const user = await requireUser(req, res);
  if (!user) return;
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  if (!await projectFor(params.data.projectId, user.id)) { res.status(404).json({ error: "Project not found" }); return; }
  const [analysis] = await db.select().from(analysesTable).where(and(eq(analysesTable.id, params.data.analysisId), eq(analysesTable.projectId, params.data.projectId))).limit(1);
  if (!analysis) { res.status(404).json({ error: "Analysis not found" }); return; }
  res.json(GetAnalysisResponse.parse({ ...analysis, createdAt: analysis.createdAt.toISOString() }));
});

export default router;
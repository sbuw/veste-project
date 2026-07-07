import express from 'express';
import { createServer as createViteServer } from 'vite';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import path from 'path';
import db from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'veste-secret-key-123';
const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());

  // --- Auth Middleware ---
  const authenticateToken = (req: any, res: any, next: any) => {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.status(403).json({ error: 'Forbidden' });
      req.user = user;
      next();
    });
  };

  // --- Curator APIs ---

  app.get('/api/curator/projects', authenticateToken, (req: any, res: any) => {
    try {
      const projects = db.prepare(`
        SELECT p.*, e.title as exchangeTitle,
        (SELECT COUNT(*) FROM applications WHERE projectId = p.id AND status = 'PENDING') as pendingApplicationsCount
        FROM projects p
        LEFT JOIN exchanges e ON p.exchangeId = e.id
        WHERE p.initiatorId = ?
        ORDER BY p.createdAt DESC
      `).all(req.user.id);
      res.json(projects);
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch curator projects' });
    }
  });

  app.get('/api/curator/ideas', authenticateToken, (req: any, res: any) => {
    try {
      const ideas = db.prepare(`
        SELECT * FROM ideas 
        WHERE initiatorId = ? 
        ORDER BY createdAt DESC
      `).all(req.user.id);
      res.json(ideas);
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch curator ideas' });
    }
  });

  app.get('/api/curator/applications', authenticateToken, (req: any, res: any) => {
    try {
      const applications = db.prepare(`
        SELECT a.*, p.title as projectTitle, u.name || ' ' || u.surname as applicantName, u.groupName as applicantGroup, t.name as teamName, pv.roleTitle
        FROM applications a
        JOIN projects p ON a.projectId = p.id
        JOIN users u ON a.userId = u.id
        LEFT JOIN teams t ON a.teamId = t.id
        LEFT JOIN project_vacancies pv ON a.vacancyId = pv.id
        WHERE p.initiatorId = ? OR ? IN ('ADMIN', 'MODERATOR')
        ORDER BY a.createdAt DESC
      `).all(req.user.id, req.user.role);
      res.json(applications);
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch curator applications' });
    }
  });

  app.patch('/api/curator/applications/:id', authenticateToken, (req: any, res: any) => {
    const { status } = req.body;
    try {
      const application: any = db.prepare(`
        SELECT a.*, p.initiatorId, p.id as projectId
        FROM applications a
        JOIN projects p ON a.projectId = p.id
        WHERE a.id = ?
      `).get(req.params.id);

      if (!application) return res.status(404).json({ error: 'Application not found' });
      
      // If we are accepting/rejecting, check if user is curator or admin/moderator
      if (application.initiatorId !== req.user.id && req.user.role !== 'ADMIN' && req.user.role !== 'MODERATOR') {
        console.error(`[Curator] Access denied for user ${req.user.id} on app ${req.params.id}`);
        return res.status(403).json({ error: 'Access denied' });
      }

      const transaction = db.transaction(() => {
        db.prepare('UPDATE applications SET status = ? WHERE id = ?').run(status, req.params.id);

        if (status === 'ACCEPTED') {
          if (application.type === 'SINGLE' && application.vacancyId) {
            db.prepare('UPDATE project_vacancies SET userId = ?, status = ? WHERE id = ?')
              .run(application.userId, 'CLOSED', application.vacancyId);
          } else if (application.type === 'TEAM' && application.teamId) {
            db.prepare('UPDATE projects SET teamId = ? WHERE id = ?')
              .run(application.teamId, application.projectId);
            
            // Optionally close all open vacancies if a team is assigned? 
            // Or just keep them. Usually team replaces individual roles.
          }
        }
      });

      transaction();
      res.json({ success: true });
    } catch (err) {
      console.error('Failed to resolve application:', err);
      res.status(500).json({ error: 'Failed to resolve application' });
    }
  });

  app.post('/api/projects/:id/vacancies', authenticateToken, (req: any, res: any) => {
    const { roleTitle } = req.body;
    console.log(`[Vacancy] Adding to project ${req.params.id}: ${roleTitle}`);
    try {
      const project: any = db.prepare('SELECT initiatorId FROM projects WHERE id = ?').get(req.params.id);
      if (!project) {
        console.error(`[Vacancy] Project ${req.params.id} not found`);
        return res.status(404).json({ error: 'Project not found' });
      }
      if (project.initiatorId !== req.user.id && req.user.role !== 'ADMIN' && req.user.role !== 'MODERATOR') {
        console.error(`[Vacancy] Access denied for user ${req.user.id} on project ${req.params.id}`);
        return res.status(403).json({ error: 'Access denied' });
      }

      db.prepare('INSERT INTO project_vacancies (projectId, roleTitle, status) VALUES (?, ?, ?)')
        .run(req.params.id, roleTitle, 'OPEN');

      res.json({ success: true });
    } catch (err) {
      console.error(`[Vacancy] Addition error:`, err);
      res.status(500).json({ error: 'Failed to add vacancy' });
    }
  });

  app.delete('/api/projects/:projectId/vacancies/:vacancyId', authenticateToken, (req: any, res: any) => {
    console.log(`[Vacancy] Deleting from project ${req.params.projectId}: ${req.params.vacancyId}`);
    try {
      const project: any = db.prepare('SELECT initiatorId FROM projects WHERE id = ?').get(req.params.projectId);
      if (!project) return res.status(404).json({ error: 'Project not found' });
      if (project.initiatorId !== req.user.id && req.user.role !== 'ADMIN' && req.user.role !== 'MODERATOR') {
        return res.status(403).json({ error: 'Access denied' });
      }

      db.prepare('DELETE FROM project_vacancies WHERE id = ? AND projectId = ?')
        .run(req.params.vacancyId, req.params.projectId);

      res.json({ success: true });
    } catch (err) {
      console.error(`[Vacancy] Deletion error:`, err);
      res.status(500).json({ error: 'Failed to delete vacancy' });
    }
  });

  app.patch('/api/curator/projects/:id', authenticateToken, (req: any, res: any) => {
    const { title, customer, problem, solution, result, resources, status } = req.body;
    try {
      const project: any = db.prepare('SELECT initiatorId FROM projects WHERE id = ?').get(req.params.id);
      if (!project) return res.status(404).json({ error: 'Project not found' });
      if (project.initiatorId !== req.user.id && req.user.role !== 'ADMIN' && req.user.role !== 'MODERATOR') {
        return res.status(403).json({ error: 'Access denied' });
      }

      db.prepare(`
        UPDATE projects 
        SET title = ?, customer = ?, problem = ?, solution = ?, result = ?, resources = ?, status = ?
        WHERE id = ?
      `).run(
        title || '', 
        customer || '', 
        problem || '', 
        solution || '', 
        result || '', 
        resources || '', 
        status || 'RECRUITING',
        req.params.id
      );

      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update project' });
    }
  });

  // --- API Routes ---

  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  // Auth: Login
  app.post('/api/auth/login', (req: any, res: any) => {
    const { email, password } = req.body;
    const user: any = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

    if (!user || user.password !== password) {
      return res.status(401).json({ error: 'Введено неверное имя пользователя или пароль' });
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.cookie('token', token, { 
      httpOnly: true, 
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'none',
      secure: true 
    });
    
    const { password: _, ...userWithoutPassword } = user;
    res.json({ user: userWithoutPassword });
  });

  app.post('/api/auth/logout', (req: any, res: any) => {
    res.clearCookie('token', {
      sameSite: 'none',
      secure: true
    });
    res.json({ message: 'Logged out' });
  });

  app.get('/api/auth/me', (req: any, res: any) => {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ error: 'No token' });

    jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
      if (err) return res.status(403).json({ error: 'Invalid token' });
      const user: any = db.prepare('SELECT id, name, surname, email, role, groupName, createdAt FROM users WHERE id = ?').get(decoded.id);
      res.json({ user });
    });
  });

  // Ideas
  app.get('/api/ideas', authenticateToken, (req: any, res: any) => {
    const isModOrAdmin = req.user.role === 'ADMIN' || req.user.role === 'MODERATOR';
    let ideas;
    try {
      if (isModOrAdmin) {
        ideas = db.prepare(`
          SELECT ideas.*, COALESCE(users.name || ' ' || users.surname, 'Система') as initiatorName 
          FROM ideas 
          LEFT JOIN users ON ideas.initiatorId = users.id 
          ORDER BY ideas.createdAt DESC`).all();
      } else {
        ideas = db.prepare(`
          SELECT ideas.*, COALESCE(users.name || ' ' || users.surname, 'Система') as initiatorName 
          FROM ideas 
          LEFT JOIN users ON ideas.initiatorId = users.id 
          WHERE ideas.status = 'APPROVED' OR ideas.initiatorId = ?
          ORDER BY ideas.createdAt DESC`).all(req.user.id);
      }
      console.log(`[API] Ideas fetched for ${req.user.email}: ${ideas.length}`);
      res.json(ideas);
    } catch (err) {
      console.error('[API] Error fetching ideas:', err);
      res.status(500).json({ error: 'Database error' });
    }
  });

  app.post('/api/ideas', authenticateToken, (req: any, res: any) => {
    const { title, customer, problem, solution, result, resources } = req.body;
    const id = Math.floor(100000 + Math.random() * 900000).toString();
    const stmt = db.prepare(`
      INSERT INTO ideas (id, title, customer, problem, solution, result, resources, initiatorId, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')
    `);
    stmt.run(id, title, customer, problem, solution, result, resources, req.user.id);
    res.json({ id });
  });

  app.patch('/api/ideas/:id/status', authenticateToken, (req: any, res: any) => {
    if (req.user.role === 'USER') return res.status(403).json({ error: 'Denied' });
    let { status } = req.body;
    const { rejectionReason } = req.body;
    
    if (status) {
      status = String(status).toUpperCase().trim();
    }
    
    db.prepare('UPDATE ideas SET status = ?, rejectionReason = ? WHERE id = ?').run(status, rejectionReason, req.params.id);
    res.json({ success: true });
  });

  // Moderation: Create Exchange
  app.post('/api/exchanges', authenticateToken, (req: any, res: any) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Access denied' });
    const { title, description, deadline } = req.body;
    const id = Math.random().toString(36).substring(2, 6).toUpperCase() + '-' + Math.floor(100 + Math.random() * 900);
    try {
      db.prepare('INSERT INTO exchanges (id, title, description, deadline) VALUES (?, ?, ?, ?)').run(id, title, description, deadline);
      res.json({ id, title });
    } catch (err) {
      res.status(500).json({ error: 'Failed to create exchange' });
    }
  });

  // Moderation: Users
  app.get('/api/moderation/users', authenticateToken, (req: any, res: any) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Access denied' });
    const users = db.prepare('SELECT id, name, surname, email, role, groupName, createdAt FROM users ORDER BY createdAt DESC').all();
    res.json(users);
  });

  app.patch('/api/moderation/users/:id/role', authenticateToken, (req: any, res: any) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Access denied' });
    const { role } = req.body;
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/moderation/users/:id', authenticateToken, (req: any, res: any) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Access denied' });
    
    // Prevent self-deletion
    if (req.params.id === req.user.id.toString()) {
      return res.status(400).json({ error: 'Вы не можете удалить самого себя' });
    }

    try {
      const transaction = db.transaction(() => {
        // Delete related data first
        db.prepare('DELETE FROM team_members WHERE userId = ?').run(req.params.id);
        db.prepare('DELETE FROM applications WHERE userId = ?').run(req.params.id);
        db.prepare('DELETE FROM team_requests WHERE userId = ?').run(req.params.id);
        // Note: We might want to handle projects/ideas where they are initiators, 
        // but maybe just set them to a "Deleted User" or null if allowed.
        // For now, let's just delete the user.
        db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
      });
      transaction();
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete user' });
    }
  });

  // Moderation: Exchanges Status/Delete
  app.patch('/api/moderation/exchanges/:id/status', authenticateToken, (req: any, res: any) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Access denied' });
    const { status } = req.body;
    db.prepare('UPDATE exchanges SET status = ? WHERE id = ?').run(status, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/moderation/exchanges/:id', authenticateToken, (req: any, res: any) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Access denied' });
    db.prepare('DELETE FROM exchanges WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Moderation: Projects (Enhanced)
  app.get('/api/moderation/projects', authenticateToken, (req: any, res: any) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Access denied' });
    const projects = db.prepare(`
      SELECT p.*, e.title as exchangeTitle, u.name || ' ' || u.surname as initiatorName 
      FROM projects p
      LEFT JOIN exchanges e ON p.exchangeId = e.id
      LEFT JOIN users u ON p.initiatorId = u.id
      ORDER BY p.id DESC
    `).all();
    res.json(projects);
  });

  app.patch('/api/moderation/projects/:id', authenticateToken, (req: any, res: any) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Access denied' });
    const { status, title } = req.body;
    db.prepare('UPDATE projects SET status = ?, title = ? WHERE id = ?').run(status, title, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/moderation/projects/:id', authenticateToken, (req: any, res: any) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Access denied' });
    db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Moderation: Ideas Delete
  app.delete('/api/moderation/ideas/:id', authenticateToken, (req: any, res: any) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Access denied' });
    db.prepare('DELETE FROM ideas WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Moderation: Convert Idea to Project
  app.post('/api/moderation/ideas/:id/convert', authenticateToken, (req: any, res: any) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Access denied' });
    const { exchangeId } = req.body;
    
    try {
      const idea: any = db.prepare('SELECT * FROM ideas WHERE id = ?').get(req.params.id);
      if (!idea) return res.status(404).json({ error: 'Idea not found' });
      if (!exchangeId) return res.status(400).json({ error: 'Exchange selection is required' });

      const id = (100000 + Math.floor(Math.random() * 900000)).toString();
      
      const transaction = db.transaction(() => {
        db.prepare(`
          INSERT INTO projects (id, title, customer, problem, solution, result, resources, exchangeId, initiatorId, ideaId, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'RECRUITING')
        `).run(id, idea.title, idea.customer, idea.problem, idea.solution, idea.result, idea.resources, exchangeId, idea.initiatorId, idea.id);

        // Optionally update idea status if it was not approved yet or just to mark it
        db.prepare('UPDATE ideas SET status = ? WHERE id = ?').run('APPROVED', idea.id);
      });

      transaction();
      res.json({ id, title: idea.title });
    } catch (err) {
      console.error('Failed to convert idea to project:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Moderation: Create Project
  app.post('/api/moderation/projects', authenticateToken, (req: any, res: any) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Access denied' });
    const { title, customer, problem, solution, result, resources, exchangeId } = req.body;
    const id = (100000 + Math.floor(Math.random() * 900000)).toString();
    try {
      db.prepare(`
        INSERT INTO projects (id, title, customer, problem, solution, result, resources, exchangeId, initiatorId, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'RECRUITING')
      `).run(id, title, customer, problem, solution, result, resources, exchangeId, req.user.id);
      res.json({ id, title });
    } catch (err) {
      console.error('Failed to create project:', err);
      res.status(500).json({ error: 'Failed to create project' });
    }
  });

  // Exchanges
  app.get('/api/exchanges', authenticateToken, (req: any, res: any) => {
    console.log('[API] GET /api/exchanges called by', req.user.email);
    const exchanges = db.prepare('SELECT * FROM exchanges ORDER BY deadline DESC').all();
    console.log('[API] Returning exchanges:', exchanges.length);
    res.json(exchanges);
  });

  app.get('/api/exchanges/:id', authenticateToken, (req: any, res: any) => {
    const exchange = db.prepare('SELECT * FROM exchanges WHERE id = ?').get(req.params.id);
    const projects = db.prepare(`
      SELECT p.*, u.name || ' ' || u.surname as initiatorName 
      FROM projects p
      JOIN users u ON p.initiatorId = u.id
      WHERE p.exchangeId = ?
    `).all(req.params.id);
    res.json({ ...(exchange as any), projects });
  });

  // Projects
  app.get('/api/projects/:id', authenticateToken, (req: any, res: any) => {
    const project: any = db.prepare(`
      SELECT p.*, u.name || ' ' || u.surname as initiatorName, u.email as initiatorEmail, t.name as teamName
      FROM projects p
      JOIN users u ON p.initiatorId = u.id
      LEFT JOIN teams t ON p.teamId = t.id
      WHERE p.id = ?
    `).get(req.params.id);
    
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const vacancies = db.prepare(`
      SELECT pv.*, u.name || ' ' || u.surname as userName, u.email as userEmail
      FROM project_vacancies pv
      LEFT JOIN users u ON pv.userId = u.id
      WHERE pv.projectId = ?
    `).all(req.params.id);

    const teamMembers = project.teamId ? db.prepare(`
      SELECT u.id, u.name || ' ' || u.surname as name, u.email
      FROM team_members tm
      JOIN users u ON tm.userId = u.id
      WHERE tm.teamId = ?
    `).all(project.teamId) : [];

    const tasks = db.prepare('SELECT * FROM tasks WHERE projectId = ? ORDER BY createdAt DESC').all(req.params.id);
    
    res.json({ ...(project as any), vacancies, tasks, teamMembers });
  });

  // Applications
  app.post('/api/applications', authenticateToken, (req: any, res: any) => {
    const { projectId, teamId, vacancyId, message, type } = req.body;
    
    const stmt = db.prepare(`
      INSERT INTO applications (projectId, userId, teamId, vacancyId, message, type, status)
      VALUES (?, ?, ?, ?, ?, ?, 'PENDING')
    `);
    stmt.run(projectId, req.user.id, teamId, vacancyId, message, type);
    res.json({ success: true });
  });

  // Teams
  app.get('/api/teams', authenticateToken, (req: any, res: any) => {
    const teams = db.prepare(`
      SELECT t.*, (SELECT COUNT(*) FROM team_members WHERE teamId = t.id) as memberCount
      FROM teams t
    `).all();
    res.json(teams);
  });

  app.get('/api/teams/:id', authenticateToken, (req: any, res: any) => {
    const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(req.params.id);
    const members = db.prepare(`
      SELECT u.id, u.name, u.surname, u.email, u.groupName, tm.role
      FROM team_members tm
      JOIN users u ON tm.userId = u.id
      WHERE tm.teamId = ?
    `).all(req.params.id);

    const projects = db.prepare(`
      SELECT p.*, 'ACCEPTED' as applicationStatus
      FROM projects p
      WHERE p.teamId = ?
      UNION ALL
      SELECT p.*, a.status as applicationStatus
      FROM applications a
      JOIN projects p ON a.projectId = p.id
      WHERE a.teamId = ? AND a.type = 'TEAM' AND a.status != 'ACCEPTED'
    `).all(req.params.id, req.params.id);

    res.json({ ...(team as any), members, projects });
  });

  app.post('/api/teams', authenticateToken, (req: any, res: any) => {
    const { name, description, maxMembers } = req.body;
    const inTeam = db.prepare('SELECT * FROM team_members WHERE userId = ?').get(req.user.id);
    if (inTeam) return res.status(400).json({ error: 'Вы уже состоите в команде' });

    const teamId = Math.random().toString(36).substring(2, 9).toUpperCase();
    const inviteCode = Math.random().toString(36).substring(2, 12).toUpperCase();

    const insertTeam = db.prepare('INSERT INTO teams (id, name, description, maxMembers, leaderId, inviteCode) VALUES (?, ?, ?, ?, ?, ?)');
    const insertMember = db.prepare('INSERT INTO team_members (teamId, userId, role) VALUES (?, ?, ?)');

    const transaction = db.transaction(() => {
      insertTeam.run(teamId, name, description, maxMembers, req.user.id, inviteCode);
      insertMember.run(teamId, req.user.id, 'LEADER');
    });
    
    transaction();
    res.json({ id: teamId });
  });

  app.post('/api/teams/:id/join', authenticateToken, (req: any, res: any) => {
    const { message } = req.body;
    const teamId = req.params.id;
    const userId = req.user.id;

    // Check if team exists
    const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(teamId);
    if (!team) return res.status(404).json({ error: 'Команда не найдена' });

    // Check if user already in a team
    const inTeam = db.prepare('SELECT * FROM team_members WHERE userId = ?').get(userId);
    if (inTeam) return res.status(400).json({ error: 'Вы уже состоите в команде' });

    // Check if user already has a pending request
    const existingRequest = db.prepare('SELECT * FROM team_requests WHERE teamId = ? AND userId = ? AND status = ?').get(teamId, userId, 'PENDING');
    if (existingRequest) return res.status(400).json({ error: 'Заявка уже на рассмотрении' });

    db.prepare('INSERT INTO team_requests (teamId, userId, message) VALUES (?, ?, ?)')
      .run(teamId, userId, message || '');

    res.json({ success: true, message: 'Заявка на вступление отправлена' });
  });

  app.get('/api/teams/:id/requests', authenticateToken, (req: any, res: any) => {
    const team: any = db.prepare('SELECT * FROM teams WHERE id = ?').get(req.params.id);
    if (!team) return res.status(404).json({ error: 'Team not found' });
    if (team.leaderId !== req.user.id) return res.status(403).json({ error: 'Access denied' });

    const requests = db.prepare(`
      SELECT tr.*, u.name, u.surname, u.groupName, u.email
      FROM team_requests tr
      JOIN users u ON tr.userId = u.id
      WHERE tr.teamId = ? AND tr.status = 'PENDING'
    `).all(req.params.id);
    
    res.json(requests);
  });

  app.post('/api/teams/:id/requests/:requestId/resolve', authenticateToken, (req: any, res: any) => {
    const { action } = req.body; // 'ACCEPT' or 'REJECT'
    const team: any = db.prepare('SELECT * FROM teams WHERE id = ?').get(req.params.id);
    if (!team) return res.status(404).json({ error: 'Team not found' });
    if (team.leaderId !== req.user.id) return res.status(403).json({ error: 'Access denied' });

    const request: any = db.prepare('SELECT * FROM team_requests WHERE id = ?').get(req.params.requestId);
    if (!request || request.status !== 'PENDING') return res.status(404).json({ error: 'Request not found' });

    if (action === 'ACCEPT') {
      const memberCount: any = db.prepare('SELECT COUNT(*) as count FROM team_members WHERE teamId = ?').get(team.id);
      if (memberCount.count >= team.maxMembers) {
        return res.status(400).json({ error: 'Команда заполнена' });
      }

      const checkInTeam = db.prepare('SELECT * FROM team_members WHERE userId = ?').get(request.userId);
      if (checkInTeam) {
        db.prepare('UPDATE team_requests SET status = ? WHERE id = ?').run('REJECTED', request.id);
        return res.status(400).json({ error: 'Пользователь уже вступил в другую команду' });
      }

      const transaction = db.transaction(() => {
        db.prepare('INSERT INTO team_members (teamId, userId, role) VALUES (?, ?, ?)').run(team.id, request.userId, 'MEMBER');
        db.prepare('UPDATE team_requests SET status = ? WHERE id = ?').run('ACCEPTED', request.id);
        // Reject all other pending requests for this user
        db.prepare("UPDATE team_requests SET status = 'REJECTED' WHERE userId = ? AND status = 'PENDING'").run(request.userId);
      });
      transaction();
    } else {
      db.prepare('UPDATE team_requests SET status = ? WHERE id = ?').run('REJECTED', request.id);
    }

    res.json({ success: true });
  });

  app.delete('/api/teams/:id/members/:userId', authenticateToken, (req: any, res: any) => {
    const team: any = db.prepare('SELECT * FROM teams WHERE id = ?').get(req.params.id);
    if (!team) return res.status(404).json({ error: 'Team not found' });
    if (team.leaderId !== req.user.id) return res.status(403).json({ error: 'Only leader can remove members' });
    if (req.params.userId === team.leaderId) return res.status(400).json({ error: 'Leader cannot be removed' });

    db.prepare('DELETE FROM team_members WHERE teamId = ? AND userId = ?').run(team.id, req.params.userId);
    res.json({ success: true });
  });

  app.post('/api/teams/:id/leave', authenticateToken, (req: any, res: any) => {
    const team: any = db.prepare('SELECT * FROM teams WHERE id = ?').get(req.params.id);
    if (!team) return res.status(404).json({ error: 'Team not found' });
    
    if (team.leaderId === req.user.id) {
       return res.status(400).json({ error: 'Лидер не может покинуть команду. Сначала передайте лидерство или расформируйте команду.' });
    }

    const inTeam = db.prepare('SELECT * FROM team_members WHERE teamId = ? AND userId = ?').get(req.params.id, req.user.id);
    if (!inTeam) return res.status(400).json({ error: 'Вы не состоите в этой команде' });

    db.prepare('DELETE FROM team_members WHERE teamId = ? AND userId = ?').run(req.params.id, req.user.id);
    res.json({ success: true });
  });

  app.patch('/api/teams/:id', authenticateToken, (req: any, res: any) => {
    const { name, description, maxMembers } = req.body;
    const team: any = db.prepare('SELECT * FROM teams WHERE id = ?').get(req.params.id);
    if (!team) return res.status(404).json({ error: 'Team not found' });
    if (team.leaderId !== req.user.id) return res.status(403).json({ error: 'Only leader can edit team' });

    db.prepare('UPDATE teams SET name = ?, description = ?, maxMembers = ? WHERE id = ?')
      .run(name || team.name, description || team.description, maxMembers || team.maxMembers, team.id);
    
    res.json({ success: true });
  });

  // Tasks
  app.get('/api/projects/:projectId/tasks', authenticateToken, (req: any, res: any) => {
    const tasks = db.prepare('SELECT * FROM tasks WHERE projectId = ? ORDER BY createdAt DESC').all(req.params.projectId);
    res.json(tasks);
  });

  app.post('/api/tasks', authenticateToken, (req: any, res: any) => {
    const { projectId, title, description, status } = req.body;
    try {
      const result = db.prepare('INSERT INTO tasks (projectId, title, description, status) VALUES (?, ?, ?, ?)')
        .run(projectId, title, description || '', status || 'TODO');
      res.json({ id: result.lastInsertRowid, success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to create task' });
    }
  });

  app.patch('/api/tasks/:id', authenticateToken, (req: any, res: any) => {
    const { status, title, description } = req.body;
    const task: any = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    db.prepare('UPDATE tasks SET status = ?, title = ?, description = ? WHERE id = ?')
      .run(status || task.status, title || task.title, description || task.description, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/tasks/:id', authenticateToken, (req: any, res: any) => {
    db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Profile Data
  app.get('/api/profile/activity', authenticateToken, (req: any, res: any) => {
    const userId = req.user.id;
    const applications = db.prepare(`
      SELECT a.*, p.title as projectTitle 
      FROM applications a
      JOIN projects p ON a.projectId = p.id
      WHERE a.userId = ?
    `).all(userId);
    
    const projects = db.prepare(`
      SELECT p.*, 'SOLO' as memberType 
      FROM projects p
      JOIN project_vacancies pv ON p.id = pv.projectId
      WHERE pv.userId = ?
      UNION
      SELECT p.*, 'TEAM' as memberType
      FROM projects p
      JOIN team_members tm ON p.teamId = tm.teamId
      WHERE tm.userId = ?
      UNION
      SELECT p.*, 'INITIATOR' as memberType
      FROM projects p
      WHERE p.initiatorId = ?
    `).all(userId, userId, userId);

    const team = db.prepare(`
      SELECT t.*, tm.role 
      FROM team_members tm
      JOIN teams t ON tm.teamId = t.id
      WHERE tm.userId = ?
    `).get(userId);

    const ideas = db.prepare('SELECT * FROM ideas WHERE initiatorId = ?').all(userId);

    res.json({ applications, projects, team, ideas });
  });

  // Update user profile
  app.patch('/api/profile', authenticateToken, (req: any, res: any) => {
    const { name, surname, groupName } = req.body;
    try {
      db.prepare('UPDATE users SET name = ?, surname = ?, groupName = ? WHERE id = ?')
        .run(name, surname, groupName, req.user.id);
      
      const updatedUser: any = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
      if (!updatedUser) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Re-sign token with updated info
      const newToken = jwt.sign({ id: updatedUser.id, email: updatedUser.email, role: updatedUser.role }, JWT_SECRET, { expiresIn: '7d' });
      res.cookie('token', newToken, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });

      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (err) {
      console.error('Profile update error:', err);
      res.status(500).json({ error: 'Update failed' });
    }
  });

  // Debug stats
  app.get('/api/debug/stats', (req: any, res: any) => {
    try {
      const users = db.prepare('SELECT COUNT(*) as count FROM users').get() as any;
      const ideas = db.prepare('SELECT COUNT(*) as count FROM ideas').get() as any;
      const exchanges = db.prepare('SELECT COUNT(*) as count FROM exchanges').get() as any;
      const teams = db.prepare('SELECT COUNT(*) as count FROM teams').get() as any;
      const projects = db.prepare('SELECT COUNT(*) as count FROM projects').get() as any;
      res.json({ 
        users: users.count, 
        ideas: ideas.count, 
        exchanges: exchanges.count, 
        teams: teams.count,
        projects: projects.count
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'DB Error' });
    }
  });

  app.get('/api/users/:id', authenticateToken, (req: any, res: any) => {
    const user: any = db.prepare('SELECT id, name, surname, groupName, email FROM users WHERE id = ?').get(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    const team = db.prepare(`
      SELECT t.name 
      FROM team_members tm
      JOIN teams t ON tm.teamId = t.id
      WHERE tm.userId = ?
    `).get(req.params.id);
    
    res.json({ ...(user as any), teamName: team ? (team as any).name : null });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
    const exCount = db.prepare('SELECT COUNT(*) as cl FROM exchanges').get() as any;
    const usersCount = db.prepare('SELECT COUNT(*) as cu FROM users').get() as any;
    const ideasCount = db.prepare('SELECT COUNT(*) as ci FROM ideas').get() as any;
    console.log('[STARTUP DB STATS]', { exchanges: exCount.cl, users: usersCount.cu, ideas: ideasCount.ci });
  });
}

startServer();

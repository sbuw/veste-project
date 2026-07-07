import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = path.resolve(process.cwd(), 'veste.db');
const db = new Database(dbPath);

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    role TEXT CHECK(role IN ('ADMIN', 'MODERATOR', 'USER')) DEFAULT 'USER',
    name TEXT NOT NULL,
    surname TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    groupName TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS ideas (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    customer TEXT,
    problem TEXT NOT NULL,
    solution TEXT NOT NULL,
    result TEXT NOT NULL,
    resources TEXT NOT NULL,
    initiatorId TEXT NOT NULL,
    status TEXT CHECK(status IN ('PENDING', 'APPROVED', 'REJECTED')) DEFAULT 'PENDING',
    rejectionReason TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(initiatorId) REFERENCES users(id)
  );
`);

// Migration for existing tables
try { db.exec("ALTER TABLE ideas ADD COLUMN status TEXT CHECK(status IN ('PENDING', 'APPROVED', 'REJECTED')) DEFAULT 'PENDING'"); } catch(e) {}
try { db.exec("ALTER TABLE ideas ADD COLUMN rejectionReason TEXT"); } catch(e) {}
try { db.exec("UPDATE ideas SET status = 'PENDING' WHERE status IS NULL OR status = ''"); } catch(e) {}
try { db.exec("ALTER TABLE projects ADD COLUMN ideaId TEXT"); } catch(e) {}

db.exec(`
  CREATE TABLE IF NOT EXISTS exchanges (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    deadline DATETIME NOT NULL,
    status TEXT CHECK(status IN ('ACTIVE', 'CLOSED')) DEFAULT 'ACTIVE'
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    customer TEXT,
    problem TEXT NOT NULL,
    solution TEXT NOT NULL,
    result TEXT NOT NULL,
    resources TEXT NOT NULL,
    exchangeId TEXT NOT NULL,
    teamId TEXT,
    status TEXT CHECK(status IN ('RECRUITING', 'IN_PROGRESS', 'COMPLETED')) DEFAULT 'RECRUITING',
    initiatorId TEXT NOT NULL,
    ideaId TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(exchangeId) REFERENCES exchanges(id),
    FOREIGN KEY(initiatorId) REFERENCES users(id),
    FOREIGN KEY(teamId) REFERENCES teams(id)
  );

  CREATE TABLE IF NOT EXISTS teams (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    maxMembers INTEGER DEFAULT 5,
    leaderId TEXT NOT NULL,
    inviteCode TEXT UNIQUE NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(leaderId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS team_members (
    teamId TEXT NOT NULL,
    userId TEXT NOT NULL,
    role TEXT CHECK(role IN ('LEADER', 'MEMBER')) DEFAULT 'MEMBER',
    PRIMARY KEY(teamId, userId),
    FOREIGN KEY(teamId) REFERENCES teams(id) ON DELETE CASCADE,
    FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS project_vacancies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    projectId TEXT NOT NULL,
    roleTitle TEXT NOT NULL,
    status TEXT CHECK(status IN ('OPEN', 'CLOSED')) DEFAULT 'OPEN',
    userId TEXT,
    FOREIGN KEY(projectId) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY(userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    projectId TEXT NOT NULL,
    userId TEXT NOT NULL,
    teamId TEXT,
    vacancyId INTEGER,
    message TEXT,
    status TEXT CHECK(status IN ('PENDING', 'ACCEPTED', 'REJECTED')) DEFAULT 'PENDING',
    type TEXT CHECK(type IN ('SINGLE', 'TEAM')) NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(projectId) REFERENCES projects(id),
    FOREIGN KEY(userId) REFERENCES users(id),
    FOREIGN KEY(teamId) REFERENCES teams(id),
    FOREIGN KEY(vacancyId) REFERENCES project_vacancies(id)
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    projectId TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT CHECK(status IN ('TODO', 'DOING', 'DONE')) DEFAULT 'TODO',
    assigneeId TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(projectId) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY(assigneeId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS team_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teamId TEXT NOT NULL,
    userId TEXT NOT NULL,
    message TEXT,
    status TEXT CHECK(status IN ('PENDING', 'ACCEPTED', 'REJECTED')) DEFAULT 'PENDING',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(teamId) REFERENCES teams(id) ON DELETE CASCADE,
    FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// Seed if data is from old version or empty
const countExchanges = db.prepare('SELECT COUNT(*) as count FROM exchanges').get() as any;
const countUsers = db.prepare('SELECT COUNT(*) as count FROM users').get() as any;

// Trigger re-seed if we have the old data or if it's empty
const oldSeedCheck = db.prepare('SELECT id FROM exchanges WHERE title = ?').get('ЛЕТНЯЯ ПРАКТИКА 2026');

if (countExchanges.count <= 2 || oldSeedCheck) {
  console.log('[DB] Re-seeding database with V3 (Rich Content Update)...');
  
  // Clear everything EXCEPT users
  db.exec('PRAGMA foreign_keys = OFF;');
  db.exec('DELETE FROM team_requests; DELETE FROM tasks; DELETE FROM team_members; DELETE FROM teams; DELETE FROM project_vacancies; DELETE FROM projects; DELETE FROM ideas; DELETE FROM exchanges; DELETE FROM applications;');
  db.exec('PRAGMA foreign_keys = ON;');

  // Ensure initial users exist if table is empty
  if (countUsers.count === 0) {
    const seedUsers = [
      { id: '1000000', role: 'ADMIN', name: 'Александр', surname: 'Гордеев', email: 'admin@veste.app', password: 'password', groupName: 'Офис' },
      { id: '1000001', role: 'ADMIN', name: 'Админ', surname: 'Тест', email: 'esivolap1@gmail.com', password: 'password', groupName: 'Департамент' },
      { id: '2000000', role: 'MODERATOR', name: 'Максим', surname: 'Петров', email: 'mod@veste.app', password: 'password', groupName: 'Кураторы' },
      { id: '3000000', role: 'USER', name: 'Иван', surname: 'Иванов', email: 'user@veste.app', password: 'password', groupName: 'БИВ221' },
      { id: '3000001', role: 'USER', name: 'Петр', surname: 'Сергеев', email: 'user2@veste.app', password: 'password', groupName: 'БИВ221' },
      { id: '3000002', role: 'USER', name: 'Елена', surname: 'Смирнова', email: 'elena@veste.app', password: 'password', groupName: 'БИВ222' },
      { id: '3000003', role: 'USER', name: 'Алексей', surname: 'Волков', email: 'alex@veste.app', password: 'password', groupName: 'БИВ221' },
      { id: '3000004', role: 'USER', name: 'Мария', surname: 'Кузнецова', email: 'maria@veste.app', password: 'password', groupName: 'БИВ223' },
      { id: '3000005', role: 'USER', name: 'Дмитрий', surname: 'Орлов', email: 'dmitry@veste.app', password: 'password', groupName: 'БИВ222' },
      { id: '3000006', role: 'USER', name: 'Анна', surname: 'Павлова', email: 'anna@veste.app', password: 'password', groupName: 'БИВ223' },
      { id: '3000007', role: 'USER', name: 'Сергей', surname: 'Морозов', email: 'sergey@veste.app', password: 'password', groupName: 'БИВ221' },
      { id: '3000008', role: 'USER', name: 'Ольга', surname: 'Попова', email: 'olga@veste.app', password: 'password', groupName: 'БИВ222' },
      { id: '3000009', role: 'USER', name: 'Кирилл', surname: 'Степанов', email: 'kirill@veste.app', password: 'password', groupName: 'БИВ223' }
    ];

    const stmt = db.prepare('INSERT INTO users (id, role, name, surname, email, password, groupName) VALUES (?, ?, ?, ?, ?, ?, ?)');
    for (const u of seedUsers) {
      stmt.run(u.id, u.role, u.name, u.surname, u.email, u.password, u.groupName);
    }
  }

  // Seed Rich Exchanges
  const seedExchanges = [
    { id: '301', title: 'ОСЕННЯЯ БИРЖА 2026', deadline: '2026-11-20', description: 'Крупнейшая площадка семестра. Фокус на AI, IoT и облачных вычислениях.' },
    { id: '302', title: 'ХАКАТОН: ГОРОДСКАЯ СРЕДА', deadline: '2026-09-10', description: 'Разработка решений для улучшения жизни в мегаполисе. Партнеры: Мэрия Москвы, Яндекс.' },
    { id: '303', title: 'НИР И ВКР: ФИЗИКА И IT', deadline: '2026-10-05', description: 'Специфические задачи на стыке фундаментальных наук и программирования.' }
  ];
  const exStmt = db.prepare('INSERT INTO exchanges (id, title, deadline, description) VALUES (?, ?, ?, ?)');
  seedExchanges.forEach(ex => exStmt.run(ex.id, ex.title, ex.deadline, ex.description));

  // Seed Rich Ideas
  const seedIdeas = [
    { id: '600101', title: 'Система анализа проливов нефти', customer: 'ЭкоКонтроль', problem: 'Задержка в обнаружении утечек на танкерах.', solution: 'Спутниковый мониторинг + Computer Vision.', result: 'Реакция в течение 10 минут.', resources: 'Python, OpenCV, PyTorch', initiatorId: '3000001', status: 'APPROVED' },
    { id: '600102', title: 'Платформа менторства HSE', customer: 'Высшая Школа Экономики', problem: 'Студенты не могут найти наставников для практики.', solution: 'Сервис мэтчинга по навыкам и целям.', result: 'Охват 5000+ участников.', resources: 'Next.js, PostgreSQL, Tailwind', initiatorId: '3000002', status: 'APPROVED' },
    { id: '600103', title: 'Блокчейн-голосование в СНТ', customer: 'Ассоциация дачников', problem: 'Фальсификация протоколов собраний.', solution: 'Распределенный реестр на Hyperledger.', result: 'Прозрачность 100%.', resources: 'Go, Solidity, React', initiatorId: '3000003', status: 'PENDING' },
    { id: '600104', title: 'Умная остановка 2.0', customer: 'МосТранс', problem: 'Вандализм и отсутствие информации.', solution: 'Интерактивные панели с датчиками.', result: 'Снижение ущерба на 40%.', resources: 'C++, Raspberry Pi', initiatorId: '3000000', status: 'APPROVED' }
  ];
  const ideaStmt = db.prepare('INSERT INTO ideas (id, title, customer, problem, solution, result, resources, initiatorId, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  seedIdeas.forEach(i => ideaStmt.run(i.id, i.title, i.customer, i.problem, i.solution, i.result, i.resources, i.initiatorId, i.status));

  // Seed Rich Projects
  const seedProjects = [
    { id: '301001', title: 'Vesta Pro: Enterprise', exchangeId: '301', initiatorId: '1000000', status: 'IN_PROGRESS', customer: 'Внутренняя разработка', problem: 'Текущая система не масштабируется.', solution: 'Переход на микросервисную архитектуру.', result: 'Поддержка до 100к пользователей.', resources: 'NestJS, Docker, Kubernetes, React' },
    { id: '301002', title: 'EcoScan AI', exchangeId: '301', initiatorId: '3000001', status: 'RECRUITING', customer: 'WWF', problem: 'Сложность классификации видов животных на камерах.', solution: 'Нейросеть YOLOv8 для детекции.', result: 'Автоматизация 85% обработки.', resources: 'Python, Flask, PyTorch' },
    { id: '302001', title: 'CityPulse', exchangeId: '302', initiatorId: '3000003', status: 'RECRUITING', customer: 'Мэрия Москвы', problem: 'Неравномерное распределение велопроката.', solution: 'Предиктивная аналитика спроса.', result: 'Оптимизация логистики на 20%.', resources: 'React, Leaflet, Node.js' },
    { id: '302002', title: 'SafetyRoute', exchangeId: '302', initiatorId: '3000005', status: 'IN_PROGRESS', customer: 'СберТех', problem: 'Риск инцидентов на неосвещенных улицах.', solution: 'Маршрутизация с учетом освещенности.', result: 'Снижение ночной преступности.', resources: 'React Native, Mapbox' },
    { id: '303001', title: 'QuantumSim', exchangeId: '303', initiatorId: '3000007', status: 'RECRUITING', customer: 'Лаборатория квантовых вычислений', problem: 'Высокая стоимость экспериментов.', solution: 'Симулятор на квантовых схемах.', result: 'Виртуальные опыты за копейки.', resources: 'Qiskit, Python, C++' }
  ];
  const pStmt = db.prepare('INSERT INTO projects (id, title, exchangeId, initiatorId, status, customer, problem, solution, result, resources) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  seedProjects.forEach(p => pStmt.run(p.id, p.title, p.exchangeId, p.initiatorId, p.status, p.customer, p.problem, p.solution, p.result, p.resources));

  // Seed Vacancies
  const vStmt = db.prepare('INSERT INTO project_vacancies (projectId, roleTitle, status) VALUES (?, ?, ?)');
  seedProjects.forEach(p => {
    if (p.status === 'RECRUITING') {
      vStmt.run(p.id, 'Frontend Lead (React)', 'OPEN');
      vStmt.run(p.id, 'Backend Architect (Node/Python)', 'OPEN');
      vStmt.run(p.id, 'DevOps Engineer', 'OPEN');
      vStmt.run(p.id, 'Data Scientist (Junior+)', 'OPEN');
    }
  });

  // Seed Teams
  const seedTeams = [
    { id: '303001', name: 'CyberCore', desc: 'Команда хардкорных бэкендеров. Решаем задачи, от которых другие отказываются.', leader: '3000001', code: 'CYBER-2026', members: ['3000003', '3000007'] },
    { id: '303002', name: 'PixelPerfect', desc: 'Дизайн-студия полного цикла внутри университета. Делаем красиво.', leader: '3000002', code: 'PIXEL-MAGIC', members: ['3000004', '3000008'] },
    { id: '303003', name: 'AlgoThinkers', desc: 'Математики и программисты. Оптимизация — наше второе имя.', leader: '3000005', code: 'ALGO-100', members: ['3000009', '3000006'] }
  ];
  const tStmt = db.prepare('INSERT INTO teams (id, name, description, leaderId, inviteCode) VALUES (?, ?, ?, ?, ?)');
  const tmStmt = db.prepare('INSERT INTO team_members (teamId, userId, role) VALUES (?, ?, ?)');
  
  seedTeams.forEach(t => {
    tStmt.run(t.id, t.name, t.desc, t.leader, t.code);
    tmStmt.run(t.id, t.leader, 'LEADER');
    if (t.members) {
      t.members.forEach(mid => tmStmt.run(t.id, mid, 'MEMBER'));
    }
  });

  // Assign Team to Project
  db.prepare('UPDATE projects SET teamId = ? WHERE id = ?').run('303001', '301001');

  // Seed Applications (The "Alive" part)
  const appStmt = db.prepare(`
    INSERT INTO applications (projectId, userId, teamId, message, status, type, vacancyId) 
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  // Real motivational messages
  appStmt.run('301002', '3000004', null, 'Здравствуйте! Я увлекаюсь Computer Vision и уже работала с библиотекой OpenCV в рамках курсовой. Очень хочу применить свои знания в реальном проекте по защите животных.', 'PENDING', 'SINGLE', null);
  appStmt.run('301002', '3000008', null, 'Привет! Я Frontend разработчик, хорошо знаю React и Tailwind. Мне близок ваш стек и я готов уделять проекту от 10 часов в неделю.', 'PENDING', 'SINGLE', null);
  appStmt.run('302001', '3000009', null, 'Хочу вступить в команду CityPulse. Имею опыт работы с картами (Leaflet) и гео-данными. Могу взять на себя отрисовку слоев активности велопроката.', 'ACCEPTED', 'SINGLE', null);
  
  // Team application
  appStmt.run('302002', '3000005', '303003', 'Наша команда AlgoThinkers заинтересована в реализации SafetyRoute. У нас сильные алгоритмисты, мы сможем построить эффективную модель графа с учетом весов освещенности.', 'PENDING', 'TEAM', null);

  // Seed Detailed Tasks
  const taskStmt = db.prepare('INSERT INTO tasks (projectId, title, description, status, assigneeId) VALUES (?, ?, ?, ?, ?)');
  
  // Tasks for Vesta Pro
  taskStmt.run('301001', 'Миграция на Kubernetes', 'Настройка деплой-манифестов для стейджинга.', 'DOING', '3000003');
  taskStmt.run('301001', 'Оптимизация запросов к БД', 'Найти тяжелые JOIN в статистике участников.', 'DONE', '3000001');
  taskStmt.run('301001', 'UI-кит для админки', 'Создание переиспользуемых компонентов кнопок и инпутов.', 'TODO', '3000007');

  // Tasks for SafetyRoute
  taskStmt.run('302002', 'Сбор данных об освещении', 'Парсинг открытых данных портала открытого правительства.', 'DONE', '3000005');
  taskStmt.run('302002', 'Интеграция Mapbox SDK', 'Отображение базовой карты на мобильном клиенте.', 'DOING', '3000009');
  taskStmt.run('302002', 'Алгоритм поиска путей', 'Адаптация Дейкстры для учета переменных весов.', 'TODO', '3000006');
}

export default db;

import type { FocusSession, Note, Priority, Project, Subtask, Task } from '../types';
import { addDaysToKey, todayKey } from './dates';
import { uid } from './utils';

/** Local ISO timestamp for N days ago at a given local time. */
function isoDaysAgo(days: number, hour = 18, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function dateOffset(days: number): string {
  return addDaysToKey(todayKey(), days);
}

interface SampleTaskInput {
  title: string;
  description?: string;
  priority: Priority;
  status?: Task['status'];
  dueOffset?: number | null;
  dueTime?: string | null;
  projectId?: string | null;
  tags?: string[];
  subtasks?: Array<{ title: string; done?: boolean }>;
  recurrence?: Task['recurrence'];
  estimate?: number | null;
  notes?: string;
  completedDaysAgo?: number;
  completedHour?: number;
  order: number;
}

function makeTask(input: SampleTaskInput, createdAt: string): Task {
  const completed = input.status === 'completed';
  const subtasks: Subtask[] = (input.subtasks ?? []).map((s) => ({
    id: uid('sub'),
    title: s.title,
    done: Boolean(s.done),
  }));
  return {
    id: uid('task'),
    title: input.title,
    description: input.description ?? '',
    priority: input.priority,
    status: input.status ?? 'todo',
    dueDate: input.dueOffset === undefined || input.dueOffset === null ? null : dateOffset(input.dueOffset),
    dueTime: input.dueTime ?? null,
    createdAt,
    completedAt: completed
      ? input.completedDaysAgo !== undefined
        ? isoDaysAgo(input.completedDaysAgo, input.completedHour ?? 18, 30)
        : new Date().toISOString()
      : null,
    projectId: input.projectId ?? null,
    tags: input.tags ?? [],
    subtasks,
    recurrence: input.recurrence ?? 'none',
    estimate: input.estimate ?? null,
    notes: input.notes ?? '',
    order: input.order,
    sample: true,
  };
}

export function buildSampleData(): {
  projects: Project[];
  tasks: Task[];
  notes: Note[];
  sessions: FocusSession[];
} {
  const created = isoDaysAgo(14, 9, 0);

  const portfolio: Project = {
    id: uid('proj'),
    name: 'Software Development Portfolio',
    description: 'Design, build and document portfolio projects that show real engineering skill.',
    color: '#635BEB',
    createdAt: created,
    targetDate: dateOffset(30),
    status: 'active',
    sample: true,
  };
  const engineering: Project = {
    id: uid('proj'),
    name: 'B.Tech Mechanical Engineering',
    description: 'Assignments, lab reports, exam revision and the final-year project.',
    color: '#2E86DE',
    createdAt: created,
    targetDate: dateOffset(90),
    status: 'active',
    sample: true,
  };
  const placement: Project = {
    id: uid('proj'),
    name: 'Placement Preparation',
    description: 'Aptitude practice, resume updates, mock interviews and applications.',
    color: '#E6A23C',
    createdAt: created,
    targetDate: dateOffset(60),
    status: 'active',
    sample: true,
  };
  const archived: Project = {
    id: uid('proj'),
    name: 'Semester 5 Mini Project',
    description: 'Completed mini project on solar water heating. Kept for reference.',
    color: '#8A4FD8',
    createdAt: isoDaysAgo(120, 10, 0),
    targetDate: dateOffset(-30),
    status: 'archived',
    sample: true,
  };

  const tasks: Task[] = [
    // Completed history (used for charts and streaks)
    makeTask(
      {
        title: 'Plan the day and review priorities',
        priority: 'low',
        status: 'completed',
        dueOffset: 0,
        dueTime: '08:30',
        projectId: null,
        tags: ['routine'],
        estimate: 15,
        completedDaysAgo: 0,
        completedHour: 8,
        order: 1,
      },
      created,
    ),
    makeTask(
      {
        title: 'Document API endpoints for the portfolio project',
        description: 'Write request and response examples for each endpoint in the README.',
        priority: 'high',
        status: 'completed',
        dueOffset: -1,
        projectId: portfolio.id,
        tags: ['docs'],
        estimate: 45,
        completedDaysAgo: 1,
        order: 2,
      },
      created,
    ),
    makeTask(
      {
        title: 'Design database schema for the project tracker',
        priority: 'high',
        status: 'completed',
        dueOffset: -2,
        projectId: portfolio.id,
        tags: ['database', 'design'],
        estimate: 60,
        completedDaysAgo: 2,
        order: 3,
      },
      created,
    ),
    makeTask(
      {
        title: 'Review thermodynamics unit 3 notes',
        priority: 'medium',
        status: 'completed',
        dueOffset: -3,
        projectId: engineering.id,
        tags: ['exam', 'revision'],
        estimate: 40,
        completedDaysAgo: 3,
        order: 4,
      },
      created,
    ),
    makeTask(
      {
        title: 'Set up a continuous integration pipeline',
        priority: 'medium',
        status: 'completed',
        dueOffset: -4,
        projectId: portfolio.id,
        tags: ['devops'],
        estimate: 50,
        completedDaysAgo: 4,
        order: 5,
      },
      created,
    ),
    makeTask(
      {
        title: 'Solve 20 aptitude questions',
        priority: 'medium',
        status: 'completed',
        dueOffset: -5,
        projectId: placement.id,
        tags: ['aptitude'],
        estimate: 45,
        completedDaysAgo: 5,
        order: 6,
      },
      created,
    ),
    makeTask(
      {
        title: 'Complete the first resume draft',
        priority: 'high',
        status: 'completed',
        dueOffset: -6,
        projectId: placement.id,
        tags: ['resume', 'career'],
        estimate: 60,
        completedDaysAgo: 6,
        order: 7,
      },
      created,
    ),
    makeTask(
      {
        title: 'Watch a tutorial on React state management',
        priority: 'low',
        status: 'completed',
        dueOffset: -8,
        projectId: portfolio.id,
        tags: ['react', 'learning'],
        estimate: 35,
        completedDaysAgo: 8,
        order: 8,
      },
      created,
    ),
    makeTask(
      {
        title: 'Prepare a machine design formula sheet',
        priority: 'medium',
        status: 'completed',
        dueOffset: -9,
        projectId: engineering.id,
        tags: ['exam'],
        estimate: 30,
        completedDaysAgo: 9,
        order: 9,
      },
      created,
    ),
    makeTask(
      {
        title: 'Submit the mini project report',
        priority: 'high',
        status: 'completed',
        dueOffset: -40,
        projectId: archived.id,
        tags: ['report'],
        completedDaysAgo: 38,
        order: 10,
      },
      created,
    ),

    // Today
    makeTask(
      {
        title: 'Finish the dashboard layout for the portfolio project',
        description: 'Build the summary cards, the seven-day chart and a clean mobile layout.',
        priority: 'urgent',
        status: 'in-progress',
        dueOffset: 0,
        dueTime: '17:00',
        projectId: portfolio.id,
        tags: ['react', 'ui'],
        subtasks: [
          { title: 'Build summary cards', done: true },
          { title: 'Add productivity chart', done: false },
          { title: 'Polish mobile layout', done: false },
          { title: 'Check keyboard access', done: false },
        ],
        estimate: 90,
        notes: 'Use the design tokens for every colour. No hard-coded hex values.',
        order: 11,
      },
      created,
    ),
    makeTask(
      {
        title: 'Submit CAD assignment',
        description: 'Export the assembly drawings as PDF and upload them to the course portal.',
        priority: 'high',
        dueOffset: 0,
        dueTime: '23:00',
        projectId: engineering.id,
        tags: ['cad', 'assignment'],
        subtasks: [
          { title: 'Finish part drawings', done: true },
          { title: 'Check dimensions', done: false },
          { title: 'Upload PDF', done: false },
        ],
        estimate: 45,
        order: 12,
      },
      created,
    ),
    makeTask(
      {
        title: 'Mock interview with the study group',
        priority: 'high',
        dueOffset: 0,
        dueTime: '19:30',
        projectId: placement.id,
        tags: ['interview', 'practice'],
        estimate: 60,
        order: 13,
      },
      created,
    ),
    makeTask(
      {
        title: 'Revise fluid mechanics formulas',
        priority: 'medium',
        dueOffset: 0,
        projectId: engineering.id,
        tags: ['revision'],
        recurrence: 'daily',
        estimate: 20,
        order: 14,
      },
      created,
    ),

    // Upcoming
    makeTask(
      {
        title: 'Write the project README',
        description: 'Cover the overview, features, architecture and local setup steps.',
        priority: 'medium',
        dueOffset: 1,
        dueTime: '15:00',
        projectId: portfolio.id,
        tags: ['docs', 'portfolio'],
        estimate: 50,
        order: 15,
      },
      created,
    ),
    makeTask(
      {
        title: 'Apply to three internship openings',
        priority: 'high',
        dueOffset: 1,
        projectId: placement.id,
        tags: ['career', 'applications'],
        estimate: 60,
        order: 16,
      },
      created,
    ),
    makeTask(
      {
        title: 'Weekly review of goals',
        priority: 'medium',
        dueOffset: 1,
        dueTime: '18:00',
        projectId: null,
        tags: ['routine'],
        recurrence: 'weekly',
        estimate: 25,
        order: 17,
      },
      created,
    ),
    makeTask(
      {
        title: 'Prepare slides for the project review presentation',
        priority: 'urgent',
        dueOffset: 2,
        dueTime: '10:00',
        projectId: engineering.id,
        tags: ['presentation'],
        subtasks: [
          { title: 'Outline the problem statement', done: true },
          { title: 'Add design calculations', done: false },
          { title: 'Practice the talk', done: false },
        ],
        estimate: 75,
        order: 18,
      },
      created,
    ),
    makeTask(
      {
        title: 'Refactor the task filter logic',
        priority: 'medium',
        status: 'in-progress',
        dueOffset: 3,
        projectId: portfolio.id,
        tags: ['typescript', 'refactor'],
        estimate: 40,
        order: 19,
      },
      created,
    ),
    makeTask(
      {
        title: 'Update LinkedIn profile',
        priority: 'low',
        dueOffset: 4,
        projectId: placement.id,
        tags: ['career'],
        estimate: 30,
        order: 20,
      },
      created,
    ),
    makeTask(
      {
        title: 'Read the chapter on heat transfer',
        priority: 'low',
        dueOffset: 5,
        projectId: engineering.id,
        tags: ['revision', 'learning'],
        estimate: 45,
        order: 21,
      },
      created,
    ),
    makeTask(
      {
        title: 'Run an accessibility audit on the portfolio site',
        priority: 'medium',
        dueOffset: 6,
        projectId: portfolio.id,
        tags: ['a11y', 'ui'],
        estimate: 40,
        order: 22,
      },
      created,
    ),

    // Overdue
    makeTask(
      {
        title: 'Submit the workshop report',
        description: 'Add the photos from the workshop and the summary of the measurements.',
        priority: 'urgent',
        dueOffset: -2,
        projectId: engineering.id,
        tags: ['report', 'assignment'],
        estimate: 40,
        order: 23,
      },
      created,
    ),
    makeTask(
      {
        title: 'Fix the responsive navbar bug',
        priority: 'high',
        dueOffset: -3,
        projectId: portfolio.id,
        tags: ['bug', 'ui'],
        estimate: 30,
        order: 24,
      },
      created,
    ),

    // Unscheduled (for the planner inbox)
    makeTask(
      {
        title: 'Buy a laptop stand',
        priority: 'low',
        dueOffset: null,
        projectId: null,
        tags: ['personal'],
        order: 25,
      },
      created,
    ),
    makeTask(
      {
        title: 'Organize notes for semester revision',
        priority: 'low',
        dueOffset: null,
        projectId: engineering.id,
        tags: ['revision'],
        estimate: 45,
        order: 26,
      },
      created,
    ),
    makeTask(
      {
        title: 'Outline ideas for the next portfolio project',
        priority: 'medium',
        dueOffset: null,
        projectId: portfolio.id,
        tags: ['ideas'],
        estimate: 30,
        order: 27,
      },
      created,
    ),
  ];

  const notes: Note[] = [
    {
      id: uid('note'),
      title: 'Project ideas to explore',
      body: 'A study planner that builds a weekly revision plan from exam dates.\n\nA local-first expense tracker with simple charts and CSV export.\n\nA small tool that turns lab measurements into error bars and plots.',
      projectId: portfolio.id,
      pinned: true,
      createdAt: isoDaysAgo(10, 11, 0),
      updatedAt: isoDaysAgo(2, 16, 20),
      sample: true,
    },
    {
      id: uid('note'),
      title: 'Fluid mechanics — key formulas',
      body: 'Continuity equation: A1V1 = A2V2\n\nBernoulli equation: P + ½ρV² + ρgh = constant\n\nReynolds number: Re = ρVD / μ\n\nRemember to check units before every calculation.',
      projectId: engineering.id,
      pinned: false,
      createdAt: isoDaysAgo(7, 14, 30),
      updatedAt: isoDaysAgo(1, 20, 10),
      sample: true,
    },
    {
      id: uid('note'),
      title: 'Interview questions to practice',
      body: '1. Explain how you would design a task management tool.\n2. Describe a project where you had to learn a new skill quickly.\n3. How do you handle conflicting deadlines?\n4. Explain a time you found and fixed a bug in your own work.',
      projectId: placement.id,
      pinned: false,
      createdAt: isoDaysAgo(5, 9, 15),
      updatedAt: isoDaysAgo(4, 18, 45),
      sample: true,
    },
    {
      id: uid('note'),
      title: 'Study group meeting notes',
      body: 'We agreed to meet every Tuesday at 6 PM for mock interviews.\n\nEach person prepares two technical questions and one behavioural question.\n\nNext session: focus on data structures and clear explanations.',
      projectId: null,
      pinned: false,
      createdAt: isoDaysAgo(3, 19, 0),
      updatedAt: isoDaysAgo(3, 19, 40),
      sample: true,
    },
  ];

  // No sample focus sessions: focus statistics come only from real sessions.
  const sessions: FocusSession[] = [];

  return { projects: [portfolio, engineering, placement, archived], tasks, notes, sessions };
}

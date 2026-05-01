'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

type AuthUser = {
  id: string;
  name: string;
  email: string;
};

type ProjectSummary = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  role: 'ADMIN' | 'MEMBER';
  memberCount: number;
  taskCount: number;
  doneCount: number;
};

type DashboardResponse = {
  user: AuthUser;
  summary: {
    totalTasks: number;
    overdueTasks: number;
    tasksByStatus: {
      TODO: number;
      IN_PROGRESS: number;
      DONE: number;
    };
    tasksPerUser: Array<{
      userId: string;
      name: string;
      email: string;
      count: number;
    }>;
  };
  projects: ProjectSummary[];
};

type ProjectDetailResponse = {
  project: {
    id: string;
    name: string;
    description: string | null;
    role: 'ADMIN' | 'MEMBER';
    members: Array<{
      id: string;
      role: 'ADMIN' | 'MEMBER';
      user: AuthUser;
    }>;
    tasks: Array<{
      id: string;
      title: string;
      description: string | null;
      dueDate: string | null;
      priority: 'LOW' | 'MEDIUM' | 'HIGH';
      status: 'TODO' | 'IN_PROGRESS' | 'DONE';
      assigneeId: string | null;
      assignee: AuthUser | null;
    }>;
  };
};

const emptyProjectForm = { name: '', description: '' };
const emptyTaskForm = { title: '', description: '', dueDate: '', priority: 'MEDIUM', assigneeId: '' };

export function DashboardClient() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [projectDetail, setProjectDetail] = useState<ProjectDetailResponse['project'] | null>(null);
  const [activeProjectId, setActiveProjectId] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [projectForm, setProjectForm] = useState(emptyProjectForm);
  const [taskForm, setTaskForm] = useState(emptyTaskForm);
  const [memberEmail, setMemberEmail] = useState('');
  const [busyKey, setBusyKey] = useState('');

  const currentProject = projectDetail;
  const isAdmin = currentProject?.role === 'ADMIN';
  const me = data?.user;

  const activeProject = useMemo(() => {
    return data?.projects.find((project) => project.id === activeProjectId) ?? data?.projects[0] ?? null;
  }, [activeProjectId, data?.projects]);

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (!activeProjectId && data?.projects[0]) {
      setActiveProjectId(data.projects[0].id);
    }
  }, [data, activeProjectId]);

  useEffect(() => {
    if (activeProjectId) {
      loadProject(activeProjectId);
    }
  }, [activeProjectId]);

  async function loadDashboard() {
    setLoading(true);
    setError('');

    const response = await fetch('/api/dashboard', { cache: 'no-store' });
    const payload = (await response.json()) as DashboardResponse & { error?: string };

    if (!response.ok) {
      setError(payload.error ?? 'Failed to load dashboard');
      setLoading(false);
      return;
    }

    setData(payload);
    setLoading(false);
  }

  async function loadProject(projectId: string) {
    const response = await fetch(`/api/projects/${projectId}`, { cache: 'no-store' });
    const payload = (await response.json()) as ProjectDetailResponse & { error?: string };

    if (!response.ok) {
      setError(payload.error ?? 'Failed to load project');
      return;
    }

    setProjectDetail(payload.project);
    setTaskForm(emptyTaskForm);
    setMemberEmail('');
  }

  async function refreshAll(nextProjectId?: string) {
    await loadDashboard();
    const target = nextProjectId ?? activeProjectId;
    if (target) {
      await loadProject(target);
    }
  }

  async function handleLogout() {
    setBusyKey('logout');
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  }

  async function handleCreateProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyKey('project');
    setError('');
    setMessage('');

    const response = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(projectForm),
    });

    const payload = (await response.json()) as { error?: string; project?: { id: string } };

    if (!response.ok) {
      setError(payload.error ?? 'Could not create project');
      setBusyKey('');
      return;
    }

    setProjectForm(emptyProjectForm);
    setMessage('Project created successfully.');
    const nextId = payload.project?.id ?? '';
    await refreshAll(nextId || undefined);
    if (nextId) {
      setActiveProjectId(nextId);
    }
    setBusyKey('');
  }

  async function handleAddMember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeProjectId) return;

    setBusyKey('member');
    setError('');
    setMessage('');

    const response = await fetch(`/api/projects/${activeProjectId}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: memberEmail }),
    });

    const payload = (await response.json()) as { error?: string };

    if (!response.ok) {
      setError(payload.error ?? 'Could not add member');
      setBusyKey('');
      return;
    }

    setMemberEmail('');
    setMessage('Member added successfully.');
    await refreshAll(activeProjectId);
    setBusyKey('');
  }

  async function handleRemoveMember(userId: string) {
    if (!activeProjectId) return;

    setBusyKey(`remove-${userId}`);
    setError('');
    setMessage('');

    const response = await fetch(`/api/projects/${activeProjectId}/members?userId=${userId}`, {
      method: 'DELETE',
    });

    const payload = (await response.json()) as { error?: string };

    if (!response.ok) {
      setError(payload.error ?? 'Could not remove member');
      setBusyKey('');
      return;
    }

    setMessage('Member removed successfully.');
    await refreshAll(activeProjectId);
    setBusyKey('');
  }

  async function handleCreateTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeProjectId) return;

    setBusyKey('task');
    setError('');
    setMessage('');

    const response = await fetch(`/api/projects/${activeProjectId}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taskForm),
    });

    const payload = (await response.json()) as { error?: string };

    if (!response.ok) {
      setError(payload.error ?? 'Could not create task');
      setBusyKey('');
      return;
    }

    setTaskForm(emptyTaskForm);
    setMessage('Task created successfully.');
    await refreshAll(activeProjectId);
    setBusyKey('');
  }

  async function handleUpdateTask(taskId: string, updates: Record<string, string>) {
    setBusyKey(`task-${taskId}`);
    setError('');
    setMessage('');

    const response = await fetch(`/api/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });

    const payload = (await response.json()) as { error?: string };

    if (!response.ok) {
      setError(payload.error ?? 'Could not update task');
      setBusyKey('');
      return;
    }

    setMessage('Task updated successfully.');
    await refreshAll(activeProjectId);
    setBusyKey('');
  }

  if (loading || !data) {
    return (
      <main className="page-shell">
        <div className="container card" style={{ padding: 28 }}>
          <p className="muted">Loading dashboard…</p>
        </div>
      </main>
    );
  }

  const statuses = [
    { label: 'Total tasks', value: data.summary.totalTasks },
    { label: 'To do', value: data.summary.tasksByStatus.TODO },
    { label: 'In progress', value: data.summary.tasksByStatus.IN_PROGRESS },
    { label: 'Done', value: data.summary.tasksByStatus.DONE },
    { label: 'Overdue', value: data.summary.overdueTasks },
  ];

  return (
    <main className="page-shell">
      <div className="container stack" style={{ gap: 20 }}>
        <section className="hero">
          <div className="space-between" style={{ flexWrap: 'wrap' }}>
            <div className="stack" style={{ gap: 8 }}>
              <span className="pill">Team Task Manager</span>
              <h1>Collaborative dashboard</h1>
              <p className="muted" style={{ margin: 0 }}>
                Manage projects, assign work, and keep progress visible across your team.
              </p>
            </div>
            <div className="row">
              <div className="toast">
                Signed in as <strong>{me?.name}</strong>
              </div>
              <button className="button-secondary" onClick={handleLogout} disabled={busyKey === 'logout'}>
                {busyKey === 'logout' ? 'Signing out…' : 'Logout'}
              </button>
            </div>
          </div>
        </section>

        {error ? <div className="toast" style={{ borderColor: 'rgba(239, 68, 68, 0.35)', color: '#fecaca' }}>{error}</div> : null}
        {message ? <div className="toast" style={{ borderColor: 'rgba(16, 185, 129, 0.35)', color: '#a7f3d0' }}>{message}</div> : null}

        <section className="grid grid-5">
          <div className="grid grid-4">
            {statuses.map((status) => (
              <article className="card kpi" key={status.label}>
                <span className="muted small">{status.label}</span>
                <div className="kpi-value">{status.value}</div>
              </article>
            ))}
          </div>
        </section>

        <div className="dashboard-layout">
          <aside className="card sidebar stack">
            <div className="space-between">
              <h2>Projects</h2>
              <span className="pill">{data.projects.length}</span>
            </div>
            <div className="list">
              {data.projects.map((project) => (
                <button
                  key={project.id}
                  className={`project-item ${project.id === activeProject?.id ? 'active' : ''}`}
                  onClick={() => setActiveProjectId(project.id)}
                >
                  <div className="space-between" style={{ alignItems: 'start' }}>
                    <div>
                      <h3 style={{ marginBottom: 6 }}>{project.name}</h3>
                      <p className="muted small" style={{ margin: 0 }}>
                        {project.description || 'No description provided'}
                      </p>
                    </div>
                    <span className={`badge ${project.role === 'ADMIN' ? 'done' : 'todo'}`}>{project.role}</span>
                  </div>
                  <div className="row" style={{ marginTop: 12 }}>
                    <span className="pill">{project.taskCount} tasks</span>
                    <span className="pill">{project.memberCount} members</span>
                  </div>
                </button>
              ))}
            </div>

            <hr className="hr" />

            <div className="stack">
              <h3>Create project</h3>
              <form className="stack" onSubmit={handleCreateProject}>
                <label className="stack">
                  <span className="label">Project name</span>
                  <input
                    className="input"
                    value={projectForm.name}
                    onChange={(event) => setProjectForm((current) => ({ ...current, name: event.target.value }))}
                    required
                  />
                </label>
                <label className="stack">
                  <span className="label">Description</span>
                  <textarea
                    className="textarea"
                    rows={4}
                    value={projectForm.description}
                    onChange={(event) => setProjectForm((current) => ({ ...current, description: event.target.value }))}
                  />
                </label>
                <button className="button" type="submit" disabled={busyKey === 'project'}>
                  {busyKey === 'project' ? 'Creating…' : 'Create project'}
                </button>
              </form>
            </div>
          </aside>

          <section className="card main-panel stack">
            {currentProject ? (
              <>
                <div className="space-between" style={{ flexWrap: 'wrap' }}>
                  <div className="stack" style={{ gap: 8 }}>
                    <span className="pill">{currentProject.role}</span>
                    <h2>{currentProject.name}</h2>
                    <p className="muted" style={{ margin: 0 }}>
                      {currentProject.description || 'No project description provided.'}
                    </p>
                  </div>
                  <div className="row">
                    <span className="pill">{currentProject.members.length} members</span>
                    <span className="pill">{currentProject.tasks.length} tasks</span>
                  </div>
                </div>

                <div className="grid grid-2">
                  <section className="stack">
                    <div className="space-between">
                      <h3>Members</h3>
                      <span className="muted small">Admin can manage members</span>
                    </div>
                    <div className="list">
                      {currentProject.members.map((member) => (
                        <div className="item" key={member.id}>
                          <div className="space-between">
                            <div>
                              <strong>{member.user.name}</strong>
                              <div className="muted small">{member.user.email}</div>
                            </div>
                            <span className={`badge ${member.role === 'ADMIN' ? 'done' : 'todo'}`}>{member.role}</span>
                          </div>
                          {isAdmin && member.user.id !== me?.id ? (
                            <div style={{ marginTop: 12 }}>
                              <button
                                className="button-danger"
                                onClick={() => handleRemoveMember(member.user.id)}
                                disabled={busyKey === `remove-${member.user.id}`}
                              >
                                Remove member
                              </button>
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>

                    {isAdmin ? (
                      <form className="stack" onSubmit={handleAddMember}>
                        <label className="stack">
                          <span className="label">Add member by email</span>
                          <input
                            className="input"
                            type="email"
                            value={memberEmail}
                            onChange={(event) => setMemberEmail(event.target.value)}
                            placeholder="member@company.com"
                            required
                          />
                        </label>
                        <button className="button-secondary" type="submit" disabled={busyKey === 'member'}>
                          {busyKey === 'member' ? 'Adding…' : 'Add member'}
                        </button>
                      </form>
                    ) : null}
                  </section>

                  <section className="stack">
                    <div className="space-between">
                      <h3>{isAdmin ? 'Create task' : 'Assigned tasks'}</h3>
                      <span className="muted small">{isAdmin ? 'Admin access' : 'Member access'}</span>
                    </div>

                    {isAdmin ? (
                      <form className="stack" onSubmit={handleCreateTask}>
                        <label className="stack">
                          <span className="label">Task title</span>
                          <input
                            className="input"
                            value={taskForm.title}
                            onChange={(event) => setTaskForm((current) => ({ ...current, title: event.target.value }))}
                            required
                          />
                        </label>
                        <label className="stack">
                          <span className="label">Description</span>
                          <textarea
                            className="textarea"
                            rows={4}
                            value={taskForm.description}
                            onChange={(event) => setTaskForm((current) => ({ ...current, description: event.target.value }))}
                          />
                        </label>
                        <div className="grid grid-2">
                          <label className="stack">
                            <span className="label">Due date</span>
                            <input
                              className="input"
                              type="datetime-local"
                              value={taskForm.dueDate}
                              onChange={(event) => setTaskForm((current) => ({ ...current, dueDate: event.target.value }))}
                            />
                          </label>
                          <label className="stack">
                            <span className="label">Priority</span>
                            <select
                              className="select"
                              value={taskForm.priority}
                              onChange={(event) => setTaskForm((current) => ({ ...current, priority: event.target.value }))}
                            >
                              <option value="LOW">Low</option>
                              <option value="MEDIUM">Medium</option>
                              <option value="HIGH">High</option>
                            </select>
                          </label>
                        </div>
                        <label className="stack">
                          <span className="label">Assign to</span>
                          <select
                            className="select"
                            value={taskForm.assigneeId}
                            onChange={(event) => setTaskForm((current) => ({ ...current, assigneeId: event.target.value }))}
                          >
                            <option value="">Unassigned</option>
                            {currentProject.members.map((member) => (
                              <option value={member.user.id} key={member.user.id}>
                                {member.user.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button className="button" type="submit" disabled={busyKey === 'task'}>
                          {busyKey === 'task' ? 'Creating…' : 'Create task'}
                        </button>
                      </form>
                    ) : null}

                    <div className="list">
                      {currentProject.tasks.map((task) => {
                        const canUpdate = isAdmin || task.assigneeId === me?.id;
                        return (
                          <article className="item task-card" key={task.id}>
                            <div className="task-top">
                              <div className="stack" style={{ gap: 6 }}>
                                <h3 style={{ margin: 0 }}>{task.title}</h3>
                                <p className="muted small" style={{ margin: 0 }}>
                                  {task.description || 'No description provided'}
                                </p>
                              </div>
                              <div className="stack" style={{ justifyItems: 'end', gap: 8 }}>
                                <span className={`badge ${task.priority.toLowerCase()}`}>{task.priority}</span>
                                <span className={`badge ${task.status === 'DONE' ? 'done' : task.status === 'IN_PROGRESS' ? 'progress' : 'todo'}`}>
                                  {task.status.replace('_', ' ')}
                                </span>
                              </div>
                            </div>
                            <div className="row">
                              <span className="pill">Assignee: {task.assignee?.name ?? 'Unassigned'}</span>
                              <span className="pill">Due: {task.dueDate ? new Date(task.dueDate).toLocaleString() : 'No date set'}</span>
                            </div>
                            {canUpdate ? (
                              <div className="row" style={{ alignItems: 'end' }}>
                                <label className="stack" style={{ minWidth: 220 }}>
                                  <span className="label">Update status</span>
                                  <select
                                    className="select"
                                    value={task.status}
                                    onChange={(event) => handleUpdateTask(task.id, { status: event.target.value })}
                                    disabled={busyKey === `task-${task.id}`}
                                  >
                                    <option value="TODO">To Do</option>
                                    <option value="IN_PROGRESS">In Progress</option>
                                    <option value="DONE">Done</option>
                                  </select>
                                </label>
                              </div>
                            ) : (
                              <p className="muted small" style={{ margin: 0 }}>
                                You can only update tasks assigned to you.
                              </p>
                            )}
                          </article>
                        );
                      })}
                      {!currentProject.tasks.length ? (
                        <div className="item muted">No tasks in this project yet.</div>
                      ) : null}
                    </div>
                  </section>
                </div>
              </>
            ) : (
              <div className="stack">
                <h2>No project selected</h2>
                <p className="muted">Create your first project to get started.</p>
                <Link className="button" href="/signup">
                  Invite teammates
                </Link>
              </div>
            )}
          </section>
        </div>

        <section className="grid grid-2">
          <div className="card sidebar stack">
            <h3>Tasks per user</h3>
            <div className="list">
              {data.summary.tasksPerUser.length ? (
                data.summary.tasksPerUser.map((entry) => (
                  <div className="item" key={entry.userId}>
                    <div className="space-between">
                      <div>
                        <strong>{entry.name}</strong>
                        <div className="muted small">{entry.email}</div>
                      </div>
                      <span className="pill">{entry.count}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="item muted">No assignments yet.</div>
              )}
            </div>
          </div>

          <div className="card sidebar stack">
            <h3>Product notes</h3>
            <div className="list">
              <div className="item">
                JWT authentication with secure httpOnly cookies.
              </div>
              <div className="item">
                Project admins can manage members and create tasks.
              </div>
              <div className="item">
                Members can update only the tasks assigned to them.
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

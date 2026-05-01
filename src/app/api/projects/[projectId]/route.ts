import { NextRequest, NextResponse } from 'next/server';
import { getAuthUserFromRequest } from '@/lib/auth';
import { getProjectDetail, getProjectMembership } from '@/lib/project-access';

export async function GET(request: NextRequest, { params }: { params: Promise<{ projectId: string }> }) {
  const auth = getAuthUserFromRequest(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { projectId } = await params;
  const membership = await getProjectMembership(projectId, auth.id);
  if (!membership) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const project = await getProjectDetail(projectId);
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const visibleTasks = membership.role === 'ADMIN'
    ? project.tasks
    : project.tasks.filter((task) => task.assigneeId === auth.id);

  return NextResponse.json({
    project: {
      id: project.id,
      name: project.name,
      description: project.description,
      role: membership.role,
      members: project.members.map((member) => ({
        id: member.id,
        role: member.role,
        user: member.user,
      })),
      tasks: visibleTasks.map((task) => ({
        id: task.id,
        title: task.title,
        description: task.description,
        dueDate: task.dueDate,
        priority: task.priority,
        status: task.status,
        assigneeId: task.assigneeId,
        assignee: task.assignee,
      })),
    },
  });
}

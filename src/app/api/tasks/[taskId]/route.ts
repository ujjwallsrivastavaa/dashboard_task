import { NextRequest, NextResponse } from 'next/server';
import { getAuthUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { taskUpdateSchema } from '@/lib/schemas';
import { getProjectMembership } from '@/lib/project-access';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ taskId: string }> }) {
  const auth = getAuthUserFromRequest(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { taskId } = await params;
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      project: true,
    },
  });

  if (!task) {
    return NextResponse.json({ error: 'Task not found' }, { status: 404 });
  }

  const membership = await getProjectMembership(task.projectId, auth.id);
  if (!membership) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const parsed = taskUpdateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid task data' }, { status: 400 });
  }

  const isAdmin = membership.role === 'ADMIN';
  if (!isAdmin) {
    const allowedOnlyStatus = Object.keys(parsed.data).every((key) => key === 'status');
    const assignedToCurrentUser = task.assigneeId === auth.id;
    if (!allowedOnlyStatus || !assignedToCurrentUser) {
      return NextResponse.json({ error: 'Members can only update the status of tasks assigned to them' }, { status: 403 });
    }
  }

  const updates: Record<string, unknown> = {};

  if (typeof parsed.data.title === 'string') updates.title = parsed.data.title;
  if (typeof parsed.data.description === 'string') updates.description = parsed.data.description || null;
  if (typeof parsed.data.dueDate === 'string') updates.dueDate = parsed.data.dueDate ? new Date(parsed.data.dueDate) : null;
  if (typeof parsed.data.priority === 'string') updates.priority = parsed.data.priority;
  if (typeof parsed.data.status === 'string') updates.status = parsed.data.status;

  if (isAdmin) {
    if (typeof parsed.data.assigneeId === 'string') {
      const assigneeId = parsed.data.assigneeId || null;
      if (assigneeId) {
        const assignee = await prisma.projectMember.findUnique({
          where: {
            projectId_userId: {
              projectId: task.projectId,
              userId: assigneeId,
            },
          },
        });
        if (!assignee) {
          return NextResponse.json({ error: 'Assignee must be a project member' }, { status: 400 });
        }
      }
      updates.assigneeId = assigneeId;
    }
  }

  const updated = await prisma.task.update({
    where: { id: taskId },
    data: updates,
    include: {
      assignee: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({ task: updated });
}

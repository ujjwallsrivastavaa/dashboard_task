import { NextRequest, NextResponse } from 'next/server';
import { getAuthUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { projectSchema } from '@/lib/schemas';

export async function GET(request: NextRequest) {
  const auth = getAuthUserFromRequest(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const memberships = await prisma.projectMember.findMany({
    where: { userId: auth.id },
    include: {
      project: {
        include: {
          members: true,
          tasks: true,
        },
      },
    },
    orderBy: { joinedAt: 'desc' },
  });

  return NextResponse.json({
    projects: memberships.map((membership) => ({
      id: membership.project.id,
      name: membership.project.name,
      description: membership.project.description,
      role: membership.role,
      memberCount: membership.project.members.length,
      taskCount: membership.project.tasks.length,
      doneCount: membership.project.tasks.filter((task) => task.status === 'DONE').length,
    })),
  });
}

export async function POST(request: NextRequest) {
  const auth = getAuthUserFromRequest(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const parsed = projectSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid project data' }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { id: auth.id },
    select: { id: true, name: true, email: true },
  });

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const project = await prisma.$transaction(async (tx) => {
    const created = await tx.project.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description || null,
        creatorId: user.id,
      },
    });

    await tx.projectMember.create({
      data: {
        projectId: created.id,
        userId: user.id,
        role: 'ADMIN',
      },
    });

    return created;
  });

  return NextResponse.json({ project }, { status: 201 });
}

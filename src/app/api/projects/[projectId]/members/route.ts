import { NextRequest, NextResponse } from 'next/server';
import { getAuthUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { memberSchema } from '@/lib/schemas';
import { getProjectMembership } from '@/lib/project-access';

export async function POST(request: NextRequest, { params }: { params: Promise<{ projectId: string }> }) {
  const auth = getAuthUserFromRequest(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { projectId } = await params;
  const membership = await getProjectMembership(projectId, auth.id);
  if (!membership || membership.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const parsed = memberSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid member email' }, { status: 400 });
  }

  const target = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, name: true, email: true },
  });

  if (!target) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const existing = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId: target.id,
      },
    },
  });

  if (existing) {
    return NextResponse.json({ error: 'User is already a project member' }, { status: 409 });
  }

  const member = await prisma.projectMember.create({
    data: {
      projectId,
      userId: target.id,
      role: 'MEMBER',
    },
  });

  return NextResponse.json({ member }, { status: 201 });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ projectId: string }> }) {
  const auth = getAuthUserFromRequest(request);
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { projectId } = await params;
  const membership = await getProjectMembership(projectId, auth.id);
  if (!membership || membership.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const url = new URL(request.url);
  const userId = url.searchParams.get('userId');

  if (!userId) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 });
  }

  const target = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: {
        projectId,
        userId,
      },
    },
  });

  if (!target) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }

  if (target.role === 'ADMIN') {
    return NextResponse.json({ error: 'Admin members cannot be removed' }, { status: 403 });
  }

  await prisma.projectMember.delete({
    where: {
      projectId_userId: {
        projectId,
        userId,
      },
    },
  });

  return NextResponse.json({ ok: true });
}

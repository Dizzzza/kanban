'use client';
// "/task/:id" — Task Details dialog.
import { useParams } from 'next/navigation';
import { useBoardState } from '@/components/BoardProvider';
import { NotFoundDialog } from '@/components/Modal';
import { TaskDetails } from '@/components/TaskDetails';

export default function TaskPage() {
  const { id } = useParams<{ id: string }>();
  const task = useBoardState()?.tasks[decodeURIComponent(id)];
  return task ? <TaskDetails task={task} /> : <NotFoundDialog />;
}

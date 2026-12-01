'use client';
// "/task/:id/edit" — Edit Task dialog.
import { useParams } from 'next/navigation';
import { useBoardState } from '@/components/BoardProvider';
import { NotFoundDialog } from '@/components/Modal';
import { TaskForm } from '@/components/TaskForm';

export default function EditTaskPage() {
  const { id } = useParams<{ id: string }>();
  const task = useBoardState()?.tasks[decodeURIComponent(id)];
  return task ? <TaskForm key={task.id} mode="edit" task={task} /> : <NotFoundDialog />;
}

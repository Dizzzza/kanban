'use client';
import { useSearchParams } from 'next/navigation';
import { TaskForm } from '@/components/TaskForm';

export default function NewTaskPage() {
  return <TaskForm mode="new" defaultStatus={useSearchParams().get('status')} />;
}

import { setTaskDone } from '../domain/actions';
import { tasks } from '../data/store';
import { useActor } from './access';
import { useWrite } from './io';

/** Complete / reopen through the simulated save, announcing only after it lands. */
export function useToggleTask() {
  const actor = useActor();
  const write = useWrite();
  const toggle = (id: string, done: boolean) => {
    const title = tasks.get(id)?.title ?? 'task';
    void write.run(() => setTaskDone(id, done, actor.name), { success: done ? `Completed: ${title}` : `Reopened: ${title}` });
  };
  return { toggle, write };
}

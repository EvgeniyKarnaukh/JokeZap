'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '../../../lib/queue/auth';
import { queueRequest } from '../../../lib/queue/store';
import { entryInput, entryId, scheduleInput } from '../../../lib/queue/validation';

export async function saveJoke(form: FormData) {
  await requireAdmin();
  try {
    const data = entryInput(form);
    if (form.get('id')) {
      await queueRequest(`joke_entries?id=eq.${entryId(form)}&status=eq.queued`, 'PATCH', data);
    } else {
      await queueRequest('joke_entries', 'POST', { ...data, locale: 'en', status: 'queued' });
    }
  } catch { redirect('/admin/queue?error=save'); }
  revalidatePath('/admin/queue');
  redirect('/admin/queue?notice=saved');
}
export async function moveJoke(form: FormData) {
  await requireAdmin();
  try {
    const direction = String(form.get('direction'));
    if (direction !== 'up' && direction !== 'down') throw new Error('Invalid direction');
    await queueRequest('rpc/joke_move_entry', 'POST', { entry_id: entryId(form), move_direction: direction });
  } catch { redirect('/admin/queue?error=move'); }
  revalidatePath('/admin/queue');
}
export async function removeJoke(form: FormData) {
  await requireAdmin();
  try { await queueRequest(`joke_entries?id=eq.${entryId(form)}&status=eq.queued`, 'PATCH', { status: 'deleted' }); }
  catch { redirect('/admin/queue?error=remove'); }
  revalidatePath('/admin/queue');
  redirect('/admin/queue?notice=removed');
}
export async function saveSchedule(form: FormData) {
  await requireAdmin();
  try { await queueRequest('joke_publication_settings?id=eq.true', 'PATCH', scheduleInput(form)); }
  catch { redirect('/admin/queue?error=schedule'); }
  revalidatePath('/admin/queue');
  redirect('/admin/queue?notice=schedule');
}

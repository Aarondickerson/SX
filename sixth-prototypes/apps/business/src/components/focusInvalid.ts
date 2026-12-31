/**
 * After a failed submit, move focus to the first invalid field so its error is
 * read out with it. Runs next frame, once the errors have rendered; a field in
 * an open dialog wins over one on the page behind it.
 */
export function focusFirstInvalid() {
  requestAnimationFrame(() => {
    const sel = '[aria-invalid="true"]';
    const el = document.querySelector<HTMLElement>(`[role="dialog"] ${sel}`) ?? document.querySelector<HTMLElement>(sel);
    el?.focus();
  });
}

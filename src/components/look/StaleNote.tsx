/** Above an answer that no longer matches the form, because an input is missing or out of range (WSZ-049, D-50). */
export function StaleNote() {
  return (
    <p role="status" className="mt-6 text-[15px] font-semibold text-ink">
      This answer is for the inputs before your last change. Complete the form to update it.
    </p>
  );
}

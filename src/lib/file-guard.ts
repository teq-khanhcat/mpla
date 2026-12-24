/** Output files are never overwritten unless the owner passes --force. */
export function canWriteFile(isExisting: boolean, isForced: boolean): boolean {
  return !isExisting || isForced;
}

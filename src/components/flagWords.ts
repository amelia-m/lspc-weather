/** Who the reader turns to, after "not clearance to jump" (the maintainer,
 *  2026-12-04, of a copy of this dashboard, and "go" here that evening: a
 *  student is sent to their instructor, a licensed jumper to their own
 *  judgment, both to the drop zone's guidance and USPA's Basic Safety
 *  Requirements). Words of hers, no figure and no verdict; one sentence for
 *  the flag bar and the list alike. */
export function whoDecides(student: boolean): string {
  return student
    ? 'Check with your instructor, and follow the drop zone’s guidance and USPA’s Basic Safety Requirements.'
    : 'Use your own judgment, and follow the drop zone’s guidance and USPA’s Basic Safety Requirements.';
}

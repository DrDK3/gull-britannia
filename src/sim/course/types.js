/**
 * Course model (schema "squib-course/1"). Courses are data: built-in practice courses, user courses from the
 * editor, and club courses entered from official documents all use this format (docs/COURSES.md).
 *
 * Status:
 *  - simulated:     invented for practice (generated or drawn in the editor). Never presented as a club course.
 *  - pending-check: entered from a named club document; awaiting a check against that document.
 *  - verified:      checked against the named document by a named person on a stated date.
 */
export const COURSE_SCHEMA = 'squib-course/1';

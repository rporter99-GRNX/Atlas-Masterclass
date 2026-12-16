// Atlas config (Dec 16, person's brief): who the managers are lives here, not inside the app code.
// To add a manager: add one line. `id` is what's stored on each rep (keep it the same once reps have picked it),
// `name` is what reps see, `calendly` is optional (roleplays book there; without it the built-in times are used).
// The manager also needs Coach access (an owner turns that on in the app, Team > the person > Manager).
window.ATLAS_CONFIG = {
  leaders: [
    { id: 'Reinhardt', name: 'Ryan', calendly: 'https://calendly.com/rdporter-04/30min' },
    { id: 'Qaiden', name: 'Qaiden', calendly: 'https://calendly.com/qaidencooley/30min' },
    { id: 'Simon', name: 'Simon', calendly: 'https://calendly.com/spwarren789/30min' }
  ],
  staleDays: 3,   // unmarked trainings older than this are archived (they stop showing up as to-dos)
  redDays: 5      // a rep goes red only after this many quiet days AND not finished
};

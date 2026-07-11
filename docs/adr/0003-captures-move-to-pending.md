# Analyzed Captures move to a Pending folder

The Inbox is a to-do list: a file there means "not yet analyzed." Analysis
therefore moves the Capture (content untouched) from the Inbox to Pending,
where it waits until its Proposals are resolved — approval archives it,
rejection returns it to the Inbox. This reverses the earlier stance that
the Capture stays in the Inbox until approval: leaving it there made
analyzed and unanalyzed captures indistinguishable during batch triage.
Location is the plugin's only state channel — Captures are never written
to, so status frontmatter was rejected (violates capture immutability),
and leave-in-place with a filtered view was rejected (the folder itself
must tell the truth). A useful consequence: failed analysis requires no
repair, because nothing moves until a Proposal has successfully staged.

## Considered Options

- Capture stays in Inbox until approval (original design): breaks the
  to-do reading of the Inbox — rejected.
- Status frontmatter/tag on the Capture: writes plugin bookkeeping into a
  file the plugin promises never to modify — rejected.
- Bases view filtering out analyzed Captures: hides the problem in one
  view while the folder keeps lying — rejected.

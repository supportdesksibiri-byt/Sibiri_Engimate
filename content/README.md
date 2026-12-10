# Content packs

Versioned JSON bundles imported through the admin console (`POST /api/v1/admin/content-packs/import`, SRS F-81).
Academic data lives here - **never hard-code syllabus, grading rules or PYQ data in application code.**

```
content/
  universities/makaut/   regulation, grading rules, attendance rule, syllabus JSON, PYQ index
  branches/              one folder per branch code (cse, ece, ee, me, ce, aiml, csbs, ...)
```

Each pack carries `version` and `checksum`. Data must be collected from official ordinances/syllabus
and reviewed by faculty before publishing (SRS 2.8) - do not seed unverified academic rules.

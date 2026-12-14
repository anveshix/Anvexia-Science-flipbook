# EduVerse publish guide

The deployment package is static. **Extract the complete ZIP** and publish `index.html`, the full `assets/2d/` directory, and `.nojekyll` together at the site root. `index.html` embeds the JavaScript, 3D engine, fonts and chapter data, but **the 2D images are separate files**. Publishing the HTML alone loses those images. See `README.md` for GitHub Pages setup, projector controls, commands, local testing, and deployment caveats.

The package also includes optional `review/` materials, Docker/nginx helpers and `_headers` for compatible hosts. GitHub Pages does not apply `_headers` or `nginx.conf`. Public hosting has not been performed by providing this package.

Current build: **345 searchable spreads across 33 chapters**, **443 active realistic plates** (407 WebP, 16 PNG and 20 JPEG at native dimensions), **2,021 anchored bilingual labels**, and **296 preserved legacy composite JPEGs** with 681 hotspots. `ROLLOUT_STATUS.csv` is a historical 288-row snapshot, not the active section count. All active plates have provenance and technical QA; owner approval is retained for 407 unchanged plates, while the 36 canonical Tissues plates remain **PENDING owner approval**. Teacher/subject review is a separate pending track.

**Distribution gate:** the 36 native Tissues plates derived from NCERT/Hariom/Litmus sources require **owner distribution clearance before public hosting or redistribution**. Extraction-repository code licences do not relicense textbook imagery. The archive carries `review/PLATE_APPROVAL.md`, `review/plate_approval.json` and `review/tissues/` so this status cannot be separated from the assets. AI illustrations and schematic diagrams are teaching aids, not validated photographs, micrographs or experimental measurements.

Generate the archive with `npm run publish`; it includes every referenced WebP/PNG/JPEG plate, the legacy JPEG fallbacks and current review/rights evidence and runs a required archive byte-parity check. After extraction, serve the complete directory locally and test the flipbook in a browser before deployment. No service-worker-based offline cache is provided; use the complete local package for offline access.

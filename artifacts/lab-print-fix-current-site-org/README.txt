Laboratory reports repair package — based on the uploaded site_org archive
Date: 2026-12-30

PACKAGE CONTENTS
- lab-print-fix-current-site-org.patch: unified patch for the nine changed files.
- lab-print-fix-current-site-org-files.zip: the changed files only, preserving paths from the site_org folder.

WHAT CHANGED
1. js/render/26-pagination.js
   - Rebuilds laboratory continuation pages after normal content pagination.
   - Scans every content page, not just the first.
   - Tracks candidate fields separately during measurement so hiding a candidate does not change the layout and conceal other overflow.
   - Marks the source field only after the candidate list is determined, and clears old continuation pages/markers before each rebuild.
   - Splits long continuation text into readable chunks where needed.
2. css/27-lab-annex.css (new) and index.html
   - Adds the continuation-page presentation and loads the new stylesheet.
3. css/23-virtual-lab-original.css
   - Connects virtual-lab typography and accent to report customization and restores the recommendation-area geometry/toolbar positioning in the active stylesheet.
4. css/24-lab-weekly-original.css
   - Connects weekly-report typography to customization and distributes information rows across the card.
5. css/25-lab-occupancy-original.css
   - Connects occupancy typography to customization and widens the conflicts column without forcing word breaks.
6. css/26-lab-setup-original.css
   - Connects all four setup variants to typography/color customization.
   - Reserves space for the physics basic-data header.
   - Maps the four chemistry values into the three existing side-card zones without deleting fields.
7. js/ui/32-theme-and-look.js
   - Maps the selected platform font size/title size to the original laboratory slide typography; no auto-shrink factor is used.
8. js/render/14-content-by-type.js
   - Restores the full original biology prompt and excludes the setup variant switcher from html2canvas output.

VALIDATION PERFORMED
- The patch passed `git apply --check` against a fresh extraction of the exact uploaded site_org ZIP.
- The patch was applied to a disposable copy, and all nine changed files matched the prepared work copy byte-for-byte.
- Node syntax checks passed for all three modified JavaScript files.
- CSS syntax parsing passed for CSS 23, 24, 25, 26 and the new CSS 27.
- Static checks confirmed all content pages are scanned, candidates are marked after detection, the annex is cleared/rebuilt, and no automatic --lab-fit shrinking was introduced.
- sw.js was compared with the uploaded source and is unchanged.

LIMITATIONS
- Full browser visual verification, actual print-dialog testing, and platform PDF visual inspection could not be completed in this environment. Therefore this package is not claimed to be visually certified.
- No commit, push, merge, deployment, Appwrite, backend, or Service Worker change was made.
- The existing sw.js shell list does not include the active lab CSS files; this package intentionally does not alter sw.js. Offline availability of the new CSS 27 is therefore not guaranteed by the current service-worker cache list.

APPLYING THE PATCH
1. Back up your current `site/site_org` folder.
2. In PowerShell, move to the site_org directory:
   Set-Location "C:\Users\Shuaib\Documents\GitHub\taqareer-platform\site\site_org"
3. Check applicability first:
   git apply --check "C:\Users\Shuaib\Desktop\lab-print-fix-current-site-org.patch"
4. Only if the check succeeds, apply:
   git apply "C:\Users\Shuaib\Desktop\lab-print-fix-current-site-org.patch"

If `git apply --check` reports conflicts, do not force-apply and do not reverse other patches. Preserve the current files and review the differences first.

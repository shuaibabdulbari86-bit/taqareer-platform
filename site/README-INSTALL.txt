Taqareer Platform - local preview and diagnostics patch
======================================================

This patch contains ONLY four site_org files plus a helper PowerShell script.
It does not replace the complete site_org folder.

Install:
1. Back up these existing files first.
2. Extract this ZIP into the project's `site` folder:
   taqareer-platform\site\
3. Allow the four files under `site_org` to overwrite their matching files.
4. The helper script will be at:
   taqareer-platform\site\Start-SiteOrg.ps1

Start local preview:
1. Open PowerShell in the `taqareer-platform\site` folder.
2. Run:
   .\Start-SiteOrg.ps1
3. Keep the PowerShell window open.
4. Open:
   http://127.0.0.1:8799/home.html
5. Stop the server with Ctrl+C in that PowerShell window.

Why the helper uses 127.0.0.1:
It avoids a possible IPv4/IPv6 localhost resolution mismatch. The helper
binds only to the local loopback interface, not the local network.

The patch adds a clear diagnostic fallback if the professional-bags script
cannot load. It does NOT repair a stopped HTTP server: if localhost requests
are refused, the server must be started and its PowerShell window kept open.

No report template, editor logic, persistence, evidence, PDF, Appwrite,
Cloudflare, or credentials were modified by this patch.

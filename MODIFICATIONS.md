# HomeHQ Library

This is a modified version of BookOrbit and is not an official BookOrbit release.

Modified 21 December 2026 from v3.13.0 and integrated 27 December 2026 with upstream commit d4463fbcbf0117da7fc669faf0642a3b81da0cde. The web client adds folder navigation, a per-reader view preference, an All Books page across accessible libraries, and distinct branding. The server groups indexed primary files within a single read-only, file-based library root and applies the reader’s access rules. Enable it with BOOKORBIT_LIBRARY_FOLDERS=true. Folder browsing adds no database migrations. Upgrading from v3.13.0 to this revision applies upstream migrations 0185 through 0193. Back up the database before upgrading.

Build the client and server using the included Dockerfile's builder stages. Place a complete source archive of the running revision at /app/public/homehq-source.tar.gz for the source link in Legal notices. Preserve LICENSE, NOTICE and ADDITIONAL_TERMS.md.

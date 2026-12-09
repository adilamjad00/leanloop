export default function SecurityDocs() {
  return (
    <article className="space-y-6">
      <h1>Security</h1>
      <h2>Workspace access</h2>
      <p>
        Administrators issue one-time sign-in codes to workspace members. Dashboard data is scoped
        to the member’s verified workspace. Ingest keys belong to a single project and should stay
        on the server that sends traces.
      </p>
      <h2>API protections</h2>
      <p>
        The API validates project keys, limits requests, and uses an explicit allowlist for browser
        origins. Replays require a workspace session and an enabled workspace. The API rate limit
        uses a hash of the token as its Redis key.
      </p>
      <h2>Deployment checks</h2>
      <p>
        Use HTTPS on the pilot deployment. Verify workspace access, dependency advisories, and
        object-storage permissions with that deployment’s configuration before onboarding a team.
      </p>
    </article>
  );
}

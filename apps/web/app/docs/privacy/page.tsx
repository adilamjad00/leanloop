export default function PrivacyDocs() {
  return (
    <article className="space-y-6">
      <h1>Data handling and retention</h1>
      <p>
        LeanLoop stores workspace membership, trace metadata, and findings. Projects can store
        previews or offload larger payloads to configured object storage. Hash-only projects store
        response hashes, and trace attributes can still contain supplied metadata.
      </p>
      <h2>Choose what you send</h2>
      <p>
        Exclude access keys and customer content from trace attributes. Replay sends the supplied
        prompt to the configured provider, and records output hashes and the comparison.
      </p>
      <h2>Deletion</h2>
      <p>
        With retention enabled, the worker expires traces 90 days after their last recorded span. A
        project or workspace purge is an operator action. Object-storage purges use the configured
        bucket and delete stored versions in the project’s namespace.
      </p>
    </article>
  );
}

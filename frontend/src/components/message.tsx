/** Says how an action went. Screen readers announce it, errors at once. */
export function Message({ error, success }: { error?: string | null, success?: string | null }) {
  if (error) return <p role="alert" className="text-destructive">{error}</p>
  if (success) return <p role="status" className="text-muted-foreground">{success}</p>
  return null
}

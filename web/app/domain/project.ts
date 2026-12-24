/** Records the projection instant and leaves the subscription status unchanged. */
export function projectSubscription<T extends { status: string }>(
  subscription: T,
  now: Date,
): T & { projectedAt: string } {
  return { ...subscription, projectedAt: now.toISOString() };
}

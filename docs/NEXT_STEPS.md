# Beyond the course demo

The current project implements session-based ordering through simulated checkout. Consider these extensions before using it for real transactions.

1. **Durable orders.** Store an order header, immutable line snapshots and an idempotency key inside the checkout transaction. Reconcile a lost response by looking up the order by key.
2. **Multiple tasks.** Move sessions to a shared store and invalidate cart caches across instances, or remove server-side cart caching. Test requests alternating between two application instances.
3. **Operations.** Use versioned migrations, separate database roles, readiness checks and a tested backup restore procedure. Apply authentication throttling before operating a public service.
4. **Real merchants.** Replace the fictional catalog and add availability and price reconciliation before checkout. Payment processing and fulfillment require their own integration and verification.

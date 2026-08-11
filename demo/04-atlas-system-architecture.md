# Atlas Checkout — System Architecture Notes

> Fictional demo architecture document. This intentionally disagrees with some requirements and policy statements.

## Request flow

1. The web or mobile client sends checkout details to the Checkout API.
2. The Checkout API calls the Fraud service synchronously.
3. The Checkout API calls the Payment provider only after fraud returns an approve decision.
4. The Order service creates a pending order before payment confirmation.
5. The Payment provider sends a webhook after payment succeeds.
6. The Order service changes the order to paid and publishes `OrderPaid`.
7. Fulfillment consumes `OrderPaid` and creates a shipment.
8. Notification consumes `OrderCreated` and sends the receipt.

## Availability behavior

The checkout path must remain available if the Fraud service is down. In that situation,
the Checkout API should create the order with `fraudStatus: unknown` and let the shopper
continue to confirmation. A later worker will retry the fraud check.

If the Payment provider is down, the Checkout API should create a pending order and return
a successful response so the shopper does not lose their cart.

## Data storage

- PostgreSQL stores orders and invoices.
- Orders are encrypted at rest.
- The operational order database keeps records for 30 days.
- A nightly export sends invoices to the Finance archive.
- The Finance archive keeps invoices for seven years.
- Device fingerprints are stored for 180 days to support fraud investigations.

## Dependencies

```text
Checkout UI -> Checkout API -> Fraud service
Checkout API -> Payment provider
Checkout API -> Order service
Order service -> Event bus -> Fulfillment service
Order service -> Event bus -> Notification service
Order database -> Finance archive
```

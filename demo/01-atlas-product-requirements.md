# Atlas Checkout — Product Requirements

> Fictional demo document for SPECguard AI. Some conflicts with the other demo files are intentional.

## Customer checkout

1. Guests must be able to complete checkout without creating an account.
2. The checkout form must collect an email address for receipts.
3. The order confirmation must appear immediately after payment succeeds.
4. The checkout API must return HTTP 201 when a new order is created.
5. The confirmation page must show the order number and estimated delivery date.

## Payments

6. An order must not be marked as paid until the payment provider confirms the transaction.
7. If the payment provider is unavailable, the shopper must see a clear payment failure message.
8. The platform must never store full card numbers.
9. A successful payment must publish an `OrderPaid` event for fulfillment.

## Fraud and performance

10. Fraud checks must complete before the shopper sees a successful confirmation.
11. The checkout API must respond within 300 milliseconds for 95% of requests.
12. If fraud checks are unavailable, the order must be held for manual review.

## Data

13. Customer order records must be deleted after 30 days.
14. Receipts must be sent by email after an order is created.
15. Failed receipt emails must be retried three times.

## Main components

- Web checkout
- Mobile checkout
- Checkout API
- Payment provider
- Fraud service
- Order service
- Notification service
- Fulfillment service

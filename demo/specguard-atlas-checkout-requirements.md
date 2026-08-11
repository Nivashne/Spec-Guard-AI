# Atlas Checkout Platform
## Demo product requirements

> This is a fictional document created for demonstrating SPECguard AI. The conflicts below are intentional.

## 1. Checkout experience

1. Guest shoppers must be able to complete checkout without creating an account.
2. The checkout page must collect the shopper's email address so the receipt can be delivered.
3. The order confirmation page must show the order number immediately after payment succeeds.
4. The checkout API must return HTTP 201 when a new order is created.
5. The mobile application expects the checkout API to return HTTP 200 for a successful order.

## 2. Identity and security

6. Every administrator must use multi-factor authentication (MFA).
7. Administrators must not use MFA during the first release so that support teams can sign in quickly.
8. Guest shoppers must not be required to sign in before paying.
9. The fraud service must receive the shopper email, IP address, device fingerprint, and payment risk score before an order is approved.
10. The payment service must not store full card numbers.
11. The payment provider must receive a tokenized payment method and the order total.

## 3. Payments and order creation

12. An order must not be marked as paid until the payment provider confirms the transaction.
13. The order service must publish an `OrderPaid` event after the payment provider confirms the transaction.
14. The fulfillment service must create a shipment only after it receives the `OrderPaid` event.
15. If the payment provider is unavailable, the checkout API must still create the order and show a successful confirmation to the shopper.

## 4. Data and retention

16. Customer order records must be encrypted at rest.
17. Customer order records must be deleted after 30 days.
18. Finance policy requires customer order records to be retained for seven years for tax and audit purposes.
19. Receipt emails must be sent through the notification service after the order is created.
20. The notification service must retry failed receipt emails up to three times.

## 5. Performance and availability

21. The checkout API must respond within 300 milliseconds for 95% of requests.
22. Fraud checks must complete before the checkout API returns a final order confirmation.
23. If the fraud service is unavailable, checkout must continue without waiting for a fraud decision.
24. The checkout platform must be available 99.95% of the time each month.

## 6. Components and dependencies

The main components are:

- Web checkout
- Mobile checkout
- Checkout API
- Order service
- Payment provider
- Fraud service
- Notification service
- Fulfillment service
- Finance reporting

The intended dependency chain is:

`Web checkout / Mobile checkout -> Checkout API -> Payment provider -> Order service -> OrderPaid event -> Fulfillment service`

The notification service listens to the order-created event. Finance reporting reads retained order records. The fraud service is called by the Checkout API before payment approval.

## 7. Questions for review

- Should administrators use MFA in the first release?
- Should a successful order return HTTP 200 or HTTP 201?
- Can the business delete order records after 30 days while finance requires seven years?
- Can checkout safely continue when fraud checks are unavailable?
- Which team owns the final decision for each conflict?
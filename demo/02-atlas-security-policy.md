# Atlas Checkout — Security and Compliance Policy

> Fictional demo document for SPECguard AI. Review this against the product requirements and meeting notes.

## Administrator access

1. Every administrator must use multi-factor authentication.
2. Support staff must not bypass MFA in production.
3. Administrative sessions must expire after 15 minutes of inactivity.
4. Failed administrator logins must be blocked after five attempts.

## Customer identity

5. Guest shoppers must sign in before submitting a payment.
6. The payment service must receive only a tokenized payment method.
7. Full card numbers and security codes must never be stored.

## Customer records

8. Customer order records must be encrypted at rest.
9. Order and invoice records must be retained for seven years for tax and audit purposes.
10. Customer IP addresses and device fingerprints must be deleted after 90 days.

## Third-party services

11. Fraud checks must complete before an order is approved.
12. If the fraud service is unavailable, checkout must stop rather than approve the order.
13. All security-relevant events must be written to the audit log.

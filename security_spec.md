# Security Specification

## Data Invariants
1. Only authorized users (carmenvherrera01@gmail.com and victornac38@gmail.com) can access and modify the collections.
2. Data is stored in root collections, not under user paths.
3. Every document ID must be valid (`^[a-zA-Z0-9_\\-]+$`) and bounded in size (<= 128 characters).
4. All IDs must be correctly formatted.

## The Dirty Dozen Payloads
1. Unauthorized user trying to read or write data.
2. Update category with random ghost field.
3. Replace `userId` path with huge string.
4. Attempt wildcard list operation on `products/{productId}` across users.
5. Create product with `type` other than `"Perecedero"` or `"No perecedero"`.
6. Inject malicious script tag into `name`.
7. Attempt delete on another user's product.
8. Unauthenticated user reading data.
9. Email spoofing creation.
10. Update product when email isn't verified.
11. Add a non-numeric `quantity` inside movements.
12. Create movement with unknown type.

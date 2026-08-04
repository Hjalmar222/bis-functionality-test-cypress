# BIS Generator Cypress Tests

This repository contains end-to-end tests for the BIS Generator using Cypress.

## Prerequisites

- Node.js
- npm

## Installation

```bash
npm install
```

## Running the tests

Open Cypress:

```bash
npx cypress open
```

Run all tests headlessly:

```bash
npx cypress run
```

## Test coverage

The test suite covers:

- BIS number generation
- Month encoding rules
- Birthdate known/unknown scenarios
- Gender known/unknown scenarios
- Batch generation
- Validation of the amount field
- Clipboard copy functionality
- Boundary and edge cases

## Known issue

One test is expected to fail because of an existing bug in the application:

- **"should enable the date field when the birthdate is known"**

The failure is intentional and documents the current behaviour of the application rather than hiding it with `it.skip()`.

## Notes

- Repeated selectors are defined as constants to improve maintainability.
- Helper functions are used for repeated test setup while keeping them local to this spec file instead of creating global Cypress commands.
- The Clipboard API is stubbed during testing to verify that the correct value is copied without relying on the browser's actual clipboard.
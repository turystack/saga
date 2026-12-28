<div align="center">
  <a href="https://tury.dev"><img src="https://tury.dev/logo.svg" alt="Turystack" width="88" height="88" /></a>
  <h1>@turystack/saga</h1>
  <p>Undoes the steps already done when a later one fails.</p>
  <p>
    <a href="https://www.npmjs.com/package/@turystack/saga"><img src="https://img.shields.io/npm/v/@turystack/saga" alt="npm version" /></a>
    <a href="https://github.com/turystack/saga/actions/workflows/typecheck.yml"><img src="https://github.com/turystack/saga/actions/workflows/typecheck.yml/badge.svg?branch=main" alt="Typecheck and Lint" /></a>
    <a href="https://github.com/turystack/saga/actions/workflows/tests.yml"><img src="https://github.com/turystack/saga/actions/workflows/tests.yml/badge.svg?branch=main" alt="Tests" /></a>
    <a href="https://github.com/turystack/saga/actions/workflows/build.yml"><img src="https://github.com/turystack/saga/actions/workflows/build.yml/badge.svg?branch=main" alt="Build" /></a>
    <a href="https://github.com/turystack/saga/actions/workflows/tests.yml"><img src="https://img.shields.io/badge/coverage-%E2%89%A585%25%20per%20file-brightgreen" alt="Coverage of at least 85% in every file" /></a>
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript" /></a>
    <a href="https://github.com/turystack/saga/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" /></a>
  </p>
  <p>
    <a href="https://tury.dev/libs/saga">Documentation</a> ·
    <a href="https://www.npmjs.com/package/@turystack/saga">npm</a> ·
    <a href="https://github.com/turystack/saga/issues">Issues</a>
  </p>
</div>

## What it solves

A lightweight Saga orchestrator for compensating transactions.

- **Compensations in reverse order:** the last step done is the first one undone.
- **Only what ran is undone:** a step registers its compensation after it succeeds.
- **A failed compensation does not stop the others:** it is logged, and the rollback goes on.

## Installation

```bash
pnpm add @turystack/saga
```

### Peer dependencies

The host application provides these:

```bash
pnpm add @turystack/nestjs-logger
```

## Example

```ts
import { Saga } from '@turystack/saga'

const saga = new Saga('checkout')

try {
  const reservation = await stock.reserve(items)
  saga.addCompensation(() => stock.release(reservation))

  const payment = await gateway.charge(card)
  saga.addCompensation(() => gateway.refund(payment))

  await orders.confirm(payment)
} catch (error) {
  await saga.rollback() // refunds, then releases
  throw error
}
```

## Documentation

Options, API reference and examples:

**https://tury.dev/libs/saga**

## Development

```bash
pnpm install
pnpm typecheck
pnpm check
pnpm test
pnpm build
```

## License

[MIT](https://github.com/turystack/saga/blob/main/LICENSE) © Turystack

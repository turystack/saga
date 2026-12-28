import { describe, expect, it, vi } from 'vitest'

import { Saga, type SagaLogger } from './saga.js'

const createLogger = (): SagaLogger => ({
	debug: vi.fn(),
	error: vi.fn(),
})

describe('Saga', () => {
	it('should not execute compensations before rollback', () => {
		const saga = new Saga('test', createLogger())
		const compensate = vi.fn()

		saga.addCompensation(compensate)

		expect(compensate).not.toHaveBeenCalled()
	})

	it('should run compensations in reverse order', async () => {
		const saga = new Saga('test', createLogger())
		const order: number[] = []

		saga.addCompensation(() => order.push(1))
		saga.addCompensation(() => order.push(2))
		saga.addCompensation(() => order.push(3))

		await saga.rollback()

		expect(order).toEqual([
			3,
			2,
			1,
		])
	})

	it('should only rollback compensations registered before a failure', async () => {
		const saga = new Saga('test', createLogger())
		const executed: string[] = []

		try {
			executed.push('step1')
			saga.addCompensation(() => executed.push('comp1'))

			executed.push('step2')
			saga.addCompensation(() => executed.push('comp2'))

			throw new Error('fail at step3')
		} catch {
			await saga.rollback()
		}

		expect(executed).toEqual([
			'step1',
			'step2',
			'comp2',
			'comp1',
		])
	})

	it('should continue after a compensation failure and log it', async () => {
		const logger = createLogger()
		const saga = new Saga('test', logger)
		const executed: number[] = []
		const error = new Error('comp2 failed')

		saga.addCompensation(() => executed.push(1))
		saga.addCompensation(() => {
			throw error
		})
		saga.addCompensation(() => executed.push(3))

		await saga.rollback()

		expect(executed).toEqual([
			3,
			1,
		])
		expect(logger.error).toHaveBeenCalledWith('Compensation failed', {
			error,
			name: 'test',
		})
		expect(logger.debug).toHaveBeenCalledTimes(2)
	})

	it('should execute each compensation at most once', async () => {
		const saga = new Saga('test', createLogger())
		const compensate = vi.fn()

		saga.addCompensation(compensate)
		await saga.rollback()
		await saga.rollback()

		expect(compensate).toHaveBeenCalledTimes(1)
	})

	it('should handle rollback with no compensations', async () => {
		const logger = createLogger()
		const saga = new Saga('test', logger)

		await expect(saga.rollback()).resolves.toBeUndefined()
		expect(logger.debug).not.toHaveBeenCalled()
		expect(logger.error).not.toHaveBeenCalled()
	})

	it('should share one execution between concurrent rollbacks', async () => {
		const saga = new Saga('test', createLogger())
		let release!: () => void
		const gate = new Promise<void>((resolve) => {
			release = resolve
		})
		const compensate = vi.fn(() => gate)

		saga.addCompensation(compensate)
		const firstRollback = saga.rollback()
		const secondRollback = saga.rollback()

		expect(secondRollback).toBe(firstRollback)
		expect(compensate).toHaveBeenCalledTimes(1)

		release()
		await Promise.all([
			firstRollback,
			secondRollback,
		])
		expect(compensate).toHaveBeenCalledTimes(1)
	})

	it('should defer compensations added during rollback until the next rollback', async () => {
		const saga = new Saga('test', createLogger())
		const executed: string[] = []
		let release!: () => void
		const gate = new Promise<void>((resolve) => {
			release = resolve
		})

		saga.addCompensation(async () => {
			executed.push('current')
			await gate
		})

		const rollback = saga.rollback()
		saga.addCompensation(() => executed.push('next'))
		release()
		await rollback

		expect(executed).toEqual([
			'current',
		])

		await saga.rollback()
		expect(executed).toEqual([
			'current',
			'next',
		])
	})

	it('should compensate a realistic operation flow', async () => {
		const saga = new Saga('create-order', createLogger())
		const state: string[] = []

		state.push('order_created')
		saga.addCompensation(() => {
			state.splice(state.indexOf('order_created'), 1)
		})

		state.push('stock_reserved')
		saga.addCompensation(() => {
			state.splice(state.indexOf('stock_reserved'), 1)
		})

		await saga.rollback()

		expect(state).toEqual([])
	})
})

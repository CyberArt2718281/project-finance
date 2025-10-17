const OperationModel = require('../models/operation.model')
const OperationNormalizer = require('../normalizers/operation-normalizer')
const BalanceModel = require('../models/balance.model')
const redisClient = require('../utils/redisClient')
const crypto = require('crypto')

class OperationController {
	static async getOperations(req, res) {
		const userId = req.body.user.id
		// Хешируем query для уникального ключа кеша
		const queryStr = JSON.stringify(req.query || {})
		const queryHash = crypto.createHash('md5').update(queryStr).digest('hex')
		const cacheKey = `operations:${userId}:${queryHash}`
		try {
			let cached = await redisClient.get(cacheKey)
			if (cached) {
				return res.json(JSON.parse(cached))
			}
			let operations = await OperationModel.findAll(userId, req.query)
			const result = await Promise.all(
				operations.map(async item =>
					OperationNormalizer.normalize(userId, item)
				)
			)
			await redisClient.set(cacheKey, JSON.stringify(result))
			res.json(result)
		} catch (err) {
			res.status(500).json({ error: true, message: 'Ошибка сервера' })
		}
	}

	static async getOperation(req, res) {
		const userId = req.body.user.id
		const { id } = req.params
		if (!id) {
			return res
				.status(400)
				.json({ error: true, message: 'ID parameter should be passed' })
		}
		const cacheKey = `operation:${userId}:${id}`
		try {
			let cached = await redisClient.get(cacheKey)
			if (cached) {
				return res.json(JSON.parse(cached))
			}
			const operation = OperationModel.findOne({
				id: parseInt(id),
				user_id: userId,
			})
			if (!operation) {
				return res.status(404).json({ error: true, message: 'Not found' })
			}
			const result = await OperationNormalizer.normalize(userId, operation)
			await redisClient.set(cacheKey, JSON.stringify(result))
			res.json(result)
		} catch (err) {
			res.status(500).json({ error: true, message: 'Ошибка сервера' })
		}
	}

	static async createOperation(req, res) {
		const { type, category_id, amount, date, comment } = req.body
		if (!type || !amount || !date || comment === undefined) {
			return res
				.status(400)
				.json({ error: true, message: 'All parameters should be passed' })
		}
		const userId = req.body.user.id
		const params = {
			amount: parseFloat(amount),
			date,
			comment,
			user_id: userId,
		}
		let balance = BalanceModel.findOne(userId)
		let newBalance = balance.balance
		if (type === 'expense') {
			params.category_expense_id = category_id
			params.type = 'expense'
			newBalance -= params.amount
			if (newBalance < 0) {
				newBalance = 0
			}
		} else if (type === 'income') {
			params.category_income_id = category_id
			params.type = 'income'
			newBalance += params.amount
		}
		let operation = OperationModel.findOne(params)
		if (operation) {
			return res
				.status(400)
				.json({ error: true, message: 'This record already exists' })
		}
		let id = 1
		while (OperationModel.findOne({ id: id })) {
			id++
		}
		params.id = id
		OperationModel.create(params)
		if (balance) {
			BalanceModel.update(userId, newBalance)
		}
		// Сброс кеша операций пользователя
		await OperationController.clearOperationCache(userId)
		res.json(await OperationNormalizer.normalize(userId, params))
	}

	static async updateOperation(req, res) {
		const { id } = req.params
		const { type, category_id, amount, date, comment } = req.body
		if (!id || !type || !amount || !date || comment === undefined) {
			return res
				.status(400)
				.json({ error: true, message: 'All parameters should be passed' })
		}
		const userId = req.body.user.id
		const operation = OperationModel.findOne({
			id: parseInt(id),
			user_id: userId,
		})
		if (!operation) {
			return res.status(404).json({ error: true, message: 'Not found' })
		}
		const params = { amount, date, comment, user_id: userId }
		if (type === 'expense') {
			params.type = 'expense'
			params.category_expense_id = category_id
			params.category_income_id = null
		} else if (type === 'income') {
			params.type = 'income'
			params.category_income_id = category_id
			params.category_expense_id = null
		}
		OperationModel.update({ id: parseInt(id), user_id: userId }, params)
		let balance = BalanceModel.findOne(userId)
		let newBalance = balance.balance
		if (operation.category_expense_id) {
			newBalance += operation.amount
		} else {
			newBalance -= operation.amount
		}
		if (type === 'expense') {
			newBalance -= params.amount
			if (newBalance < 0) {
				newBalance = 0
			}
		} else if (type === 'income') {
			newBalance += params.amount
		}
		if (balance) {
			BalanceModel.update(userId, newBalance)
		}
		// Сброс кеша операций пользователя
		await OperationController.clearOperationCache(userId)
		res.json(
			await OperationNormalizer.normalize(
				userId,
				Object.assign(params, { id: parseInt(id) })
			)
		)
	}

	static async deleteOperation(req, res) {
		const { id } = req.params
		if (!id) {
			return res
				.status(400)
				.json({ error: true, message: 'ID parameter should be passed' })
		}
		const userId = req.body.user.id
		const operation = OperationModel.findOne({
			id: parseInt(id),
			user_id: userId,
		})
		if (!operation) {
			return res.status(404).json({ error: true, message: 'Not found' })
		}
		let balance = BalanceModel.findOne(userId)
		let newBalance = balance.balance
		if (operation.category_expense_id) {
			newBalance += operation.amount
		} else {
			newBalance -= operation.amount
		}
		if (balance) {
			BalanceModel.update(userId, newBalance)
		}
		OperationModel.delete({ id: parseInt(id), user_id: userId })
		// Сброс кеша операций пользователя
		await OperationController.clearOperationCache(userId)
		res.json({
			error: false,
			message: 'Removed successfully',
		})
	}

	// Удаление всех ключей кеша операций пользователя
	static async clearOperationCache(userId) {
		// Удаляем все ключи операций и одной операции пользователя
		const keys = await redisClient.keys(`operations:${userId}:*`)
		const keys2 = await redisClient.keys(`operation:${userId}:*`)
		const allKeys = keys.concat(keys2)
		if (allKeys.length > 0) {
			await redisClient.del(allKeys)
		}
	}
}

module.exports = OperationController

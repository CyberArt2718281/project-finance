const { createClient } = require('redis')

// Создаем mock-объект для работы без Redis
const mockRedisClient = {
	isOpen: true,
	connect: async () => {
		console.log('Mock Redis: connected')
	},
	disconnect: async () => {
		console.log('Mock Redis: disconnected')
	},
	get: async key => {
		console.log(`Mock Redis: get ${key}`)
		return null
	},
	set: async (key, value) => {
		console.log(`Mock Redis: set ${key} = ${value}`)
		return 'OK'
	},
	del: async key => {
		console.log(`Mock Redis: delete ${key}`)
		return 1
	},
	exists: async key => {
		console.log(`Mock Redis: exists ${key}`)
		return 0
	},
	expire: async (key, seconds) => {
		console.log(`Mock Redis: expire ${key} in ${seconds}s`)
		return 1
	},
	keys: async pattern => {
		console.log(`Mock Redis: keys ${pattern}`)
		return [] // Возвращаем пустой массив для mock
	},
	on: (event, callback) => {
		console.log(`Mock Redis: listening to ${event}`)
	},
}

// Проверяем, нужно ли использовать реальный Redis
const useRealRedis = process.env.USE_REDIS === 'true'

let redisClient

if (useRealRedis) {
	// Реальный Redis клиент
	redisClient = createClient({
		url: process.env.REDIS_URL || 'redis://localhost:6379',
	})

	redisClient.on('error', err => {
		console.error('Redis Client Error', err)
	})
	;(async () => {
		if (!redisClient.isOpen) {
			await redisClient.connect()
		}
	})()
} else {
	// Mock Redis клиент
	console.log('Using Mock Redis Client (Redis disabled)')
	redisClient = mockRedisClient
}

module.exports = redisClient

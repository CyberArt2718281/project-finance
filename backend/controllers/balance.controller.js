const BalanceModel = require('../models/balance.model');
const redisClient = require('../utils/redisClient');

class BalanceController {
    static async getBalance(req, res) {
        const userId = req.body.user.id;
        const cacheKey = `balance:${userId}`;
        try {
            // Проверка кеша
            let balance = await redisClient.get(cacheKey);
            if (balance !== null) {
                return res.json({ balance: parseFloat(balance) });
            }
            // Если нет в кеше — берем из модели
            const balanceObj = BalanceModel.findOne(userId);
            if (!balanceObj) {
                return res.status(404).json({ error: 'Баланс не найден' });
            }
            balance = balanceObj.balance;
            // Сохраняем в кеш
            await redisClient.set(cacheKey, balance);
            res.json({ balance });
        } catch (err) {
            res.status(500).json({ error: 'Ошибка сервера' });
        }
    }

    static async updateBalance(req, res) {
        const userId = req.body.user.id;
        const { newBalance } = req.body;
        const cacheKey = `balance:${userId}`;
        try {
            BalanceModel.update(userId, parseFloat(newBalance));
            // Обновляем кеш
            await redisClient.set(cacheKey, newBalance);
            res.json({ balance: newBalance });
        } catch (err) {
            res.status(500).json({ error: 'Ошибка сервера' });
        }
    }
}

module.exports = BalanceController;
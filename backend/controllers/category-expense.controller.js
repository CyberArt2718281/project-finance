const CategoryExpenseModel = require('../models/category-expense.model');
const OperationModel = require('../models/operation.model');
const redisClient = require('../utils/redisClient');

class CategoryExpenseController {
    static async getCategories(req, res) {
        const userId = req.body.user.id;
        const cacheKey = `category-expense:${userId}:all`;
        try {
            let cached = await redisClient.get(cacheKey);
            if (cached) {
                return res.json(JSON.parse(cached));
            }
            let categories = CategoryExpenseModel.findAll(userId);
            const result = categories.map(item => ({id: item.id, title: item.title}));
            await redisClient.set(cacheKey, JSON.stringify(result));
            res.json(result);
        } catch (err) {
            res.status(500).json({error: true, message: 'Ошибка сервера'});
        }
    }

    static async getCategory(req, res) {
        const userId = req.body.user.id;
        const {id} = req.params;
        if (!id) {
            return res.status(400)
                .json({error: true, message: "ID parameter should be passed"});
        }
        const cacheKey = `category-expense:${userId}:${id}`;
        try {
            let cached = await redisClient.get(cacheKey);
            if (cached) {
                return res.json(JSON.parse(cached));
            }
            const category = CategoryExpenseModel.findOne({id: parseInt(id), user_id: userId});
            if (!category) {
                return res.status(404)
                    .json({error: true, message: "Not found"});
            }
            const result = {id: category.id, title: category.title};
            await redisClient.set(cacheKey, JSON.stringify(result));
            res.json(result);
        } catch (err) {
            res.status(500).json({error: true, message: 'Ошибка сервера'});
        }
    }

    static async createCategory(req, res) {
        const userId = req.body.user.id;
        const {title} = req.body;
        if (!title) {
            return res.status(400)
                .json({error: true, message: "Title parameter should be passed"});
        }
        let category = CategoryExpenseModel.findOne({title: title, user_id: userId});
        if (category) {
            return res.status(400)
                .json({error: true, message: "This record already exists"});
        }
        let id = 1;
        while (CategoryExpenseModel.findOne({id: id})) {
            id++;
        }
        category = {
            id: id,
            title: req.body.title,
            user_id: userId
        };
        CategoryExpenseModel.create(category);
        // Сброс кеша категорий пользователя
        await redisClient.del(`category-expense:${userId}:all`);
        res.json({
            id: category.id,
            title: category.title
        });
    }

    static async updateCategory(req, res) {
        const userId = req.body.user.id;
        const {id} = req.params;
        const {title} = req.body;
        if (!id || !title) {
            return res.status(400)
                .json({error: true, message: "Title and ID parameters should be passed"});
        }
        const updated = CategoryExpenseModel.update({id: parseInt(id), user_id: userId}, title);
        // Сброс кеша категорий и конкретной категории
        await redisClient.del(`category-expense:${userId}:all`);
        await redisClient.del(`category-expense:${userId}:${id}`);
        res.json(updated);
    }

    static async deleteCategory(req, res) {
        const userId = req.body.user.id;
        const {id} = req.params;
        if (!id) {
            return res.status(400)
                .json({error: true, message: "ID parameter should be passed"});
        }
        CategoryExpenseModel.delete({id: parseInt(id), user_id: userId});
        OperationModel.update({
            category_expense_id: parseInt(id),
            user_id: userId
        }, {category_expense_id: null});
        // Сброс кеша категорий и конкретной категории
        await redisClient.del(`category-expense:${userId}:all`);
        await redisClient.del(`category-expense:${userId}:${id}`);
        res.json({
            error: false,
            message: 'Removed successfully'
        });
    }
}

module.exports = CategoryExpenseController;
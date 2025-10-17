const CategoryIncomeModel = require('../models/category-income.model');
const OperationModel = require('../models/operation.model');
const redisClient = require('../utils/redisClient');

class CategoryIncomeController {
    static async getCategories(req, res) {
        const userId = req.body.user.id;
        const cacheKey = `category-income:${userId}:all`;
        try {
            let cached = await redisClient.get(cacheKey);
            if (cached) {
                return res.json(JSON.parse(cached));
            }
            let operations = CategoryIncomeModel.findAll(userId);
            const result = operations.map(item => ({id: item.id, title: item.title}));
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
        const cacheKey = `category-income:${userId}:${id}`;
        try {
            let cached = await redisClient.get(cacheKey);
            if (cached) {
                return res.json(JSON.parse(cached));
            }
            const category = CategoryIncomeModel.findOne({id: parseInt(id), user_id: userId});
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
        let category = CategoryIncomeModel.findOne({title: title, user_id: userId});
        if (category) {
            return res.status(400)
                .json({error: true, message: "This record already exists"});
        }
        let id = 1;
        while (CategoryIncomeModel.findOne({id: id})) {
            id++;
        }
        category = {
            id: id,
            title: req.body.title,
            user_id: userId
        };
        CategoryIncomeModel.create(category);
        // Сброс кеша категорий пользователя
        await redisClient.del(`category-income:${userId}:all`);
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
        const updated = CategoryIncomeModel.update({id: parseInt(id), user_id: userId}, title);
        // Сброс кеша категорий и конкретной категории
        await redisClient.del(`category-income:${userId}:all`);
        await redisClient.del(`category-income:${userId}:${id}`);
        res.json(updated);
    }

    static async deleteCategory(req, res) {
        const userId = req.body.user.id;
        const {id} = req.params;
        if (!id) {
            return res.status(400)
                .json({error: true, message: "ID parameter should be passed"});
        }
        CategoryIncomeModel.delete({id: parseInt(id), user_id: userId});
        OperationModel.update({
            category_income_id: parseInt(id),
            user_id: userId
        }, {category_income_id: null});
        // Сброс кеша категорий и конкретной категории
        await redisClient.del(`category-income:${userId}:all`);
        await redisClient.del(`category-income:${userId}:${id}`);
        res.json({
            error: false,
            message: 'Removed successfully'
        });
    }
}

module.exports = CategoryIncomeController;
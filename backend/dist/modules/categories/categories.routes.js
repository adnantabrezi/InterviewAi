"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = __importDefault(require("../../lib/prisma"));
const auth_1 = require("../../middleware/auth");
const router = (0, express_1.Router)();
router.get('/', auth_1.authMiddleware, async (_req, res) => {
    const categories = await prisma_1.default.category.findMany({ orderBy: { name: 'asc' } });
    res.json(categories);
});
exports.default = router;
//# sourceMappingURL=categories.routes.js.map
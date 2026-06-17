"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma_1 = __importDefault(require("../../lib/prisma"));
const jwt_1 = require("../../lib/jwt");
const auth_1 = require("../../middleware/auth");
const router = (0, express_1.Router)();
router.post('/register', async (req, res) => {
    const { name, email, password } = zod_1.z
        .object({ name: zod_1.z.string().min(2), email: zod_1.z.string().email(), password: zod_1.z.string().min(6) })
        .parse(req.body);
    const exists = await prisma_1.default.user.findUnique({ where: { email } });
    if (exists)
        return res.status(400).json({ error: 'Email already registered' });
    const passwordHash = await bcryptjs_1.default.hash(password, 10);
    const user = await prisma_1.default.user.create({ data: { name, email, passwordHash } });
    const token = (0, jwt_1.signToken)(user.id);
    res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email } });
});
router.post('/login', async (req, res) => {
    const { email, password } = zod_1.z.object({ email: zod_1.z.string().email(), password: zod_1.z.string() }).parse(req.body);
    const user = await prisma_1.default.user.findUnique({ where: { email } });
    if (!user)
        return res.status(401).json({ error: 'Invalid credentials' });
    const valid = await bcryptjs_1.default.compare(password, user.passwordHash);
    if (!valid)
        return res.status(401).json({ error: 'Invalid credentials' });
    const token = (0, jwt_1.signToken)(user.id);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});
router.get('/me', auth_1.authMiddleware, async (req, res) => {
    const user = await prisma_1.default.user.findUnique({
        where: { id: req.userId },
        select: { id: true, name: true, email: true, createdAt: true },
    });
    res.json(user);
});
exports.default = router;
//# sourceMappingURL=auth.routes.js.map
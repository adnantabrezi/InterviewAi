"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = authMiddleware;
const jwt_1 = require("../lib/jwt");
function authMiddleware(req, res, next) {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'No token provided' });
    }
    const payload = (0, jwt_1.verifyToken)(header.slice(7));
    if (!payload) {
        return res.status(401).json({ error: 'Invalid token' });
    }
    req.userId = payload.userId;
    next();
}
//# sourceMappingURL=auth.js.map